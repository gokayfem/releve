const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const { buildSync } = require('esbuild')
const rows = require('../src/palette.json')
const loader = { '.bin': 'binary', '.vert': 'text', '.frag': 'text', '.glsl': 'text' }
test('All ten material sets have six 256 px preview textures', () => {
  assert.equal(rows.length, 10)
  assert.equal(new Set(rows.map((r) => r.id)).size, 10)
  assert.ok(rows.some((row) => row.id === 9 && row.slug === '09-glass'))
  for (const row of rows) {
    for (const channel of ['AO', 'Roughness', 'BaseColor', 'Normal', 'Height', 'Metallic']) {
      const png = fs.readFileSync('assets/preview/' + row.slug + '/' + channel + '.png')
      assert.equal(png.toString('ascii', 1, 4), 'PNG')
      assert.equal(png.readUInt32BE(16), 256)
      assert.equal(png.readUInt32BE(20), 256)
    }
  }
})
test('The release timeline visits each surface and blends the nine changes', async () => {
  const { score } = await import('../src/timeline.mjs')
  for (let i = 0; i < 1200; i++) {
    const f = score(i)
    assert.equal(f.time, i / 120)
    assert.ok(f.idx >= 0 && f.next < 10 && f.idx <= f.next)
    assert.ok(f.blend >= 0 && f.blend <= 1)
  }
  for (let i = 0; i < 10; i++) {
    const f = score(120 * i + 60)
    assert.equal(f.idx, i)
    assert.equal(f.blend, 0)
    if (i) assert.ok(Math.abs(score(120 * i).blend - 0.5) < 1e-10)
  }
  assert.throws(() => score(1200), RangeError)
})
test('The mesh has valid joint indices, normalized weights and in-range triangles', () => {
  const joints = Object.keys(require('../src/bind.json'))
  assert.equal(joints.length, 23)
  const mesh = fs.readFileSync('src/model.bin')
  const vertices = mesh.readUInt32LE(0),
    indices = mesh.readUInt32LE(4)
  assert.equal(mesh.length, 8 + vertices * 48 + indices * 2)
  assert.equal(indices % 3, 0)
  for (let i = 0; i < vertices; i++) {
    const off = 8 + 48 * i
    let total = 0
    for (let k = 0; k < 4; k++) {
      const idx = mesh.readFloatLE(off + 12 + 4 * k)
      assert.ok(idx >= 0 && idx < joints.length && Number.isInteger(idx))
      total += mesh.readFloatLE(off + 28 + 4 * k)
    }
    assert.ok(Math.abs(total - 1) < 1e-5)
  }
  for (let i = 0; i < indices; i++)
    assert.ok(mesh.readUInt16LE(8 + 48 * vertices + i * 2) < vertices)
})
test('The full 120 Hz rig bake is finite and seeking is repeatable', async () => {
  const code = buildSync({
    stdin: {
      contents:
        "export {bake} from './src/kestrel/rig/bake.mjs';export {dance} from './src/kestrel/rig/solve.mjs'",
      resolveDir: process.cwd(),
    },
    bundle: true,
    platform: 'node',
    format: 'esm',
    write: false,
  }).outputFiles[0].contents
  const { bake, dance } = await import(
    'data:text/javascript;base64,' + Buffer.from(code).toString('base64')
  )
  const rig = bake(dance, 120)
  assert.equal(rig.tracks.length, 23)
  for (let track of rig.tracks) {
    assert.equal(track.length, 1201 * 8)
    assert.ok(track.every(Number.isFinite))
  }
  const seek = (frame) => {
    rig.apply(frame)
    return rig.list.flatMap((b) => b.matrixWorld.toArray())
  }
  const a = seek(242)
  assert.notDeepEqual(a, seek(450))
  assert.deepEqual(a, seek(242))
})
test('Film and player entry points bundle successfully', () => {
  for (const path of ['src/engine.js', 'src/player.js']) {
    const result = buildSync({ entryPoints: [path], bundle: true, loader, write: false })
    assert.equal(result.errors.length, 0)
  }
})
