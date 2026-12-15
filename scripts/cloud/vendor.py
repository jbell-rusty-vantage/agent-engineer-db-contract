"""Read a pinned tarball without extracting files. Compare every installed member."""
import json
import sys
import tarfile
from pathlib import Path


def main(archive: str, authority: str, *installs: str) -> None:
    root = Path(authority)
    release = json.loads((root / "contract.version.json").read_bytes())
    seen = set()
    with tarfile.open(archive, "r:gz") as package:
        for member in package:
            if member.isdir():
                continue
            path = member.name.removeprefix("package/")
            if not member.isfile() or member.name != f"package/{path}" or ".." in Path(path).parts or Path(path).is_absolute() or path in seen:
                raise ValueError("archive member")
            seen.add(path)
            data = package.extractfile(member).read()
            if path == "package.json":
                metadata = json.loads(data)
                if metadata["name"] != "@aiengineer/database-contract" or metadata["version"] != release["version"]:
                    raise ValueError("package identity")
            # Package scripts and README can evolve independently of the immutable release.
            elif path != "README.md" and (root / path).read_bytes().replace(b"\r\n", b"\n") != data:
                raise ValueError("source bytes")
            for install in installs:
                if (Path(install) / path).read_bytes() != data:
                    raise ValueError("installed bytes")
    required = {"package.json", "contract.version.json", f"releases/{release['version']}.json",
                "src/index.ts", "workspace/manifest.json"}
    if not seen.issuperset(required):
        raise ValueError("archive incomplete")
    print(len(seen))


if __name__ == "__main__":
    main(*sys.argv[1:])
