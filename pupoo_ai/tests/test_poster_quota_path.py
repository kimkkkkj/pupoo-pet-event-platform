import sys
import unittest
from pathlib import Path
from unittest import mock

sys.path.append(str(Path(__file__).resolve().parents[2]))

from pupoo_ai.app.features.poster.service import poster_service  # noqa: E402


class PosterQuotaPathTest(unittest.TestCase):
    def test_uses_configured_volume_path(self):
        with mock.patch.object(poster_service.settings, "poster_quota_path", " /app/data/poster_quota.json "):
            self.assertEqual(poster_service._quota_path(), Path("/app/data/poster_quota.json"))

    def test_falls_back_to_code_folder(self):
        with mock.patch.object(poster_service.settings, "poster_quota_path", ""):
            path = poster_service._quota_path()
        self.assertEqual(path.name, "poster_quota.json")
        self.assertEqual(path.parent.name, "data")
        self.assertEqual(path.parent.parent.name, "pupoo_ai")


if __name__ == "__main__":
    unittest.main()
