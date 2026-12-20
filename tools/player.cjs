const { readFileSync: read, writeFileSync: write, mkdirSync } = require('node:fs')
const { buildSync } = require('esbuild')
const maps = {}
for (const { slug } of require('../src/palette.json')) {
  for (const name of ['BaseColor', 'Roughness', 'Height', 'Normal', 'Metallic', 'AO']) {
    const key = slug + '/' + name + '.png'
    maps[key] = 'data:image/png;base64,' + read('assets/preview/' + key, 'base64')
  }
}
const code = buildSync({
  entryPoints: ['src/player.js'],
  bundle: true,
  minify: true,
  write: false,
  loader: { '.bin': 'binary', '.vert': 'text', '.frag': 'text', '.glsl': 'text' },
}).outputFiles[0].text
const notices = [
  'LICENSE',
  'src/lib/Three-LICENSE.txt',
  'src/lib/LICENSE',
  'src/kestrel/LICENSE',
  'assets/CALDERA-LICENSE',
  'CREDITS.md',
]
  .map((f) => read(f, 'utf8'))
  .join('\n')
mkdirSync('output', { recursive: true })
write(
  'output/Releve.html',
  read('src/player.html', 'utf8')
    .replace('MAP_DATA', () => JSON.stringify(maps))
    .replace('PLAYER_JS', () => code.replace(/<\/script/gi, '<\\/script')) +
    '\n<!--\n' +
    notices.replaceAll('--', '—') +
    '\n-->',
)
console.log('Open output/Releve.html in a WebGL 2 browser.')
