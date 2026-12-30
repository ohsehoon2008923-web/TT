// 사용법: node scripts/import-fish.js 파일.csv "열 이름"   (UTF-8 CSV)
const fs = require('fs'), path = require('path');
const [file, column] = process.argv.slice(2);
if (!file || !column) { console.log('node scripts/import-fish.js 파일.csv "열 이름"'); process.exit(1); }
function parse(s) {
  const rows = [[]]; let cell = '', q = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === ',') { rows.at(-1).push(cell); cell = ''; }
    else if (c === '\n') { rows.at(-1).push(cell.replace(/\r$/, '')); cell = ''; rows.push([]); }
    else cell += c;
  }
  rows.at(-1).push(cell); return rows;
}
const rows = parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
const col = rows[0].indexOf(column);
if (col < 0) { console.log('열을 찾을 수 없습니다. 사용 가능한 열:', rows[0].join(' | ')); process.exit(1); }
const target = path.join(__dirname, '..', 'data', 'fish.txt');
const have = new Set(fs.readFileSync(target, 'utf8').split(/[,\r\n]/).map(s => s.trim()));
const add = [...new Set(rows.slice(1).map(r => (r[col] || '').trim()).filter(n => /^[가-힣]+$/.test(n) && !have.has(n)))];
fs.appendFileSync(target, '\n' + add.join(',') + '\n');
console.log(`${add.length}종 추가`);
