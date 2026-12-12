"""Restore only byte-verified assets from the public v82 gallery."""
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from pathlib import Path, PurePosixPath
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parent
ORIGIN = "https://ashwood-neither-side.hire-tkashwood.chatgpt.site/"

def restore(line):
    digest, name = line.split("  ", 1)
    path = PurePosixPath(name)
    if path.is_absolute() or ".." in path.parts or path.parts[:2] not in (
        ("public", "art"), ("public", "viewing-footage")
    ):
        raise ValueError(f"Invalid manifest path: {path}")
    target = ROOT / "source" / path
    if target.is_file() and sha256(target.read_bytes()).hexdigest() == digest:
        return
    with urlopen(ORIGIN + path.relative_to("public").as_posix(), timeout=30) as response:
        body = response.read(10 * 1024 * 1024 + 1)
    if sha256(body).hexdigest() != digest:
        raise ValueError(f"{path} does not match v82; recover it from the owner’s v82 Sites archive.")
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(body)

if __name__ == "__main__":
    lines = (ROOT / "media.sha256").read_text().splitlines()
    with ThreadPoolExecutor(max_workers=8) as pool:
        list(pool.map(restore, lines))
    print(f"Verified {len(lines)} v82 media files.")
