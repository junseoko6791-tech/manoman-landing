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
  window.Diag = { CAPS: CAPS, QS: QS, BEST: BEST, pick: pick, note: note, load: load, save: save, bottle: bottle };
})();
