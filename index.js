const fs = require('fs'), path = require('path'), http = require('http');
const { handle } = require('./src/bot');

const cfgPath = path.join(__dirname, 'config.json');
if (!fs.existsSync(cfgPath)) fs.copyFileSync(path.join(__dirname, 'config.example.json'), cfgPath);
const config = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
// 호스팅 서버: 환경변수가 설정 파일보다 우선
const KEY = process.env.BRIDGE_KEY || '';
if (process.env.ADMIN_IDS) config.adminIds = process.env.ADMIN_IDS.split(',').map(s => s.trim());
config.port = Number(process.env.SERVER_PORT || config.port);
if (process.env.SERVER_PORT && KEY.length < 16) { console.error('환경변수 BRIDGE_KEY 를 16자 이상으로 설정하세요.'); process.exit(1); }

async function send(roomId, res) {
  const post = body => fetch(`${config.irisUrl}/reply`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    .then(r => { if (!r.ok) console.error('전송 실패', r.status); });
  if (res.text) await post({ type: 'text', room: roomId, data: res.text });
  for (const img of res.images) await post({ type: 'image', room: roomId, data: img.toString('base64') });
}

if (process.argv.includes('--console')) {
  // 카톡 없이 PC에서 시험: 이미지는 out 폴더에 저장
  const rl = require('readline').createInterface({ input: process.stdin });
  const outDir = path.join(__dirname, 'out'); fs.mkdirSync(outDir, { recursive: true });
  config.adminIds = ['console'];
  let n = 0, chain = Promise.resolve();
  console.log('명령을 입력하세요. 예: ?도움말');
  rl.on('line', line => chain = chain.then(async () => {
    const res = await handle({ msg: line, room: 'test', sender: '방장', userId: 'console' }, config);
    if (!res) return;
    console.log(res.text);
    for (const img of res.images) { const f = path.join(outDir, `${++n}.png`); fs.writeFileSync(f, img); console.log('이미지 →', f); }
  }));
} else {
  let queue = Promise.resolve();
  http.createServer((req, rsp) => {
    const ip = (req.socket.remoteAddress || '').replace('::ffff:', '');
    // 관리자 위조 방지: 허용한 폰 IP의 요청만 받음
    const allowed = KEY ? req.headers['x-bot-key'] === KEY : ['127.0.0.1', '::1', ...config.allowIps].includes(ip);
    if (req.method !== 'POST' || !allowed) { console.log('차단된 요청:', ip); rsp.statusCode = 403; return rsp.end(); }
    let body = '';
    req.on('data', c => { body += c; if (body.length > 1e6) req.destroy(); });
    req.on('end', () => {
      try {
        const d = JSON.parse(body);
        const roomId = String(d.json?.chat_id ?? d.room);
        const userId = d.json?.user_id ?? d.userId;
        if (!KEY) rsp.end('ok');
        queue = queue.then(async () => {
          const res = await handle({ msg: d.msg, room: roomId, sender: d.sender, userId, textOnly: d.textOnly === true }, config);
          if (userId && String(d.msg).startsWith('?내정보')) console.log('사용자 ID:', d.sender, String(userId));
          // 중계기 방식: 답장을 응답에 담아 폰으로 돌려보냄
          if (KEY) rsp.end(JSON.stringify({ room: roomId, text: res?.text || '', images: (res?.images || []).map(i => i.toString('base64')) }));
          else if (res) await send(roomId, res);
        }).catch(e => { console.error(e); if (!rsp.writableEnded) { rsp.statusCode = 500; rsp.end(); } });
      } catch { rsp.statusCode = 400; rsp.end('bad request'); }
    });
  }).listen(config.port, config.host, () => console.log(`봇 대기 중: http://${config.host}:${config.port}/webhook  (Iris: ${config.irisUrl})`));
}
