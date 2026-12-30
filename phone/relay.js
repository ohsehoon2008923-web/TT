// 안드로이드 폰(Termux)에서 실행: Iris ↔ 호스팅 서버 중계
// BOT_URL=https://내주소.apps.bot-hosting.cloud BRIDGE_KEY=비밀키 node relay.js
const http = require('http');
const { BOT_URL, BRIDGE_KEY, IRIS_URL = 'http://127.0.0.1:3000' } = process.env;
if (!BOT_URL || !BRIDGE_KEY) { console.log('BOT_URL 과 BRIDGE_KEY 를 설정하세요'); process.exit(1); }

async function post(url, body, headers = {}) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body, signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r;
}
let queue = Promise.resolve();
http.createServer((req, res) => {
  const chunks = [];
  req.on('data', c => chunks.push(c));
  req.on('end', () => {
    res.end('ok');
    const body = Buffer.concat(chunks).toString();
    queue = queue.then(async () => {
      const out = await (await post(`${BOT_URL.replace(/\/$/, '')}/webhook`, body, { 'x-bot-key': BRIDGE_KEY })).json();
      const reply = (type, data) => post(`${IRIS_URL}/reply`, JSON.stringify({ type, room: out.room, data }));
      if (out.text) await reply('text', out.text);
      for (const img of out.images) await reply('image', img);
    }).catch(e => console.log('중계 실패:', e.message));
  });
}).listen(5000, '127.0.0.1', () => console.log('중계 대기: http://127.0.0.1:5000/webhook'));
