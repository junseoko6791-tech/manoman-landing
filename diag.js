/* diag.js - 피부 진단 데이터와 계산 (랜딩 페이지의 진단과 같은 질문·캡슐 규칙)
   결과는 localStorage 'mom_diag' 에 저장돼요: { caps:[첫째, 둘째], ans:{...}, at:타임스탬프 }
   랜딩에서 진단을 끝내도 같은 값이 저장돼서(sub-route.js), 구독 후 결과 화면에서 이어서 쓸 수 있어요. */
(function () {
  var CAPS = {
    bright:  { name: '브라이트닝', color: '#f2d43a', desc: '칙칙하고 피곤해 보이는 톤을 맑게 정돈해.' },
    calm:    { name: '진정',       color: '#2fa84f', desc: '면도나 운동 뒤 달아오른 피부를 빠르게 가라앉혀.' },
    hydra:   { name: '수분',       color: '#3a9be8', desc: '세안 직후 당기는 피부에 수분을 꽉 채워.' },
    barrier: { name: '장벽·영양',  color: '#f0803a', desc: '쉽게 뒤집어지는 피부의 보호막을 탄탄하게.' },
    sebum:   { name: '피지·모공',  color: '#1fb3ad', desc: '오후만 되면 번들거리는 T존을 산뜻하게.' },
    firm:    { name: '탄력',       color: '#e8508f', desc: '푸석하고 탄력이 떨어진 피부에 탄력을 더해.' },
    multi:   { name: '멀티',       color: '#8a4fd8', desc: '보습과 진정을 함께 받쳐 주는 기본 캡슐.' }
  };
  var QS = [
    { key: 'calm',    q: '면도하고 나면 피부 어때?',     o: ['별 느낌 없어', '좀 따끔하고 붉어져', '따갑고 붉고 뾰루지까지 올라와'] },
    { key: 'sebum',   q: '오후 3시, 거울 보면?',          o: ['아침이랑 그대로야', 'T존만 좀 번들거려', '얼굴 전체가 번들거리고 모공이 보여'] },
    { key: 'hydra',   q: '세안하고 아무것도 안 바르면?',  o: ['괜찮아', '좀 당겨', '바로 당기고 각질이 일어나'] },
    { key: 'bright',  q: '요즘 피부 톤은?',               o: ['맑은 편이야', '좀 칙칙하고 피곤해 보여', '얼룩덜룩하고 많이 칙칙해'] },
    { key: 'firm',    q: '아침에 베개 자국은?',           o: ['금방 없어져', '좀 오래 가', '잘 안 없어지고 눈가도 처져 보여'] },
    { key: 'barrier', q: '새 제품 처음 바르면?',          o: ['아무렇지 않아', '가끔 뒤집어져', '자주 따갑고 뒤집어져'] }
  ];
  var TIE = ['calm', 'barrier', 'hydra', 'sebum', 'bright', 'firm']; // 동점이면 순한 쪽 먼저
  var PAIR_NOTE = {
    'bright+calm': '톤 케어와 진정이 서로 받쳐 주는, 가장 순한 톤 케어 조합이야.',
    'bright+hydra': '톤을 정돈하면서 수분도 같이 채워 줘.',
    'barrier+bright': '보호막을 지키면서 톤 케어까지 챙기는 조합이야.',
    'bright+sebum': '번들거림은 잡고 톤은 맑게. 기능이 안 겹쳐서 깔끔해.',
    'calm+hydra': '제일 순하고 안전한 조합. 면도 후 매일 써도 편해.',
    'barrier+calm': '예민해서 쉽게 뒤집어지는 피부에 딱 맞아.',
    'calm+sebum': '피지 관리하면서 붉은 기도 함께 가라앉혀.',
    'calm+firm': '진정하면서 탄력까지, 무난하게 잘 어울려.',
    'barrier+hydra': '수분은 채우고 유분막으로 잠가 주는 균형 조합이야.',
    'hydra+sebum': '오일프리에 가까워서 가볍고 산뜻해.',
    'firm+hydra': '수분이 탄탄해야 탄력도 살아. 기본기 조합이야.',
    'barrier+sebum': '유분은 가볍게, 보호막은 탄탄하게 맞췄어.',
    'barrier+firm': '보호막과 탄력을 같이 챙기는 조합이야.',
    'firm+sebum': '번들거림은 덜고 탄력은 더해 줘.'
  };
  var KEY = 'mom_diag';

  function pick(ans) {
    var ranked = TIE.filter(function (k) { return ans[k] > 0; })
      .sort(function (a, b) { return ans[b] - ans[a] || TIE.indexOf(a) - TIE.indexOf(b); });
    var a = ranked[0] || 'hydra', b = ranked[1] || 'multi';
    if ([a, b].sort().join('+') === 'bright+firm') b = ranked[2] || 'multi'; // pH 궁합 확인이 필요한 조합은 피함
    return [a, b];
  }
  function note(caps) {
    if (caps[1] === 'multi') return CAPS[caps[0]].name + ' 캡슐에 판테놀 멀티 캡슐을 더해 보습과 진정을 받쳐 줬어.';
    return PAIR_NOTE[caps.slice().sort().join('+')] || '두 캡슐이 서로 겹치지 않게 골랐어.';
  }
  function load() {
    try {
      var d = JSON.parse(localStorage.getItem(KEY));
      return d && d.caps && d.caps.length === 2 && CAPS[d.caps[0]] && CAPS[d.caps[1]] ? d : null;
    } catch (e) { return null; }
  }
  function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }
  // 앰플 병 그림 (랜딩과 같은 이미지 사용)
  function bottle(a, b) {
    return '<svg viewBox="0 0 352 1308" role="img" aria-label="' + CAPS[a].name + '·' + CAPS[b].name + ' 캡슐 앰플">' +
      '<image href="img/top_' + a + '.webp" width="352" height="368"/>' +
      '<image href="img/bot_' + b + '.webp" y="367.5" width="352" height="940.5"/>' +
      '<image href="ampoule-label.webp?v=2" x="144" y="671.5" width="74" height="562"/></svg>';
  }
  // 랜딩 "Best pairs" 와 같은 추천 조합
  var BEST = [
    ['calm', 'hydra', '가장 순한 데일리', '면도 후 매일 써도 편해'],
    ['bright', 'calm', '순한 톤 케어', '칙칙한데 예민할 때'],
    ['calm', 'barrier', '예민한 날 SOS', '쉽게 뒤집어질 때'],
    ['hydra', 'barrier', '겨울 보습', '건조하고 당길 때'],
    ['hydra', 'firm', '탄력 베이스', '피곤해 보이는 아침']
  ];
  // 직접 고르기 화면: 캡슐 7개 중 2개, 또는 Best pairs. (결제 후 화면과 선물 받기 화면이 같이 써요)
  var PK_DESC = { bright: '칙칙한 톤을 맑게', calm: '달아오른 피부 진정', hydra: '당기는 피부에 수분', barrier: '약한 보호막 강화', sebum: '번들거림 정리', firm: '푸석한 피부에 탄력', multi: '보습·진정 기본' };
  var PK_CSS = '.pk-tabs{display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:4px;border:1px solid var(--line);border-radius:12px;margin:12px 0 12px}' +
    '.pk-tabs button{padding:10px 8px;border-radius:9px;font-size:14px;background:transparent;border:0;color:var(--muted)}' +
    '.pk-tabs button[aria-selected=true]{background:var(--goldbg);color:var(--text);font-weight:700;box-shadow:inset 0 0 0 1.5px var(--gold)}' +
    '.pk-caps{display:grid;grid-template-columns:1fr 1fr;gap:8px}.pk-pairs{display:grid;gap:7px}' +
    '.pk-caps>button[aria-pressed],.pk-pairs>button[aria-pressed]{display:block;text-align:left;padding:9px 12px;min-width:0;border:1.5px solid var(--line);border-radius:12px;background:transparent;font-size:14px;transition:.15s}' +
    '.pk-caps>button[aria-pressed]:hover,.pk-pairs>button[aria-pressed]:hover{border-color:var(--gold)}' +
    '.pk-caps>button[aria-pressed=true],.pk-pairs>button[aria-pressed=true]{border-color:var(--gold);background:var(--goldbg);font-weight:600}' +
    '.pk-caps>button.off{opacity:.45;cursor:not-allowed}' +
    '.pk-pn{display:flex;align-items:center;gap:7px}.pk-pn i{width:18px;height:10px;border-radius:99px;flex:none}.pk-pn i+i{margin-left:-3px}' +
    '.pk-pairs>button[aria-pressed]{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px}.pk-pairs small{margin:0;white-space:nowrap;font-size:12px}' +
    '.pk-caps small,.pk-pairs small{display:block;font-size:11.5px;color:var(--muted);font-weight:400;margin-top:3px;line-height:1.4}' +
    '.pk-warn{margin-top:10px;padding:10px 12px;border-radius:10px;background:#fbeeea;color:#a8322d;font-size:13.5px;line-height:1.5;animation:pkshake .3s}' +
    '@keyframes pkshake{25%{transform:translateX(-4px)}75%{transform:translateX(4px)}}@media (prefers-reduced-motion:reduce){.pk-warn{animation:none}}' +
    '.pk-sum{min-height:40px;font-size:14px;margin:12px 0 0;border-left:2px solid var(--gold);padding-left:12px;color:var(--muted)}.pk-sum b{color:var(--text)}' +
    '.pk-btns{display:flex;gap:10px;flex-wrap:wrap;margin-top:14px}.pk-btns .btn{flex:1;min-width:150px}.pk-btns .btn:disabled{opacity:.4;cursor:not-allowed}';
  function picker(a, o) {
    if (!document.getElementById('pk-css')) { var st = document.createElement('style'); st.id = 'pk-css'; st.textContent = PK_CSS; document.head.appendChild(st); }
    var el = function (tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
    var sel = [], mode = 'caps', warn = '';
    a.textContent = '';
    var h2 = el('h2', '', '어떤 조합으로 할까요?'); h2.style.margin = '0';
    var tabs = el('div', 'pk-tabs'), body = el('div'), sum = el('p', 'pk-sum'), btns = el('div', 'pk-btns');
    tabs.setAttribute('role', 'tablist');
    var ok = el('button', 'btn btn-gold', '이 조합으로 정하기'); ok.type = 'button';
    var back = el('button', 'btn btn-line', '돌아가기'); back.type = 'button';
    ok.onclick = function () { if (sel.length === 2) o.onPick(sel.slice(), mode === 'pairs' ? 'best_pair' : 'capsules'); };
    back.onclick = o.onBack;
    function same(p) { return sel.length === 2 && sel.slice().sort().join() === p.slice(0, 2).sort().join(); }
    function sync() {
      ok.disabled = sel.length < 2; sum.textContent = '';
      if (sel.length === 2) { var b = el('b', '', CAPS[sel[0]].name + ' + ' + CAPS[sel[1]].name); sum.appendChild(b); sum.appendChild(document.createTextNode(' · ' + note(sel))); }
      else sum.textContent = mode === 'caps' ? '캡슐을 ' + (2 - sel.length) + '개 더 골라 주세요.' : '마음에 드는 조합을 눌러 주세요.';
    }
    function draw() {
      Array.prototype.forEach.call(tabs.children, function (b) { b.setAttribute('aria-selected', String(b.dataset.m === mode)); });
      body.textContent = '';
      var g;
      if (mode === 'caps') {
        g = el('div', 'pk-caps'); g.setAttribute('role', 'group');
        Object.keys(CAPS).forEach(function (k) {
          var b = el('button'), on = sel.indexOf(k) >= 0, pn = el('span', 'pk-pn'), pill = el('i');
          var full = !on && sel.length === 2, clash = !on && sel.length === 1 && [sel[0], k].sort().join('+') === 'bright+firm'; // 브라이트닝+탄력은 함께 쓰지 않아요
          pill.style.background = CAPS[k].color; pn.appendChild(pill); pn.appendChild(el('b', '', CAPS[k].name));
          b.type = 'button'; b.appendChild(pn); b.appendChild(el('small', '', PK_DESC[k])); b.setAttribute('aria-pressed', String(on));
          if (full || clash) { b.classList.add('off'); b.setAttribute('aria-disabled', 'true'); }
          b.onclick = function () {
            if (full) { warn = '캡슐은 최대 2개까지 고를 수 있어요. 다른 캡슐을 고르려면 먼저 하나를 해제해 주세요.'; return draw(); }
            if (clash) { warn = '브라이트닝과 탄력은 함께 쓰지 않는 걸 권해요. 다른 캡슐을 골라 주세요.'; return draw(); }
            warn = ''; sel = on ? sel.filter(function (x) { return x !== k; }) : sel.concat(k); draw();
          };
          g.appendChild(b);
        });
        body.appendChild(g);
        if (warn) { var w = el('p', 'pk-warn', warn); w.setAttribute('role', 'alert'); body.appendChild(w); }
      } else {
        g = el('div', 'pk-pairs');
        BEST.forEach(function (p) {
          var b = el('button'), pn = el('span', 'pk-pn');
          b.type = 'button'; b.setAttribute('aria-pressed', String(same(p)));
          p.slice(0, 2).forEach(function (k) { var i = el('i'); i.style.background = CAPS[k].color; pn.appendChild(i); });
          pn.appendChild(el('b', '', CAPS[p[0]].name + ' + ' + CAPS[p[1]].name));
          b.appendChild(pn); b.appendChild(el('small', '', p[2])); b.title = p[3];
          b.onclick = function () { sel = p.slice(0, 2); draw(); };
          g.appendChild(b);
        });
        body.appendChild(g);
      }
      sync();
    }
    [['caps', '캡슐 2개 고르기'], ['pairs', '추천 조합']].forEach(function (t) {
      var b = el('button', '', t[1]); b.type = 'button'; b.dataset.m = t[0]; b.setAttribute('role', 'tab');
      b.onclick = function () { if (mode !== t[0]) { mode = t[0]; sel = []; warn = ''; draw(); } };
      tabs.appendChild(b);
    });
    btns.appendChild(ok); btns.appendChild(back);
    a.appendChild(h2); a.appendChild(tabs); a.appendChild(body); a.appendChild(sum); a.appendChild(btns); draw();
  }
  window.Diag = { CAPS: CAPS, QS: QS, BEST: BEST, pick: pick, note: note, load: load, save: save, bottle: bottle, picker: picker };
})();
