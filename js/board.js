// 문의하기 페이지 "최근 문의 현황": 구글 시트에서 최근 문의 10개를 불러와 보여줌
// (SHEET_URL은 contact.js에 있습니다. 불러오지 못하면 이 구역은 숨겨진 채로 둡니다.)
(function () {
  var box = document.getElementById('board');
  var list = document.getElementById('board-list');
  if (!box || !list || typeof SHEET_URL === 'undefined' || !SHEET_URL) return;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function md(d) { var m = /^\d{4}-(\d{2})-(\d{2})/.exec(d || ''); return m ? (+m[1]) + '월 ' + (+m[2]) + '일' : esc(d); }

  fetch(SHEET_URL + '?mode=list', { cache: 'no-store' })
    .then(function (r) { return r.json(); })
    .then(function (data) {
      var items = (data && data.items) || [];
      if (!items.length) return;
      list.innerHTML = items.map(function (it) {
        var route = esc(it.from || '-') + ' <span aria-label="에서">→</span> ' + esc(it.to || '-');
        return '<li>' +
          '<span class="b-date">' + md(it.date) + '</span>' +
          '<span class="b-route">' + route + '</span>' +
          '<span class="b-svc">' + esc(it.service) + '</span>' +
          '<span class="b-name">' + esc(it.name) + '</span>' +
          '<span class="b-state ' + (it.done ? 'is-done' : '') + '">' + (it.done ? '답변 완료' : '확인 중') + '</span>' +
          '</li>';
      }).join('');
      box.hidden = false;
    })
    .catch(function () { /* 불러오지 못하면 숨긴 채로 둠 */ });
})();
