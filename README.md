# 차배달탁송 새 홈페이지

## 페이지 고치는 방법
- 각 페이지 본문은 `src/` 폴더에 있습니다.
- 맨 위 메뉴·바닥글·오른쪽 버튼은 `tools/layout.html` 한 곳에만 있습니다.
- 고친 뒤 `python3 tools/build.py`를 실행하면 맨 위에 완성된 `.html` 파일이 다시 만들어집니다.

## 문의 입력칸
- 문의는 구글 시트 "홈페이지 견적 문의"에 쌓이고, 들어올 때마다 Gmail로 알림이 옵니다.
- 시트에 붙이는 프로그램: `tools/google-apps-script.gs`
- 웹 앱으로 배포해서 받은 주소를 `js/contact.js` 맨 위 `SHEET_URL`에 적습니다.
- 비워 두면 문자(010-2133-5879)로만 보냅니다.

## 인터넷 주소(carbd.co.kr)로 옮길 때
- `tools/build.py` 맨 위 `SITE_URL`을 `"https://carbd.co.kr/"`로 바꾸고 `python3 tools/build.py`를 실행합니다.
- 대표 주소(canonical), 공유 미리보기 주소, 업체 정보 코드, 사이트맵(`sitemap.xml`)이 모두 새 주소로 바뀝니다.
- 업체 정보 코드는 첫 화면(index.html)에만 들어갑니다. 사이트맵·robots.txt·옛 카페24 주소 연결 페이지는 조립할 때마다 자동으로 다시 만들어집니다.
- 옛 주소 연결 목록은 `tools/build.py`의 `REDIRECTS`에 있습니다. 목록에 없는 옛 게시판 주소는 `404.html`이 알맞은 새 페이지로 보냅니다.
