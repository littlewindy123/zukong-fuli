"""Bundle the public procedural studio in the scratch tree made by prepare.py."""

import base64
import hashlib
from pathlib import Path
import re
import subprocess
import sys


def read(path):
    return Path(path).read_text(encoding="utf-8")


def icons(source):
    def svg(match):
        return read("tabler/icons/outline/" + match[1] + ".svg").strip()

    return re.sub(r"@([-a-z0-9]+)@", svg, source)


def build():
    entry = icons(read("app.js") + "\n" + read("events.js"))
    Path("main.js").write_text(entry, encoding="utf-8")
    compiler = "esbuild/bin/esbuild" if sys.platform == "linux" else "esbuild/esbuild.exe"
    subprocess.run([compiler, "main.js", "--bundle", "--minify", "--outfile=bundle.js"], check=True)
    bundle = read("bundle.js")
    template = icons(read("index.in"))
    if bundle.count("MESH_DATA") != 1 or template.count("/*APP*/") != 1:
        raise ValueError("Expected one procedural mesh and one application entry point")
    mesh = base64.b64encode(Path("mesh.bin").read_bytes()).decode("ascii")
    page = template.replace("/*APP*/", bundle.replace("MESH_DATA", mesh))
    licenses = "\n".join(read(name + "/LICENSE") for name in ("upstream", "three", "tabler"))
    # Native simplifiers can generate different triangles from the same inputs.
    # Carry the normalized model source digest alongside the generated geometry.
    model = hashlib.sha256(read("model.py").encode("utf-8")).hexdigest()
    notes = f"model.py sha256 {model}\nHumanoit 29ef3b4 / Three.js / Tabler Icons\n{licenses}"
    Path("../outputs/forma.html").write_text(
        page + "\n<!--\n" + notes.replace("-->", "-- >") + "\n-->", encoding="utf-8", newline="\r\n"
    )


if __name__ == "__main__":
    build()
