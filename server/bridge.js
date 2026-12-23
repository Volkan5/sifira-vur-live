// SIFIRA VUR - TikTok LIVE bridge
// Connects to a TikTok LIVE room, maps gifts to game actions (config/gifts.json)
// and sends them to the game over a local WebSocket (ws://localhost:8788).
//   npm start                         game + bridge, account chosen in the game
//   npm run live -- kullaniciadi      real TikTok LIVE
//   npm run demo                      fake viewers for testing
import fs from 'node:fs';
import { WebSocketServer } from 'ws';
import { mapGift, readGift, readLike } from './normalize.js';

const CFG_PATH = new URL('../config/gifts.json', import.meta.url);
let cfg = JSON.parse(fs.readFileSync(CFG_PATH, 'utf8'));
fs.watchFile(CFG_PATH, { interval: 1000 }, () => {
  try { cfg = JSON.parse(fs.readFileSync(CFG_PATH, 'utf8')); console.log('[config] yeniden yüklendi'); broadcast({ type: 'config', gifts: cfg.gifts }); }
  catch (e) { console.warn('[config] okunamadı:', e.message); }
});

const args = process.argv.slice(2);
let DEMO = args.includes('--demo');
let username = (args.find((a) => !a.startsWith('--')) || cfg.username || '').replace(/^@/, '').trim();
const port = cfg.port || 8788;

// only pages served from this computer may connect (a random website in the same browser may not)
const localOrigin = (o) => !o || /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(o);
const wss = new WebSocketServer({ port, host: '127.0.0.1', verifyClient: ({ origin }) => localOrigin(origin) });   // this computer only
wss.on('error', (e) => {
  console.error(e.code === 'EADDRINUSE' ? `[ws] ${port} portu dolu: köprü zaten çalışıyor olabilir (demo ve live aynı anda açılamaz).` : `[ws] ${e.message}`);
  process.exit(1);
});
let status = { type: 'status', connected: false, username, demo: DEMO, message: '' };
function broadcast(obj) {
  const s = JSON.stringify(obj);
  for (const c of wss.clients) if (c.readyState === 1) c.send(s);
}
function setStatus(patch) { status = { ...status, ...patch }; broadcast(status); }
wss.on('connection', (ws) => {
  ws.on('error', () => {});
  ws.send(JSON.stringify({ ...status, gifts: cfg.gifts }));
  console.log('[ws] oyun bağlandı');
  // the game's settings screen picks the TikTok account and the demo mode
  ws.on('message', (d) => {
    let m; try { m = JSON.parse(d); } catch { return; }
    if (m.type === 'connect') { const u = String(m.username || '').replace(/^@/, '').trim().slice(0, 40); if (u !== username || DEMO || !stop) start(u, false); else ws.send(JSON.stringify(status)); }
    else if (m.type === 'demo') { if (!!m.on !== DEMO) start(username, !!m.on); }
  });
});
wss.on('listening', () => console.log(`[ws] ws://127.0.0.1:${port} dinleniyor`));

function emitGift(g) {
  const ev = { type: 'gift', user: g.user, avatar: g.avatar, giftName: g.name, diamonds: g.diamonds, count: g.count, ...mapGift(cfg, g.name, g.diamonds) };
  console.log(`[gift] ${g.user} ${g.name} x${g.count} (${g.diamonds} elmas) → ${ev.action}${ev.amount ? ' ' + ev.amount : ''}`);
  broadcast(ev);
}

let stop = null;   // ends whatever runs now
function start(user, demo) {
  stop?.(); stop = null; username = user; DEMO = demo;
  if (demo) { stop = runDemo(); return; }
  if (!user) { setStatus({ connected: false, username: '', demo: false, message: 'kullanıcı adı yok' }); console.log('[tiktok] kullanıcı adı bekleniyor (oyunun ayar ekranından gir)'); return; }
  stop = connectTikTok(user);
}

function runDemo() {
  console.log('[demo] sahte izleyiciler açık');
  setStatus({ connected: true, username: username || 'demo_yayin', demo: true, message: 'demo' });
  const names = ['Ayşe', 'Mert K.', 'Zeyno', 'Kral Ali', 'Deniz', 'Can Bey', 'Elif', 'Usta Hamdi'];
  const pick = (a) => a[(Math.random() * a.length) | 0];
  const a = setInterval(() => broadcast({ type: 'like', user: pick(names), count: 5 + ((Math.random() * 40) | 0) }), 1200);
  const b = setInterval(() => {
    const r = Math.random(), g = r < 0.4 ? cfg.gifts[0] : r < 0.7 ? cfg.gifts[1] : pick(cfg.gifts.filter((x) => x.diamonds <= 100));
    emitGift({ user: pick(names), avatar: '', name: g.name, diamonds: g.diamonds, count: Math.random() < 0.2 ? 5 : 1 });
  }, 5000);
  return () => { clearInterval(a); clearInterval(b); console.log('[demo] kapandı'); };
}

function connectTikTok(user) {
  let dead = false, conn = null, timer = 0, retry = 5000;
  setStatus({ connected: false, username: user, demo: false, message: 'bağlanıyor…' });
  const later = () => { if (!dead) { clearTimeout(timer); timer = setTimeout(go, retry); } };
  (async () => {
    const lib = await import('tiktok-live-connector');
    const Conn = lib.TikTokLiveConnection || lib.WebcastPushConnection;
    const opts = { enableExtendedGiftInfo: true, processInitialData: false };
    if (process.env.TIKTOK_API_KEY) opts.apiKey = process.env.TIKTOK_API_KEY;   // set by serve.js from euler-key.txt, never served
    if (dead) return;
    conn = new Conn(user, opts);
    conn.on('gift', (d) => { if (dead) return; const g = readGift(d); if (g) emitGift(g); });
    conn.on('like', (d) => { if (!dead) broadcast({ type: 'like', ...readLike(d) }); });
    conn.on('error', (e) => { if (!dead) console.warn('[tiktok] hata:', e?.info || e?.exception?.message || e?.message || e); });
    conn.on('disconnected', () => { if (dead) return; setStatus({ connected: false, message: 'bağlantı koptu, yeniden deneniyor' }); later(); });
    conn.on('streamEnd', () => { if (!dead) setStatus({ connected: false, message: 'yayın bitti' }); });
    go();
  })();
  async function go() {
    if (dead || !conn) return;
    try {
      const st = await conn.connect(); if (dead) { conn.disconnect?.(); return; }
      console.log(`[tiktok] @${user} odasına bağlandı (room ${st.roomId})`);
      setStatus({ connected: true, message: 'canlı' }); retry = 5000;
    } catch (e) {
      if (dead) return;
      console.warn('[tiktok] bağlanılamadı:', e.message);
      setStatus({ connected: false, message: /offline|not live|UserOffline/i.test(e.message) ? 'yayın kapalı, yayın açılınca bağlanır' : 'bağlanılamadı, yeniden deneniyor' });
      retry = Math.min(60000, retry * 1.5); later();
    }
  }
  return () => { dead = true; clearTimeout(timer); try { conn?.disconnect?.(); } catch { /* already closed */ } console.log(`[tiktok] @${user} bağlantısı kapatıldı`); };
}

start(username, DEMO);
