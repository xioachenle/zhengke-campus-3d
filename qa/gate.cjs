// Run with node qa/gate.cjs after building index.html. No test hooks in the game.
const { resolve } = require('node:path')
const { pathToFileURL } = require('node:url')
const assert = require('node:assert/strict')
const launch = require('./browser.cjs')

async function testGate(page) {
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.addInitScript(() => {
    // Observe the map's translation, never read or set the game's player state.
    const draw = CanvasRenderingContext2D.prototype.drawImage
    let position
    CanvasRenderingContext2D.prototype.drawImage = function (...args) {
      if (this.canvas.id === 'radar' && args.length === 5) {
        const [, left, top, width, height] = args
        position = {
          x: +(-left * 1096 / width - 548).toFixed(3),
          z: +(-top * 800 / height - 469).toFixed(3)
        }
      }
      return draw.apply(this, args)
    }
    // Start controlling frame times only after the first minimap draw.
    const raf = window.requestAnimationFrame.bind(window)
    let now, queue = []
    window.requestAnimationFrame = fn => position ? queue.push(fn) : raf(fn)
    window.stepGate = (duration, frames) => {
      now ??= performance.now()
      for (let i = 0; i < frames; i++) {
        now += duration / frames
        if (!queue.length) throw Error('No game frame scheduled')
        for (const cb of queue.splice(0)) cb(now)
      }
      return position
    }
  })
  await page.goto(pathToFileURL(resolve(__dirname, '../index.html')).href)
  await page.waitForFunction(() => document.getElementById('load').hidden, null, { polling: 100 })

  // Shift speed is 13 m/s. Stay below the 90 ms frame cap and allow an idle
  // frame for the 60 ms radar refresh even when the last step was very short.
  const advance = ms => page.evaluate(ms => window.stepGate(ms, Math.ceil(ms / 80)), ms)
  async function walk(key, distance) {
    await page.keyboard.down('Shift')
    await page.keyboard.down(key)
    await advance(distance * 1000 / 13)
    await page.keyboard.up(key)
    await page.keyboard.up('Shift')
    return advance(80)
  }
  function check(point, x, z, label) {
    console.log(label, point)
    if (!(Math.abs(point.x - x) <= .05 && Math.abs(point.z - z) <= .05)) {
      errors.push(`${label}: expected (${x}, ${z}), got (${point.x}, ${point.z})`)
      return false
    }
    return true
  }
  check(await advance(80), 0, 154, 'spawn')
  for (const lane of [-20.45, -26.95, 20.55, 22.55, 24.55, 26.55, 28.55]) {
    const side = Math.sign(lane), outward = side < 0 ? 'a' : 'd'
    await page.keyboard.press('r')
    if (!check(await walk(outward, Math.abs(lane)), lane, 154, 'approach')) continue
    if (!check(await walk('w', 41), lane, 113, 'enter')) continue
    if (!check(await walk('s', 41), lane, 154, 'exit')) continue
    if (lane !== -20.45 && lane !== 24.55) continue

    // Approach each booth from inside campus. The perimeter fence at z=133
    // would otherwise stop the player even if both booths were removed.
    await walk('w', 41)
    const x = 33 * side
    if (!check(await walk(outward, 33 - Math.abs(lane)), x, 113, 'behind booth')) continue
    const hit = await walk('s', 9)
    console.log('booth', hit)
    // A 0.38 m player radius and up to 0.4 m between collision checks.
    const edge = 117.16 - .38
    if (!(Math.abs(hit.x - x) <= .05 && hit.z >= edge - .4 && hit.z <= edge)) {
      errors.push(`Expected booth edge near (${x}, ${edge}), got (${hit.x}, ${hit.z})`)
      continue
    }
    check(await walk('s', 5), x, hit.z, 'still blocked')
  }
  assert.deepEqual(errors, [])
}

;(async () => {
  const browser = await launch()
  try {
    await testGate(await browser.newPage({ viewport: { width: 800, height: 450 } }))
  } finally {
    await browser.close()
  }
})().catch(e => { console.error(e); process.exitCode = 1 })
