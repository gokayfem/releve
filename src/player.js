import { setup, draw } from './engine.js'
import { score } from './timeline.mjs'
import palette from './palette.json'
window.previewMaps = JSON.parse(document.getElementById('maps').textContent)
const $ = (s) => document.querySelector(s)
const canvas = $('canvas'),
  select = $('select'),
  scrub = $('input'),
  play = $('#play'),
  message = $('#message')
for (const [index, material] of palette.entries())
  select.add(new Option(material.name, String(index)))
let frame = 0,
  active = true,
  previous = 0,
  dirty = true,
  angle = 0,
  drag = null,
  resize = true
const pause = (paused) => {
  active = !paused
  play.textContent = paused ? 'Play' : 'Pause'
}
play.onclick = () => pause(active)
scrub.oninput = () => {
  frame = Number(scrub.value)
  pause(true)
  dirty = true
}
select.onchange = () => {
  dirty = true
}
$('#reset').onclick = () => {
  frame = 0
  angle = 0
  select.value = '-1'
  dirty = true
  pause(false)
}
window.onresize = () => {
  resize = true
  dirty = true
}
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId)
  drag = e.clientX
}
canvas.onlostpointercapture = () => {
  drag = null
}
canvas.onpointermove = (e) => {
  if (drag === null) return
  angle += (drag - e.clientX) * 0.008
  drag = e.clientX
  dirty = true
}
async function tick(now) {
  if (resize) {
    let scale = Math.min(2, devicePixelRatio, Math.sqrt(2100000 / innerWidth / innerHeight))
    setup(Math.round(innerWidth * scale), Math.round(innerHeight * scale), false, true)
    resize = false
  }
  if (active && previous) frame = (frame + Math.min(100, now - previous) * 0.06) % 1200
  previous = now
  if (dirty || active) {
    dirty = false
    const i = Math.floor(frame),
      param = score(i)
    param.angle = angle
    param.distance = Math.max(5.96, (3.5 * innerHeight) / innerWidth)
    if (select.value !== '-1') {
      param.idx = +select.value
      param.blend = 0
    }
    scrub.value = String(i)
    $('time').textContent = (i / 60).toFixed(1) + ' / 20 s'
    await draw(param)
    message.textContent = ''
  }
  requestAnimationFrame(loop)
}
function loop(now) {
  tick(now).catch((e) => {
    message.textContent = e.message || 'Unable to load a map.'
    console.error(e)
  })
}
requestAnimationFrame(loop)
