/* coupon.js - 크리스마스 첫 구독 쿠폰 (데모용: 브라우저 localStorage에만 저장, 서버 없음)
   쓰는 곳: landing.html(3번째 슬라이드 "쿠폰 발급받기"), subscribe.html(결제창 쿠폰 등록), mypage.html(쿠폰함)
   - 로그인한 회원마다 크리스마스 쿠폰은 한 장만 발급돼요. 다시 누르면 같은 코드를 보여 줘요.
   - 할인: 한 달 요금의 10% (첫 달 10% 할인). 여러 달을 선결제해도 첫 달분만 할인돼요.
   - 실제 서비스에서는 서버에서 발급·검증해야 해요. */
(function () {
  var KEY = 'mom_coupons';
  var XMAS = { type: 'xmas_first_month', name: '크리스마스 첫 구독 쿠폰', benefit: '첫 달 10% 할인', pct: 10, expires: '2026-12-31' };
  var ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 헷갈리는 0·O·1·I 제외

  var read = function () { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  var write = function (v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} };
  var me = function () { try { return JSON.parse(localStorage.getItem('mom_session')); } catch (e) { return null; } };
  var track = function (n, p) { try { if (window.amplitude && window.amplitude.track) window.amplitude.track(n, p || {}); } catch (e) {} };
  var norm = function (c) { return String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); };

  function rand(n) {
    var out = '', buf = new Uint32Array(n);
    if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(buf); else for (var i = 0; i < n; i++) buf[i] = Math.floor(Math.random() * 1e9);
    for (var j = 0; j < n; j++) out += ABC[buf[j] % ABC.length];
    return out;
  }
  function newCode(all) {
    var used = {};
    Object.keys(all).forEach(function (k) { (all[k] || []).forEach(function (c) { used[norm(c.code)] = 1; }); });
    var code;
    do { code = 'XMAS-' + rand(4) + '-' + rand(4); } while (used[norm(code)]);
    return code;
  }
  /* 팝업스토어 설문 쿠폰 (popup-survey.html 이 만드는 POPUP-XXXX-XXXX)
     - 코드 앞 두 글자 = 발급일(2026-01-01부터 며칠째), 마지막 글자 = 검증 글자. 유효기간은 발급일로부터 3개월.
     - 다른 쿠폰과 중복 사용 가능, 한 달 요금의 10% 추가 할인. popup-survey.html 의 makeCode 와 규칙이 같아야 해요.
     - 브라우저에서만 검증하는 데모예요. 실제 서비스에서는 서버에서 발급·검증해야 해요. */
  var POPUP = { type: 'popup_survey', name: '팝업스토어 중복할인쿠폰', benefit: '10% 추가 할인', pct: 10, months: 3 };
  var KEY_POPUP_USED = 'mom_popup_used';
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function popupSum(n) { var s = 0; for (var i = 0; i < 7; i++) s += ABC.indexOf(n.charAt(5 + i)) * (i + 3); return ABC.charAt(s % 32); }
  function popupUsed() { try { return JSON.parse(localStorage.getItem(KEY_POPUP_USED)) || []; } catch (e) { return []; } }
  function popupCheck(n) {
    if (!/^POPUP[A-HJ-NP-Z2-9]{8}$/.test(n) || popupSum(n) !== n.charAt(12)) return { ok: false, reason: 'not_found', msg: '올바르지 않은 쿠폰 코드예요. 코드를 다시 확인해 주세요.' };
    var day = ABC.indexOf(n.charAt(5)) * 32 + ABC.indexOf(n.charAt(6));
    var issued = new Date(Date.UTC(2026, 0, 1 + day));
    var y = issued.getUTCFullYear(), m = issued.getUTCMonth(), d = issued.getUTCDate();
    var last = new Date(y, m + POPUP.months + 1, 0).getDate();
    var e = new Date(y, m + POPUP.months, Math.min(d, last));
    var exp = e.getFullYear() + '-' + pad2(e.getMonth() + 1) + '-' + pad2(e.getDate());
    var code = 'POPUP-' + n.slice(5, 9) + '-' + n.slice(9, 13);
    var c = { code: code, type: POPUP.type, name: POPUP.name, benefit: POPUP.benefit, pct: POPUP.pct, expires: exp, stackable: true,
      issuedAt: y + '-' + pad2(m + 1) + '-' + pad2(d), usedAt: popupUsed().indexOf(n) >= 0 ? 'device' : null };
    if (c.usedAt) return { ok: false, reason: 'used', msg: '이미 사용한 쿠폰이에요.' };
    if (expired(c)) return { ok: false, reason: 'expired', msg: '유효기간(' + exp.replace(/-/g, '.') + ')이 지난 쿠폰이에요.' };
    return { ok: true, coupon: c };
  }
  function expired(c) { return new Date() > new Date(c.expires + 'T23:59:59'); }
  function status(c) { return c.usedAt ? 'used' : expired(c) ? 'expired' : 'available'; }

  var Coupon = {
    XMAS: XMAS,
    list: function () { var u = me(); return u ? (read()[u.email.toLowerCase()] || []) : []; },
    status: status,
    // 크리스마스 쿠폰 발급 (이미 있으면 그 쿠폰을 돌려줌)
    issueXmas: function () {
      var u = me(); if (!u) return null;
      var all = read(), key = u.email.toLowerCase(), mine = all[key] || [];
      var had = mine.filter(function (c) { return c.type === XMAS.type; })[0];
      if (had) return { coupon: had, isNew: false };
      var c = { code: newCode(all), type: XMAS.type, name: XMAS.name, benefit: XMAS.benefit, pct: XMAS.pct, expires: XMAS.expires, issuedAt: new Date().toISOString(), usedAt: null };
      mine.push(c); all[key] = mine; write(all);
      return { coupon: c, isNew: true };
    },
    // 결제창에서 입력한 코드 확인: { ok, coupon } 또는 { ok:false, reason, msg }
    check: function (code) {
      var n = norm(code);
      if (!n) return { ok: false, reason: 'empty', msg: '쿠폰 코드를 입력해 주세요.' };
      if (n.indexOf('POPUP') === 0) return popupCheck(n);
      var c = Coupon.list().filter(function (x) { return norm(x.code) === n; })[0];
      if (!c) return { ok: false, reason: 'not_found', msg: '내 쿠폰함에 없는 코드예요. 코드를 다시 확인해 주세요.' };
      if (c.usedAt) return { ok: false, reason: 'used', msg: '이미 사용한 쿠폰이에요.' };
      if (expired(c)) return { ok: false, reason: 'expired', msg: '유효기간이 지난 쿠폰이에요.' };
      return { ok: true, coupon: c };
    },
    // 할인 금액: 한 달 요금의 pct% (10원 단위 반올림)
    discount: function (c, monthly) { return c ? Math.round(monthly * c.pct / 100 / 10) * 10 : 0; },
    markUsed: function (code) {
      var n0 = norm(code);
      if (n0.indexOf('POPUP') === 0) { var us = popupUsed(); if (us.indexOf(n0) < 0) { us.push(n0); try { localStorage.setItem(KEY_POPUP_USED, JSON.stringify(us)); } catch (e) {} } return; }
      var u = me(); if (!u) return;
      var all = read(), key = u.email.toLowerCase(), n = norm(code);
      (all[key] || []).forEach(function (c) { if (norm(c.code) === n) c.usedAt = new Date().toISOString(); });
      write(all);
    },
    // 쿠폰으로 결제한 사람에게 사용자 속성을 붙임 (앰플리튜드 사용자 목록·코호트에서 바로 걸러내기용)
    markRedeemedUser: function (c, cd) {
      try {
        if (!window.amplitude || !window.amplitude.Identify) return;
        var id = new window.amplitude.Identify();
        var pre = c && c.type === POPUP.type ? 'popup_coupon' : 'xmas_coupon';
        id.set(pre + '_redeemed', true);
        id.setOnce(pre + '_redeemed_date', new Date().toISOString().slice(0, 10));
        id.set(pre + '_discount', cd);
        window.amplitude.identify(id);
      } catch (e) {}
    },
    copy: function (text, btn) {
      var ok = function () { if (btn) { var t = btn.textContent; btn.textContent = '복사됐어요'; setTimeout(function () { btn.textContent = t; }, 1400); } };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, ok); else ok();
    },
    // 발급 완료 창
    showIssued: function (res) {
      var c = res.coupon;
      if (!document.getElementById('cpnStyle')) {
        var st = document.createElement('style'); st.id = 'cpnStyle';
        st.textContent = '.cpn-ov{position:fixed;inset:0;z-index:9999;background:rgba(20,13,9,.55);backdrop-filter:blur(3px);display:flex;align-items:center;justify-content:center;padding:16px}' +
          '.cpn-box{position:relative;width:min(400px,100%);background:#FFFEFB;border-radius:18px;padding:30px 26px 24px;text-align:center;box-shadow:0 24px 60px rgba(0,0,0,.35);font-family:inherit;color:#2F2C28}' +
          '.cpn-x{position:absolute;top:10px;right:12px;width:36px;height:36px;font-size:22px;color:#77716A;background:none;border:0;cursor:pointer;border-radius:50%}' +
          '.cpn-k{font-size:11.5px;letter-spacing:.18em;color:#8A6A24;font-weight:700}' +
          '.cpn-box h2{font-size:22px;font-weight:700;letter-spacing:-.03em;margin:8px 0 6px}' +
          '.cpn-box p{font-size:14px;color:#77716A;margin:0}' +
          '.cpn-code{margin:18px 0 8px;border:1.5px dashed #C9AE76;border-radius:12px;background:#FBF7EE;padding:14px 10px;font:700 21px/1.2 ui-monospace,Menlo,Consolas,monospace;letter-spacing:.08em;color:#2F2C28}' +
          '.cpn-meta{font-size:12.5px!important;margin-bottom:18px!important}' +
          '.cpn-row{display:grid;gap:8px}' +
          '.cpn-btn{display:flex;align-items:center;justify-content:center;min-height:46px;border-radius:999px;font:inherit;font-size:15px;font-weight:600;cursor:pointer;text-decoration:none;border:1px solid #E1DCD5;background:#fff;color:#2F2C28}' +
          '.cpn-btn.main{background:#B7342E;border-color:#B7342E;color:#fff}';
        document.head.appendChild(st);
      }
      var ov = document.createElement('div'); ov.className = 'cpn-ov';
      ov.innerHTML = '<div class="cpn-box" role="dialog" aria-modal="true" aria-labelledby="cpnT"><button type="button" class="cpn-x" aria-label="닫기">×</button>' +
        '<div class="cpn-k">✦ CHRISTMAS COUPON</div><h2 id="cpnT"></h2><p></p>' +
        '<div class="cpn-code"></div><p class="cpn-meta"></p>' +
        '<div class="cpn-row"><button type="button" class="cpn-btn" data-copy>코드 복사하기</button>' +
        '<a class="cpn-btn main" href="subscribe.html">구독하러 가기</a><a class="cpn-btn" href="mypage.html?tab=coupon">쿠폰함 보기</a></div></div>';
      ov.querySelector('h2').textContent = res.isNew ? '쿠폰이 발급됐어요' : '이미 받은 쿠폰이 있어요';
      ov.querySelector('p').textContent = '결제창 쿠폰 코드 란에 아래 코드를 입력하면 ' + c.benefit + '이 적용돼요.';
      ov.querySelector('.cpn-code').textContent = c.code;
      ov.querySelector('.cpn-meta').textContent = c.name + ' · ' + c.expires.replace(/-/g, '.') + '까지' + (c.usedAt ? ' · 사용 완료' : '');
      var close = function () { ov.remove(); document.removeEventListener('keydown', esc); };
      var esc = function (e) { if (e.key === 'Escape') close(); };
      ov.querySelector('.cpn-x').onclick = close;
      ov.addEventListener('mousedown', function (e) { if (e.target === ov) close(); });
      document.addEventListener('keydown', esc);
      ov.querySelector('[data-copy]').onclick = function (e) { Coupon.copy(c.code, e.currentTarget); track('coupon_code_copied', { where: 'issue_modal' }); };
      document.body.appendChild(ov);
      ov.querySelector('[data-copy]').focus();
    },
    // 3번째 슬라이드 버튼: 로그인 확인 → 발급 → 발급 창
    claim: function (from) {
      if (!me()) {
        track('coupon_login_required', { from: from || 'hero' });
        if (window.MomLogin) window.MomLogin.open({ view: 'login', next: 'landing.html?coupon=1', lead: '쿠폰을 받으려면 로그인해 주세요.', signupLead: '가입하면 크리스마스 첫 구독 쿠폰을 바로 받을 수 있어요.' });
        else location.href = 'login.html?next=' + encodeURIComponent('landing.html?coupon=1');
        return;
      }
      var res = Coupon.issueXmas();
      if (res.isNew) track('coupon_issued', { coupon_type: res.coupon.type, from: from || 'hero' });
      else track('coupon_reissue_viewed', { coupon_type: res.coupon.type });
      Coupon.showIssued(res);
    }
  };
  window.MomCoupon = Coupon;
})();
