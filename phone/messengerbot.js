// 메신저봇R용 (루팅 불필요, 글자만 전송). 아래 3줄만 고치세요.
const BOT_URL = "https://내주소.apps.bot-hosting.cloud";
const BRIDGE_KEY = "서버의_BRIDGE_KEY";
const ROOMS = ["테스트방"]; // 봇을 쓸 채팅방 이름. 여기 없는 방의 대화는 서버로 보내지 않음

function response(room, msg, sender, isGroupChat, replier) {
  if (ROOMS.indexOf(String(room)) < 0) return;
  try {
    var res = org.jsoup.Jsoup.connect(BOT_URL + "/webhook")
      .header("Content-Type", "application/json")
      .header("x-bot-key", BRIDGE_KEY)
      .requestBody(JSON.stringify({ msg: String(msg), room: String(room), sender: String(sender), textOnly: true }))
      .ignoreContentType(true).timeout(15000)
      .method(org.jsoup.Connection.Method.POST).execute().body();
    var out = JSON.parse(String(res));
    if (out.text) replier.reply(out.text);
  } catch (e) {
    Log.e("봇 서버 연결 실패: " + e);
  }
}
