"""Prepare local dependencies for the Forma source tree on Windows or Linux x64."""
from pathlib import Path
import argparse
import hashlib
import json
import platform
import shutil
import subprocess
import sys
import tarfile
import tempfile
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parent
WORK = ROOT / 'work'
REV = '29ef3b4d429ff6211194d36fe369158e784d0e1c'
if sys.platform == 'linux':
    ESBUILD = ('@esbuild/linux-x64', '9ed00ab5330c94386f3273eda99a1fb0e8f37cfd6cb5270e4ad2fe3527da3546')
    COMPILER = 'esbuild/bin/esbuild'
else:
    ESBUILD = ('@esbuild/win32-x64', '5c5d62da7572b57ddc1fa3caedc36c1218b5d8d02ce9c7ee70e3339fce4453c4')
    COMPILER = 'esbuild/esbuild.exe'
PACKAGES = (
    ('three', 'three', '0.181.2', '492c32ad1815b8ff261d398e0641e97df1f85fbc78cbc0a2d77bcf45de6e5cb0'),
    ('tabler', '@tabler/icons', '3.35.0', 'a6d2352902a746c2d78ce6f81dbb2f1688a812da0c95aad7df61f1fd639af162'),
    ('esbuild', ESBUILD[0], '0.28.1', ESBUILD[1]),
    ('node_modules/fflate', 'fflate', '0.8.4', 'fb742a2bbbd6a68afe814a60ae109e18433e2fee4a6a4980f3dec0141306c952'),
)

def install(dirname, package, version, expected):
    target = WORK / dirname
    if not target.exists():
        url = f"https://registry.npmjs.org/{package}/-/{package.split('/')[-1]}-{version}.tgz"
        target.parent.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory(dir=target.parent) as tmp:
            archive = Path(tmp) / 'package.tgz'
            print('Downloading', package, version, flush=True)
            with urlopen(url, timeout=90) as src, archive.open('wb') as dst:
                shutil.copyfileobj(src, dst)
            if hashlib.sha256(archive.read_bytes()).hexdigest() != expected:
                raise ValueError(f'Package checksum mismatch: {package}')
            with tarfile.open(archive) as tgz:
                tgz.extractall(tmp, filter='data')
            (Path(tmp) / 'package').rename(target)
    meta = json.loads((target / 'package.json').read_text('utf8'))
    if (meta['name'],meta['version']) != (package,version):
        raise ValueError(f'Unexpected dependency at {target}. Expected {package} {version}')

def prepare():
    if (sys.platform not in ('win32', 'linux') or platform.machine().lower() not in ('amd64', 'x86_64')
            or sys.version_info < (3,12)):
        raise SystemExit('Use Python 3.12+ on Windows or Linux x64 or open demo/forma.html directly.')
    up = WORK / 'upstream'
    if not up.exists():
        with tempfile.TemporaryDirectory(dir=WORK) as tmp:
            checkout = Path(tmp) / 'repo'
            subprocess.run(['git','init','-q',str(checkout)],check=True)
            subprocess.run(['git','-C',str(checkout),'fetch','--depth=1',
                           'https://github.com/azakhary/humanoit.git',REV], check=True)
            subprocess.run(['git','-C',str(checkout),'checkout','--detach',REV],check=True)
            checkout.rename(up)
    if (up / '.git').exists():
        seen = subprocess.check_output(['git','-C',str(up),'rev-parse','HEAD'],text=True).strip()
        if seen != REV:
            raise ValueError(f'Use Humanoit revision {REV} in {up}')
    patch = WORK / 'patches' / 'forma-toe-plates.js'
    target = up / 'src' / 'extremities' / patch.name
    if target.exists():
        if target.read_text('utf-8-sig').strip() != patch.read_text('utf-8-sig').strip():
            raise ValueError(f'Existing local edits in {target}. Merge the patch manually.')
    else:
        shutil.copyfile(patch, target)
    for entry in PACKAGES:
        install(*entry)
    (ROOT / 'outputs').mkdir(exist_ok=True)

def example():
    # Run the original scripts in a scratch tree to keep tracked JS and toe settings clean.
    with tempfile.TemporaryDirectory(dir=ROOT) as tmp:
        scratch = Path(tmp) / 'work'
        scratch.mkdir()
        (scratch.parent / 'outputs').mkdir()
        for name in ['app.js','labels.js','nail-finish.js','toe-rig.js','model.py','events.js','index.in','build.py']:
            shutil.copyfile(WORK / name,scratch / name)
        for src in ['three/build','upstream/src','tabler/icons/outline']:
            shutil.copytree(WORK / src,scratch / src)
        # Preserve the Linux compiler's executable bit in the scratch tree.
        for src in ['upstream/LICENSE','three/LICENSE','tabler/LICENSE',COMPILER]:
            (scratch/src).parent.mkdir(parents=True,exist_ok=True)
            shutil.copy(WORK/src,scratch/src)
        for script in ['model.py','build.py']:
            subprocess.run([sys.executable,'-X','utf8',script],cwd=scratch,check=True)
        dst = ROOT / 'outputs/forma.html'
        shutil.copyfile(scratch.parent/'outputs/forma.html',dst)
        print(dst)

if __name__ == '__main__':
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--build',action='store_true',help='Also rebuild the procedural example')
    args=ap.parse_args()
    prepare()
    if args.build:
        example()
