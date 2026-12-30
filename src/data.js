const fs = require('fs'), path = require('path');
const GRADES = ['흔함', '고급', '희귀', '영웅', '전설'];
const GRADE_COLOR = ['#8d99a6', '#3fae5a', '#2f7de1', '#9b4de0', '#f0a020'];
const BASE_PRICE = [30, 90, 300, 1200, 6000];
const WEIGHT = [55, 27, 12, 4.8, 1.2];
function hash(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const words = s => s.trim().split(/\s+/);
function gradeOf(name) { const r = hash('g' + name) % 1000; return r < 480 ? 0 : r < 750 ? 1 : r < 900 ? 2 : r < 975 ? 3 : 4; }
const make = names => names.map((name, id) => ({ id, name, grade: gradeOf(name) }));
const combine = (a, b) => a.flatMap(x => b.map(y => `${x} ${y}`));

const fishFile = path.join(__dirname, '..', 'data', 'fish.txt');
const fish = make([...new Set(fs.readFileSync(fishFile, 'utf8').split(/\r?\n/)
  .filter(l => !l.startsWith('#')).join(',').split(',').map(s => s.trim()).filter(Boolean))]);

// 몬스터 30 x 50 = 1500
const monsters = make(combine(
  words('어린 굶주린 난폭한 숲의 늪지의 동굴의 사막의 설원의 화산의 심해의 폐허의 달빛 그림자 맹독 화염 빙결 번개 강철 수정 황금 저주받은 타락한 광기의 고대의 원한의 폭풍의 심연의 천공의 혼돈의 태초의'),
  words('슬라임 고블린 코볼트 오크 오우거 트롤 스켈레톤 좀비 구울 망령 리치 뱀파이어 늑대인간 하피 세이렌 메두사 미노타우로스 켄타우로스 사티로스 임프 가고일 골렘 키메라 히드라 와이번 드레이크 드래곤 바실리스크 코카트리스 그리폰 히포그리프 만티코어 케르베로스 피닉스 유니콘 페가수스 크라켄 리바이어던 베헤모스 거대거미 전갈왕 식인화 트렌트 정령 서큐버스 데스나이트 듀라한 미믹 예티 맨드레이크')));

// 광석 26 x 50 = 1300
const ores = make(combine(
  words('거친 탁한 작은 맑은 빛바랜 단단한 균열난 매끈한 반짝이는 붉은 푸른 초록 보랏빛 황금빛 은빛 칠흑의 순백의 화염 빙결 번개 달빛 태양 별빛 심연의 고대 신성한'),
  words('석탄 흑연 석영 장석 운모 방해석 석고 형석 인회석 황철석 황동석 방연석 섬아연석 적철석 자철석 갈철석 보크사이트 주석석 중석 휘수연석 휘안석 진사 암염 유황 인광석 흑요석 구리 철 납 아연 주석 니켈 코발트 티타늄 은 금 백금 팔라듐 자수정 황수정 석류석 전기석 토파즈 에메랄드 사파이어 루비 다이아몬드 오팔 비취 흑진주')));

// 무기 40 x 50 = 2000
const weapons = make(combine(
  words('낡은 녹슨 평범한 튼튼한 날카로운 묵직한 가벼운 정교한 장인의 기사의 용병의 사냥꾼의 왕실의 성스러운 저주받은 피의 화염의 서리의 뇌전의 폭풍의 대지의 물결의 그림자 달빛 태양 별빛 맹독의 수정 흑철 백은 황금 용살자 마왕의 천사의 거인의 요정의 심연의 태초의 종말의 여명의'),
  words('단검 장검 대검 세검 곡도 태도 도끼 전투도끼 손도끼 창 장창 삼지창 언월도 할버드 낫 대낫 망치 전쟁망치 철퇴 도리깨 곤봉 지팡이 마법봉 오브 마도서 활 장궁 석궁 새총 표창 수리검 부메랑 채찍 사슬낫 너클 클로 쌍검 쌍절곤 봉 방패검 랜스 레이피어 카타나 글레이브 파이크 투척창 차크람 부채 낚싯대검 곡괭이')));

// 열매 (이 봇 전용 오리지널)
const fruits = [
  ...['솜사탕', '자갈', '새싹', '물방울', '바람개비', '밀랍', '안개', '종이', '단풍', '젤리'].map(n => [n, 0]),
  ...['불씨', '고드름', '모래시계', '거품', '메아리', '가시덤불', '자석', '먹구름', '유리', '태엽'].map(n => [n, 1]),
  ...['용암심장', '천둥북', '서릿발', '월광', '산호', '흑연기', '나비꿈', '강철톱니', '신기루'].map(n => [n, 2]),
  ...['유성우', '심해왕관', '폭풍눈', '수정궁', '그림자늑대', '황금모래', '화산룡'].map(n => [n, 3]),
  ...['태초의 불꽃', '별고래', '시간나무', '천공룡', '백야여우', '은하수'].map(n => [n, 4]),
].map(([n, grade], id) => ({ id, name: `${n} 열매`, grade }));

const PARTS = ['가죽', '뿔', '송곳니', '발톱', '비늘', '뼛조각', '눈알', '심장', '정수', '깃털', '점액', '마석'];
function dropsOf(monster) {
  const count = 1 + Math.floor(Math.random() * 3);
  return [...PARTS].sort(() => Math.random() - 0.5).slice(0, count)
    .map(part => ({ name: `${monster.name}의 ${part}`, grade: monster.grade }));
}

function roll(list) {
  let r = rand(0, 100), g = 0;
  while (g < 4 && r >= WEIGHT[g]) r -= WEIGHT[g++];
  const pool = list.filter(x => x.grade === g);
  return pick(pool.length ? pool : list);
}

const today = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
// 시세: 날짜마다 70%~130% 변동
function price(cat, item, size = 1) {
  const rate = 0.7 + (hash(`${today()}|${cat}|${item.name}`) % 61) / 100;
  return Math.max(1, Math.round(BASE_PRICE[item.grade] * rate * size));
}
const trend = (cat, item) => Math.round(70 + (hash(`${today()}|${cat}|${item.name}`) % 61));

module.exports = { GRADES, GRADE_COLOR, fish, monsters, ores, weapons, fruits, roll, dropsOf, price, trend, hash, rand, pick, today };
