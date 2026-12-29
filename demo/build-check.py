"""Detect a stale checked-in studio after running python prepare.py --build."""

import base64
from pathlib import Path
import re
import struct

ROOT = Path(__file__).resolve().parents[1]
PAYLOAD = re.compile(r'atob\("([A-Za-z0-9+/]{1024,}={0,2})"\)')


def inspect(path):
    page = path.read_text(encoding="utf-8")
    matches = list(PAYLOAD.finditer(page))
    if len(matches) != 1:
        raise ValueError(f"{path.name}: expected a single embedded procedural mesh")
    match = matches[0]
    data = base64.b64decode(match[1], validate=True)
    vertices, skin, faces = struct.unpack_from("<III", data)
    if not (0 < skin < vertices <= 65536 and faces and 12 + 8 * vertices + 6 * faces == len(data)):
        raise ValueError(f"{path.name}: invalid mesh header or length")
    return page[:match.start(1)] + page[match.end(1):], data


def main():
    checked, published = inspect(ROOT / "demo/forma.html")
    rebuilt, generated = inspect(ROOT / "outputs/forma.html")
    if checked != rebuilt:
        raise SystemExit("Studio is stale. Rebuild, test outputs/forma.html and copy it to demo/forma.html.")
    if published == generated:
        print("Application and procedural mesh match.")
    else:
        print("Application and model source match. Test both native triangulations.")


if __name__ == "__main__":
    main()
