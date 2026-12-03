// Run against a locally served gallery build: node scripts/verify-portfolio-arrival.mjs <url>
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
const base = new URL(process.argv[2]);
assert.equal(base.hostname, '127.0.0.1');
const browser = await chromium.launch({ channel: 'msedge', chromiumSandbox: true,
  ignoreDefaultArgs: ['--enable-unsafe-swiftshader'], args: ['--enable-automation', '--mute-audio'] });
try {
  const cdp = await browser.newBrowserCDPSession();
  assert((await cdp.send('Browser.getBrowserCommandLine')).arguments.includes('--mute-audio'));
  for (const width of [1280, 390]) {
    const page = await browser.newPage({viewport: {width, height: 800}});
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.addInitScript(() => {
      window.samples = [];
      function sample() {
        const el = document.querySelector('#portfolio-arrival');
        if (el) samples.push({opacity: +getComputedStyle(el).opacity,
          title: +getComputedStyle(document.querySelector('.hero-title span') || el).opacity,
          cards: document.querySelectorAll('.world-row a').length,
          ring: getComputedStyle(el.firstElementChild).transform, caption: el.textContent.trim(),
          duration: getComputedStyle(el).transitionDuration, curve: getComputedStyle(el).transitionTimingFunction});
        requestAnimationFrame(sample);
      }
      requestAnimationFrame(sample);
    });
    let release;
    const hold = new Promise(r => { release = r; });
    await page.route('**/assets/*.js', async route => { await hold; await route.continue(); }, {times: 1});
    const marked = new URL('?review=1#portfolio-arrival', base).href;
    await page.goto(marked, {waitUntil: 'commit'});
    try {
      await page.waitForFunction(() => samples.length >= 3, null, {timeout: 4000});
      assert.equal(page.url(), marked.split('#')[0]);
      assert(await page.evaluate(() => samples.every(s => s.opacity === 1 && s.cards === 0 && s.caption === 'Loading')));
      await page.waitForFunction(() => new Set(samples.map(s => s.ring)).size > 1);
    } finally { release(); }
    await page.locator('.world-row a').first().waitFor({state:'attached'});
    await page.locator('#portfolio-arrival').waitFor({state:'detached'});
    const mid = await page.evaluate(() => samples.filter(s => s.opacity > 0 && s.opacity < 1));
    assert(mid.length && mid.every(s => s.cards === 8 && s.title === 1 && s.duration === '0.5s' && s.curve === 'ease-in-out'));
    await page.getByRole('button', {name:'DESCEND INTO ORBIT'}).click();
    await page.waitForFunction(() => Math.abs(document.querySelector('#worlds').getBoundingClientRect().top) < 5);
    console.log(width, 'mid-fade opacity samples:', mid.map(s => s.opacity));
    for (const navigate of [() => page.reload(), () => page.goto(base.href), () => page.goto(new URL('?other#worlds', base).href)]) {
      await navigate(); await page.locator('.world-row a').first().waitFor({state:'attached'});
      assert.equal(await page.evaluate(() => samples.length), 0);
    }
    await page.goBack(); assert.equal(await page.locator('#portfolio-arrival').count(), 0);
    // Real link navigation without a referrer; no response interception on this visit.
    await page.goto('about:blank');
    await page.setContent(`<a href="${marked}" rel="noreferrer">Open gallery</a>`);
    await page.locator('a').click();
    await page.waitForFunction(() => samples.some(s => s.opacity > 0 && s.opacity < 1));
    assert.equal(await page.evaluate(() => document.referrer), '');
    await page.locator('#portfolio-arrival').waitFor({state:'detached'});
    await page.goto('about:blank'); await page.goBack();
    assert.equal(page.url(), marked.split('#')[0]);
    assert.equal(await page.locator('#portfolio-arrival').count(), 0);
    await page.goto('about:blank'); // Force a document arrival, not same-page hash navigation.
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.goto(marked); assert.equal(page.url(), marked.split('#')[0]);
    await page.locator('.world-row a').first().waitFor({state:'attached'});
    assert.equal(await page.locator('.world-row a').count(), 8);
    assert.equal(await page.evaluate(() => samples.length), 0);
    assert.deepEqual(errors, []); await page.close();
  }
} finally { await browser.close(); }
