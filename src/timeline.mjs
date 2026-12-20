// One 120 Hz bake sample for every 60 fps film frame.
export function score(i) {
  const time = i / 120
  if (!Number.isInteger(i) || i < 0 || i >= 1200)
    throw new RangeError('Choose a frame from 0 to 1199')
  const phase = Math.max(0, time - 0.09),
    idx = Math.min(Math.floor(phase), 9),
    next = Math.min(idx + 1, 9),
    x = Math.max(0, (phase - idx - 0.82) / 0.18)
  const blend = idx === next ? 0 : x * x * (3 - 2 * x)
  const angle = 0.0
  return { time, idx, next, blend, angle, tilt: 0.024, distance: 5.1, center: 1.034 }
}
