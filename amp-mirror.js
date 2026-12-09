/* 두 프로젝트 동시 전송: 메인 Amplitude 로 가는 모든 이벤트를 팀 프로젝트(fe99…)에도 똑같이 보냄
   (페이지뷰·identify 포함, device_id·user_id·session_id·insert_id 그대로) */
(function () {
  var MIRROR_KEY = 'fe99366055dca6248dbec2785a7ab030';
  var ENDPOINT = 'https://api2.amplitude.com/2/httpapi';
  var queue = [], timer = null;

  function flush() {
    timer = null;
    if (!queue.length) return;
    var body = JSON.stringify({ api_key: MIRROR_KEY, events: queue.splice(0, queue.length) });
    try {
      fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body, keepalive: true }).catch(function () {});
    } catch (e) {}
  }

  function attach() {
    if (window.__ampMirror) return true;
    var a = window.amplitude;
    if (!a || typeof a.add !== 'function') return false;
    window.__ampMirror = true;
    a.add({
      name: 'team-mirror',
      type: 'destination',
      setup: function () { return Promise.resolve(); },
      execute: function (ev) {
        try { queue.push(JSON.parse(JSON.stringify(ev))); if (!timer) timer = setTimeout(flush, 1000); } catch (e) {}
        return Promise.resolve({ event: ev, code: 200, message: 'mirrored' });
      }
    });
    return true;
  }

  if (!attach()) {
    var tries = 0, iv = setInterval(function () { if (attach() || ++tries > 200) clearInterval(iv); }, 50);
  }
  window.addEventListener('pagehide', flush);
})();
