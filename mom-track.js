/* mom-track.js — 맨오맨 마케팅 이벤트 추적
 * 설계 문서 "맨오맨 마케팅 이벤트 설계"의 이벤트를 보냅니다.
 * 페이지 코드는 건드리지 않고, 화면의 클릭과 변화를 지켜보는 방식입니다.
 * 설문에서 고른 답의 문구, 이름·연락처 같은 개인정보는 보내지 않습니다.
 */
(function () {
  'use strict';
  if (!window.amplitude || !window.amplitude.track) return;

  var $ = function (s) { return document.querySelector(s); };
  function read(store, key) { try { return window[store].getItem(key); } catch (e) { return null; } }
  function write(store, key, v) { try { if (v === null) window[store].removeItem(key); else window[store].setItem(key, v); } catch (e) {} }

  var page = $('#letters') ? 'gate' : $('#quiz') ? 'survey' : $('#stage') ? 'landing' : 'other';

  /* ── 공통 속성을 붙여 보내기 ───────────────────────── */
  function track(name, props) {
    var p = { page_name: page, member_type: read('localStorage', 'mom_member_type') || 'unknown' };
    if (page === 'landing') p.design_variant = Number(document.documentElement.getAttribute('data-sian')) || 1;
    for (var k in (props || {})) p[k] = props[k];
    window.amplitude.track(name, p);
  }
  function setUser(prop, value, once) {
    if (!window.amplitude.Identify) return;
    var id = new window.amplitude.Identify();
    if (once) id.setOnce(prop, value); else id.set(prop, value);
    window.amplitude.identify(id);
  }

  var utm = new URLSearchParams(location.search).get('utm_source');
  if (utm) setUser('first_utm_source', utm, true);

  /* 페이지를 떠날 때 남은 이벤트를 마저 보냄 */
  window.addEventListener('pagehide', function () {
    if (window.amplitude.setTransport) window.amplitude.setTransport('beacon');
    if (window.amplitude.flush) window.amplitude.flush();
  });

  /* 클릭은 화면 코드가 내용을 바꾸기 전에(캡처 단계) 확인 */
  function onClick(handler) {
    document.addEventListener('click', function (e) {
      handler(function (selector) { return e.target.closest ? e.target.closest(selector) : null; });
    }, true);
  }

  /* ── 1) 회원 확인 화면 ─────────────────────────────── */
  if (page === 'gate') {
    onClick(function (hit) {
      var choice = hit('a.choice');
      if (!choice) return;
      var type = choice.classList.contains('new') ? 'new' : 'existing';
      write('localStorage', 'mom_member_type', type);
      write('sessionStorage', 'mom_entry', type === 'existing' ? 'existing' : null);
      setUser('member_type', type);
      track('member_type_selected', { member_type: type });
    });
  }

  /* ── 2) 피부타입 설문 ──────────────────────────────── */
  if (page === 'survey') {
    var startedAt = 0, isRetry = false, answered = {};
    onClick(function (hit) {
      if (hit('#start')) {
        startedAt = Date.now(); answered = {};
        track('survey_started', { is_retry: isRetry });
      }
      if (hit('#retry')) isRetry = true;
      if (hit('#result a.btn')) {
        write('sessionStorage', 'mom_entry', 'survey');
        track('subscribe_clicked', { placement: 'survey_result' });
      } else if (hit('.top a')) {
        write('sessionStorage', 'mom_entry', 'survey');
      }
    });
    /* 문항 선택: 마우스와 숫자 키 모두 aria-pressed 변화로 확인 (문항당 1회) */
    new MutationObserver(function (list) {
      list.forEach(function (m) {
        if (m.target.getAttribute('aria-pressed') !== 'true') return;
        var n = parseInt($('#stepLabel').textContent, 10);
        if (!n || answered[n]) return;
        answered[n] = true;
        track('survey_question_answered', { question_number: n });
      });
    }).observe($('#opts'), { subtree: true, attributes: true, attributeFilter: ['aria-pressed'] });
    /* 결과 화면이 그려지면 설문 완료 */
    new MutationObserver(function () {
      var name = $('#result .res-name');
      if (!name) return;
      var second = $('#result p b');
      var props = { skin_type: name.textContent, duration_sec: startedAt ? Math.round((Date.now() - startedAt) / 1000) : null };
      if (second) props.secondary_type = second.textContent;
      setUser('skin_type', name.textContent);
      track('survey_completed', props);
    }).observe($('#result'), { childList: true });
  }

  /* ── 3) 랜딩페이지 ─────────────────────────────────── */
  if (page === 'landing') {
    var entry = read('sessionStorage', 'mom_entry') || 'direct';
    write('sessionStorage', 'mom_entry', null);
    track('landing_viewed', { entry_from: entry });

    var entryPoint = 'scroll';   // 진단 영역에 어떤 버튼으로 갔는지
    onClick(function (hit) {
      var el;
      if (hit('.nav a.btn')) { entryPoint = 'nav'; track('subscribe_clicked', { placement: 'nav' }); }
      else if (hit('.hero .sub-btn')) { entryPoint = 'hero'; track('subscribe_clicked', { placement: 'hero' }); }
      else if (hit('#qbox a.btn')) track('subscribe_clicked', { placement: 'diagnosis_result' });
      else if (hit('.hero a.btn.line')) track('cta_clicked', { cta_name: 'view_capsules', placement: 'hero' });
      else if (hit('#start a.btn')) { entryPoint = 'final'; track('cta_clicked', { cta_name: 'start_diagnosis', placement: 'final' }); }
      else if (hit('.nav a[href="#diagnosis"]')) entryPoint = 'menu';

      if (hit('#qgo')) track('diagnosis_started', { entry_point: entryPoint });
      if (hit('#qre')) track('cta_clicked', { cta_name: 'retry_diagnosis', placement: 'diagnosis_result' });

      if ((el = hit('#igTabs button'))) track('formula_tab_selected', { formula: el.textContent });
      if ((el = hit('#igMore')) && el.getAttribute('aria-expanded') === 'false') {
        var tab = $('#igTabs button[aria-selected="true"]');
        track('ingredients_expanded', { formula: tab ? tab.textContent : null });
      }
      if ((el = hit('#rvFilters button, .lib-chips button'))) track('review_filter_selected', { filter: el.getAttribute('data-f') });
      if ((el = hit('#sian button'))) track('design_variant_selected', { variant: Number(el.getAttribute('data-n')), design_variant: Number(el.getAttribute('data-n')) });
    });

    /* 랜딩 안 진단 결과 */
    var qbox = $('#qbox');
    if (qbox) new MutationObserver(function () {
      var title = qbox.querySelector('.res h3');
      if (!title) return;
      var caps = title.textContent.split(' + ');
      track('diagnosis_completed', { capsule_1: caps[0], capsule_2: caps[1] });
    }).observe(qbox, { childList: true });

    /* 섹션 노출: 페이지의 <section id="..."> 를 자동으로 전부 찾음 (구간이 늘어나도 빠지지 않음).
     * 섹션(또는 화면 높이)의 절반 이상 보이면 방문당 1회, section_index 는 페이지 위에서부터 몇 번째인지 */
    var seen = {}, waiting = false;
    function checkSections() {
      waiting = false;
      var list = document.querySelectorAll('section[id]');
      for (var i = 0; i < list.length; i++) {
        var s = list[i], id = s.id;
        if (seen[id]) continue;
        var r = s.getBoundingClientRect();
        if (!r.height) continue;
        var visible = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
        if (visible >= Math.min(r.height, innerHeight) * 0.5) { seen[id] = true; track('section_viewed', { section_id: id, section_index: i + 1 }); }
      }
    }
    window.addEventListener('scroll', function () { if (!waiting) { waiting = true; setTimeout(checkSections, 400); } }, { passive: true });
    setTimeout(checkSections, 800);
  }
})();
