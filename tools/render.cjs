const { chromium } = require('playwright-core')
const fs = require('node:fs'),
  http = require('node:http'),
  path = require('node:path'),
  { buildSync } = require('esbuild')
const E = process.env
const width = +(E.WIDTH || 3840),
  height = +(E.HEIGHT || 2160),
  folder = E.FRAMES || 'cache/full'
const materials = E.MATERIALS || 'materials'
fs.mkdirSync(folder, { recursive: true })
const code = buildSync({
  entryPoints: ['src/engine.js'],
  bundle: true,
  minify: true,
  write: false,
  loader: { '.bin': 'binary', '.vert': 'text', '.frag': 'text', '.glsl': 'text' },
}).outputFiles[0].contents
let name
const server = http.createServer((req, res) => {
  const host = '127.0.0.1:' + server.address().port
  if (
    req.headers.host !== host ||
    (req.method === 'POST' && req.headers.origin !== 'http://' + host)
  ) {
    res.writeHead(403)
    return res.end()
  }
  if (req.url === '/') {
    res.setHeader('Content-Type', 'text/html')
    return res.end('<!DOCTYPE html><body><script src="/index.js"></script></body>')
  }
  if (/^\/original\/\d{4}\.png$/.test(req.url)) {
    const f = path.join('cache/negative', req.url.slice(10))
    if (!fs.existsSync(f)) {
      res.statusCode = 404
      return res.end()
    }
    res.setHeader('Content-Type', 'image/png')
    return fs.createReadStream(f).pipe(res)
  }
  if (req.url === '/index.js') {
    res.setHeader('Content-Type', 'application/javascript')
    return res.end(code)
  }
  if (req.url === '/frame' && req.method === 'POST' && name) {
    const output = name
    name = null
    const f = fs.createWriteStream(output + '.part')
    f.on('error', (error) => {
      console.error(error.message)
      res.writeHead(500)
      res.end()
    })
    f.on('finish', () => {
      fs.renameSync(output + '.part', output)
      res.end('ok')
    })
    req.pipe(f)
    return
  }
  if (/^\/maps\/\d\d-[a-z]+\/[a-zA-Z]+\.png$/.test(req.url)) {
    let file = path.join(materials, req.url.slice(6))
    if (fs.existsSync(file)) {
      res.setHeader('Content-Type', 'image/png')
      res.setHeader('Cache-Control', 'max-age=3600')
      return fs.createReadStream(file).pipe(res)
    }
  }
  res.statusCode = 404
  res.end()
})
const frames = process.argv[2]
  ? JSON.parse(process.argv[2])
  : Array.from({ length: +(E.END || 1200) - +(E.START || 0) }, (_, i) => i + +(E.START || 0))
const kind = E.EXT === 'png' ? 'png' : 'jpg'
;(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: [
      '--disk-cache-size=1',
      '--enable-unsafe-swiftshader',
      '--disable-background-timer-throttling',
    ],
  })
  try {
    const p = await browser.newPage({ viewport: { width: 640, height: 800 } })
    let errors = []
    p.on('pageerror', (e) => {
      errors.push(e.message)
      console.log(e.message.slice(0, 460))
    })
    p.on('console', (e) => {
      if (e.type() === 'error' && !e.text().includes('404')) errors.push(e.text())
      if (!e.text().includes('404')) console.log(e.type(), e.text().slice(0, 1100))
    })
    await p.goto('http://127.0.0.1:' + server.address().port)
    await p.waitForFunction(() => window.ready, null, { timeout: 10000 })
    await p.evaluate((a) => window.setup(...a), [width, height, !E.CLEAN])
    let start = Date.now(),
      j = 0
    for (const item of frames) {
      name = path.join(folder, String(process.argv[2] ? j : item).padStart(5, '0') + '.' + kind)
      if (!(E.RESUME && fs.existsSync(name)))
        await p.evaluate((a) => window.frame(...a), [item, kind])
      if (errors.length) throw Error('Shader compile or render error')
      ++j
      if (j === 1 || j % 60 === 0 || j === frames.length)
        console.log(j, frames.length, (Date.now() - start) * 0.001)
    }
  } finally {
    await browser.close()
    server.close()
  }
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
