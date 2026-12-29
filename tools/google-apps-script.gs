/**
 * 차배달탁송 홈페이지 문의 받기 (구글 시트용 Apps Script)
 *
 * 하는 일
 *  1. 홈페이지 문의하기에서 보낸 내용을 이 시트 첫 번째 탭에 한 줄씩 쌓습니다.
 *  2. 주소에 지역 이름이 없으면(예: 수정로 319) 구글 지도에서 찾아 지역(예: 성남시)을 적어 둡니다.
 *  3. 문의가 들어올 때마다 시트 주인의 Gmail로 알림 메일을 보냅니다.
 *
 * 붙이는 곳: 구글 시트 "홈페이지 견적 문의" > 확장 프로그램 > Apps Script
 */

// 받을 칸 순서 (시트 머리글과 같은 순서)
var FIELDS = ['service', 'from', 'to', 'when', 'car', 'name', 'phone', 'memo'];

function doPost(e) {
  var p = (e && e.parameter) || {};

  // 자동 광고 프로그램이 채우는 숨은 칸에 값이 있으면 저장하지 않습니다
  if (p.website) return done_();

  var fromArea = region_(p.from), toArea = region_(p.to);

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    var row = [new Date()];
    FIELDS.forEach(function (k) {
      row.push(safe_(p[k], k === 'phone'));
    });
    row.push('접수', ''); // 처리 상태, 담당 기사
    row.push(safe_(fromArea), safe_(toArea)); // 홈페이지에 보여줄 출발·도착 지역 (직접 고쳐도 됨)
    sheet.appendRow(row);
  } finally {
    lock.releaseLock();
  }

  notify_(p);
  return done_();
}

// 시트에서 수식으로 바뀌거나 전화번호 앞 0이 사라지지 않게 글자로 저장
function safe_(v, keepAsText) {
  v = String(v || '').slice(0, 1000);
  if (keepAsText || /^[=+\-@]/.test(v)) return "'" + v;
  return v;
}

function notify_(p) {
  var to = Session.getEffectiveUser().getEmail();
  if (!to) return;
  var subject = '[홈페이지 문의] ' + (p.from || '') + ' → ' + (p.to || '') + ' (' + (p.service || '') + ')';
  var body = [
    '홈페이지로 새 문의가 들어왔습니다.',
    '',
    '서비스: ' + (p.service || ''),
    '출발지: ' + (p.from || ''),
    '도착지: ' + (p.to || ''),
    '희망 일시: ' + (p.when || ''),
    '차종: ' + (p.car || ''),
    '이름: ' + (p.name || ''),
    '연락처: ' + (p.phone || ''),
    '요청 사항: ' + (p.memo || ''),
    '',
    '시트에서 보기: ' + SpreadsheetApp.getActiveSpreadsheet().getUrl()
  ].join('\n');
  MailApp.sendEmail(to, subject, body);
}

function done_() {
  return ContentService.createTextOutput('ok');
}

// ---------------------------------------------------------------
// 홈페이지 "최근 문의 현황" 목록 (문의하기 페이지에서 불러감)
// 날짜·서비스·출발/도착 지역(시·군 단위)·가린 이름·처리 상태만 내보냅니다.
// 연락처, 상세 주소, 요청 사항은 내보내지 않습니다.
// ---------------------------------------------------------------
function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.mode !== 'list') return done_();
  var values = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0].getDataRange().getValues();
  var items = [];
  for (var i = values.length - 1; i >= 1 && items.length < 10; i--) {
    var r = values[i];
    var name = String(r[6] || '').trim();
    if (!r[0] || !name || name.indexOf('시험') >= 0) continue;   // 빈 줄, 시험 문의는 빼기
    // 시트의 "출발 지역·도착 지역" 칸이 있으면 그대로, 없으면 주소에서 지역만 뽑음
    var from = String(r[11] || '').trim().slice(0, 8) || area_(r[2]) || '지역 확인 중';
    var to = String(r[12] || '').trim().slice(0, 8) || area_(r[3]) || '지역 확인 중';
    items.push({
      date: r[0] instanceof Date ? Utilities.formatDate(r[0], 'Asia/Seoul', 'yyyy-MM-dd') : String(r[0]).slice(0, 10),
      service: String(r[1] || '').slice(0, 20),
      from: from,
      to: to,
      name: name.charAt(0) + '**',
      done: /완료|답변|배차|처리/.test(String(r[9] || ''))
    });
  }
  return ContentService.createTextOutput(JSON.stringify({ items: items }))
    .setMimeType(ContentService.MimeType.JSON);
}

// "서울 서초동 123" → "서울", "대전광역시 대덕구" → "대전", "경기도 파주시 …" → "파주시"
function area_(v) {
  var s = String(v || '').replace(/[0-9\-]+/g, ' ').trim();
  var t = s.split(/\s+/);
  var a = t[0] || '';
  a = a.replace(/(특별시|광역시|특별자치시)$/, '');                 // 대전광역시 → 대전
  if (/(도|특별자치도)$/.test(a) && a.length > 1 && t[1]) a = t[1];   // 경기도 파주시 → 파주시
  if (/(로|길)$/.test(a)) return '';   // 도로명 주소는 보여주지 않음
  return a.slice(0, 8);
}

// 주소 → 지역. 지역 이름으로 시작하면 그대로 쓰고, 아니면 구글 지도에서 찾음
var SIDO = /^(서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충북|충남|전북|전남|경북|경남|제주|충청|전라|경상)/;
function region_(v) {
  var s = String(v || '').replace(/[()\[\],]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!s) return '';
  var first = s.split(' ')[0];
  if (SIDO.test(first) || /[가-힣](시|군)$/.test(first)) return area_(s);
  return lookup_(s) || area_(s);
}

// 못 찾거나, 같은 도로명이 여러 도시에 있어 헷갈리면 빈칸 (엉뚱한 지역을 올리지 않기 위해)
function lookup_(address) {
  try {
    var res = Maps.newGeocoder().setLanguage('ko').setRegion('kr').geocode(address);
    if (res.status !== 'OK') return '';
    var found = '';
    for (var i = 0; i < res.results.length; i++) {
      var full = String(res.results[i].formatted_address || '');
      if (full.indexOf('대한민국') !== 0) continue;
      var a = area_(full.replace('대한민국', ''));
      if (!a) continue;
      if (found && found !== a) return '';
      found = a;
    }
    return found;
  } catch (err) {
    return '';   // 지도 검색이 안 돼도 문의 접수는 그대로 진행
  }
}

// 설치 확인용: 실행하면 아래 "실행 로그"에 찾은 지역이 나옵니다 (시트에는 아무것도 쓰지 않음)
function 지역찾기시험() {
  ['수정로 319(산성역포레스티아)', '대주로 136(수자원공사)', '아우디 동대문서비스센터', '서울 서대문구', '보령'].forEach(function (a) {
    Logger.log(a + ' → ' + (region_(a) || '못 찾음'));
  });
}

// 설치 확인용: Apps Script 화면에서 이 함수를 한 번 실행하면 권한 승인 창이 뜹니다
function 시험하기() {
  doPost({ parameter: {
    service: '승용차 탁송', from: '시험 출발지', to: '시험 도착지', when: '', car: '그랜저',
    name: '시험', phone: '010-0000-0000', memo: '설치 확인용 시험 문의입니다. 지우셔도 됩니다.'
  } });
}
