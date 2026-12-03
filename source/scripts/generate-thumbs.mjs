// Screenshot every deployed world from the local deploy clone into public/thumbs/.
// Serves the clone over a loopback static server so pages load with real relative
// asset paths (file:// breaks them), then captures one JPEG per world folder.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { chromium } from 'playwright-core';
import { deployRoot, readDeployArtifacts } from './roster-utils.mjs';

const OUT_DIR = path.resolve('public/thumbs');
const PORT = 8917;
const VIEWPORT = { width: 1200, height: 750 };

const MIME = {
  '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript',
  '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.gif': 'image/gif', '.ico': 'image/x-icon',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf',
  '.mp4': 'video/mp4', '.webm': 'video/webm',
};

function serveClone() {
  const server = http.createServer((req, res) => {
    const urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let filePath = path.join(deployRoot, urlPath);
    if (!filePath.startsWith(deployRoot)) { res.writeHead(403); res.end(); return; }
    if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
      filePath = path.join(filePath, 'index.html');
    }
    if (!fs.existsSync(filePath)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': MIME[path.extname(filePath).toLowerCase()] ?? 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  });
  return new Promise(resolve => server.listen(PORT, '127.0.0.1', () => resolve(server)));
}

function findChromium() {
  const cacheRoot = path.join(process.env.HOME, '.cache/ms-playwright');
  if (fs.existsSync(cacheRoot)) {
    for (const dir of fs.readdirSync(cacheRoot)) {
      if (!dir.startsWith('chromium-')) continue;
      for (const rel of ['chrome-linux/chrome', 'chrome-linux/headless_shell']) {
        const candidate = path.join(cacheRoot, dir, rel);
        if (fs.existsSync(candidate)) return candidate;
      }
    }
  }
  for (const sys of ['/usr/bin/chromium', '/usr/bin/chromium-browser']) {
    if (fs.existsSync(sys)) return sys;
  }
  throw new Error('No chromium executable found');
}

const worlds = readDeployArtifacts();
fs.mkdirSync(OUT_DIR, { recursive: true });
const server = await serveClone();
// Software WebGL so 3D heroes (aurel) capture the real model, not the
// no-WebGL photo fallback — same flag the behavioral probes use on this box.
const browser = await chromium.launch({ executablePath: findChromium(), args: ['--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: VIEWPORT, deviceScaleFactor: 1 });

let ok = 0;
// Content-hashed filenames (2026-08-19): unhashed thumb URLs ride the Pages
// CDN cache ~10 min after every redeploy — bit us on kiln (08-09) and twice
// today. A hash in the name makes each regeneration a URL no cache has ever
// seen. The plain <folder>.jpg is refreshed too so HTML cached from before
// the manifest still shows current art while its own cache drains.
import { createHash } from 'node:crypto';
const manifest = {};
for (const world of worlds) {
  const url = world.externalHref || `http://127.0.0.1:${PORT}/${world.folder}/`;
  try {
    await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 }).catch(() =>
      page.goto(url, { waitUntil: 'load', timeout: 30000 }));
    await page.waitForTimeout(3600); // let intro animations (and pre-paint gates with 3s dead-man switches) settle
    const shot = await page.screenshot({ type: 'jpeg', quality: 78 });
    const hash = createHash('md5').update(shot).digest('hex').slice(0, 8);
    const hashedName = `${world.folder}.${hash}.jpg`;
    for (const existing of fs.readdirSync(OUT_DIR)) {
      if (existing.startsWith(`${world.folder}.`) && existing.endsWith('.jpg')
          && existing !== `${world.folder}.jpg` && existing !== hashedName) {
        fs.unlinkSync(path.join(OUT_DIR, existing));
      }
    }
    fs.writeFileSync(path.join(OUT_DIR, hashedName), shot);
    fs.writeFileSync(path.join(OUT_DIR, `${world.folder}.jpg`), shot);
    manifest[world.folder] = hashedName;
    ok += 1;
    console.log(`thumb ok  ${world.folder} -> ${hashedName}`);
  } catch (err) {
    console.error(`thumb FAIL ${world.folder}: ${err.message}`);
  }
}

fs.writeFileSync(path.resolve('src/thumbs-manifest.json'),
  JSON.stringify(manifest, null, 2) + '\n');

await browser.close();
server.close();
console.log(`${ok}/${worlds.length} thumbnails written to ${OUT_DIR} (+ src/thumbs-manifest.json)`);
if (ok !== worlds.length) process.exitCode = 1;
