// Dance adapter for Kestrel. The source is the continuous 08.5–18.5 s turn
// from Gustavo Fring's Pexels clip 5897369. Keys are hand matched to the
// camera view. Local depth, finger shapes and the hidden side are estimates.
import { V, Q, rx, ry, rz, D, curve, sub, rot, add } from '../math.mjs'
import bind from '../../bind.json'
const rest = Object.fromEntries(Object.entries(bind).map(([k, a]) => [k, V(...a)]))
// Seconds, turn, chest twist, lateral lean, head turn, pitch, head roll,
// pelvis travel, weight change, lift of the supporting foot.
const turn = [
  [0, 41, -10, -3, -10, -4, 7, -0.02, 0.5, 0.45],
  [0.5, 26, -2, -6, 4, -8, 6, -0.013, 0.21, 0.28],
  [1.1, 17, 0, -8, 12, -12, 6, -0.005, -0.78, 0.26],
  [1.6, 3, -3, -8, 21, -12, 4, 0.002, -1, 0.0],
  [2.1, -13, -5, -5, 20, -9, 0, 0.016, -0.73, 0.33],
  [2.55, -31, -10, -2, 33, -7, 1, 0.025, 0.52, 0.2],
  [3.1, -53, -10, 1, 39, -5, 4, 0.039, 1, 0.14],
  [3.56, -74, -7, 3, 37, -2, 4, 0.044, 0.75, 0.41],
  [4.05, -92, -2, 4, 32, 1, 0, 0.048, 0.11, 0.15],
  [4.6, -112, -2, 3, 31, 4, -5, 0.048, -1, 0.06],
  [5.2, -137, -5, 2, 29, 6, -3, 0.035, -0.83, 0.46],
  [5.7, -156, -8, 0, 17, 8, 2, 0.018, 0.28, 0.3],
  [6.2, -174, -6, 1, 13, 3, 6, 0.002, 0.82, 0.14],
  [6.85, -195, -6, -2, 6, -2, 5, -0.023, 1, 0.49],
  [7.36, -214, -8, -1, -6, -2, 0, -0.037, 0.16, 0.08],
  [8, -240, -6, 1, -21, -4, -3, -0.047, -1, 0.17],
  [8.5, -252, -3, 3, -33, -1, -8, -0.053, -1, 0.29],
  [9, -266, -4, 4, -31, 1, -6, -0.045, 0.12, 0.08],
  [9.5, -281, -3, 6, -34, 2, -5, -0.033, 0.89, 0.3],
  [10, -302, -5, 5, -32, 1, -5, -0.02, 0.73, 0.04],
]
// Port de bras. Each pair is elevation and forward sweep in the dancer's
// shoulder frame, specified separately for upper arm, forearm and wrist.
const left = [
  [0, 39, 4, 49, 18, -29, 38],
  [0.5, 48, 9, 64, 17, -24, 32],
  [1.0, 51, 11, 72, 13, 24, 32],
  [1.55, 36, 14, 79, 23, 46, 28],
  [2.02, 24, 12, 82, 30, 68, 38],
  [2.36, 12, 13, 81, 52, 71, 66],
  [2.77, -14, 14, 70, 59, 72, 44],
  [3.21, -32, 9, 45, 44, 64, 40],
  [3.64, -52, 1, 1, 29, 64, 19],
  [4.2, -69, -2, -39, 31, 54, 16],
  [4.78, -64, 1, -48, 33, 21, 22],
  [5.32, -55, 4, -44, 18, -22, 26],
  [5.96, -42, 12, -48, 13, -68, 15],
  [6.59, -24, 8, -31, 12, -73, 20],
  [7.08, -13, 6, -12, 15, -78, 22],
  [7.64, 1, 1, -3, 8, -68, 21],
  [8.1, 9, -8, 4, 5, -45, 39],
  [8.65, 27, -15, 27, -10, -45, 16],
  [9.34, 41, -22, 36, -21, -55, 8],
  [10, 44, -35, 42, -32, -38, -12],
]
const right = [
  [0, -41, 19, -17, 28, -2, 41],
  [0.54, -48, 23, -13, 40, 24, 57],
  [1.06, -47, 22, -21, 35, -2, 57],
  [1.6, -43, 5, -36, 21, -46, 35],
  [2.02, -29, -8, -39, -3, -70, 12],
  [2.39, -14, -28, -28, -18, -71, -2],
  [2.8, 7, -28, 1, -17, -78, -8],
  [3.23, 34, -17, 27, -4, -68, 2],
  [3.62, 47, -11, 60, 2, -61, 5],
  [4.18, 56, -8, 82, 16, -27, 16],
  [4.69, 59, 3, 82, 16, -9, 20],
  [5.26, 48, 14, 81, 25, 37, 42],
  [5.86, 44, 12, 78, 50, 38, 87],
  [6.38, 37, 17, 81, 57, 36, 82],
  [7, 29, 12, 81, 42, 31, 73],
  [7.5, 25, 10, 80, 26, 21, 49],
  [8.08, 14, 20, 64, 42, 43, 42],
  [8.57, -2, 24, 62, 56, 47, 71],
  [9.2, -29, 32, 49, 61, 41, 72],
  [9.67, -40, 26, 36, 56, 39, 80],
  [10, -39, 28, 25, 60, 33, 82],
]
const axis = (a, b) => Q().setFromUnitVectors(a.clone().normalize(), b.clone().normalize())
const dir = (side, e, w) =>
  V(side * Math.cos(e * D) * Math.cos(w * D), Math.sin(e * D), Math.cos(e * D) * Math.sin(w * D))
export const dance = {
  id: 'releve',
  name: 'Relevé',
  duration: 10,
  beats: [0, 96, 249, 395, 500, 600],
  hits: [
    { frame: 96, kind: 'Open' },
    { frame: 249, kind: 'Profile' },
    { frame: 395, kind: 'Reverse' },
    { frame: 500, kind: 'Return' },
  ],
}
export function poseAt(m, frame) {
  const sec = frame / 60
  const [yaw, twist, lean, head, tilt, roll, oldTravel, balance, lift] = curve(turn, sec, 0.12)
  const [travel] = curve(
    [
      [0, -0.074],
      [0.5, -0.044],
      [1, 0],
      [1.6, 0.035],
      [2.4, 0.077],
      [3.2, 0.1],
      [4, 0.095],
      [5, 0.078],
      [6, 0.05],
      [6.8, 0.004],
      [7.5, -0.041],
      [8.6, -0.097],
      [9.4, -0.142],
      [10, -0.12],
    ],
    sec,
  )
  const [stance] = curve(
    [
      [0, 0.024],
      [0.62, 0.002],
      [1.36, -0.033],
      [1.87, 0.01],
      [2.55, -0.041],
      [3.3, -0.078],
      [4.3, -0.091],
      [4.8, -0.097],
      [5.1, -0.117],
      [5.65, -0.011],
      [6.06, -0.036],
      [6.52, 0.025],
      [7.1, -0.02],
      [7.7, 0.061],
      [8.28, -0.046],
      [8.72, -0.061],
      [9.48, -0.074],
      [10, -0.087],
    ],
    sec,
  )
  const out = {}
  const pelvis = ry(yaw)
  const chest = ry(yaw + twist)
    .multiply(rz(lean))
    .multiply(rx(-3.4))
  const link = (k, parent, q) => {
    const a = out[parent]
    out[k] = { p: add(a.p, rot(sub(rest[k], rest[parent]), a.q)), q }
  }
  out.root = { p: V(travel, 0, 0), q: Q() }
  out.pelvis = { p: V(travel, 1.025, 0), q: pelvis }
  link('spine_1', 'pelvis', ry(yaw + 0.2 * twist).multiply(rz(lean * 0.31)))
  link('spine_2', 'spine_1', chest)
  link('chest', 'spine_2', chest)
  link('neck', 'chest', ry(yaw + twist + head * 0.25).multiply(rx(tilt * 0.29)))
  link(
    'head',
    'neck',
    ry(yaw + twist + head)
      .multiply(rx(tilt))
      .multiply(rz(roll)),
  )
  for (const s of [1, -1]) {
    const k = s === 1 ? '_l' : '_r',
      cl = 'clavicle' + k,
      UA = 'upperarm' + k,
      LA = 'lowerarm' + k,
      H = 'hand' + k
    const [a, b, c, d, e, f] = curve(s === 1 ? left : right, sec)
    const shrug = Math.max(0, a + 14) * 0.205
    link(cl, 'chest', chest.clone().multiply(rz(s * shrug)))
    const A = dir(s, a, b),
      B = dir(s, c, d),
      C = dir(s, e, f)
    const upper = axis(sub(rest[LA], rest[UA]), A)
    const lower = axis(rot(sub(rest[H], rest[LA]), upper), B).multiply(upper)
    const palm = axis(rot(V(0.05 * s, -0.104, 0.125), lower), C).multiply(lower)
    link(UA, cl, chest.clone().multiply(upper))
    link(LA, UA, chest.clone().multiply(lower))
    link(H, LA, chest.clone().multiply(palm))
    const T = 'thigh' + k,
      K = 'calf' + k,
      F = 'foot' + k,
      P = 'ball' + k
    const sweep = s * balance
    const thigh = axis(
      sub(rest[K], rest[T]),
      V(s * (-0.022 + 0.015 * sweep), -0.404, 0.014 + 0.61 * s * stance),
    )
    const shin = axis(
      sub(rest[F], rest[K]),
      V(-s * (0.038 + 0.013 * sweep), -0.409, -0.03 + 0.39 * s * stance),
    )
    link(T, 'pelvis', pelvis.clone().multiply(thigh))
    link(K, T, pelvis.clone().multiply(shin))
    const toe = ry(yaw + s * 24).multiply(rx(71 + lift * 5 + sweep * 3))
    link(F, K, toe)
    link(P, F, toe)
  }
  // Pin the lower sole to the plane, including its rotated ellipsoidal toe box.
  let minimum = 1
  for (const s of [1, -1]) {
    const bone = out[s === 1 ? 'foot_l' : 'foot_r']
    const norm = rot(V(0, 1, 0), bone.q.clone().invert())
    const y =
      bone.p.y +
      norm.dot(V(s * 0.006, -0.044, 0.106)) -
      Math.hypot(norm.x * 0.037, norm.y * 0.039, norm.z * 0.092)
    minimum = Math.min(minimum, y)
  }
  for (const bone of Object.values(out)) bone.p.y += -0.0095 - minimum
  return { out }
}
