// Adapted from Kevin Ngo's MIT licensed Kestrel kit (LICENSE).
import * as T from 'three'
import { dance } from './rig/solve.mjs'
import { bake } from './rig/bake.mjs'
import { animationClip } from './rig/tracks.mjs'
const moves = [dance]
function number(value, name, positive = false) {
  if (!Number.isFinite(value) || (positive && value <= 0)) throw new RangeError('Invalid ' + name)
  return value
}

export function createActor(id, { rate = 120 } = {}) {
  if (id !== dance.id) throw new RangeError('Unknown movement')
  const rig = bake(dance, rate)
  const fx = null
  let disposed = false
  const attachments = new Set()
  let time = 0
  function seek(seconds) {
    if (disposed) throw new Error('Actor has been disposed')
    time = T.MathUtils.clamp(number(seconds, 'time'), 0, rig.move.duration)
    rig.apply(60 * time)
    fx?.sample(60 * time)
    return actor
  }
  function attach(name, object) {
    if (disposed) throw new Error('Actor has been disposed')
    if (!Object.hasOwn(rig.joints, name)) throw new RangeError('Unknown joint ' + name)
    if (!object?.isObject3D) throw new TypeError('Expected a Three.js object')
    for (let ancestor = rig.joints[name]; ancestor; ancestor = ancestor.parent) {
      if (ancestor === object)
        throw new TypeError('An attachment cannot be an ancestor of its joint')
    }
    rig.joints[name].add(object)
    function detach() {
      if (object.parent === rig.joints[name]) object.removeFromParent()
      attachments.delete(detach)
    }
    attachments.add(detach)
    return detach
  }
  function dispose() {
    if (disposed) return
    disposed = true
    for (const detach of attachments) detach()
    fx?.dispose()
    rig.skeleton.dispose()
  }
  const actor = {
    id,
    model: rig.model,
    rig,
    joints: rig.joints,
    fx,
    duration: rig.move.duration,
    get time() {
      return time
    },
    seek,
    attach,
    dispose,
    clip: (options) => animationClip(rig, options),
  }
  return actor
}

function sockets() {
  return [
    ['hand_l', 0.037, -0.108, 0.115],
    ['hand_r', -0.037, -0.108, 0.115],
  ]
}

export function impactAt(actor, marker) {
  const frame = typeof marker === 'number' ? marker : marker?.frame
  const hit = actor.rig.move.hits.find((h) => h.frame === frame)
  if (!hit) throw new RangeError('Use a known dance cue')
  const previous = actor.time
  const time = frame / 60
  if (previous !== time) actor.seek(time)
  try {
    return contactAtPose(actor, hit)
  } finally {
    if (previous !== time) actor.seek(previous)
  }
}

function contactAtPose(actor, marker) {
  actor.model.updateWorldMatrix(true, true)
  const contacts = sockets(actor, marker.frame).map(([joint, x, y, z]) => {
    const matrix = actor.joints[joint].matrixWorld
    const position = new T.Vector3(x, y, z).applyMatrix4(matrix)
    const direction = new T.Vector3(1, 0, 0).transformDirection(matrix)
    return { joint, position, direction }
  })
  return {
    ...contacts[0],
    contacts,
    id: actor.id,
    kind: marker.kind,
    frame: marker.frame,
    time: marker.frame / 60,
  }
}

export function createPlayer(parent, { onHit, onFinish, ...options } = {}) {
  if (!parent?.isObject3D) throw new TypeError('Expected a Three.js parent')
  const group = new T.Group()
  group.name = 'Kestrel'
  parent.add(group)
  const cache = new Map()
  let actor = null,
    playing = false,
    speed = 1,
    loop = false,
    cycle = 0,
    version = 0,
    disposed = false,
    updating = false
  function check() {
    if (disposed) throw new Error('Player has been disposed')
  }
  function get(id) {
    check()
    if (!cache.has(id)) cache.set(id, createActor(id, options))
    return cache.get(id)
  }
  function warm(ids = moves.map((m) => m.id)) {
    check()
    for (const id of typeof ids === 'string' ? [ids] : ids) get(id)
    return player
  }
  function cast(id, position = [0, 0, 0], params = {}) {
    const next = get(id)
    const { yaw = 0, scale = 1, speed: factor = 1, loop: repeat = false, start = 0 } = params
    const p = position?.isVector3 ? position.toArray() : position
    if (!p || p.length !== 3 || !Array.from(p).every(Number.isFinite))
      throw new TypeError('Expected a position with three finite coordinates')
    number(yaw, 'yaw')
    number(factor, 'speed', true)
    number(scale, 'scale', true)
    number(start, 'start time')
    version++
    actor?.model.removeFromParent()
    actor = next
    group.add(actor.model)
    group.position.fromArray(p)
    group.rotation.set(0, yaw, 0)
    group.scale.setScalar(scale)
    group.updateWorldMatrix(true, true)
    speed = factor
    loop = !!repeat
    cycle = 0
    actor.seek(start)
    playing = true
    return player
  }
  function seek(seconds) {
    check()
    version++
    actor?.seek(seconds)
    return player
  }
  function pause() {
    check()
    playing = false
    version++
    return player
  }
  function resume() {
    check()
    playing = !!actor
    return player
  }
  function stop() {
    pause()
    actor?.model.removeFromParent()
    actor = null
    return player
  }
  function advance(seconds) {
    const mark = version
    const duration = actor.duration
    let left = seconds * speed
    if (!Number.isFinite(left) || (loop && left > Number.MAX_SAFE_INTEGER))
      throw new RangeError('Invalid elapsed time')
    if (left === 0) return
    if (loop && !onHit) {
      const final = actor.time + left
      const loops = Math.floor((final + 1e-10) / duration)
      cycle += loops
      actor.seek(Math.max(0, final - duration * loops))
      return
    }
    while (left > 1e-12 && playing) {
      const start = actor.time
      const end = Math.min(duration, start + left)
      if (onHit)
        for (const hit of actor.rig.move.hits) {
          const t = hit.frame / 60
          if (t <= start + 1e-10 || t > end + 1e-10) continue
          actor.seek(t)
          onHit({ ...impactAt(actor, hit), cycle }, player)
          if (version !== mark) return
        }
      actor.seek(end)
      if (end < duration - 1e-10) break
      left -= duration - start
      if (!loop) {
        playing = false
        onFinish?.({ id: actor.id, cycle }, player)
        return
      }
      cycle++
      actor.seek(0)
    }
  }
  function update(seconds) {
    check()
    if (number(seconds, 'delta') < 0) throw new RangeError('Delta cannot be negative')
    if (updating) throw new Error('Call update once per game tick')
    if (playing) {
      updating = true
      try {
        advance(seconds)
      } finally {
        updating = false
      }
    }
    return player
  }
  function dispose() {
    if (disposed) return
    stop()
    disposed = true
    for (const entry of cache.values()) entry.dispose()
    cache.clear()
    group.removeFromParent()
  }
  const player = {
    group,
    warm,
    cast,
    seek,
    update,
    pause,
    resume,
    stop,
    dispose,
    get actor() {
      return actor
    },
    get playing() {
      return playing
    },
    get time() {
      return actor?.time ?? 0
    },
    get cycle() {
      return cycle
    },
    get speed() {
      return speed
    },
    set speed(v) {
      check()
      speed = number(v, 'speed', true)
    },
  }
  return player
}
