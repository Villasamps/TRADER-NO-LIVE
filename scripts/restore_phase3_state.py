"""Restore the newest Phase 3 SQLite database from a prior Actions artifact.

The artifact is a continuity bridge, not a shared database. The observer remains
single-writer and must run in the existing serialized workflow group.
"""
import argparse
import json
import os
import sqlite3
from pathlib import Path
import urllib.error
import urllib.request
import zipfile


ARTIFACT_PREFIX = "trader-no-live-phase3-"
DATABASE_NAME = "observations.sqlite3"
MAX_ARCHIVE_BYTES = 100 * 1024 * 1024
MAX_DATABASE_BYTES = 500 * 1024 * 1024


def github_json(url, token):
    request = urllib.request.Request(
        url, headers={"Authorization": f"Bearer {token}",
                      "Accept": "application/vnd.github+json",
                      "X-GitHub-Api-Version": "2022-11-28"})
    with urllib.request.urlopen(request, timeout=30) as response:
        return json.loads(response.read().decode("utf-8"))


def newest_phase3_artifact(artifacts):
    eligible = [
        item for item in artifacts
        if item.get("name", "").startswith(ARTIFACT_PREFIX)
        and not item.get("expired", False)
        and item.get("archive_download_url")
    ]
    if not eligible:
        return None
    return max(eligible, key=lambda item: item.get("created_at", ""))


def extract_database(archive_bytes, destination):
    if len(archive_bytes) > MAX_ARCHIVE_BYTES:
        raise ValueError("artifact archive exceeds safety limit")
    destination = Path(destination)
    destination.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(__import__("io").BytesIO(archive_bytes)) as archive:
        candidates = [
            info for info in archive.infolist()
            if Path(info.filename).name == DATABASE_NAME
            and not info.is_dir()
        ]
        if not candidates:
            return False
        info = max(candidates, key=lambda item: item.file_size)
        if info.file_size > MAX_DATABASE_BYTES:
            raise ValueError("SQLite database exceeds safety limit")
        data = archive.read(info)
        if len(data) != info.file_size:
            raise ValueError("artifact database size mismatch")
        if not data.startswith(b"SQLite format 3\x00"):
            raise ValueError("artifact does not contain a valid SQLite database header")
        temp = destination.with_suffix(destination.suffix + ".restore-tmp")
        temp.write_bytes(data)
        try:
            connection = sqlite3.connect("file:" + str(temp) + "?mode=ro", uri=True)
            try:
                check = connection.execute("PRAGMA quick_check").fetchone()
                if not check or check[0] != "ok":
                    raise ValueError("restored SQLite database failed quick_check")
            finally:
                connection.close()
        except (sqlite3.DatabaseError, ValueError) as exc:
            temp.unlink(missing_ok=True)
            if isinstance(exc, ValueError):
                raise
            raise ValueError("artifact SQLite database is corrupt") from exc
        temp.replace(destination)
        return True


def restore_latest(repository, token, destination, current_run_id=None):
    api = f"https://api.github.com/repos/{repository}/actions/artifacts?per_page=100"
    payload = github_json(api, token)
    artifacts = payload.get("artifacts", [])
    if current_run_id is not None:
        artifacts = [a for a in artifacts
                     if str((a.get("workflow_run") or {}).get("id")) != str(current_run_id)]
    eligible = [
        item for item in artifacts
        if item.get("name", "").startswith(ARTIFACT_PREFIX)
        and not item.get("expired", False)
        and item.get("archive_download_url")
    ]
    eligible.sort(key=lambda item: item.get("created_at", ""), reverse=True)
    for artifact in eligible:
        request = urllib.request.Request(
            artifact["archive_download_url"],
            headers={"Accept": "application/vnd.github+json"})
        # GitHub redirects to signed blob storage, which rejects a forwarded token.
        request.add_unredirected_header("Authorization", f"Bearer {token}")
        with urllib.request.urlopen(request, timeout=60) as response:
            archive_bytes = response.read(MAX_ARCHIVE_BYTES + 1)
        try:
            restored = extract_database(archive_bytes, destination)
        except (ValueError, zipfile.BadZipFile):
            # A damaged or incompatible recent artifact must not block an older valid database.
            continue
        if restored:
            return {
                "restored": True,
                "artifact_id": artifact.get("id"),
                "artifact_name": artifact.get("name"),
                "created_at": artifact.get("created_at"),
                "reason": None,
            }
    return {"restored": False, "reason": "no_previous_artifact_contains_database"}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", default="live-observation/observations.sqlite3")
    args = parser.parse_args()
    token = os.getenv("GITHUB_TOKEN")
    repository = os.getenv("GITHUB_REPOSITORY")
    run_id = os.getenv("GITHUB_RUN_ID")
    if not token or not repository:
        print(json.dumps({"restored": False, "reason": "missing_github_context"}))
        return 2
    try:
        result = restore_latest(repository, token, args.out, run_id)
    except (urllib.error.URLError, TimeoutError, ValueError, zipfile.BadZipFile) as exc:
        print(json.dumps({"restored": False, "reason": "restore_error",
                          "error": str(exc)}))
        return 1
    print(json.dumps(result))
    if os.getenv("GITHUB_ACTIONS") == "true":
        print("::notice title=Continuidade do banco::" + json.dumps(result))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
