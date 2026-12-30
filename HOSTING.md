# bot-hosting.net 배포

구조: 카톡 ↔ Iris(루팅 폰) ↔ 중계기 phone/relay.js(같은 폰) ↔ 호스팅 서버

## 1. GitHub
압축을 푼 **내용물**을 저장소 맨 위에 올립니다(`package.json`, `index.js`가 첫 화면에 보여야 함).
`node_modules`, `config.json`은 올리지 않습니다.

## 2. 배포 화면
이름 `tt-bot`, 메모리 256MB, CPU 25%, 저장공간 512MB → 배포하기.
시작 명령은 기본값(`npm install` 후 `node index.js`)을 그대로 씁니다.

## 3. Environment 탭
- `BRIDGE_KEY` : 16자 이상의 임의 문자열 (남에게 알리지 말 것, GitHub에 적지 말 것)
- `ADMIN_IDS` : 관리자 카톡 사용자 ID (처음에는 비워 두고 5번에서 추가)

저장 후 재시작. 콘솔에 `봇 대기 중`이 보이면 정상입니다.

## 4. 폰 (Termux)
`phone/relay.js`를 폰에 복사한 뒤:
```
pkg install nodejs
BOT_URL=https://배정주소.apps.bot-hosting.cloud BRIDGE_KEY=위의키 node relay.js
```
Iris의 웹훅 주소는 `http://127.0.0.1:5000/webhook` 입니다.

## 5. 관리자 등록
카톡에서 `?내정보` → 호스팅 콘솔에 뜬 사용자 ID를 `ADMIN_IDS`에 넣고 재시작.

## 주의
- 무료 요금제는 4일마다 Renew 버튼을 눌러야 합니다.
- 게임 데이터는 서버의 `data/save.json`에 저장됩니다. 다시 배포하기 전에 내려받아 두세요.
