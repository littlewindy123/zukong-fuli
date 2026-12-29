"""Build Forma Bijou from the pinned dependencies and a private, local asset pack."""

import argparse
import base64
import json
import os
from pathlib import Path
import re
import subprocess
import sys

ROOT = Path(__file__).resolve().parent
LIB = Path(os.environ.get("BIJOU_VENDOR") or ROOT.parent / "work").resolve()
ASSETS = Path(os.environ.get("BIJOU_ASSETS") or ROOT / ".cache").resolve()
OUT = ROOT.parent / "outputs" / "bijou" / "index.html"
FILES = {"MESH": "model.gz", "GRAIN": "grain.webp", "WALNUT": "walnut.webp", "META": "model.json"}


def read(path):
    return path.read_text(encoding="utf-8-sig")


def icon(match):
    source = read(LIB / "tabler/icons/outline" / (match[1] + ".svg"))
    svg = re.sub(r"\s+", " ", source)
    return svg.replace("<svg ", '<svg aria-hidden="true" ').replace('stroke-width="2"', 'stroke-width="1.72"')


def bundle():
    compiler = LIB / ("esbuild/bin/esbuild" if sys.platform == "linux" else "esbuild/esbuild.exe")
    if not compiler.is_file():
        raise SystemExit("Run python prepare.py from the repository root first.")
    options = [
        str(compiler), str(ROOT / "src/main.js"), "--bundle", "--legal-comments=inline",
        "--target=es2021", "--minify", "--alias:three=" + str(LIB / "three/build/three.module.js"),
        "--alias:fflate=" + str(LIB / "node_modules/fflate/esm/browser.js"),
        "--alias:@forma/rounded-box=" + str(LIB / "three/examples/jsm/geometries/RoundedBoxGeometry.js"),
    ]
    code = subprocess.check_output(options, cwd=ROOT).decode("utf-8")
    for name in FILES:
        if code.count("@@" + name + "@@") != 1:
            raise ValueError("Unexpected number of asset slots: " + name)
    page = read(ROOT / "src/index.in").replace("@CSS@", read(ROOT / "src/style.css"))
    page = re.sub(r"@i:([\w-]+)@", icon, page)
    if page.count("@JS@") != 1 or "@i:" in page:
        raise ValueError("Incomplete HTML template")
    return code, page


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Bundle source without reading any model files")
    args = parser.parse_args()
    code, page = bundle()
    if args.check:
        print("Bundle, asset slots, UI template and icons OK.")
        return
    missing = [name for name in FILES.values() if not (ASSETS / name).is_file()]
    if missing:
        raise SystemExit("Missing private assets: " + ", ".join(missing) +
                         ". See bijou/README.md or open the public demo/forma.html.")
    for name, filename in FILES.items():
        token, asset = "@@" + name + "@@", ASSETS / filename
        if name == "META":
            code = re.sub(r"""['"\x60]@@META@@['"\x60]""", lambda _: json.dumps(read(asset)), code)
        else:
            code = code.replace(token, base64.b64encode(asset.read_bytes()).decode("ascii"))
    page = page.replace("@JS@", code.replace("</script", r"<\/script"))
    notices = ["upstream/LICENSE", "three/LICENSE", "tabler/LICENSE", "node_modules/fflate/LICENSE",
               "upstream/public/licenses/Unreal-Engine.txt"]
    terms = "\n".join(read(LIB / item) for item in notices)
    page += "\n<!-- Local build. Humanoit, Epic, Three.js, Tabler, fflate.\n" + terms.replace("-->", "-- >") + "\n-->"
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(page, encoding="utf-8")
    print(OUT)


if __name__ == "__main__":
    main()
