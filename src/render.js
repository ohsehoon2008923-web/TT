const fs = require('fs'), path = require('path');
const { createCanvas, loadImage, GlobalFonts } = require('@napi-rs/canvas');
const ASSETS = path.join(__dirname, '..', 'assets');
// 호스팅 서버에는 한글 글꼴이 없어서 함께 넣은 글꼴을 사용
GlobalFonts.registerFromPath(path.join(ASSETS, 'fonts', 'korean-bold.otf'), 'BotKR');
const font = n => `bold ${n}px BotKR`;
const png = c => c.toBuffer('image/png');

function box(x, l, t, w, h, r, fill) { x.beginPath(); x.roundRect(l, t, w, h, r); x.fillStyle = fill; x.fill(); }
function text(x, s, px, py, size, color = '#14325c', align = 'left', max) {
  x.font = font(size); x.fillStyle = color; x.textAlign = align; x.textBaseline = 'middle';
  if (max) while (s.length > 1 && x.measureText(s).width > max) s = s.slice(0, -2) + '…';
  x.fillText(s, px, py);
}
function circle(x, cx, cy, r, fill) { x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fillStyle = fill; x.fill(); }

// ---- 사용자가 준 이미지 위에 글자 올리기 (assets 파일을 바꾸면 바로 반영) ----
async function base(file) {
  const img = await loadImage(path.join(ASSETS, file));
  const c = createCanvas(img.width, img.height), x = c.getContext('2d');
  x.drawImage(img, 0, 0);
  return { c, x, w: img.width, h: img.height };
}
async function attend(name, order, streak) {
  const { c, x, w, h } = await base('attend.jpg');
  box(x, w * 0.14, h * 0.015, w * 0.72, 56, 28, 'rgba(20,50,92,.9)');
  text(x, `${name}님 ${order}번째 · ${streak}일 연속`, w / 2, h * 0.015 + 29, 28, '#fff', 'center', w * 0.68);
  return png(c);
}
async function attendList(names) {
  const { c, x, w, h } = await base('attend_list.jpg');
  x.scale(w / 846, h / 601);
  box(x, 418, 308, 232, 218, 6, '#fff'); // 원본의 "오늘 출석!" 글자 덮기
  [328, 372, 416, 461, 506].forEach((y, i) => {
    circle(x, 448, y, 9, '#4a90e2');
    text(x, names[i] || '-', 470, y, 24, '#14325c', 'left', 175);
  });
  return png(c);
}
async function chatRank(list) {
  const { c, x, w, h } = await base('chat_rank.jpg');
  x.scale(w / 986, h / 429);
  const max = list[0]?.chats || 1;
  for (let i = 0; i < 5; i++) {
    const y = 197 + i * 42, u = list[i];
    box(x, 602, y - 18, 218, 36, 14, '#eef5ff');
    if (u) box(x, 602, y - 18, Math.max(28, 218 * u.chats / max), 36, 14, '#bcd7ff');
    text(x, u ? u.name : '-', 616, y, 24, '#14325c', 'left', 110);
    if (u) text(x, `${u.chats}회`, 810, y, 24, '#14325c', 'right');
  }
  return png(c);
}

// 열매: assets/fruits/<이름>.png 를 바꾸면 그림이 바뀜
async function fruit(item, grade, color, price) {
  const file = path.join(ASSETS, 'fruits', `${item.name}.png`);
  if (!fs.existsSync(file)) return null;
  const img = await loadImage(file);
  const c = createCanvas(600, 720), x = c.getContext('2d');
  box(x, 0, 0, 600, 720, 0, color); box(x, 18, 18, 564, 684, 30, '#f5f9ff');
  const s = Math.min(460 / img.width, 460 / img.height);
  x.drawImage(img, 300 - img.width * s / 2, 265 - img.height * s / 2, img.width * s, img.height * s);
  text(x, item.name, 300, 535, 40, '#14325c', 'center', 520);
  box(x, 220, 572, 160, 46, 23, color); text(x, grade, 300, 596, 25, '#fff', 'center');
  text(x, `오늘 시세 ${price}원`, 300, 660, 30, '#3a4a68', 'center');
  return png(c);
}

module.exports = { attend, attendList, chatRank, fruit };
