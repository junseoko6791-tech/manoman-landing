/* sub-route.js - 구독하기 / 구독권 선물하기 버튼 이동
   로그인 상태(데모: localStorage의 mom_session)면 subscribe.html, 아니면 signup.html 로 보냅니다.
   subscribe_clicked 이벤트는 기존 mom-track.js 가 보내므로 여기서는 보내지 않습니다. */
(function () {
  function me() { try { return JSON.parse(localStorage.getItem('mom_session')); } catch (e) { return null; } }
  function go(tab) {
    var q = tab === 'gift' ? '?tab=gift' : '';
    location.href = (me() ? 'subscribe.html' : 'signup.html') + q;
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target : e.target.parentElement;
    var s = t.closest('[data-subscribe], #qbox a.btn'), g = t.closest('[data-gift]');
    if (!s && !g) return;
    e.preventDefault();
    if (g) {
      if (window.amplitude && window.amplitude.track) window.amplitude.track('gift_clicked', { placement: g.dataset.gift, logged_in: !!me() });
      go('gift');
    } else go('sub');
  });
  var a = document.getElementById('authNav'), u = me();
  if (a && u) {
    a.textContent = u.name + '님 \u00b7 로그아웃'; a.href = '#';
    a.addEventListener('click', function (e) { e.preventDefault(); try { localStorage.removeItem('mom_session'); } catch (x) {} location.reload(); });
  }
})();
