import io
import tempfile
import threading
import unittest
import zipfile
import sqlite3
from http.server import BaseHTTPRequestHandler, HTTPServer
from unittest.mock import patch
from pathlib import Path

from scripts.restore_phase3_state import (
    extract_database, newest_phase3_artifact, restore_latest, ARTIFACT_PREFIX,
)


class RestorePhase3StateTests(unittest.TestCase):
    def test_selects_newest_nonexpired_phase3_artifact(self):
        artifacts = [
            {"name": ARTIFACT_PREFIX + "1", "created_at": "2026-12-20T10:00:00Z",
             "expired": False, "archive_download_url": "https://example.test/1"},
            {"name": ARTIFACT_PREFIX + "2", "created_at": "2026-12-21T10:00:00Z",
             "expired": True, "archive_download_url": "https://example.test/2"},
            {"name": "github-pages", "created_at": "2026-12-22T10:00:00Z",
             "expired": False, "archive_download_url": "https://example.test/3"},
            {"name": ARTIFACT_PREFIX + "4", "created_at": "2026-12-22T10:00:00Z",
             "expired": False, "archive_download_url": "https://example.test/4"},
        ]
        self.assertEqual(newest_phase3_artifact(artifacts)["name"], ARTIFACT_PREFIX + "4")

    def test_extracts_only_named_sqlite_database(self):
        buffer = io.BytesIO()
        with tempfile.TemporaryDirectory() as directory:
            source = Path(directory) / "source.sqlite3"
            connection = sqlite3.connect(source)
            connection.execute("CREATE TABLE sample (value TEXT)")
            connection.commit()
            connection.close()
            with zipfile.ZipFile(buffer, "w") as archive:
                archive.write(source, "live-observation/observations.sqlite3")
                archive.writestr("live-observation/summary.json", b"{}")
            destination = Path(directory) / "observations.sqlite3"
            self.assertTrue(extract_database(buffer.getvalue(), destination))
            check = sqlite3.connect(destination).execute("PRAGMA quick_check").fetchone()[0]
            self.assertEqual(check, "ok")

    def test_corrupt_sqlite_artifact_is_rejected_without_replacing_destination(self):
        buffer = io.BytesIO()
        with zipfile.ZipFile(buffer, "w") as archive:
            archive.writestr("observations.sqlite3", b"not-a-database")
        with tempfile.TemporaryDirectory() as directory:
            destination = Path(directory) / "observations.sqlite3"
            destination.write_bytes(b"previous-valid-file")
            with self.assertRaises(ValueError):
                extract_database(buffer.getvalue(), destination)
            self.assertEqual(destination.read_bytes(), b"previous-valid-file")

    def test_restore_skips_corrupt_newest_artifact_and_uses_older_valid_one(self):
        corrupt = io.BytesIO()
        with zipfile.ZipFile(corrupt, "w") as archive:
            archive.writestr("observations.sqlite3", b"broken")
        valid = io.BytesIO()
        with tempfile.TemporaryDirectory() as directory:
            source = Path(directory) / "source.sqlite3"
            connection = sqlite3.connect(source)
            connection.execute("CREATE TABLE sample (value TEXT)")
            connection.commit()
            connection.close()
            with zipfile.ZipFile(valid, "w") as archive:
                archive.write(source, "observations.sqlite3")
            corrupt.seek(0)
            valid.seek(0)
            artifacts = [
                {"name": ARTIFACT_PREFIX + "new", "created_at": "2026-12-22T12:00:00Z", "expired": False, "archive_download_url": "https://example.test/new"},
                {"name": ARTIFACT_PREFIX + "old", "created_at": "2026-12-21T12:00:00Z", "expired": False, "archive_download_url": "https://example.test/old"},
            ]
            with patch("scripts.restore_phase3_state.github_json", return_value={"artifacts": artifacts}), patch("scripts.restore_phase3_state.urllib.request.urlopen", side_effect=[corrupt, valid]):
                destination = Path(directory) / "restored.sqlite3"
                result = restore_latest("owner/repo", "token", destination)
            self.assertTrue(result["restored"])
            self.assertEqual(result["artifact_name"], ARTIFACT_PREFIX + "old")
            self.assertEqual(sqlite3.connect(destination).execute("PRAGMA quick_check").fetchone()[0], "ok")

    def test_token_is_not_forwarded_when_download_redirects_to_storage(self):
        seen = {}
        with tempfile.TemporaryDirectory() as directory:
            source = Path(directory) / "source.sqlite3"
            connection = sqlite3.connect(source)
            connection.execute("CREATE TABLE sample (value TEXT)")
            connection.commit()
            connection.close()
            buffer = io.BytesIO()
            with zipfile.ZipFile(buffer, "w") as archive:
                archive.write(source, "observations.sqlite3")

            class Handler(BaseHTTPRequestHandler):
                def do_GET(self):
                    seen[self.path] = self.headers.get("Authorization")
                    if self.path == "/artifact":
                        self.send_response(302)
                        self.send_header("Location", "/storage")
                        self.end_headers()
                        return
                    refused = seen[self.path] is not None
                    self.send_response(401 if refused else 200)
                    self.end_headers()
                    if not refused:
                        self.wfile.write(buffer.getvalue())

                def log_message(self, *args):
                    pass

            server = HTTPServer(("127.0.0.1", 0), Handler)
            threading.Thread(target=server.serve_forever, daemon=True).start()
            try:
                artifacts = [{"name": ARTIFACT_PREFIX + "1", "created_at": "2026-12-22T12:00:00Z", "expired": False,
                              "archive_download_url": f"http://127.0.0.1:{server.server_port}/artifact"}]
                with patch("scripts.restore_phase3_state.github_json", return_value={"artifacts": artifacts}):
                    result = restore_latest("owner/repo", "token", Path(directory) / "restored.sqlite3")
            finally:
                server.shutdown()
                server.server_close()
        self.assertTrue(result["restored"])
        self.assertEqual(seen, {"/artifact": "Bearer token", "/storage": None})

    def test_missing_database_does_not_create_destination(self):
        buffer = io.BytesIO()
        with zipfile.ZipFile(buffer, "w") as archive:
            archive.writestr("summary.json", b"{}")
        with tempfile.TemporaryDirectory() as directory:
            destination = Path(directory) / "observations.sqlite3"
            self.assertFalse(extract_database(buffer.getvalue(), destination))
            self.assertFalse(destination.exists())


if __name__ == "__main__":
    unittest.main()
