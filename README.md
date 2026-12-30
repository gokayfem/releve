# Relevé

**One ballet turn, ten materials.** Relevé renders a hand-keyed dance in WebGL 2 and changes the surface every two seconds. The film puts the original performance beside the shader rendering so you can compare the movement.

[Watch in 1080p](https://github.com/gokayfem/releve/releases/download/v1.0.0/Releve-Release-1080p.mp4) · [4K master](https://github.com/gokayfem/releve/releases/download/v1.0.0/Releve-Release-4K.mp4) · [Offline player](https://github.com/gokayfem/releve/releases/download/v1.0.0/Releve.html) · [2K material pack](https://github.com/gokayfem/releve/releases/download/v1.0.0/Releve-Materials.zip)

[![A filmed ballerina at left and a rotating figure in ten materials at right](example/releve.gif)](https://github.com/gokayfem/releve/releases/tag/v1.0.0)

## Try it

Download **[Releve.html](https://github.com/gokayfem/releve/releases/download/v1.0.0/Releve.html)** and open it in a browser with WebGL 2 and floating-point color attachments. Drag to orbit. Pause and scrub to a gesture, then switch the surface while the pose stays fixed. Select **All materials** to resume the sequence. The player embeds the animated figure and 60 preview maps. It runs offline.

## Run from source

With Node.js 22 or later and npm installed, run the following commands.

```sh
git clone https://github.com/gokayfem/releve.git
cd releve
npm ci
npm test
npm run player
```

Open `output/Releve.html`. The tests cover all 60 map files, the 23-joint skin weights, the motion bake, all nine material transitions and the browser bundles. To test the controls in a local Chrome installation, run `node tests/browser.cjs` after building the player.

## Rebuild the film

The comparison requires Bash, curl, Chrome, FFmpeg with libx264 and ffprobe. The commands below use a shell on macOS or Linux. For a quick check, `npm run preview` renders ten 720p stills into `output/proof/` with the included 256-pixel maps.

For both video exports, use Python 3.12 and allow about 4 GB of working space.

```sh
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install -r requirements.txt
npm run film
```

- The preview and film commands fetch [Gustavo Fring’s original clip](https://www.pexels.com/video/graceful-ballerina-dancing-5897369/) separately. If the CDN is unavailable, save the 1920 × 1080 version at `reference/5897369.mp4`.
- The film command downloads the [ten full-size material sets](https://github.com/gokayfem/releve/releases/download/v1.0.0/Releve-Materials.zip) once and verifies the archive against its SHA-256 digest. If you have already extracted the [Caldera library](https://github.com/gokayfem/caldera), use `MATERIALS=/path/to/materials npm run film` to reuse it.
- Set `CLEAN=1` to omit captions. The default typography uses Baskerville when installed and falls back to a system serif. Output can vary slightly with the GPU and fonts.

The pipeline writes `output/Releve-Release-1080p.mp4` and `output/Releve-Release-4K.mp4`. Both are 20 seconds, 16:9, 60 fps, with stereo sound. The left panel holds each cropped source frame for four output frames to play a ten-second passage at half speed. The 4K file enlarges that 1080p crop. The right panel renders at 1920 × 2160.

## How the movement becomes material

1. **Pose the figure.** [Dance curves](src/kestrel/rig/solve.mjs) follow the filmed turn from 8.5 to 18.5 seconds. They were keyed by hand from a single camera. Depth, foot placement and hidden joints are estimates. The mesh has a generic face.
2. **Bake the motion.** The [adapted Kestrel rig](src/kestrel) samples 1,201 poses at 120 Hz. The [adapter](src/adapter.js) stores world matrices in a floating-point texture. The [body](src/figure.vert) and [procedural costume](src/costume.vert) read the same pose.
3. **Keep the pattern in place.** The [material shader](src/caldera.glsl) samples the surface in the undeformed coordinates of the mesh. It transforms the normal detail into the current pose. Veins and woven patterns stay attached as the dancer turns.
4. **Change the surface.** The [timeline](src/timeline.mjs) blends the lighting results for adjacent materials over 0.36 seconds. For reeded glass, a second depth and normal pass estimates thickness and refraction.
5. **Compose the shot.** The [final pass](src/finish.frag) pairs the dancer with the source, applies tone mapping to the render and adds labels. A [synthesized waltz](tools/score.py) places one measure under each material.

## Change the sequence

Reorder the ten entries in [the palette](src/palette.json), keeping each ID with its folder. Rebuild the player to see the result. To replace a surface, use a folder named like `07-brass` and supply **BaseColor**, **Normal**, **Height**, **Roughness**, **Metallic** and **AO** as PNGs. Base color is sRGB. The remaining channels are data, with OpenGL +Y tangent normals. Run `bash tools/previews.sh` to regenerate the small maps from the full-resolution folders.

| Time | Surface | Time | Surface |
| --- | --- | --- | --- |
| 0:00 | Satin brass | 0:10 | Verdigris |
| 0:02 | Lagoon zellige | 0:12 | Planished copper |
| 0:04 | Oiled walnut | 0:14 | Basket willow |
| 0:06 | Ivory terry | 0:16 | Waterline basalt |
| 0:08 | Rosso breccia | 0:18 | Reeded glass |

## Credits and license

Built with [Nightglass Kestrel](https://github.com/kevintngo/nightglass-kestrel), [Shader Skills](https://github.com/gokayfem/shader-skills), [Caldera](https://github.com/gokayfem/caldera), Three.js and MakeHuman data.

[MIT](LICENSE) covers the original project code. The source footage in the film and preview GIF remains subject to the [Pexels license](https://www.pexels.com/license/). See [credits and third-party notices](CREDITS.md).

## Citation

If you use this repository in your work, please cite it using the BibTeX below or the [citation metadata](CITATION.cff). Please also cite any third-party work you use.

Repository maintained by [Gökay Aydoğan](https://www.researchgate.net/profile/Goekay-Aydogan-2) at [fal.ai](https://fal.ai) ([ORCID](https://orcid.org/0000-0002-2343-9433) · [gokay@fal.ai](mailto:gokay@fal.ai)).

<details>
<summary>📚 <i>BibTeX</i></summary>

```bibtex
@misc{aydogan2026releve,
  author       = {Gökay Aydoğan},
  title        = {{Relevé}},
  year         = {2026},
  howpublished = {\url{https://github.com/gokayfem/releve}},
  note         = {GitHub repository, fal.ai},
  url          = {https://github.com/gokayfem/releve}
}
```

</details>
