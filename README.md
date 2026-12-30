# 카톡봇 (Node.js)

## 설치 (Windows, C:\kakaobot)
1. Node.js 18 이상 설치
2. 압축을 풀고 `install.bat` 실행 (C:\kakaobot 으로 복사 + 설치)
3. `npm run test-console` 로 카톡 없이 먼저 시험 (이미지는 `out` 폴더)

## 카카오톡 연결 (Iris)
카카오는 일반 채팅방용 공식 봇 API를 제공하지 않습니다. 이 봇은 비공식 도구 [Iris](https://github.com/dolidolih/Iris)
(루팅된 안드로이드 기기 필요)와 연결합니다. **비공식 자동화는 약관 위반으로 계정이 제한될 수 있으니 부계정을 쓰세요.**

1. Iris 설치 후, Iris의 웹훅 주소를 `http://PC의IP:3000/webhook` 으로 설정
2. `C:\kakaobot\config.json` 수정 (처음 실행하면 생성됨)
   - `irisUrl`: `http://폰IP:3000`
   - `allowIps`: `["폰IP"]`
3. `start.bat` 실행
4. 카톡에서 `?내정보` 입력 → 콘솔에 뜬 사용자 ID를 `adminIds`에 `["123456"]` 처럼 넣고 재시작

인터넷에 포트를 열지 말고 같은 공유기 안에서만 사용하세요.

## 이미지 바꾸기
- `assets/attend.jpg`(출석), `attend_list.jpg`(출석리스트), `chat_rank.jpg`(채팅순위)를 같은 이름으로 덮어쓰면 바로 반영됩니다.
  글자 위치는 현재 그림 기준이므로 배치가 다른 그림이면 `src/render.js` 좌표를 고쳐야 합니다.
- 이미지는 출석·출석리스트·채팅순위에만 나옵니다. 나머지는 글자로 답합니다.
- 열매 그림: 기본으로는 없습니다. 사용 권한이 있는 그림을 `assets/fruits/이름.png` 로 넣으면 이름·등급·시세와 함께 나옵니다.

## 콘텐츠 구성
- 몬스터 1500, 광석 1300, 무기 2000: 수식어 + 기본 이름 조합
- 열매: 이 봇 전용 오리지널
- 물고기: 실제 어종만 수록. 늘리려면 [공공데이터포털 해양생물종정보](https://www.data.go.kr/data/15160073/fileData.do) 등의 CSV를 받아
  `node scripts/import-fish.js 파일.csv "열 이름"` (UTF-8로 저장, 어류만 남긴 뒤 실행)

## 카톡 기능의 한계
- 밴: 해당 사용자의 봇 사용 차단 (방에서 내보내기는 방장이 직접)
- 채금: 채팅하면 봇이 경고 (메시지 입력 자체는 막지 못함)
- 가리기: 빈 줄로 이전 내용을 밀어냄 (메시지 가리기 처리는 방장이 직접)
- 보룸켜기: 안내 메시지 전송 (봇이 보이스룸을 열 수 없음)
- 노래켜기: 유튜브 검색 링크 (음원 다운로드 기능은 넣지 않음)

## GitHub 업로드
`config.json`과 저장 데이터는 `.gitignore`로 제외됩니다.
```
git init && git add . && git commit -m "kakaobot" && git branch -M main
git remote add origin https://github.com/아이디/저장소.git && git push -u origin main
```
