<p align="center">
<a href="https://raw.githubusercontent.com/littlewindy123/zukong-fuli/main/promo/bailu-v6.mp4">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="promo/forma-motion.jpg">
    <img src="promo/forma-motion.webp" width="100%" alt="Forma, Bailu V6. The rendered surface and the joint rig perform the same heel lift and toe curl. Open the 15.2-second film.">
  </picture>
</a>
</p>

<p align="center">
  <a href="https://raw.githubusercontent.com/littlewindy123/zukong-fuli/main/promo/bailu-v6.mp4"><strong>Film</strong></a> ·
  <a href="https://github.com/littlewindy123/zukong-fuli/archive/refs/heads/main.zip"><strong>Replay ZIP</strong></a> ·
  <a href="demo/forma.html">Studio HTML</a> ·
  <a href="README.md">中文</a>
</p>

# Forma · Foot modeling and animation

Watch the surface and rig move in sync in the **Bailu V6 replay**. To change toe lengths, try different materials or inspect the sole from any angle, open the **3D studio** and edit one of three procedural presets.

## Start here

- **Watch the [film](promo/bailu-v6.mp4).** 15.2 seconds at 60 fps, silent with English captions. [Full-size cover](promo/bailu-v6-cover.jpg)
- **Compare both views.** Extract the [project ZIP](https://github.com/littlewindy123/zukong-fuli/archive/refs/heads/main.zip) and open `demo/index.html`. Choose **Overlay** and drag the divider, step through frames or slow playback to quarter speed.
- **Edit a model.** Save [forma.html](demo/forma.html) using **Download raw file**. Open it in a WebGL 2 browser and select **EN**. The single file runs offline.

The film uses the Bailu model in **Bijou**. This repository includes the shaping and animation code. The source body mesh, skin textures and reference footage stay private.

## Inspect a curl

In the studio, choose **Foot → Curl study** to load the view below at **3.20 s**. Try **Toes → Second toe length**, shorten it a little, then choose **Sole** and scrub back to **1.15 s**. Watch the pivots move with the mesh.

[![The public 3D studio with the forefoot in focus, joint guides enabled and Dusk lighting selected](demo/studio-en.jpg)](demo/README.md)

[Mesh generator](work/model.py) · [Toe rig](work/toe-rig.js) · [Offline tests](demo/smoke.cjs) · [Controls and build guide in Chinese](demo/README.md)

## What changed in V6

Why did the toes still look tense at rest? We inspected each toe in isolation, rotated it through front and side views, then played the same motion with all five together.

- **Rest and curl.** Each toe has its own resting axis and bend profile. Nail plates share a coordinate system with their beds. [Digit profiles](bijou/src/bailu-digits.js) · [Nail beds](bijou/src/bailu-beds.js)
- **Contact.** The middle toes flatten slightly where they touch, then recover as they spread. The sock follows the moving pads and bridges the gaps. [Pad deformation](bijou/src/bailu-contact.js) · [Fabric](bijou/src/silk.js)
- **Replay.** New takes preserve the curl weight through transitions. A regression test compares the positions of all ten nails before and after recording. Older takes still load. [Recorder](bijou/src/take.js) · [Replay test](bijou/tests/take-check.cjs)

Bijou supports 14 shapes, 16 built-in motions, 10 hosiery options and seven anklets. The film uses a custom motion, a blue diamond pattern and a silver moon anklet. The bones illustrate the animation rig.

## Build and test

The checked-in demos need no build tools. To rebuild the procedural studio, use Windows or Linux on x86-64, Git and Python 3.12 or newer.

```powershell
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
.venv\Scripts\python.exe prepare.py --build
.venv\Scripts\python.exe bijou/build.py --check
```

On Linux, create the environment with `python3 -m venv .venv` and substitute `.venv/bin/python` for `.venv\Scripts\python.exe` in the remaining commands.

The build writes `outputs/forma.html`. The last command checks the Bijou bundle, template, icons and asset slots without loading a private model.

For the public tests, use Node.js 20+ and Chrome. Set `CHROME` to the browser executable if needed.

```sh
npm install --no-save --no-package-lock --ignore-scripts playwright-core@1.66.1 three@0.181.2 three-mesh-bvh@0.9.5
node demo/smoke.cjs
node demo/replay-check.cjs
node demo/mesh-check.cjs demo/forma.html --stress --mixed
```

The last command samples 240 poses and checks non-adjacent skin triangles in the forefoot. A separate pass measures changes in nail edge lengths relative to each shape at rest. Add `--corners` to sample another 640 poses across the 32 ways of combining the five toe-length limits. CI runs all 880 poses on the checked-in file. [Build verification](demo/build-check.py) compares the application and mesh generator with the checked-in studio. [Bijou checks](bijou/README.md) use the separate local assets.

## Feedback

If a pose looks off, [open an issue](https://github.com/littlewindy123/zukong-fuli/issues/new?template=motion.yml) with the **timestamp, camera angle and toe**. A screenshot of the rendered model helps.

[Public checks](https://github.com/littlewindy123/zukong-fuli/actions/workflows/demo.yml) · [Film archive](promo/README.md) · [Dependencies and asset notes](docs/research.md#依赖与素材范围)
