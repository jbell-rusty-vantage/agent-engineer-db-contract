"""Exercise developer diagnostics without Docker, installed dependencies or database sessions."""

import io
import json
import tarfile
import tempfile
import unittest
from argparse import Namespace
from pathlib import Path
from unittest.mock import patch

import consumers
import dev_cli
import planes


class OfflineTests(unittest.TestCase):
    def test_disposable_prefix_proves_nothing(self):
        with patch("dev_cli.shutil.which", return_value="docker"), patch("dev_cli.subprocess.run") as ps:
            ps.return_value = Namespace(returncode=0, stdout="supabase_db_disposable-demo\tUp\t5432\n")
            stack = dev_cli.supabase_stacks()["supabase_stacks"]["disposable-demo"]
            self.assertEqual(stack["posture"], "unknown")

    def test_unobserved_is_distinct_from_drift(self):
        release = {"version": "1", "migration_versions": ["1"], "components": {"mc": {"version": "2"}}}
        seen = {"stamp": {"contract_version": "1"}, "migration_versions": ["1"], "components": {"mc": None}}
        result = planes.compare_release(release, seen)
        self.assertEqual(result["verdict"], "at-accepted")
        self.assertEqual(result["unobserved_components"], ["mc"])
        seen["components"]["mc"] = "1"
        self.assertEqual(planes.compare_release(release, seen)["verdict"], "drift")

    def test_bad_selection_stops_before_first_session(self):
        reg = planes.Registry(Path("test"), {"plane": {
            "ok": {"kind": "postgres"}, "bucket": {"kind": "storage"},
            "old": {"kind": "postgres", "posture": "retired"},
        }})
        with patch("planes.open_session") as connect:
            for name in ("typo", "bucket", "old"):
                with self.assertRaises(planes.Usage):
                    planes.release_status(reg, Namespace(plane=["ok", name]))
            connect.assert_not_called()

    def test_metadata_drift_and_missing_inputs(self):
        release = {"version": "0.1.0"}
        file = "vendor/aiengineer-database-contract-0.1.0.tgz"
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            files = {"package.json": {"name": consumers.NAME, **release}, "contract.version.json": release}
            for repo, packages in consumers.IMPORTERS.items():
                path = root / repo / file
                path.parent.mkdir(parents=True)
                with tarfile.open(path, "w:gz") as archive:
                    for name, data in files.items():
                        member = tarfile.TarInfo("package/" + name)
                        content = json.dumps(data).encode()
                        member.size = len(content)
                        archive.addfile(member, io.BytesIO(content))
                for pkg in packages:
                    folder = root / repo / pkg
                    installed = folder / "node_modules" / consumers.NAME
                    installed.mkdir(parents=True)
                    spec = {consumers.NAME: "file:../../" + file}
                    (folder / "package.json").write_text(json.dumps({"dependencies": spec}))
                    for name, data in files.items():
                        (installed / name).write_text(json.dumps(data))
            # Gzip timestamps can differ between fixture archives.
            first, second = consumers.IMPORTERS
            (root / second / file).write_bytes((root / first / file).read_bytes())
            self.assertEqual(consumers.inspect(root, release)["problems"], [])
            (installed / "contract.version.json").write_text('{"version":"0.0.1"}')
            (root / first / file).write_bytes(b"bad archive")
            (folder / "package.json").unlink()
            report = consumers.inspect(root, release)
            self.assertEqual(len(report["problems"]), 3)
            self.assertEqual(len(report["imports"]), 4)


if __name__ == "__main__":
    unittest.main()
