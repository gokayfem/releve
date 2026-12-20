import { score } from './timeline.mjs'
import * as T from 'three'
import { makeTape, bodyGeometry, costumeGeometry } from './adapter.js'
import motion from './motion.glsl'
import figure from './figure.vert'
import costume from './costume.vert'
import material from './caldera.glsl'
import lighting from './lighting.glsl'
import screenVert from './screen.vert'
import back from './background.frag'
import final from './finish.frag'
import hash from './lib/hash.glsl'
import shading from './lib/shading.glsl'
import tone from './lib/tonemap.glsl'
import color from './lib/color.glsl'
import post from './lib/post.glsl'
import palette from './palette.json'
const V = (...a) => new T.Vector3(...a),
  u = (value) => ({ value })
const library =
  'precision highp float;\nprecision highp int;\nprecision highp sampler2D;\nconst float PI=3.14159265358979;const float TAU=2.0*PI;\n' +
  hash +
  '\n' +
  color +
  '\n' +
  shading
const utils = tone + '\n' + post + '\n'
const channels = {
  Color: 'BaseColor',
  Data: 'Roughness',
  Metal: 'Metallic',
  Occlusion: 'AO',
  Height: 'Height',
  Normal: 'Normal',
}
const cv = document.body.appendChild(document.createElement('canvas'))
const R = new T.WebGLRenderer({
  canvas: cv,
  antialias: false,
  preserveDrawingBuffer: true,
  powerPreference: 'high-performance',
})
const gl = R.getContext()
if (!gl.getExtension('EXT_color_buffer_float')) throw Error('HDR WebGL 2 is required')
R.autoClear = false
const scene = new T.Scene(),
  C = new T.PerspectiveCamera(27, 1, 0.1, 60)
const target = (w, h, hdr, samples = 0) =>
  new T.WebGLRenderTarget(w, h, {
    type: hdr ? T.HalfFloatType : T.UnsignedByteType,
    depthTexture: new T.DepthTexture(w, h, T.UnsignedIntType),
    samples,
  })
const shadow = target(2560, 2560, false),
  plate = target(2, 2, true, 4),
  depth = target(2, 2, true)
const lamp = new T.OrthographicCamera(-1.6, 1.6, 1.35, -1.35, 0.1, 25)
lamp.position.set(-4.6, 7.3, 4.6)
lamp.lookAt(0, 1, 0)
lamp.updateMatrixWorld()
const data = makeTape()
const U = {
  single: u(0),
  original: u(null),
  title: u(null),
  labels: u(1),
  tape: u(data.tape),
  inverseBind: u(data.bind),
  elapsed: u(0),
  shadowPass: u(0),
  shadowMap: u(null),
  lightVP: u(new T.Matrix4().multiplyMatrices(lamp.projectionMatrix, lamp.matrixWorldInverse)),
  lightDir: u(
    lamp.position
      .clone()
      .sub(V(0, 1, 0))
      .normalize(),
  ),
  invView: u(new T.Matrix4()),
  plate: u(plate.texture),
  depthImage: u(plate.depthTexture),
  pixels: u(new T.Vector2(2, 2)),
  farFace: u(null),
  aId: u(0),
  bId: u(0),
  weight: u(0),
  glassWt: u(0),
}
for (const pre of ['a', 'b']) for (const k in channels) U[pre + k] = u(null)
const mesh = (g, vs, fs, c = scene, opt = {}) => {
  const m = new T.RawShaderMaterial({
    glslVersion: T.GLSL3,
    uniforms: U,
    vertexShader: vs,
    fragmentShader: library + '\n' + fs,
    side: T.DoubleSide,
    ...opt,
  })
  const o = new T.Mesh(g, m)
  o.frustumCulled = false
  c.add(o)
  return o
}
const surface = lighting + material
for (const [g, v] of [
  [bodyGeometry(), figure],
  [costumeGeometry(true), costume],
  [costumeGeometry(false), costume],
])
  mesh(g, motion + v, surface)
const wall = mesh(new T.PlaneGeometry(2, 2), screenVert, lighting + back, scene, {
  depthWrite: false,
  depthTest: false,
})
wall.renderOrder = -90
const postScene = new T.Scene()
mesh(new T.PlaneGeometry(2, 2), screenVert, utils + final, postScene, {
  depthTest: false,
  depthWrite: false,
})
const matCache = new Map(),
  loader = new T.TextureLoader()
async function loadMaterial(idx) {
  if (matCache.has(idx)) return matCache.get(idx)
  const row = palette[idx],
    maps = {}
  await Promise.all(
    Object.entries(channels).map(async ([name, file]) => {
      const map = row.slug + '/' + file + '.png'
      const tex = await loader.loadAsync(window.previewMaps?.[map] ?? '/maps/' + map)
      tex.wrapS = tex.wrapT = T.RepeatWrapping
      tex.minFilter = T.LinearMipMapLinearFilter
      tex.magFilter = T.LinearFilter
      tex.anisotropy = 4
      tex.needsUpdate = true
      maps[name] = tex
    }),
  )
  matCache.set(idx, maps)
  return maps
}
export async function draw({
  time,
  idx,
  next = idx,
  blend = 0,
  angle = 0,
  tilt = 0.069,
  distance = 5.16,
  center = 1.077,
}) {
  if (!blend) next = idx
  for (const [key, entry] of matCache)
    if (key !== idx && key !== next) {
      Object.values(entry).forEach((t) => t.dispose())
      matCache.delete(key)
    }
  const m1 = await loadMaterial(idx),
    m2 = await loadMaterial(next)
  for (let k in channels) {
    U['a' + k].value = m1[k]
    U['b' + k].value = m2[k]
  }
  U.aId.value = palette[idx].id
  U.bId.value = palette[next].id
  U.elapsed.value = time
  U.weight.value = blend
  U.glassWt.value = (palette[idx].id === 9 ? 1 - blend : 0) + (palette[next].id === 9 ? blend : 0)
  C.position.setFromSphericalCoords(distance, Math.PI / 2 - tilt, angle).add(V(0, center, 0))
  C.lookAt(0, center, 0)
  C.updateMatrixWorld()
  U.invView.value.multiplyMatrices(C.matrixWorld, C.projectionMatrixInverse)
  U.shadowMap.value = null
  U.farFace.value = null
  U.shadowPass.value = 1
  wall.visible = false
  R.setRenderTarget(shadow)
  R.clear()
  R.render(scene, lamp)
  U.shadowMap.value = shadow.depthTexture
  if (U.glassWt.value > 0.0) {
    U.shadowPass.value = 2
    R.setRenderTarget(depth)
    R.clear()
    R.render(scene, C)
    U.farFace.value = depth.texture
  }
  U.shadowPass.value = 0
  wall.visible = true
  R.setRenderTarget(plate)
  R.clear()
  R.render(scene, C)
  R.setRenderTarget(null)
  R.clear()
  R.render(postScene, C)
  if (gl.isContextLost()) throw Error('Lost WebGL')
}
export function setup(w, h, labels, single = false) {
  U.single.value = single ? 1 : 0
  const panel = single ? w : w / 2
  U.labels.value = labels ? 1 : 0
  R.setSize(w, h, false)
  plate.setSize(panel, h)
  depth.setSize(panel, h)
  C.aspect = panel / h
  C.updateProjectionMatrix()
  U.pixels.value.set(panel, h)
}
function setType(idx) {
  if (idx === lastTitle) return
  lastTitle = idx
  const atlas = document.createElement('canvas')
  atlas.width = 3840
  atlas.height = 2160
  const ctx = atlas.getContext('2d')
  ctx.scale(2, 2)
  function label(x, name, small, color) {
    ctx.fillStyle = color
    ctx.font = '500 16px "Helvetica Neue", Arial, sans-serif'
    ctx.letterSpacing = '3.1px'
    ctx.fillText(small, x + 1, 963)
    ctx.font = 'italic 51px Baskerville, Georgia, serif'
    ctx.letterSpacing = '-.8px'
    ctx.fillText(name, x, 1024)
  }
  label(56, 'Relevé', 'ORIGINAL', '#202124')
  label(1016, palette[idx].name, ('0' + (idx + 1)).slice(-2) + '   /   10', '#f5eee2')
  if (U.title.value) U.title.value.dispose()
  U.title.value = new T.CanvasTexture(atlas)
}
let lastFrame = -1,
  lastTitle = -1
async function loadOriginal(i) {
  const key = Math.min(299, Math.floor(i * 0.25))
  if (key !== lastFrame) {
    const previous = U.original.value
    const tex = await loader.loadAsync('/original/' + String(key).padStart(4, '0') + '.png')
    U.original.value = tex
    if (previous) previous.dispose()
    lastFrame = key
  }
  setType(Math.min(9, Math.floor(i / 120)))
}
window.setup = setup
window.frame = async (i, type = 'jpg') => {
  await loadOriginal(typeof i === 'number' ? i : Math.round(i.time * 120))
  await draw(typeof i === 'number' ? score(i) : i)
  const file = await new Promise((r) =>
    cv.toBlob(r, type === 'png' ? 'image/png' : 'image/jpeg', 0.986),
  )
  const response = await fetch('/frame', { method: 'POST', body: file })
  if (!response.ok) throw Error('Frame write failed')
}
window.ready = true
