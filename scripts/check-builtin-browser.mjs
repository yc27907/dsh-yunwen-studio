/** Optional release check: set PUPPETEER_MODULE and BROWSER_PATH for your machine. */
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const require = createRequire(import.meta.url)
const puppeteer = require(process.env.PUPPETEER_MODULE || 'puppeteer-core')
const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'resources', 'builtin-templates')
const catalog = JSON.parse(await readFile(join(root, 'catalog.json'), 'utf8'))
const browser = await puppeteer.launch({ executablePath: process.env.BROWSER_PATH, headless: true, args: ['--no-sandbox', '--allow-file-access-from-files'], dumpio: false })
const records = []
try {
  for (const item of catalog.templates) {
    const page = await browser.newPage()
    const errors = [], unexpected = []
    const url = pathToFileURL(join(root, item.html)).href
    await page.setViewport({ width: 1600, height: 900 })
    page.on('pageerror', error => errors.push(error.message))
    await page.setRequestInterception(true)
    page.on('request', request => {
      if (request.url() === url || /^(?:data:|blob:|about:)/.test(request.url())) request.continue()
      else { unexpected.push(request.resourceType()); request.abort() }
    })
    await page.goto(url, { waitUntil: 'load', timeout: 15000 })
    const active = () => [...document.querySelectorAll('.slide')].findIndex(slide => {
      const css = getComputedStyle(slide), rect = slide.getBoundingClientRect()
      return css.display !== 'none' && css.visibility !== 'hidden' && Number(css.opacity) > .95 && rect.width > 0 && rect.height > 0 && rect.right > 0 && rect.bottom > 0 && rect.left < innerWidth && rect.top < innerHeight
    })
    await page.waitForFunction(fn => (0, eval)(`(${fn})`)() >= 0, { timeout: 10000 }, active.toString())
    const count = await page.$$eval('.slide', slides => slides.length)
    assert(count > 1, `${item.id}: missing slides`)
    const first = await page.evaluate(active)
    await page.keyboard.press('ArrowRight')
    await page.waitForFunction((fn, expected) => (0, eval)(`(${fn})`)() === expected, { timeout: 10000 }, active.toString(), (first + 1) % count)
    await page.keyboard.press('ArrowLeft')
    await page.waitForFunction((fn, expected) => (0, eval)(`(${fn})`)() === expected, { timeout: 10000 }, active.toString(), first)
    assert.deepEqual(errors, [], `${item.id}: runtime errors`)
    assert.deepEqual(unexpected, [], `${item.id}: non-inline resource requests`)
    records.push({ id: item.id, slides: count, navigation: true })
    await page.close()
  }
  console.log(JSON.stringify({ ok: true, templates: records.length, totalSlides: records.reduce((sum, x) => sum + x.slides, 0), runtimeErrors: 0, externalDependencies: 0, records }))
} finally { await browser.close() }
