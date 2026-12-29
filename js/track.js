// 네이버 광고 문의 세기 (전환추적)
// 네이버에서 받은 공통키(예: s_1234abcd)를 아래에 적으면 켜집니다. 비워 두면 아무 일도 하지 않습니다.
// 이름·연락처·주소는 보내지 않고, 어떤 버튼을 눌렀는지만 셉니다.
//   lead = 견적 문의 접수, custom001 = 전화, custom002 = 카카오톡, custom003 = 문자, custom004 = 기사 지원
var NAVER_WA = 's_3ee81039b820';

// 네이버 광고를 눌러 들어온 방문만 기록 (부정클릭 확인용, 90일 뒤 자동 삭제)
// 기록기 주소를 비워 두면 아무 일도 하지 않습니다. 이름·연락처·주소는 보내지 않습니다.
var CLICK_LOG = 'https://carbd-click.carbd-ads.workers.dev';

(function () {
  if (!CLICK_LOG || !navigator.sendBeacon) return;
  var p = new URLSearchParams(location.search);
  if (!p.has('n_media') && !p.has('n_keyword') && !p.has('n_query') && !p.has('NaPm')) return;
  // 같은 창에서 새로고침한 것은 다시 적지 않음
  try {
    var seen = 'clicklog:' + location.search;
    if (sessionStorage.getItem(seen)) return;
    sessionStorage.setItem(seen, '1');
  } catch (e) {}
  var d = { k: p.get('n_keyword') || '', q: p.get('n_query') || '', m: p.get('n_media') || '',
            r: p.get('n_rank') || '', p: location.pathname, f: document.referrer.split('?')[0] };
  try { navigator.sendBeacon(CLICK_LOG.replace(/\/$/, '') + '/c', JSON.stringify(d)); } catch (e) {}
})();

(function () {
  if (!NAVER_WA) return;

  // 첫 화면에서 넘어온 출발지·도착지가 네이버로 가지 않게 주소창에서 지움 (문의 칸에는 이미 옮겨 적힌 뒤)
  var url = new URL(location.href);
  if (url.searchParams.has('from') || url.searchParams.has('to')) {
    url.searchParams.delete('from');
    url.searchParams.delete('to');
    history.replaceState(null, '', url.pathname + url.search + url.hash);
  }

  var s = document.createElement('script');
  s.src = 'https://wcs.naver.net/wcslog.js';
  s.onload = function () {
    if (!window.wcs) return;
    window.wcs_add = window.wcs_add || {};
    window.wcs_add.wa = NAVER_WA;
    window.wcs.inflow('carbd.co.kr');
    window.wcs_do();
  };
  document.head.appendChild(s);

  function send(type) {
    try { if (window.wcs && window.wcs.trans) window.wcs.trans({ type: type }); } catch (e) {}
  }

  var last = {};
  var recruit = /\/recruit(\.html)?$/.test(location.pathname);
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var h = a.getAttribute('href');
    var type = /^tel:/.test(h) ? 'custom001' : /^https:\/\/pf\.kakao\.com\//.test(h) ? 'custom002'
      : /^sms:/.test(h) ? 'custom003' : '';
    if (!type) return;
    if (recruit) type = 'custom004';
    // 접수를 마친 뒤 "문자로도 보내기"는 같은 문의라 다시 세지 않음
    if (a.closest('#form-status') && last.lead) return;
    // 연달아 누른 것은 30초에 한 번만 셈
    var now = Date.now();
    if (last[type] && now - last[type] < 30000) return;
    last[type] = now;
    send(type);
  });

  document.addEventListener('ask-sent', function () { last.lead = Date.now(); send('lead'); });
})();
