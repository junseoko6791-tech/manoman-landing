/* login-modal.js - 로그인과 회원가입을 페이지 이동 없이 팝업으로 띄웁니다.
   데모용(브라우저 localStorage, 서버 없음): account.js 와 같은 방식으로 계정을 저장·확인해요.
   쓰는 곳: landing.html, mypage.html (sub-route.js 가 구독 버튼에서 호출)
   - href가 login.html / signup.html 인 링크를 누르면 팝업이 떠요.
   - 로그인하지 않고 마이페이지 링크를 누르면 로그인 팝업이 뜨고, 로그인 뒤 마이페이지로 이동해요.
   - window.MomLogin.open({ view: 'login' | 'signup', next, lead, onClose }) 로 직접 열 수도 있어요. */
(function () {
  var read = function (k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  var write = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  var track = function (n, p) { try { if (window.amplitude && window.amplitude.track) window.amplitude.track(n, p); } catch (e) {} };
  var safeNext = function (n) { return /^[a-z0-9_-]+\.html(\?[\w=&%.\-]*)?$/i.test(n || '') ? n : ''; };
  async function hash(email, pw) {
    var text = 'mom:' + email.toLowerCase() + ':' + pw;
    if (window.crypto && crypto.subtle) {
      var buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
      return Array.prototype.map.call(new Uint8Array(buf), function (b) { return b.toString(16).padStart(2, '0'); }).join('');
    }
    var h = 0; for (var i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) | 0; return 'x' + h;
  }
  function loggedIn() { return !!read('mom_session', null); }

  var css = '.lm-ov{position:fixed;inset:0;z-index:9999;background:rgba(47,44,40,.45);backdrop-filter:blur(3px);display:flex;align-items:center;justify-content:center;padding:16px;opacity:0;transition:opacity .18s}' +
    '.lm-ov.on{opacity:1}' +
    '.lm-box{position:relative;width:min(420px,100%);max-height:calc(100vh - 32px);overflow:auto;background:#fff;border-radius:14px;padding:34px 30px 26px;box-shadow:0 24px 60px rgba(40,30,20,.3);transform:translateY(10px);transition:transform .18s;font-family:"Pretendard","Noto Sans KR",sans-serif;color:#2F2C28;letter-spacing:-.02em;word-break:keep-all}' +
    '.lm-ov.on .lm-box{transform:none}' +
    '.lm-x{position:absolute;top:10px;right:12px;width:36px;height:36px;font-size:22px;color:#77716A;background:none;border:0;cursor:pointer;border-radius:50%}' +
    '.lm-x:hover{background:#F6F4F1}' +
    '.lm-box h2{font-size:22px;font-weight:600;letter-spacing:-.04em;margin-bottom:6px}' +
    '.lm-box p.lm-lead{font-size:14px;color:#77716A;margin-bottom:20px}' +
    '.lm-f{margin-bottom:12px}.lm-f label{display:block;font-size:12.5px;color:#77716A;margin-bottom:5px}' +
    '.lm-f input{width:100%;padding:13px 14px;border:1px solid #E1DCD5;border-radius:10px;background:#F6F4F1;font:inherit;font-size:15px;color:#2F2C28}' +
    '.lm-f input:focus{outline:0;border-color:#4F4A44}' +
    '.lm-f.bad input{border-color:#c0392b}.lm-f .e{display:none;font-size:12px;color:#c0392b;margin-top:4px}.lm-f.bad .e{display:block}' +
    '.lm-terms{display:grid;gap:8px;margin:14px 0 6px;padding:12px 14px;border:1px solid #E1DCD5;border-radius:12px;font-size:13px;color:#4F4A44}' +
    '.lm-terms label{display:flex;gap:9px;align-items:flex-start;cursor:pointer}.lm-terms input{margin-top:3px;accent-color:#4F4A44;flex:none}' +
    '.lm-terms .all{padding-bottom:9px;border-bottom:1px solid #E1DCD5;font-weight:700;color:#2F2C28}' +
    '.lm-err{display:none;color:#c0392b;font-size:13px;margin-bottom:10px}.lm-err.on{display:block}' +
    '.lm-go{width:100%;min-height:48px;border-radius:999px;border:0;background:#4F4A44;color:#fff;font:inherit;font-size:15px;font-weight:500;cursor:pointer;margin-top:8px}' +
    '.lm-go:hover{background:#2F2C28}.lm-go:disabled{opacity:.5;cursor:default}' +
    '.lm-sw{margin-top:16px;text-align:center;font-size:14px;color:#77716A}.lm-sw button{color:#2F2C28;font:inherit;font-weight:700;background:none;border:0;cursor:pointer;padding:0}';
  var styled = false, cur = null;

  function close(byUser) {
    if (!cur) return;
    var c = cur; cur = null;
    document.removeEventListener('keydown', c.key);
    c.ov.classList.remove('on');
    setTimeout(function () { c.ov.remove(); }, 180);
    if (c.prev && c.prev.focus) try { c.prev.focus(); } catch (e) {}
    if (byUser && c.opts.onClose) c.opts.onClose();
  }

  var LOGIN = '<h2 id="lmT">로그인</h2><p class="lm-lead">__LEAD__</p>' +
    '<form novalidate data-v="login"><div class="lm-err" role="alert"></div>' +
    '<div class="lm-f"><label>이메일</label><input type="email" name="email" autocomplete="email" placeholder="name@example.com"></div>' +
    '<div class="lm-f"><label>비밀번호</label><input type="password" name="pw" autocomplete="current-password" placeholder="비밀번호"></div>' +
    '<button class="lm-go" type="submit">로그인</button></form>' +
    '<p class="lm-sw">아직 계정이 없나요? <button type="button" data-sw="signup">회원가입</button></p>';
  var SIGNUP = '<h2 id="lmT">회원가입</h2><p class="lm-lead">__LEAD__</p>' +
    '<form novalidate data-v="signup"><div class="lm-err" role="alert"></div>' +
    '<div class="lm-f"><label>이름</label><input type="text" name="uname" autocomplete="name" placeholder="홍길동"><div class="e">이름을 입력해 주세요.</div></div>' +
    '<div class="lm-f"><label>이메일</label><input type="email" name="email" autocomplete="email" placeholder="name@example.com"><div class="e">올바른 이메일을 입력해 주세요.</div></div>' +
    '<div class="lm-f"><label>비밀번호</label><input type="password" name="pw" autocomplete="new-password" placeholder="8자 이상"><div class="e">8자 이상 입력해 주세요.</div></div>' +
    '<div class="lm-f"><label>비밀번호 확인</label><input type="password" name="pw2" autocomplete="new-password" placeholder="한 번 더 입력"><div class="e">비밀번호가 일치하지 않아요.</div></div>' +
    '<div class="lm-f"><label>휴대폰 번호</label><input type="tel" name="tel" autocomplete="tel" placeholder="010-0000-0000"><div class="e">휴대폰 번호를 입력해 주세요.</div></div>' +
    '<div class="lm-terms"><label class="all"><input type="checkbox" class="lm-all">전체 동의</label>' +
    '<label><input type="checkbox" class="lm-req">(필수) 이용약관 동의</label>' +
    '<label><input type="checkbox" class="lm-req">(필수) 개인정보 수집·이용 동의</label>' +
    '<label><input type="checkbox" name="mkt">(선택) 혜택·소식 수신 동의</label></div>' +
    '<div class="lm-err lm-terr">필수 약관에 동의해 주세요.</div>' +
    '<button class="lm-go" type="submit">가입하기</button></form>' +
    '<p class="lm-sw">이미 계정이 있나요? <button type="button" data-sw="login">로그인</button></p>';

  function open(opts) {
    opts = opts || {};
    if (cur) return;
    if (!styled) { var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); styled = true; }
    var ov = document.createElement('div');
    ov.className = 'lm-ov';
    ov.innerHTML = '<div class="lm-box" role="dialog" aria-modal="true" aria-labelledby="lmT"><button type="button" class="lm-x" aria-label="닫기">×</button><div class="lm-body"></div></div>';
    document.body.appendChild(ov);
    var box = ov.firstChild, body = box.querySelector('.lm-body');
    var key = function (e) {
      if (e.key === 'Escape') close(true);
      if (e.key === 'Tab') {
        var els = box.querySelectorAll('button,input,a[href]'), a = els[0], z = els[els.length - 1];
        if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
        else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
      }
    };
    cur = { ov: ov, key: key, opts: opts, prev: document.activeElement };
    document.addEventListener('keydown', key);
    ov.addEventListener('mousedown', function (e) { if (e.target === ov) close(true); });
    box.querySelector('.lm-x').onclick = function () { close(true); };

    function done(defNext) {
      if (opts.onSuccess) { close(false); opts.onSuccess(read('mom_session', null)); return; }
      var n = safeNext(opts.next) || defNext || '';
      if (n && n !== location.pathname.split('/').pop()) location.href = n; else location.reload();
    }

    function render(view) {
      var lead = view === 'signup' ? (opts.signupLead || '가입하고 나에게 맞는 맞춤 조제 구독을 시작해 보세요.') : (opts.lead || '로그인하면 구독과 마이페이지를 쓸 수 있어요.');
      body.innerHTML = (view === 'signup' ? SIGNUP : LOGIN).replace('__LEAD__', lead);
      var f = body.querySelector('form'), err = f.querySelector('.lm-err'), go = f.querySelector('.lm-go');
      body.querySelector('[data-sw]').onclick = function (e) { track(view === 'signup' ? 'login_modal_switch' : 'signup_modal_switch'); render(e.currentTarget.dataset.sw); };

      if (view === 'login') {
        f.addEventListener('submit', async function (e) {
          e.preventDefault(); err.classList.remove('on');
          var email = f.email.value.trim(), pw = f.pw.value;
          if (!email || !pw) { err.textContent = '이메일과 비밀번호를 입력해 주세요.'; err.classList.add('on'); return; }
          go.disabled = true;
          var u = read('mom_users', {})[email.toLowerCase()];
          if (!u || u.h !== await hash(email, pw)) {
            go.disabled = false; err.textContent = '이메일 또는 비밀번호가 맞지 않아요.'; err.classList.add('on'); track('login_failed'); return;
          }
          write('mom_session', { name: u.name, email: u.email, tel: u.tel });
          track('login_succeeded', { via: 'modal' });
          done('');
        });
      } else {
        var all = f.querySelector('.lm-all'), terr = f.querySelector('.lm-terr');
        var boxes = function () { return [].slice.call(f.querySelectorAll('.lm-terms input:not(.lm-all)')); };
        all.addEventListener('change', function () { boxes().forEach(function (c) { c.checked = all.checked; }); });
        f.querySelector('.lm-terms').addEventListener('change', function (e) { if (e.target !== all) all.checked = boxes().every(function (c) { return c.checked; }); });
        var bad = function (el, b) { el.closest('.lm-f').classList.toggle('bad', b); return !b; };
        f.addEventListener('submit', async function (e) {
          e.preventDefault(); err.classList.remove('on');
          var ok = [
            bad(f.uname, !f.uname.value.trim()),
            bad(f.email, !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.value)),
            bad(f.pw, f.pw.value.length < 8),
            bad(f.pw2, !f.pw2.value || f.pw2.value !== f.pw.value),
            bad(f.tel, f.tel.value.replace(/\D/g, '').length < 10)
          ].every(Boolean);
          var terms = [].slice.call(f.querySelectorAll('.lm-req')).every(function (c) { return c.checked; });
          terr.classList.toggle('on', !terms);
          if (!ok || !terms) { track('signup_validation_failed'); return; }
          var users = read('mom_users', {}), email = f.email.value.trim(), keyE = email.toLowerCase();
          if (users[keyE]) { err.textContent = '이미 가입된 이메일이에요. 로그인해 주세요.'; err.classList.add('on'); return; }
          go.disabled = true;
          users[keyE] = { name: f.uname.value.trim(), email: email, tel: f.tel.value.trim(), mkt: f.mkt.checked, h: await hash(email, f.pw.value) };
          write('mom_users', users);
          write('mom_session', { name: users[keyE].name, email: email, tel: users[keyE].tel });
          track('signup_submitted', { marketing_opt_in: f.mkt.checked, via: 'modal' });
          done('subscribe.html');
        });
      }
      var first = f.querySelector('input'); if (first) first.focus();
    }
    render(opts.view === 'signup' ? 'signup' : 'login');
    requestAnimationFrame(function () { ov.classList.add('on'); });
  }
  window.MomLogin = { open: open, close: function () { close(false); }, loggedIn: loggedIn };

  // 로그인·회원가입 링크는 팝업으로, 로그인 전 마이페이지 링크도 팝업으로 (수정 키·새 탭 클릭은 그대로 이동)
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    var t = e.target.closest ? e.target : e.target.parentElement;
    var a = t && t.closest ? t.closest('a[href]') : null;
    if (!a || loggedIn()) return;
    var h = a.getAttribute('href');
    if (/^login\.html(\?|$)/.test(h)) { e.preventDefault(); open({ view: 'login' }); }
    else if (/^signup\.html(\?|$)/.test(h)) { e.preventDefault(); open({ view: 'signup', next: 'subscribe.html' + (/tab=gift/.test(h) ? '?tab=gift' : '') }); }
    else if (/^mypage\.html(\?|$)/.test(h)) { e.preventDefault(); open({ view: 'login', next: 'mypage.html', lead: '마이페이지를 보려면 로그인해 주세요.' }); }
  });
})();
