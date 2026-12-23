// SIFIRA VUR – one-command launcher for streamers.
// Serves the built game (dist/) and config/ over plain Node http, then starts the TikTok bridge.
//
//   node server/serve.js --ask            → game + bridge, account chosen in the game (BASLAT.bat)
//   node server/serve.js --demo           → fake viewers for testing (DEMO.bat)
//   node server/serve.js kullaniciadi     → live with this username
// Options: --port=5191 (or env PORT; if busy the next free port is used), --no-open (do not open the browser)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { exec } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const major = Number(process.versions.node.split('.')[0]);
if (major < 20) {
  console.error(`Node.js ${process.versions.node} çok eski, en az 20 gerekli: https://nodejs.org`);
  console.error(`Node.js ${process.versions.node} is too old, version 20 or newer is required: https://nodejs.org`);
  process.exit(1);
}

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const CONFIG = path.join(ROOT, 'config');
const KEY_FILE = path.join(ROOT, 'euler-key.txt');

const args = process.argv.slice(2);
const opt = (name) => args.find((a) => a.startsWith(`--${name}=`))?.split('=')[1];
const ASK = args.includes('--ask');
const OPEN = !args.includes('--no-open');
const START_PORT = Number(opt('port') || process.env.PORT || 5191);

// ---------------------------------------------------------------- Euler Stream key (BASLAT.bat)
// TikTok often refuses the anonymous connection; a free key fixes it. The account itself is chosen in the game.
if (ASK && !args.includes('--demo') && !fs.existsSync(KEY_FILE) && !process.env.TIKTOK_API_KEY) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  console.log('');
  console.log('Euler Stream API anahtarı (ücretsiz: https://www.eulerstream.com) – yoksa Enter ile geç');
  console.log('Euler Stream API key (free: https://www.eulerstream.com) – press Enter to skip');
  const key = await new Promise((r) => { rl.question('> ', (a) => r(a.trim())); rl.on('close', () => r('')); });
  rl.close();
  if (key) { fs.writeFileSync(KEY_FILE, key + '\n'); console.log('Anahtar kaydedildi / Key saved (euler-key.txt)'); }
}
if (!process.env.TIKTOK_API_KEY && fs.existsSync(KEY_FILE)) {
  const key = fs.readFileSync(KEY_FILE, 'utf8').trim();
  if (key) process.env.TIKTOK_API_KEY = key;   // read by bridge.js; the file is outside dist/ and config/, so it is never served
}

// ---------------------------------------------------------------- static server
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.webp': 'image/webp', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav',
  '.glb': 'model/gltf-binary', '.hdr': 'image/vnd.radiance', '.woff2': 'font/woff2',
};

function resolveFile(urlPath) {
  let p;
  try { p = decodeURIComponent(urlPath.split('?')[0]); } catch { return null; }
  const isConfig = p.startsWith('/config/');
  const base = isConfig ? CONFIG : DIST;
  const rel = isConfig ? p.slice('/config/'.length) : (p === '/' ? 'index.html' : p.slice(1));
  const file = path.resolve(base, rel);
  if (file !== base && !file.startsWith(base + path.sep)) return null;   // no ../ escapes
  return { file, isConfig };
}

const server = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
  const r = resolveFile(req.url || '/');
  if (!r) { res.writeHead(400); return res.end(); }
  fs.stat(r.file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('404'); }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(r.file).toLowerCase()] || 'application/octet-stream',
      'Content-Length': st.size,
      'Cache-Control': r.isConfig || r.file.endsWith('index.html') ? 'no-cache' : 'max-age=3600',
    });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(r.file).pipe(res);
  });
});

function listen(port, triesLeft) {
  return new Promise((resolve, reject) => {
    const onErr = (e) => {
      server.off('listening', onOk);
      if (e.code === 'EADDRINUSE' && triesLeft > 0) {
        console.log(`[web] ${port} portu dolu, ${port + 1} deneniyor / port ${port} busy, trying ${port + 1}`);
        resolve(listen(port + 1, triesLeft - 1));
      } else reject(e);
    };
    const onOk = () => { server.off('error', onErr); resolve(port); };
    server.once('error', onErr);
    server.once('listening', onOk);
    server.listen(port, '127.0.0.1');
  });
}

if (!fs.existsSync(path.join(DIST, 'index.html'))) {
  console.error('dist/index.html bulunamadı: paketi eksiksiz çıkardığından emin ol / dist/index.html missing: extract the whole zip');
  process.exit(1);
}

let port;
try { port = await listen(START_PORT, 10); }
catch (e) { console.error(`[web] sunucu başlatılamadı / server failed: ${e.message}`); process.exit(1); }
const url = `http://localhost:${port}/`;
console.log('');
console.log('==============================================================');
console.log(`  SIFIRA VUR hazır / ready:  ${url}`);
console.log('  Bu pencereyi yayın boyunca AÇIK bırak / keep this window OPEN');
console.log('  Kapatmak için / to stop: Ctrl+C veya pencereyi kapat');
console.log('==============================================================');
console.log('');

// ---------------------------------------------------------------- TikTok bridge (ws://127.0.0.1:8788)
await import('./bridge.js');

if (OPEN) {
  const cmd = process.platform === 'win32' ? `start "" "${url}"` : process.platform === 'darwin' ? `open "${url}"` : `xdg-open "${url}"`;
  exec(cmd, () => {});
}
