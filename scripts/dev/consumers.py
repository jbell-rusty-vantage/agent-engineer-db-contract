"""Offline triage of the four direct contract imports in the BellLabs checkout."""

import hashlib
import json
import re
import sys
import tarfile
import zlib
from pathlib import Path

NAME = "@aiengineer/database-contract"
IMPORTERS = {
    "platform/agent-knowledge-services": (
        "packages/knowledge-db", "packages/persistence", "apps/verification-executor",
    ),
    "aiengineer/ai-engineer-services": ("packages/application",),
}


def metadata(read, release):
    package = json.loads(read("package.json"))
    record = json.loads(read("contract.version.json"))
    if not isinstance(package, dict) or not isinstance(record, dict):
        raise ValueError("invalid metadata")
    return {
        "package_version": package.get("version"),
        "record_version": record.get("version"),
        "matches": (
            package.get("name") == NAME
            and package.get("version") == release["version"]
            and record == release
        ),
    }


def archive_metadata(path, release):
    # Read only regular metadata members. Never unpack or execute a vendor package.
    with path.open("rb") as stream:
        digest = hashlib.file_digest(stream, "sha256").hexdigest()
        stream.seek(0)
        with tarfile.open(fileobj=stream, mode="r|gz") as archive:
            files = {}
            for entry in archive:
                if entry.name not in ("package/package.json", "package/contract.version.json"):
                    continue
                if not entry.isfile() or entry.size > 1024 * 1024 or entry.name in files:
                    raise ValueError("invalid archive metadata")
                files[entry.name] = archive.extractfile(entry).read()
    return {"sha256": digest, **metadata(lambda name: files["package/" + name], release)}


def inspect(root, release):
    version = release["version"]
    if not isinstance(version, str) or not re.fullmatch(r"[0-9]+\.[0-9]+\.[0-9]+", version):
        raise ValueError("invalid release")
    archive = f"vendor/aiengineer-database-contract-{version}.tgz"
    report = {"scope": "Local metadata only. Lock integrity, full package bytes, running services "
                       "and database compatibility require separate verification.",
              "expected": version, "archives": {}, "imports": {}, "problems": []}
    problems = report["problems"]
    for repo, packages in IMPORTERS.items():
        path = root / repo / archive
        try:
            info = archive_metadata(path, release)
            report["archives"][f"{repo}/{archive}"] = info
            if not info["matches"]:
                problems.append(f"{repo}: archive identity or release record differs")
        except (OSError, ValueError, KeyError, tarfile.TarError, EOFError, zlib.error):
            problems.append(f"{repo}/{archive}: missing or invalid archive metadata")
        for pkg in packages:
            key = f"{repo}/{pkg}"
            folder = root / key
            row = report["imports"][key] = {}
            try:
                spec = json.loads((folder / "package.json").read_bytes())["dependencies"][NAME]
                if spec != f"file:../../{archive}":
                    problems.append(f"{key}: unexpected dependency specification")
                else:
                    row["declared"] = spec
            except (OSError, ValueError, KeyError, TypeError):
                problems.append(f"{key}: missing or invalid dependency declaration")
            installed = folder / "node_modules" / NAME
            try:
                row["installed"] = metadata(lambda name: (installed / name).read_bytes(), release)
                if not row["installed"]["matches"]:
                    problems.append(f"{key}: installed identity or release record differs")
            except (OSError, ValueError):
                problems.append(f"{key}: missing or invalid installed metadata")
    if len({a["sha256"] for a in report["archives"].values()}) > 1:
        problems.append("vendor archive hashes differ")
    return report


if __name__ == "__main__":
    source = Path(__file__).resolve().parents[2]
    try:
        result = inspect(source.parents[1], json.loads((source / "contract.version.json").read_bytes()))
    except (OSError, ValueError, KeyError, TypeError):
        sys.exit("dev: missing or invalid contract.version.json, check the release source")
    print(json.dumps(result, indent=2))
    sys.exit(int(bool(result["problems"])))
