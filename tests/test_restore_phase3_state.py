import io
import tempfile
import unittest
import zipfile
import sqlite3
from pathlib import Path

from scripts.restore_phase3_state import (
    extract_database, newest_phase3_artifact, ARTIFACT_PREFIX,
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
