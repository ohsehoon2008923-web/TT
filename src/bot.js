const D = require('./data'), R = require('./render'), store = require('./db'), games = require('./games');

const CATS = {
  fish: { label: '물고기', list: D.fish, bag: 'fish' },
  ores: { label: '광물', list: D.ores, bag: 'ores' },
  mats: { label: '소재', bag: 'mats' },
  fruits: { label: '열매', list: D.fruits, bag: 'fruits' },
  weapons: { label: '무기', list: D.weapons, bag: 'weapons' },
};
const ALIAS = { 물고기: 'fish', 광물: 'ores', 광석: 'ores', 소재: 'mats', 열매: 'fruits', 무기: 'weapons' };
const COST = { fruits: 3000, weapons: 1000 };

const newCode = () => require('crypto').randomInt(0, 1e8).toString().padStart(8, '0');
if (!store.db.authCode) { store.db.authCode = newCode(); store.save(); }

const value = (cat, it) => D.price(cat, it, it.size ? 0.5 + it.ratio : 1) * (cat === 'weapons' ? 1 + (it.level || 0) ** 2 * 0.5 : 1) | 0;
const out = (text, ...images) => ({ text, images: images.filter(Boolean) });
const list = (head, rows) => out([head, ...rows].join('\n'));

function cooldown(u, key, sec) {
  const left = (u.cool[key] || 0) - Date.now();
  if (left > 0) throw new Error(`${Math.ceil(left / 1000)}초 후에 다시 해주세요.`);
  u.cool[key] = Date.now() + sec * 1000;
}
function addItem(u, cat, item) {
  if (u[cat].length >= 100) throw new Error(`${CATS[cat].label} 가방이 가득 찼습니다(100칸). ?${CATS[cat].label}판매 전체`);
  u[cat].push(item);
  const k = `${cat}:${item.name}`; if (!u.dex.includes(k)) u.dex.push(k);
}
function sized(item, min, max, unit) {
  const ratio = Math.random();
  return { name: item.name, grade: item.grade, size: `${(min + (max - min) * ratio).toFixed(1)}${unit}`, ratio };
}

async function gather(kind, u) {
  if (kind === '낚시') {
    cooldown(u, kind, 5);
    const f = D.roll(D.fish), it = sized(f, 5 + f.grade * 10, 40 + f.grade * 60, 'cm');
    addItem(u, 'fish', it);
    return out(`🎣 [${D.GRADES[f.grade]}] ${f.name} ${it.size}\n현재 가치 ${value('fish', it)}원`);
  }
  if (kind === '광질') {
    cooldown(u, kind, 5);
    const o = D.roll(D.ores), it = sized(o, 1, 50 + o.grade * 30, 'cm');
    addItem(u, 'ores', it);
    return out(`⛏ [${D.GRADES[o.grade]}] ${o.name} ${it.size}\n현재 가치 ${value('ores', it)}원`);
  }
  cooldown(u, kind, 8);
  const m = D.roll(D.monsters), drops = D.dropsOf(m);
  if (u.mats.length + drops.length > 100) throw new Error('소재 가방이 가득 찼습니다. ?소재판매 전체');
  drops.forEach(d => addItem(u, 'mats', d));
  const k = `monsters:${m.name}`; if (!u.dex.includes(k)) u.dex.push(k);
  const names = drops.map(d => d.name.split('의 ').pop()).join(', ');
  return out(`⚔ [${D.GRADES[m.grade]}] ${m.name} 처치!\n획득: ${names}`);
}

async function draw(cat, u) {
  if (u.money < COST[cat]) throw new Error(`${COST[cat]}원이 필요합니다. (보유 ${u.money}원)`);
  cooldown(u, cat, 3);
  const base = D.roll(CATS[cat].list), it = { name: base.name, grade: base.grade, id: base.id, level: 0 };
  addItem(u, cat, it); u.money -= COST[cat];
  return out(`🎁 [${D.GRADES[base.grade]}] ${base.name} 획득! (-${COST[cat]}원)\n시세 ${value(cat, it)}원 · 보유 ${u.money}원`,
    cat === 'fruits' ? await R.fruit(base, D.GRADES[base.grade], D.GRADE_COLOR[base.grade], value(cat, it)) : null);
}

function bag(cat, u, page = 1) {
  const items = u[cat], pages = Math.max(1, Math.ceil(items.length / 10));
  page = Math.min(pages, Math.max(1, page | 0));
  const rows = items.slice((page - 1) * 10, page * 10).map((it, i) =>
    `${(page - 1) * 10 + i + 1}. [${D.GRADES[it.grade]}] ${it.level ? `+${it.level} ` : ''}${it.name} ${it.size || ''} ${value(cat, it)}원`);
  return list(`${u.name}님의 ${CATS[cat].label} 가방 ${page}/${pages}`, rows.length ? rows : ['비어 있습니다']);
}

function sell(cat, u, what) {
  if (what !== '전체' && !(Number(what) >= 1 && Number.isInteger(Number(what)) && Number(what) <= u[cat].length))
    return out(`?${CATS[cat].label}판매 번호 또는 전체`);
  const sold = what === '전체' ? u[cat].splice(0) : u[cat].splice(Number(what) - 1, 1);
  const total = sold.reduce((s, it) => s + value(cat, it), 0);
  u.money += total;
  return out(`${sold.length}개 판매 +${total}원 (보유 ${u.money}원)`);
}

function market(cat, u, q) {
  let items;
  if (cat === 'mats') items = [...new Map(u.mats.map(m => [m.name, m])).values()];
  else items = CATS[cat].list;
  if (q) items = items.filter(i => i.name.includes(q));
  else if (cat !== 'mats') items = [...items].sort((a, b) => D.price(cat, b) - D.price(cat, a));
  const rows = items.slice(0, 10).map(i => `[${D.GRADES[i.grade]}] ${i.name} ${D.price(cat, i)}원 (${D.trend(cat, i)}%)`);
  return list(`오늘의 ${CATS[cat].label} 시세`, rows.length ? rows : ['해당 항목 없음']);
}

async function enhance(u, idx) {
  const it = u.weapons[Number(idx) - 1];
  if (!it) return out('?무기강화 가방번호');
  const lv = it.level || 0;
  if (lv >= 15) return out('최대 +15입니다.');
  const cost = 200 * (lv + 1);
  if (u.money < cost) return out(`강화비 ${cost}원이 부족합니다.`);
  cooldown(u, '강화', 2);
  u.money -= cost;
  const rate = Math.max(10, 95 - lv * 6), ok = Math.random() * 100 < rate;
  if (ok) it.level = lv + 1; else if (lv >= 7) it.level = lv - 1;
  return out(`${ok ? '✨ 강화 성공' : '💥 강화 실패'} → +${it.level || 0} ${it.name}\n비용 ${cost}원 · 확률 ${rate}%\n가치 ${value('weapons', it)}원 · 보유 ${u.money}원`);
}

function dex(u, kind, page = 1) {
  const all = { 물고기: D.fish, 몬스터: D.monsters, 광물: D.ores, 무기: D.weapons, 열매: D.fruits }[kind];
  const cat = { 물고기: 'fish', 몬스터: 'monsters', 광물: 'ores', 무기: 'weapons', 열매: 'fruits' }[kind];
  const pages = Math.ceil(all.length / 10); page = Math.min(pages, Math.max(1, page | 0));
  const have = new Set(u.dex);
  const got = u.dex.filter(k => k.startsWith(cat + ':')).length;
  const rows = all.slice((page - 1) * 10, page * 10).map(i => `${i.id + 1}. [${D.GRADES[i.grade]}] ${i.name} ${have.has(`${cat}:${i.name}`) ? '✓' : ''}`);
  return list(`${kind} 도감 ${got}/${all.length} (${page}/${pages}쪽)`, rows);
}

// ---- 관리 ----
function findTarget(roomId, name) {
  const found = Object.entries(store.room(roomId).users).filter(([, v]) => v.name === name);
  if (found.length !== 1) throw new Error(found.length ? '같은 닉네임이 여러 명입니다.' : '대상이 없습니다. (한 번이라도 채팅한 사람만 가능)');
  return found[0];
}
function admin(cmd, args, roomId, userId, config) {
  if (!config.adminIds.includes(userId)) return out('관리자 전용 명령입니다.');
  if (cmd === '인증코드') { console.log('인증코드:', store.db.authCode); return out('인증코드를 서버 콘솔에 출력했습니다.'); }
  if (cmd === '가리기') return out('👇 가리기' + '\n'.repeat(60) + '👆');
  const mins = cmd === '채금' ? Number(args.at(-1)) : 0;
  const name = (cmd === '채금' ? args.slice(0, -1) : args).join(' ').replace(/^@/, '');
  if (!name || (cmd === '채금' && !(mins > 0))) return out(cmd === '채금' ? '?채금 닉네임 분' : `?${cmd} 닉네임`);
  const [id, t] = findTarget(roomId, name);
  if (config.adminIds.includes(id)) return out('관리자는 대상이 될 수 없습니다.');
  if (cmd === '밴') t.banned = true;
  if (cmd === '밴해제') { t.banned = false; t.muteUntil = 0; }
  if (cmd === '채금') t.muteUntil = Date.now() + mins * 60000;
  return out(cmd === '밴' ? `🚫 ${name}님은 이제 봇을 사용할 수 없습니다.` : cmd === '밴해제' ? `${name}님 밴/채금 해제` : `🤐 ${name}님 ${mins}분 채팅금지`);
}

const HELP = `[명령어]
?낚시 ?사냥 ?광질
?물고기가방 ?광물가방 ?소재가방 ?열매가방 ?무기가방
?○○판매 번호|전체  ?○○시세 [이름]
?열뽑 ?무기뽑기 ?무기강화 번호
?무기도감 ?물고기도감 ?광물도감 ?몬스터도감 ?열매도감 [쪽]
?출석 ?출석리스트 ?채팅순위 ?내정보
?인증 코드  ?게임  ?보룸켜기 제목  ?노래켜기 제목
[관리] ?밴 ?밴해제 ?채금 닉 분 ?가리기 ?인증코드`;

async function route(msg, roomId, userId, u, config, textOnly) {
  const [cmd, ...args] = msg.slice(1).trim().split(/\s+/);
  const room = store.room(roomId);
  let m;
  if (['밴', '밴해제', '채금', '가리기', '인증코드'].includes(cmd)) return admin(cmd, args, roomId, userId, config);
  if (['낚시', '사냥', '광질'].includes(cmd)) return gather(cmd, u);
  if (cmd === '열뽑') return draw('fruits', u);
  if (cmd === '무기뽑기') return draw('weapons', u);
  if (cmd === '무기강화') return enhance(u, args[0]);
  if ((m = cmd.match(/^(물고기|광물|광석|소재|열매|무기)(가방|판매|시세)$/))) {
    const cat = ALIAS[m[1]];
    if (m[2] === '가방') return bag(cat, u, args[0]);
    if (m[2] === '판매') return sell(cat, u, args[0]);
    return market(cat, u, args.join(' '));
  }
  if ((m = cmd.match(/^(물고기|몬스터|광물|무기|열매)도감$/))) return dex(u, m[1], args[0]);
  if (cmd === '출석') {
    const day = D.today(), list = (room.attend[day] ||= []);
    if (list.includes(userId)) return out(`${u.name}님은 이미 출석했어요. (${list.indexOf(userId) + 1}번째)`);
    const yesterday = new Date(Date.parse(day) - 864e5).toISOString().slice(0, 10);
    u.streak = u.lastAttend === yesterday ? u.streak + 1 : 1; u.lastAttend = day;
    list.push(userId);
    const reward = 1000 + Math.min(u.streak, 30) * 100; u.money += reward;
    return out(`✅ 출석 완료! +${reward}원`, await R.attend(u.name, list.length, u.streak));
  }
  if (cmd === '출석리스트') {
    const list = (room.attend[D.today()] || []).map(id => room.users[id].name);
    if (textOnly) return out([`오늘 출석 ${list.length}명`, ...list.slice(0, 30).map((n, i) => `${i + 1}위 ${n}`)].join('\n'));
    return out(`오늘 출석 ${list.length}명`, await R.attendList(list));
  }
  if (cmd === '채팅순위') {
    const top = Object.values(room.users).sort((a, b) => b.chats - a.chats).slice(0, 5);
    if (textOnly) return out(['채팅순위', ...top.map((t, i) => `${i + 1}위 ${t.name} ${t.chats}회`)].join('\n'));
    return out('', await R.chatRank(top));
  }
  if (cmd === '내정보') return out(`${u.name}\n💰 ${u.money}원 · 채팅 ${u.chats}회 · 연속출석 ${u.streak}일 · ${u.verified ? '인증됨' : '미인증'}`);
  if (cmd === '인증') {
    if (u.verified) return out('이미 인증되었습니다.');
    cooldown(u, '인증', 30);
    if (args[0] !== store.db.authCode) return out('코드가 틀렸습니다. 30초 후 다시 시도하세요.');
    u.verified = true; store.db.authCode = newCode();
    console.log('새 인증코드:', store.db.authCode);
    return out(`✅ ${u.name}님 인증 완료`);
  }
  if (cmd === '보룸켜기') return out(args.length ? `📢 보이스룸 안내\n제목: ${args.join(' ')}\n${u.name}님이 요청했어요. 방장님, 보이스룸을 열어주세요!` : '?보룸켜기 제목');
  if (cmd === '노래켜기') return out(args.length ? `🎵 ${args.join(' ')}\nhttps://www.youtube.com/results?search_query=${encodeURIComponent(args.join(' '))}` : '?노래켜기 제목');
  if (cmd === '도움말' || cmd === '명령어') return out(HELP);
  const g = await games.play(cmd, args, u, `${roomId}:${userId}`);
  return g ? out(g.filter(Boolean).join('\n')) : null;
}

async function handle({ msg, room, sender, userId, textOnly }, config) {
  if (!msg || !room) return null;
  const id = String(userId || sender);
  const u = store.user(room, id, sender);
  if (u.muteUntil > Date.now()) return out(`🤐 ${sender}님은 채팅금지 중입니다. (${Math.ceil((u.muteUntil - Date.now()) / 60000)}분 남음)`);
  u.chats++;
  try {
    if (!msg.startsWith('?') || u.banned) return null;
    return await route(msg, room, id, u, config, textOnly);
  } catch (e) {
    return out(e.message);
  } finally {
    store.save();
  }
}

module.exports = { handle };
