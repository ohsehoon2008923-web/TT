// 미니게임. 돈을 거는 게임은 게임머니만 사용
const D = require('./data');
const row = items => `[ ${items.join(' | ')} ]`;
const board = (cells, cols) => cells.map((c, i) => String(c).padStart(2, ' ') + ((i + 1) % cols ? ' | ' : '\n')).join('').trimEnd();
const pending = new Map(); // 방+사용자별 진행 중인 게임
const int = (a, b) => Math.floor(D.rand(a, b + 1));
const WORDS = [['과일', '바나나'], ['과일', '복숭아'], ['동물', '코끼리'], ['동물', '고양이'], ['음식', '떡볶이'], ['음식', '비빔밥'], ['나라', '대한민국'], ['물건', '냉장고'], ['장소', '도서관'], ['자연', '무지개'], ['직업', '소방관'], ['운동', '배드민턴']];
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const chosung = w => [...w].map(c => CHO[Math.floor((c.charCodeAt(0) - 0xac00) / 588)] ?? c).join('');

function bet(u, raw) {
  const n = raw === '올인' ? u.money : Number(raw ?? 100);
  if (!Number.isInteger(n) || n < 10) throw new Error('10원 이상의 금액을 적어주세요.');
  if (n > u.money) throw new Error(`돈이 부족합니다. (보유 ${u.money}원)`);
  return n;
}
function settle(u, b, mult) { const gain = Math.round(b * mult) - b; u.money += gain; return `${gain >= 0 ? '+' : ''}${gain}원 (보유 ${u.money}원)`; }
const cardValue = hand => { let s = hand.reduce((a, c) => a + Math.min(c, 10) + (c === 1 ? 10 : 0), 0); let aces = hand.filter(c => c === 1).length; while (s > 21 && aces--) s -= 10; return s; };
const face = c => ({ 1: 'A', 11: 'J', 12: 'Q', 13: 'K' }[c] || String(c));
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const winner = b => LINES.find(([a, c, d]) => b[a] && b[a] === b[c] && b[c] === b[d]);

const LIST = '주사위 [돈] · 동전 앞/뒤 [돈] · 홀짝 홀/짝 [돈] · 슬롯 [돈] · 룰렛 빨/검/초 [돈] · 경마 1~4 [돈] · 하이로우 하/이 [돈] · 블랙잭 [돈]→히트/스탠드 · 가위바위보 가위/바위/보 · 복권 · 사다리 이름1 이름2.. · 숫자맞추기 · 야구 · 초성퀴즈 · 산수퀴즈 · 타자 · 틱택토 · 지뢰찾기 · 운세 · 골라 A B C';

async function play(cmd, args, u, key) {
  const [a, b] = args;
  switch (cmd) {
    case '주사위': { const n = bet(u, a); const me = int(1, 6), bot = int(1, 6); return [`나 ${me} : ${bot} 봇\n${settle(u, n, me > bot ? 2 : me === bot ? 1 : 0)}`]; }
    case '동전': case '홀짝': {
      const opts = cmd === '동전' ? ['앞', '뒤'] : ['홀', '짝'];
      if (!opts.includes(a)) return [`?${cmd} ${opts.join('/')} [돈]`];
      const n = bet(u, b), r = D.pick(opts);
      return [`결과: ${r}\n${settle(u, n, r === a ? 1.95 : 0)}`];
    }
    case '슬롯': {
      const n = bet(u, a), r = [0, 1, 2].map(() => D.pick(['7', '★', '♥', '♣', '♦']));
      const same = new Set(r).size;
      return [`${r.join(' ')}\n${settle(u, n, same === 1 ? (r[0] === '7' ? 10 : 6) : same === 2 ? 1.2 : 0)}`];
    }
    case '룰렛': {
      if (!['빨', '검', '초'].includes(a)) return ['?룰렛 빨/검/초 [돈]'];
      const n = bet(u, b), num = int(0, 36), col = num === 0 ? '초' : num % 2 ? '빨' : '검';
      return [`${num}번 ${col}\n${settle(u, n, col === a ? (col === '초' ? 30 : 1.95) : 0)}`];
    }
    case '경마': {
      const h = Number(a); if (![1, 2, 3, 4].includes(h)) return ['?경마 1~4 [돈]'];
      const n = bet(u, b), order = [1, 2, 3, 4].sort(() => Math.random() - 0.5);
      return [`우승: ${order[0]}번\n${settle(u, n, order[0] === h ? 3.8 : 0)}`];
    }
    case '하이로우': {
      if (!['하', '이'].includes(a)) return ['?하이로우 하(낮음)/이(높음) [돈]'];
      const n = bet(u, b), x = int(2, 12); let y; do y = int(1, 13); while (y === x);
      return [`${face(x)} → ${face(y)}\n${settle(u, n, (a === '이') === (y > x) ? 1.8 : 0)}`];
    }
    case '블랙잭': {
      if (pending.get(key)?.type === 'bj') return ['이미 진행 중입니다. ?히트 또는 ?스탠드'];
      const n = bet(u, a); u.money -= n;
      const g = { type: 'bj', n, me: [int(1, 13), int(1, 13)], bot: [int(1, 13)] }; pending.set(key, g);
      return [`합 ${cardValue(g.me)} · 딜러 ${face(g.bot[0])}\n?히트 / ?스탠드`, '내 카드 ' + row(g.me.map(face))];
    }
    case '히트': case '스탠드': {
      const g = pending.get(key); if (g?.type !== 'bj') return ['먼저 ?블랙잭 [돈]'];
      if (cmd === '히트') { g.me.push(int(1, 13)); if (cardValue(g.me) <= 21) return [`합 ${cardValue(g.me)}\n?히트 / ?스탠드`, '내 카드 ' + row(g.me.map(face))]; }
      else while (cardValue(g.bot) < 17) g.bot.push(int(1, 13));
      pending.delete(key);
      const m = cardValue(g.me), d = cardValue(g.bot), mult = m > 21 ? 0 : d > 21 || m > d ? 2 : m === d ? 1 : 0;
      u.money += g.n * mult;
      return [`나 ${m} : ${d} 딜러 → ${mult === 2 ? '승리' : mult === 1 ? '무승부' : '패배'} (보유 ${u.money}원)`, '내 카드 ' + row(g.me.map(face))];
    }
    case '가위바위보': {
      const o = ['가위', '바위', '보']; if (!o.includes(a)) return ['?가위바위보 가위/바위/보'];
      const bot = D.pick(o), d = (o.indexOf(a) - o.indexOf(bot) + 3) % 3; if (d === 1) u.money += 50;
      return [`${a} vs ${bot} → ${['무승부', '승리 +50원', '패배'][d]}`];
    }
    case '복권': {
      if (u.money < 200) return ['복권은 200원입니다.'];
      const r = Math.random(), win = r < 0.001 ? 50000 : r < 0.02 ? 3000 : r < 0.3 ? 250 : 0; u.money += win - 200;
      return [win ? `당첨 ${win}원!` : '꽝'];
    }
    case '사다리': {
      if (args.length < 2 || args.length > 8) return ['?사다리 이름1 이름2 ... (2~8명)'];
      const lose = D.pick(args);
      return [`당첨(벌칙): ${lose}`, args.map(n => `${n} → ${n === lose ? '당첨!' : '통과'}`).join('\n')];
    }
    case '운세': {
      const list = ['대길: 뭘 해도 되는 날', '길: 작은 행운이 있어요', '중길: 무난한 하루', '소길: 천천히 가면 좋아요', '주의: 말 한마디 조심'];
      const t = list[D.hash(D.today() + key) % list.length];
      return [t];
    }
    case '골라': return [args.length ? `선택: ${D.pick(args)}` : '?골라 짜장 짬뽕'];
    case '숫자맞추기': pending.set(key, { type: 'num', answer: int(1, 100), tries: 0 }); return ['1~100 중 하나! ?정답 숫자'];
    case '야구': { const d = [...'123456789'].sort(() => Math.random() - 0.5).slice(0, 3).join(''); pending.set(key, { type: 'ball', answer: d, tries: 0 }); return ['서로 다른 3자리! ?정답 123']; }
    case '초성퀴즈': { const [cat, w] = D.pick(WORDS); pending.set(key, { type: 'quiz', answer: w, reward: 100 }); return [`[${cat}] ?정답 단어`, row([...chosung(w)])]; }
    case '산수퀴즈': { const x = int(11, 99), y = int(2, 9), z = int(1, 99); pending.set(key, { type: 'quiz', answer: String(x * y + z), reward: 100 }); return [`${x} × ${y} + ${z} = ?  (?정답 숫자)`]; }
    case '타자': { const s = D.pick(['푸른 바다에 고래가 헤엄친다', '오늘도 즐거운 하루 되세요', '고양이가 창밖을 바라본다']); pending.set(key, { type: 'type', answer: s, at: Date.now() }); return [`?정답 뒤에 따라 입력!\n${s}`]; }
    case '틱택토': {
      const g = { type: 'ttt', board: Array(9).fill('') }; pending.set(key, g);
      return ['?정답 1~9 로 O를 놓으세요', board(g.board.map((v, i) => v || i + 1), 3)];
    }
    case '지뢰찾기': {
      const mines = new Set(); while (mines.size < 4) mines.add(int(1, 25));
      pending.set(key, { type: 'mine', mines, open: new Set() });
      return ['지뢰 4개. ?정답 1~25', board([...Array(25)].map((_, i) => i + 1), 5)];
    }
    case '정답': return answer(args.join(' '), u, key);
    case '게임': return [LIST];
    default: return null;
  }
}

function answer(s, u, key) {
  const g = pending.get(key); if (!g || g.type === 'bj') return ['진행 중인 문제가 없습니다.'];
  const done = (msg, reward = 0, img) => { pending.delete(key); u.money += reward; return [reward ? `${msg} +${reward}원` : msg, img]; };
  if (g.type === 'quiz') return s === g.answer ? done('정답!', g.reward) : ['땡! 다시 도전'];
  if (g.type === 'type') return s === g.answer ? done(`성공! ${((Date.now() - g.at) / 1000).toFixed(1)}초`, 100) : ['틀렸어요'];
  if (g.type === 'num') {
    const n = Number(s); if (!Number.isInteger(n)) return ['숫자를 적어주세요']; g.tries++;
    return n === g.answer ? done(`${g.tries}번 만에 정답!`, Math.max(50, 500 - g.tries * 50)) : [n < g.answer ? '더 큰 수' : '더 작은 수'];
  }
  if (g.type === 'ball') {
    if (!/^[1-9]{3}$/.test(s) || new Set(s).size < 3) return ['서로 다른 숫자 3개']; g.tries++;
    const st = [...s].filter((c, i) => g.answer[i] === c).length, bl = [...s].filter(c => g.answer.includes(c)).length - st;
    return st === 3 ? done(`${g.tries}번 만에 홈런!`, Math.max(100, 1000 - g.tries * 100)) : [`${st}스트라이크 ${bl}볼`];
  }
  const n = Number(s);
  if (g.type === 'mine') {
    if (!(n >= 1 && n <= 25) || !Number.isInteger(n) || g.open.has(n)) return ['열지 않은 칸 번호(1~25)'];
    g.open.add(n);
    const cells = over => [...Array(25)].map((_, i) => over && g.mines.has(i + 1) ? '×' : g.open.has(i + 1) ? '✓' : String(i + 1));
    if (g.mines.has(n)) return done('지뢰! 게임 종료', 0, board(cells(true), 5));
    if (g.open.size === 21) return done('모두 피했습니다!', 1000, board(cells(true), 5));
    return [`안전! (${g.open.size}/21)`, board(cells(false), 5)];
  }
  const bd = g.board;
  if (!(n >= 1 && n <= 9) || !Number.isInteger(n) || bd[n - 1]) return ['빈 칸 번호(1~9)'];
  bd[n - 1] = 'O';
  const draw = () => board(bd.map((v, i) => v || i + 1), 3);
  if (winner(bd)) return done('승리!', 200, draw());
  const empty = bd.map((v, i) => v ? null : i).filter(i => i !== null);
  if (!empty.length) return done('무승부', 0, draw());
  const finds = m => empty.find(i => { bd[i] = m; const w = winner(bd); bd[i] = ''; return w; });
  bd[finds('X') ?? finds('O') ?? D.pick(empty)] = 'X';
  if (winner(bd)) return done('패배', 0, draw());
  if (bd.every(Boolean)) return done('무승부', 0, draw());
  return ['당신 차례', draw()];
}

module.exports = { play };
