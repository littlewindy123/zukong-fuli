<p align="center">
<a href="https://raw.githubusercontent.com/littlewindy123/zukong-fuli/main/promo/bailu-v6.mp4">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="promo/forma-motion.jpg">
    <img src="promo/forma-motion.webp" width="100%" alt="Forma, Bailu V6. The rendered surface and the joint rig perform the same heel lift and toe curl. Download the 15.2-second film.">
  </picture>
</a>
</p>

<p align="center">
  <a href="https://raw.githubusercontent.com/littlewindy123/zukong-fuli/main/promo/bailu-v6.mp4"><strong>Bailu V6 film · MP4</strong></a> ·
  <a href="https://github.com/littlewindy123/zukong-fuli/archive/refs/heads/main.zip"><strong>Download project ZIP</strong></a> ·
  <a href="demo/forma.html">Single-file studio</a> ·
  <a href="README.md">中文</a>
</p>

# Forma · Foot Motion Studio

**Shape a 3D foot and watch the toes flex in your browser.** Change a toe’s length and Forma recalculates its pivot points from the new contours. Pause the animation, orbit the model and export a PNG from any angle.

## Bailu V6 · From surface to rig

The heels rise, the toes curl and the feet settle back down. In the first pass, a blue diamond pattern stretches over the forefoot and a silver moon anklet swings with the ankle. At **7.6 seconds**, the same motion plays again with the underlying rig in view.

[Download the film](https://raw.githubusercontent.com/littlewindy123/zukong-fuli/main/promo/bailu-v6.mp4) · [Full-size cover](promo/bailu-v6-cover.jpg) · [Film archive](promo/README.md)

1080 × 1350 · 60 fps · 15.2 seconds · English captions · Silent

**Compare the two passes.** Extract the [project ZIP](https://github.com/littlewindy123/zukong-fuli/archive/refs/heads/main.zip) and open `demo/index.html`. Watch both views side by side, or switch to **Overlay** and drag the divider across a single frame. Slow playback to quarter speed or step through frames with the arrow keys.

## Create in the 3D studio

Select **Open 3D studio** in the replay to load the curl study shown below. Edit three procedural presets — Egyptian, Greek and Roman — with separate controls for forefoot width, arch height and the length of each toe.

[![The Forma studio showing a toe curl under Dusk lighting, with joint guides and the Lunar nail design](demo/studio-en.jpg)](demo/README.md)

- **Motion and rigging.** The study opens at **3.20 s**. Shorten the second toe under **Toes**, switch to **Sole** and scrub back to **1.15 s**. Watch the joint guides move as the toes lift and curl.
- **Lighting and materials.** Inspect the silhouette in **Clay** mode, then preview **Solid**, **French** or **Lunar** nail designs under **Daylight** or **Dusk** lighting.
- **One file, offline.** Choose **Download raw file** on the [forma.html file page](demo/forma.html). Open the file in a WebGL 2 browser, select **EN**, then **Foot → Curl study** to load the same view.

[Studio guide in Chinese](demo/README.md) · [Mesh generator](work/model.py) · [Toe rig](work/toe-rig.js) · [Offline tests](demo/smoke.cjs)

## Inside Bailu V6

The film uses **Bijou**, a two-foot animation system with 14 foot shapes, 16 built-in motions, 10 hosiery options and seven anklets. This repository includes Bailu’s shaping and animation code and a rendered replay. The source body mesh, textures and reference footage stay private. The public studio uses its own procedural models.

| Detail | Implementation |
| --- | --- |
| Each toe has its own resting axis and bend profile. The nail follows the last joint. | [Digit profiles](bijou/src/bailu-digits.js) · [Nail beds](bijou/src/bailu-beds.js) |
| The middle toes flatten slightly where they touch and recover as they spread. The fabric follows the changing surface. | [Pad deformation](bijou/src/bailu-contact.js) · [Fabric](bijou/src/silk.js) |
| Recorded takes preserve the blend from a curl to rest. A replay test compares the positions of all ten nails. | [Recorder](bijou/src/take.js) · [Replay test](bijou/tests/take-check.cjs) |

## Build and test

<details>
<summary>Rebuild the studio and run the public checks</summary>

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

</details>

[Bijou implementation](bijou/README.md) · [Motion research](docs/research.md) · [Contributing](CONTRIBUTING.md#in-english) · [Public checks](https://github.com/littlewindy123/zukong-fuli/actions/workflows/demo.yml) · [Dependencies and asset notes](docs/research.md#依赖与素材范围)
