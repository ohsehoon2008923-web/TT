const fs = require('fs'), path = require('path');
const FILE = process.env.BOT_DB || path.join(__dirname, '..', 'data', 'save.json');
let db = { rooms: {}, authCode: null };
if (fs.existsSync(FILE)) db = JSON.parse(fs.readFileSync(FILE, 'utf8')); // 손상 시 덮어쓰지 않고 중단
function save() { fs.writeFileSync(FILE + '.tmp', JSON.stringify(db)); fs.renameSync(FILE + '.tmp', FILE); }
function room(id) { return (db.rooms[id] ||= { users: {}, attend: {} }); }
function user(roomId, userId, name) {
  const u = (room(roomId).users[userId] ||= {
    name, money: 1000, chats: 0, banned: false, muteUntil: 0, verified: false,
    fish: [], ores: [], mats: [], fruits: [], weapons: [], dex: [], streak: 0, lastAttend: '', cool: {},
  });
  u.name = name;
  return u;
}
module.exports = { db, save, room, user };
