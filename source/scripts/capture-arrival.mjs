// Real compositor output from an unpaused, direct noreferrer arrival. No request interception.
// Usage: node scripts/capture-arrival.mjs http://127.0.0.1:PORT/Neutron-showcase/ <evidence-dir>
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
const base = new URL(process.argv[2]), dir = process.argv[3];
assert.equal(base.hostname, '127.0.0.1');
fs.mkdirSync(dir, {recursive:true});
const flags = ['AutofillAiWalletPrivatePasses','AutofillAmbientAutofill','AutofillEnableLocalSave','AutofillServerCommunication'];
const browser = await chromium.launch({channel:'msedge', chromiumSandbox:true, ignoreDefaultArgs:['--enable-unsafe-swiftshader'], args:['--enable-automation','--mute-audio','--disable-features='+flags.join(',')]});
try {
  const args = (await (await browser.newBrowserCDPSession()).send('Browser.getBrowserCommandLine')).arguments;
  assert(args.includes('--mute-audio') && !args.includes('--no-sandbox') && flags.every(f=>args.some(a=>a.startsWith('--disable-features=') && a.split('=')[1].split(',').includes(f))));
  for (const width of [1280,390]) {
    const page = await browser.newPage({viewport:{width,height:800},isMobile:width===390,hasTouch:width===390});
    const cdp = await page.context().newCDPSession(page), frames = [], errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.addInitScript(() => {
      window.trace = {samples:[], transitions:[]};
      for (const type of ['transitionstart','transitionend','transitioncancel']) document.addEventListener(type, e => {
        if (e.target.id==='portfolio-arrival') trace.transitions.push({type,time:performance.timeOrigin+performance.now(),property:e.propertyName,elapsed:e.elapsedTime});
      },true);
      const tick=()=>{
        const el=document.querySelector('#portfolio-arrival'), h=document.querySelector('.hero-title');
        if (el || h) trace.samples.push({time:performance.timeOrigin+performance.now(),opacity:el?+getComputedStyle(el).opacity:null,leaving:!!el?.classList.contains('leaving'),inert:document.querySelector('#root')?.inert,caption:el?.textContent,ring:el&&getComputedStyle(el.firstElementChild).transform,title:h?.textContent,letter:h&&+getComputedStyle(h.querySelector('span')).opacity,kicker:document.querySelector('.hero-kicker')?.innerText,cards:document.querySelectorAll('.world-row a').length});
        if(trace.samples.length<240) requestAnimationFrame(tick);
      }; requestAnimationFrame(tick);
    });
    await page.setContent(`<a rel="noreferrer" href="${new URL('?review=1#portfolio-arrival',base)}">View Site Showcase</a>`);
    cdp.on('Page.screencastFrame', f=>{cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId}).catch(()=>{}); frames.push({time:f.metadata.timestamp*1000,data:f.data});});
    await cdp.send('Page.startScreencast',{format:'jpeg',quality:90,everyNthFrame:1});
    await page.locator('a').click();
    await page.waitForFunction(()=>trace.samples.filter(s=>s.title && s.opacity===null).length>=8);
    await cdp.send('Page.stopScreencast');
    const tr=await page.evaluate(()=>trace), samples=tr.samples;
    const first=samples.find(s=>s.opacity===1), leaving=samples.find(s=>s.leaving), removed=samples.find(s=>s.opacity===null&&s.title);
    const motion=samples.filter(s=>s.opacity>0 && s.opacity<1);
    assert(leaving.time-first.time>=250 && motion.length>2);
    assert.deepEqual(tr.transitions.map(e=>e.type),['transitionstart','transitionend']); assert.equal(tr.transitions[1].elapsed,0.5);
    assert(motion.every(s=>s.title==='SITESHOWCASE' && s.letter===1 && s.kicker==='SEVEN DISTINCT WEB EXPERIENCES' && s.cards===7 && s.inert && s.caption==='Loading'));
    assert.equal(page.url(),new URL('?review=1',base).href);assert.equal(await page.evaluate(()=>document.referrer),'');
    const links=await page.locator('.world-row a').evaluateAll(a=>a.map(e=>e.getAttribute('href')));
    assert.equal(new Set(links).size,7); assert(!removed.inert);
    const target=t=>frames.reduce((a,b)=>Math.abs(a.time-t)<Math.abs(b.time-t)?a:b);
    const mid=samples.reduce((a,b)=>Math.abs((a.opacity??-1)-.5)<Math.abs((b.opacity??-1)-.5)?a:b);
    const selection={hold:target(first.time+130),mid:target(mid.time),late:target(removed.time-45),after:frames.find(f=>f.time>=removed.time),settled:frames.at(-1)};
    for(const [name,f] of Object.entries(selection)) {assert(f, name);fs.writeFileSync(path.join(dir,`${width}-${name}.jpg`),Buffer.from(f.data,'base64'));}
    const times=Object.fromEntries(Object.entries(selection).map(([k,f])=>[k,Math.round(f.time-first.time)]));
    assert(Math.abs(selection.mid.time-mid.time)<55 && selection.late.time<removed.time && selection.after.time>=removed.time);
    await page.getByRole('button',{name:'DESCEND INTO ORBIT'}).click(); await page.waitForFunction(()=>Math.abs(document.querySelector('#worlds').getBoundingClientRect().top)<5);
    assert.deepEqual(errors,[]);
    const report={width,browser:browser.version(),links,errors,holdMs:leaving.time-first.time,midSamples:motion.length,elapsed:tr.transitions[1].elapsed,removedMs:removed.time-first.time,times,frames:frames.map(f=>f.time),...tr};
    fs.writeFileSync(path.join(dir,`${width}-trace.json`),JSON.stringify(report,null,2));
    console.log(width,report.holdMs,'ms hold;',motion.length,'mid samples; frame times:',times);
    await page.close();
  }
} finally {await browser.close();}
