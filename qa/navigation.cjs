// Run after building index.html. Use a fresh browser profile for photo tests.
const assert = require('node:assert/strict')
const {resolve} = require('node:path')
const {pathToFileURL} = require('node:url')
const launch = require('./browser.cjs')

function meters(label) {
  const match = label.match(/(\d+(?:\.\d+)?)\s*米/)
  assert.ok(match, 'Missing distance in ' + JSON.stringify(label))
  return Number(match[1])
}

async function checkNavigation(page) {
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  // Observe the W tick as drawn on the compass. Turning right moves W left.
  // Read redraws as well, so a paused camera can't yield a false pass for Alt.
  await page.addInitScript(() => {
    const fill = CanvasRenderingContext2D.prototype.fillText
    window.westTick = {frames: 0}
    CanvasRenderingContext2D.prototype.fillText = function (...args) {
      if (this.canvas.id === 'compass' && args[0] === 'W') {
        window.westTick.left = args[1]
        window.westTick.frames++
      }
      return fill.apply(this, args)
    }
  })
  await page.goto(pathToFileURL(resolve(__dirname, '../index.html')).href)
  await page.locator('#load').waitFor({state: 'hidden'})
  const tick = () => page.evaluate(() => window.westTick)
  const refresh = async () => {
    const {frames} = await tick()
    await page.waitForFunction(n => window.westTick.frames >= n + 3, frames, {timeout: 6000})
    return (await tick()).left
  }
  const {keyboard, mouse} = page
  const marker = i => page.locator('#beacons .beacon[data-spot="' + i + '"]')
  const distances = async () => {
    await keyboard.press('m')
    await page.locator('#map[open]').waitFor()
    const labels = await page.locator('#spots button').allInnerTexts()
    assert.equal(labels.length, 24)
    return labels.map(meters)
  }

  await mouse.move(600, 360)
  await keyboard.press('r')
  const start = await refresh()
  await mouse.move(675, 360, {steps: 8})
  const right = await refresh()
  assert.ok(right < start - 1, 'Moving the mouse right without clicking should turn right')
  await keyboard.down('Alt')
  await mouse.move(585, 360, {steps: 6})
  assert.equal(await refresh(), right, 'Alt should leave the camera still')
  await keyboard.up('Alt')
  const initial = await distances()
  await mouse.move(750, 415, {steps: 6})
  await keyboard.press('Escape')
  await page.locator('#map').waitFor({state: 'hidden'})
  assert.equal(await refresh(), right, 'Moving inside the map must not change the camera')
  console.log('Mouse aim, Alt and map pause passed')

  await mouse.click(750, 415)
  await page.waitForFunction(() => document.pointerLockElement?.id === 'view', null, {timeout: 5000})
  const beforeLockMove = await refresh()
  await mouse.move(780, 415, {steps: 5})
  assert.ok((await refresh()) < beforeLockMove - 1, 'Locked look should still turn right')
  await keyboard.press('m')
  await page.waitForFunction(() => !document.pointerLockElement)
  await keyboard.press('Escape')
  await page.locator('#map').waitFor({state: 'hidden'})
  console.log('Continuous mouse look and automatic pointer release passed')

  // The first two photo positions share the west axis, 84 m apart.
  assert.deepEqual(initial.slice(0, 2), [0, 84])
  const ids = await page.locator('#beacons .beacon').evaluateAll(nodes =>
    nodes.map(n => Number(n.dataset.spot)).sort((a, b) => a - b))
  assert.deepEqual(ids, Array.from({length: 24}, (_, i) => i))
  await keyboard.press('r')
  await refresh()
  const labels = await page.locator('#beacons .beacon').evaluateAll(nodes => nodes
    .sort((a, b) => a.dataset.spot - b.dataset.spot)
    .map(n => n.querySelector('.distance').textContent))
  assert.deepEqual(labels.map(meters), initial, 'All map rows should match their photo markers')
  assert.equal(await page.locator('#location').innerText(), '东一门')
  assert.equal(meters(await page.locator('#nearDistance').innerText()), 0)
  const library = marker(1).locator('.distance')
  await library.waitFor({state: 'visible', timeout: 6000})
  assert.equal(meters(await library.innerText()), 84)
  assert.equal(await page.locator('#where.done').count(), 0)

  await keyboard.press('p')
  await page.locator('#postcard[open]').waitFor()
  await keyboard.press('Escape')
  await page.locator('#where.done').waitFor({timeout: 6000})
  await refresh()
  assert.equal(await marker(0).evaluate(el => el.classList.contains('done')), true)
  await keyboard.down('w')
  try {
    await page.waitForFunction(() => Number(document.querySelector('#nearDistance').textContent.match(/\d+(?:\.\d+)?/)?.[0]) >= 3,
      null, {timeout: 6000})
  } finally {
    await keyboard.up('w')
  }
  await refresh()
  const walked = meters(await page.locator('#nearDistance').innerText())
  const remaining = meters(await library.innerText())
  assert.ok(walked >= 3 && remaining < 84)
  assert.ok(Math.abs(walked + remaining - 84) <= 1, 'Distances should agree to the nearest metre')
  const updated = await distances()
  assert.ok(Math.abs(updated[0] - walked) <= 1 && Math.abs(updated[1] - remaining) <= 1)
  await page.locator('#spots button').nth(1).click()
  await refresh()
  assert.equal(await page.locator('#location').innerText(), '图书馆广场')
  assert.equal(meters(await page.locator('#nearDistance').innerText()), 0)
  assert.deepEqual((await distances()).slice(0, 2), [84, 0])
  assert.deepEqual(errors, [])
  console.log('24 map distances, visible beacon, completed stamp, walking and teleport passed')
}

;(async () => {
  const browser = await launch()
  try {
    await checkNavigation(await browser.newPage({viewport: {width: 1280, height: 800}}))
  } finally {
    await browser.close()
  }
})().catch(e => { console.error(e); process.exitCode = 1 })
