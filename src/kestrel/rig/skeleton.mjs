import * as T from 'three'
import { V, rot, sub } from '../math.mjs'
import bindPoints from '../../bind.json'
export function makeArmature(type) {
  const model = new T.Group()
  model.name = 'Relevé'
  const list = [],
    joints = {},
    order = []
  const parent = ['', 'root', 'pelvis', 'spine_1', 'spine_2', 'chest', 'neck']
  for (const side of ['l', 'r']) {
    parent.push(
      'chest',
      ...['clavicle', 'upperarm', 'lowerarm'].map((a) => a + '_' + side),
      'pelvis',
      ...['thigh', 'calf', 'foot'].map((a) => a + '_' + side),
    )
  }
  for (const [name, position] of Object.entries(bindPoints)) {
    const key = parent[list.length] || null,
      b = new T.Bone()
    b.name = name
    b.position.fromArray(position)
    if (key) b.position.sub(V(...bindPoints[key]))
    ;(key ? joints[key] : model).add(b)
    joints[name] = b
    list.push(b)
    order.push([name, key])
  }
  model.updateMatrixWorld(true)
  const skeleton = new T.Skeleton(list)
  const bind = Object.fromEntries(
    list.map((j) => [j.name, { p: j.position.clone(), q: j.quaternion.clone() }]),
  )
  return { model, list, joints, skeleton, bind, order, type }
}
export function localize(rig, pose) {
  const out = {}
  for (const [name, parent] of rig.order) {
    const value = pose[name]
    if (!value) throw Error('Missing joint: ' + name)
    let { p, q } = value
    if (parent) {
      const a = pose[parent],
        inv = a.q.clone().invert()
      p = rot(sub(p, a.p), inv)
      q = inv.multiply(q).normalize()
    }
    out[name] = { p, q, s: value.s || 1 }
  }
  return out
}
export function applyPose(rig, pose) {
  for (const bone of rig.list) {
    const { p, q, s } = pose[bone.name]
    bone.position.copy(p)
    bone.quaternion.copy(q)
    bone.scale.setScalar(s || 1)
  }
  rig.model.updateMatrixWorld(true)
}
