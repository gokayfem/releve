# Credits and licenses

The original code, dance keys, shader adaptations and synthesized score in this project use the [MIT license](LICENSE). The following components retain their own notices and terms.

- [Kevin Ngo’s Nightglass Kestrel](https://github.com/kevintngo/nightglass-kestrel/tree/ef3206a4ddedcd1707c52556d246a53dffc05e6f) supplies the animation framework in `src/kestrel`. This adaptation uses ballet pose curves, wrist cues, a 23-joint human bind skeleton and a shader costume. [MIT notice](src/kestrel/LICENSE).
- [Shader Skills](https://github.com/gokayfem/shader-skills/tree/6b5b79a60355a65126fede68501b22306bfc43be) by gokayfem supplies the GLSL library in `src/lib`. [MIT notice](src/lib/LICENSE).
- [Caldera](https://github.com/gokayfem/caldera/tree/fdb4531883a0b3e6bc83e0d16bfedba756676626) by gokayfem supplies ten sets of surface maps. Each is an artistic reconstruction of a detail in a generated bathhouse image. The archive contains the 2048-pixel maps and the original material passes. The player includes reduced maps. [MIT notice](assets/CALDERA-LICENSE).
- [Three.js](https://github.com/mrdoob/three.js) hosts the renderer. [MIT notice](src/lib/Three-LICENSE.txt).
- The geometry in `src/model.bin` and joint positions in `src/bind.json` derive from [MakeHuman data](https://github.com/makehumancommunity/makehuman/tree/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data). The base mesh, target, default rig and skin weights are marked [CC0](https://creativecommons.org/publicdomain/zero/1.0/) by the contributors, including Data Collection AB, Joel Palmius and Jonas Hauquier, with earlier work by Manuel Bastioni. See [the bind converter](tools/bind.py).
- The film and README animation include a cropped, slowed excerpt of [Graceful Ballerina Dancing](https://www.pexels.com/video/graceful-ballerina-dancing-5897369/), filmed by Gustavo Fring. The [Pexels license](https://www.pexels.com/license/) applies to that footage. It is outside the project's MIT grant. The offline player contains only the animated model. The film build fetches the original separately.

The pose keys are a hand-authored interpretation of the filmed turn. Rotation in depth, hidden joints and foot placement are estimates. The model has a generic face.
