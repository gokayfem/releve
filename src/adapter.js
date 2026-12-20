import * as T from 'three'
import { createPlayer } from './kestrel/kit.mjs'

import { dance } from './kestrel/rig/solve.mjs'
import geometry from './model.bin'

export function makeTape() {
  const player = createPlayer(new T.Group(), { rate: 120 }).cast(dance.id)
  const rig = player.actor.rig
  const clip = player.actor.clip()
  const M = 1201
  const a = new Float32Array(M * 16 * rig.list.length)
  const mixer = new T.AnimationMixer(rig.model)
  const action = mixer.clipAction(clip).setLoop(T.LoopOnce, 1)
  action.clampWhenFinished = true
  action.play()
  for (let i = 0; i < M; i++) {
    mixer.setTime(i / 120)
    rig.model.updateMatrixWorld(true)
    for (let k = 0; k < rig.list.length; k++) {
      let el = rig.list[k].matrixWorld.elements
      for (let j = 0; j < 4; j++) {
        let h = ((j + 3) % 4) * 4
        a.set(el.slice(h, h + 4), ((4 * k + j) * M + i) * 4)
      }
    }
  }
  const tape = new T.DataTexture(a, M, rig.list.length * 4, T.RGBAFormat, T.FloatType)
  tape.needsUpdate = true
  const bind = new T.DataTexture(
    new Float32Array(rig.skeleton.boneInverses.flatMap((m) => m.elements)),
    4,
    rig.list.length,
    T.RGBAFormat,
    T.FloatType,
  )
  bind.needsUpdate = true
  player.pause()
  return { tape, bind, clip, rig, player }
}
const attribute = (data, n) => new T.InstancedBufferAttribute(new Float32Array(data), n)
function grid(x, y) {
  const g = new T.InstancedBufferGeometry(),
    v = [],
    ix = []
  for (let i = 0; i <= x; i++)
    for (let j = 0; j <= y; j++) {
      v.push(i / x, j / y, 0)
      if (i === x || j === y) continue
      const a = i * (y + 1) + j,
        b = a + 1 + y
      ix.push(a, b, a + 1, a + 1, b, b + 1)
    }
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  g.setIndex(ix)
  return g
}
export function bodyGeometry() {
  const g = new T.InstancedBufferGeometry()
  const file = geometry.buffer.slice(geometry.byteOffset, geometry.byteOffset + geometry.byteLength)
  const [N, L] = new Uint32Array(file, 0, 2),
    data = new Float32Array(file, 8, 12 * N)
  for (const [k, index, size] of [
    ['position', 0, 3],
    ['skinWeight', 7, 4],
    ['skinIndex', 3, 4],
    ['part', 11, 1],
  ]) {
    let a = new Float32Array(size * N)
    for (let i = 0; i < N; i++)
      for (let j = 0; j < size; j++) a[size * i + j] = data[i * 12 + index + j]
    g.setAttribute(k, new T.BufferAttribute(a, size))
  }
  g.setIndex(new T.BufferAttribute(new Uint16Array(file, 8 + N * 48, L), 1))
  g.computeVertexNormals()
  g.instanceCount = 1
  return g
}
export function costumeGeometry(high) {
  const list = high ? [0, 1, 2] : [3, 4, 6, 7]
  const g = high ? grid(30, 576) : grid(42, 96)
  g.setAttribute('attachment', attribute(list, 1))
  g.instanceCount = list.length
  return g
}
