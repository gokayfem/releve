const { chromium } = require('playwright-core')
const { pathToFileURL } = require('node:url')
const assert = require('node:assert/strict')
async function check() {
  const browser = await chromium.launch({
    channel: 'chrome',
    args: ['--disk-cache-size=1', '--enable-unsafe-swiftshader'],
  })
  try {
    const p = await browser.newPage({ viewport: { width: 980, height: 700 }, offline: true })
    const errors = []
    p.on('pageerror', (e) => errors.push(String(e)))
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    await p.goto(pathToFileURL(process.cwd() + '/output/Releve.html').href)
    await p.waitForFunction(() => document.getElementById('message').textContent === '', null, {
      timeout: 8000,
    })
    await p.click('#play')
    await p.locator('input').evaluate((s) => {
      s.value = 182
      s.dispatchEvent(new Event('input'))
    })
    await p.selectOption('select', '1')
    await p.waitForTimeout(250)
    await p.screenshot({ path: 'output/preview.jpg' })
    for (let i = 0; i < 10; i++) {
      await p.selectOption('select', String(i))
      await p.waitForTimeout(90)
    }
    await p.mouse.move(355, 390)
    await p.mouse.down()
    await p.mouse.move(560, 320)
    await p.mouse.up()
    await p.click('#reset')
    await p.waitForTimeout(300)
    assert.equal(await p.inputValue('select'), '-1')
    assert.ok(Number(await p.inputValue('input')) > 0)
    assert.equal(await p.textContent('#message'), '')
    assert.deepEqual(errors, [])
    console.log('Offline player passed in Chrome.')
  } finally {
    await browser.close()
  }
}
check().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
