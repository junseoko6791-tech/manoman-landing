/* sub-route.js - 구독하기 / 구독권 선물하기 버튼 이동
   로그인 상태(데모: localStorage의 mom_session)면 subscribe.html, 아니면 signup.html 로 보냅니다.
   subscribe_clicked 이벤트는 기존 mom-track.js 가 보내므로 여기서는 보내지 않습니다. */
(function () {
  function me() { try { return JSON.parse(localStorage.getItem('mom_session')); } catch (e) { return null; } }
  function go(tab) {
    var q = tab === 'gift' ? '?tab=gift' : '';
    // 로그인 전이면 회원가입 팝업(login-modal.js)을 띄우고, 가입 뒤 구독 페이지로 이동. 팝업을 못 쓰면 기존처럼 페이지 이동.
    if (!me() && window.MomLogin) { window.MomLogin.open({ view: 'signup', next: 'subscribe.html' + q }); return; }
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
  /* 첫 화면 "내 피부타입 알아보기" 버튼: 피부진단 섹션으로 이동 (이동은 링크가 처리) */
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target : e.target.parentElement, b = t && t.closest('[data-skin]');
    if (b && window.amplitude && window.amplitude.track) window.amplitude.track('cta_clicked', { cta_name: 'know_skin_type', placement: b.dataset.skin });
  });
  /* 랜딩에서 피부 진단을 끝내면 결과를 저장해 둡니다 (구독 후 결과 화면에서 이어서 쓰기 위해).
     pick()·ans 는 랜딩 페이지의 진단 코드가 가진 값이에요. */
  /* FAQ: 질문을 펼칠 때 기록 */
  var faq = document.getElementById('faqList');
  if (faq) faq.addEventListener('toggle', function (e) {
    var d = e.target;
    if (d.open && d.tagName === 'DETAILS' && window.amplitude && window.amplitude.track) window.amplitude.track('faq_opened', { question: (d.querySelector('summary') || {}).textContent });
  }, true);
  var qbox = document.getElementById('qbox');
  if (qbox && typeof pick === 'function' && typeof ans === 'object') {
    new MutationObserver(function () {
      if (!qbox.querySelector('.res h3')) return;
      try { localStorage.setItem('mom_diag', JSON.stringify({ caps: pick(), ans: Object.assign({}, ans), at: Date.now() })); } catch (e) {}
    }).observe(qbox, { childList: true });
  }
  var a = document.getElementById('authNav'), u = me();
  if (a && u) {
    a.textContent = u.name + '님 \u00b7 로그아웃'; a.href = '#';
    a.addEventListener('click', function (e) { e.preventDefault(); try { localStorage.removeItem('mom_session'); } catch (x) {} location.reload(); });
  }
})();
