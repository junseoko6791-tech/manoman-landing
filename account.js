/* 데모용 계정 · 로그인 상태 (브라우저 localStorage에만 저장, 서버 없음)
   실제 서비스에서는 서버 인증(세션/토큰)과 결제사(PG) 연동으로 바꿔야 해요. */
(() => {
  const AMP_KEY = 'e5cc9c7c79585f808548c52aba754f3e';
  const s = document.createElement('script'); s.src = 'https://cdn.amplitude.com/script/' + AMP_KEY + '.js';
  s.onload = () => { try { window.amplitude.init(AMP_KEY, { fetchRemoteConfig: false, autocapture: { attribution: true, pageViews: true, sessions: true, elementInteractions: false, formInteractions: false, fileDownloads: false } }); } catch (e) {} };
  document.head.appendChild(s);
  const m = document.createElement('script'); m.src = 'amp-mirror.js'; document.head.appendChild(m);
  window.track = (name, props) => { try { if (window.amplitude) window.amplitude.track(name, props); } catch (e) {} };

  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

  // 이동 경로는 같은 폴더의 .html 파일만 허용 (외부 주소로 보내지 않음)
  const safeNext = (n, fallback) => /^[a-z0-9_-]+\.html(\?[\w=&%.\-]*)?$/i.test(n || '') ? n : fallback;

  async function hash(email, pw) {
    const text = 'mom:' + email.toLowerCase() + ':' + pw;
    if (window.crypto && crypto.subtle) {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
      return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
    }
    let h = 0; for (const c of text) h = (h * 31 + c.charCodeAt(0)) | 0; return 'x' + h;
  }

  const Auth = {
    safeNext,
    current() { return read('mom_session', null); },
    loggedIn() { return !!Auth.current(); },
    logout() { try { localStorage.removeItem('mom_session'); } catch (e) {} },
    async signup({ name, email, tel, pw, mkt }) {
      const users = read('mom_users', {}), key = email.toLowerCase();
      if (users[key]) return { ok: false, error: '이미 가입된 이메일이에요. 로그인해 주세요.' };
      users[key] = { name, email, tel, mkt: !!mkt, h: await hash(email, pw) };
      write('mom_users', users);
      write('mom_session', { name, email, tel });
      return { ok: true };
    },
    async login(email, pw) {
      const u = read('mom_users', {})[email.toLowerCase()];
      if (!u || u.h !== await hash(email, pw)) return { ok: false, error: '이메일 또는 비밀번호가 맞지 않아요.' };
      write('mom_session', { name: u.name, email: u.email, tel: u.tel });
      return { ok: true };
    },
    // 로그인 상태에 맞게 우측 상단 메뉴를 채움
    renderNav(el) {
      if (!el) return;
      el.textContent = '';
      const me = Auth.current();
      const a = (cls, text, href) => { const x = document.createElement('a'); x.className = cls; x.textContent = text; x.href = href; return x; };
      if (me) {
        const who = document.createElement('span'); who.className = 'who'; who.textContent = me.name + '님';
        const out = document.createElement('button'); out.className = 'btn btn-line'; out.type = 'button'; out.textContent = '로그아웃';
        out.onclick = () => { Auth.logout(); track('logout'); location.href = 'landing.html'; };
        el.append(who, a('btn btn-gold', '구독 · 구독권', 'subscribe.html'), out);
      } else {
        el.append(a('btn btn-line', '로그인', 'login.html'), a('btn btn-gold', '회원가입', 'signup.html'));
      }
    }
  };
  window.Auth = Auth;
})();
