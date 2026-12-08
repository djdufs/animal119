/* ==========================================================================
   animal 119 · 마을 앱
   - 화면은 Cloudflare Worker(animal119-api) + D1 + R2에서 받아 그립니다.
   - API 주소는 아래 API_BASE 한 곳에서만 바꾸면 됩니다.
   ========================================================================== */
(function () {
  'use strict';

  /* ----------------------------- 크루 정의 ----------------------------- */
  var CREW_ORDER = ['chick', 'bichon', 'firefighter', 'hamster', 'calico'];
  var CREW = {
    chick: {
      id: 'chick', name: '병아리', nick: '삐약', role: '새내기 탐험가',
      color: '#6C8CD5', tint: '#E7EDFB', img: 'assets/crew-chick.png',
      desc: '궁금한 게 많아서 제일 먼저 달려가는 타입. 낯선 곳에서도 먼저 인사하고, 새로 온 대원에게 먼저 말을 걸어. 마을의 분위기를 밝히는 에너지 담당이야.',
      tags: ['먼저 인사하기', '새 대원 길잡이', '현장 분위기 메이커']
    },
    bichon: {
      id: 'bichon', name: '비숑', nick: '몽글', role: '다정한 돌봄 요원',
      color: '#E8C34A', tint: '#FBF3D4', img: 'assets/crew-bichon.png',
      desc: '아이들의 기분을 먼저 알아채는 타입. 손이 느려도 마음이 먼저 가 있어서, 겁먹은 아이도 네 앞에서는 금세 마음을 열어.',
      tags: ['아이 마음 읽기', '포근한 돌봄', '칭찬 부자']
    },
    firefighter: {
      id: 'firefighter', name: '소방견', nick: '불끈', role: '현장 돌파 대원',
      color: '#EE7C93', tint: '#FCE3E8', img: 'assets/crew-firefighter.png',
      desc: '무거운 물건, 힘든 청소, 급한 상황에서 제일 먼저 손을 드는 타입. 안전 수칙은 꼭꼭 챙기고, 몸으로 뛰는 걸 두려워하지 않아.',
      tags: ['힘 쓰는 일 1순위', '안전 수칙 준수', '위기 상황 침착']
    },
    hamster: {
      id: 'hamster', name: '햄스터', nick: '호드득', role: '꼼꼼 기록 담당',
      color: '#63BF9B', tint: '#DFF4EA', img: 'assets/crew-hamster.png',
      desc: '명단, 준비물, 사진, 회비까지 빠짐없이 챙기는 타입. 눈에 안 보이는 일을 조용히 해내서 마을이 굴러가게 만드는 사람이야.',
      tags: ['기록·정산 담당', '준비물 체크', '마무리 깔끔']
    },
    calico: {
      id: 'calico', name: '삼색고양이', nick: '나비', role: '마을 안내 대장',
      color: '#A87FC9', tint: '#F0E4F8', img: 'assets/crew-calico.png',
      desc: '길을 잃은 사람을 먼저 알아보고 안내하는 타입. 펫티켓도, 보호소 규칙도 설명을 잘해서 캠페인 부스에서 제일 바쁜 대원이야.',
      tags: ['안내·설명 잘함', '펫티켓 전도사', '일정 정리']
    }
  };

  /* ----------------------------- 등급 ----------------------------- */
  var GRADES = [
    { need: 1,  name: '새내기 대원', icon: '🌱' },
    { need: 3,  name: '출동 요원',   icon: '🚑' },
    { need: 5,  name: '베테랑 구조대원', icon: '🦴' },
    { need: 10, name: '119 마스터', icon: '🏅' },
    { need: 15, name: '명예 구조대장', icon: '👑' }
  ];
  var STAMP_SLOTS = 15;

  /* ----------------------------- 시드 데이터 ----------------------------- */
  function seedState() {
    return {
      version: 1,
      session: null,
      members: [
        { id: 'kwon', name: '권영진', pin: '0329', role: '대표', admin: true,  crew: 'calico',      joins: 12, hours: 48, joined: '2024-11-02' },
        { id: 'kim',  name: '김민수', pin: '1111', role: '일반 대원', admin: false, crew: 'bichon',    joins: 7,  hours: 28, joined: '2025-03-15' },
        { id: 'choi', name: '최유나', pin: '1102', role: '일반 대원', admin: false, crew: 'firefighter', joins: 9, hours: 36, joined: '2025-01-19' },
        { id: 'lee',  name: '이서연', pin: '2024', role: '일반 대원', admin: false, crew: 'hamster',   joins: 5,  hours: 20, joined: '2025-06-08' },
        { id: 'park', name: '박지훈', pin: '0715', role: '일반 대원', admin: false, crew: 'chick',     joins: 2,  hours: 8,  joined: '2026-09-14' }
      ],
      schedules: [
        {
          id: 's1', date: '2026-12-13', time: '10:00~14:00',
          title: '해피독 보호소 견사 대청소', place: '인천 서구 해피독 보호소',
          capacity: 14, base: 7, deadline: '2026-12-10',
          items: ['긴팔·긴바지', '미끄러지지 않는 운동화', '개인 물병', '손소독제'],
          carpool: '마전역 5번 출구 09:20 · 차량 2대 (대표 1대, 유나 1대)',
          note: '견사 14칸 물청소 + 아이들 발 씻기. 장갑과 방수 앞치마는 보호소에서 제공돼.'
        },
        {
          id: 's2', date: '2026-12-20', time: '13:00~16:00',
          title: '인천대공원 유기견 산책 봉사', place: '인천대공원 반려동물놀이터',
          capacity: 10, base: 2, deadline: '2026-12-17',
          items: ['방한 장갑', '따뜻한 겉옷', '배변봉투(모임 지급)', '개인 물병'],
          carpool: '계산역 3번 출구 12:20 · 차량 1대 (서연)',
          note: '산책이 익숙하지 않은 아이들이 있어서 천천히 걸어 줄 대원을 찾고 있어.'
        },
        {
          id: 's3', date: '2026-12-27', time: '10:00~15:00',
          title: '연말 정기 봉사 & 사료 나눔', place: '마전동 모임방 → 해피독 보호소',
          capacity: 16, base: 1, deadline: '2026-12-24',
          items: ['편한 복장', '차량 이동 가능하면 알려줘', '개인 물병', '간식(대원용)'],
          carpool: '마전역 5번 출구 09:30 · 차량 3대 예정',
          note: '오전엔 모임방에서 후원 사료를 나누고, 오후엔 보호소에 전달하러 가. 연말 총회 겸 뒤풀이도 있어.'
        }
      ],
      signups: { s1: ['kim', 'lee'], s2: [], s3: [] },
      ledger: [
        { id: 'l1', date: '2026-12-07', title: '보호소 간식 · 배변패드 구입', amount: -68000, kind: '지출' },
        { id: 'l2', date: '2026-12-01', title: '12월 정기 회비 입금 (15명)', amount: 150000, kind: '회비' },
        { id: 'l3', date: '2026-11-23', title: '겨울 담요 20장 후원 물품 전달', amount: 0, kind: '물품' },
        { id: 'l4', date: '2026-11-10', title: '사료 후원금 입금', amount: 120000, kind: '후원' },
        { id: 'l5', date: '2026-11-05', title: '11월 정기 회비 입금 (15명)', amount: 150000, kind: '회비' },
        { id: 'l6', date: '2026-10-28', title: '이동식 진료 지원 차량비', amount: -52000, kind: '지출' },
        { id: 'l7', date: '2026-10-05', title: '10월 정기 회비 입금 (15명)', amount: 150000, kind: '회비' },
        { id: 'l8', date: '2026-09-30', title: '봉사 물품(장갑·앞치마) 구입', amount: -30000, kind: '지출' }
      ],
      archive: [
        { id: 'a1', date: '2026-12-06', title: '12월 견사 대청소 & 목욕', category: '보호소 봉사', crew: 'firefighter', people: 14, summary: '견사 14칸 물청소와 아이들 목욕까지. 마지막엔 다 같이 붕어빵 먹었어.' },
        { id: 'a2', date: '2026-11-22', title: '사료 120kg · 담요 20장 전달', category: '후원', crew: 'hamster', people: 11, summary: '대원들이 모은 후원금과 물품을 해피독 보호소에 전달했어. 정산 내역은 회비 통장에 공개.' },
        { id: 'a3', date: '2026-11-08', title: '이동식 진료 지원', category: '보호소 봉사', crew: 'bichon', people: 9, summary: '수의사 선생님과 함께 아이들 건강 검진을 도왔어. 겁먹은 아이 손잡아 주기가 제일 힘들었다는 후문.' },
        { id: 'a4', date: '2026-10-25', title: '인천대공원 펫티켓 캠페인', category: '캠페인', crew: 'calico', people: 12, summary: '목줄 착용과 배변봉투 안내, 반려인 고민 상담 부스를 운영했어. 200명 넘게 들렀어.' },
        { id: 'a5', date: '2026-10-11', title: '가을 유기견 산책 봉사', category: '산책', crew: 'chick', people: 8, summary: '낙엽 길을 천천히. 산책이 처음인 아이 셋이 끝까지 걸었어.' },
        { id: 'a6', date: '2026-09-27', title: '가을맞이 견사 청소', category: '보호소 봉사', crew: 'hamster', people: 13, summary: '여름 묵은 때를 벗겨내는 대청소. 창문까지 닦아서 견사가 환해졌어.' },
        { id: 'a7', date: '2026-09-13', title: '반려문화 토크 & 영화 상영', category: '캠페인', crew: 'calico', people: 16, summary: '"개와 산책한다는 것"을 주제로 모여 이야기하고 영화 한 편을 봤어.' },
        { id: 'a8', date: '2026-08-23', title: '여름 물놀이 & 미용 봉사', category: '보호소 봉사', crew: 'firefighter', people: 10, summary: '더위에 지친 아이들을 시원하게 씻기고 발톱·귀 청소까지.' }
      ]
    };
  }

  /* ----------------------------- API & 상태 ----------------------------- */
  // Cloudflare Worker(animal119-api) + D1 + R2. 자세한 내용은 README.md 참고.
  var API_BASE = 'https://animal119-api.djdufs.workers.dev';
  var TOKEN_KEY = 'animal119:token';

  var state = {
    me: null,
    members: [],
    schedules: [],
    ledger: [],
    archive: [],
    summary: { balance: 0, memberCount: 0, totalHours: 0, next: null },
    online: false,
    loaded: false
  };
  var token = null;
  try { token = localStorage.getItem(TOKEN_KEY); } catch (err) { token = null; }

  function api(path, options) {
    options = options || {};
    var headers = {};
    if (!options.form) headers['Content-Type'] = 'application/json';
    if (token) headers['Authorization'] = 'Bearer ' + token;
    var init = { method: options.method || 'GET', headers: headers };
    if (options.body) init.body = options.form ? options.body : JSON.stringify(options.body);
    return fetch(API_BASE + path, init).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (!res.ok) {
          var err = new Error((data && data.error) || '요청을 처리하지 못했어요.');
          err.status = res.status;
          throw err;
        }
        return data;
      });
    });
  }

  function applyPublic(data) {
    state.schedules = data.schedules || [];
    state.archive = data.archives || [];
    state.summary = data.summary || state.summary;
    state.online = true;
  }

  function applySession(data) {
    state.me = data.member || null;
    state.members = data.members || [];
    state.schedules = data.schedules || [];
    state.ledger = data.ledger || [];
    state.archive = data.archives || [];
    state.summary = data.summary || state.summary;
    state.online = true;
  }

  function clearSession() {
    token = null;
    state.me = null;
    state.members = [];
    state.ledger = [];
    try { localStorage.removeItem(TOKEN_KEY); } catch (err) { /* 무시 */ }
  }

  // 서버에 닿지 않을 때: 화면이 비지 않도록 예시 데이터로 보여 줍니다.
  function useFallback() {
    var seed = seedState();
    state.schedules = seed.schedules;
    state.archive = seed.archive;
    state.members = seed.members;
    state.ledger = seed.ledger;
    state.summary = {
      balance: seed.ledger.reduce(function (sum, item) { return sum + Number(item.amount || 0); }, 0),
      memberCount: seed.members.length,
      totalHours: seed.members.reduce(function (sum, m) { return sum + m.hours; }, 0),
      next: null
    };
    state.online = false;
  }

  function refresh() {
    if (token) {
      return api('/api/session').then(applySession).catch(function (err) {
        if (err.status === 401) {
          clearSession();
          return api('/api/public').then(applyPublic);
        }
        throw err;
      });
    }
    return api('/api/public').then(applyPublic);
  }

  function findSchedule(id) {
    for (var i = 0; i < state.schedules.length; i++) if (state.schedules[i].id === id) return state.schedules[i];
    return null;
  }

  function renderAll() {
    renderHome();
    renderSchedules();
    renderArchive();
    renderDashboard();
  }

  /* ----------------------------- 유틸 ----------------------------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(str) {
    return String(str).replace(/[&<>"']/g, function (ch) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch];
    });
  }
  function won(n) { return Number(n).toLocaleString('ko-KR') + '원'; }
  function parseDate(iso) { var p = iso.split('-'); return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2])); }
  var WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
  function dateLabel(iso) {
    var d = parseDate(iso);
    return (d.getMonth() + 1) + '/' + d.getDate() + '(' + WEEKDAYS[d.getDay()] + ')';
  }
  function longDate(iso) {
    var d = parseDate(iso);
    return d.getFullYear() + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + String(d.getDate()).padStart(2, '0');
  }
  function dday(iso) {
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var target = parseDate(iso);
    var diff = Math.round((target - today) / 86400000);
    if (diff === 0) return '오늘';
    if (diff > 0) return 'D-' + diff;
    return 'D+' + Math.abs(diff);
  }
  function crewOf(id) { return CREW[id] || CREW.firefighter; }
  function memberById(id) {
    for (var i = 0; i < state.members.length; i++) if (state.members[i].id === id) return state.members[i];
    return null;
  }
  function currentUser() { return state.me; }
  function gradeOf(joins) {
    var g = GRADES[0];
    for (var i = 0; i < GRADES.length; i++) if (joins >= GRADES[i].need) g = GRADES[i];
    return g;
  }
  function nextGrade(joins) {
    for (var i = 0; i < GRADES.length; i++) if (joins < GRADES[i].need) return GRADES[i];
    return null;
  }
  function signupCount(sched) {
    return typeof sched.signupCount === 'number' ? sched.signupCount : sched.base;
  }
  function isSignedUp(schedId) {
    var s = findSchedule(schedId);
    return !!(s && s.signedUp);
  }
  function balance() {
    return Number(state.summary.balance || 0);
  }
  function nextSchedule() {
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var list = state.schedules.slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    for (var i = 0; i < list.length; i++) if (parseDate(list[i].date) >= today) return list[i];
    return list[list.length - 1] || null;
  }

  var toastTimer = null;
  function toast(msg) {
    var el = $('#toast');
    el.textContent = msg;
    el.hidden = false;
    requestAnimationFrame(function () { el.classList.add('show'); });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove('show');
      setTimeout(function () { el.hidden = true; }, 220);
    }, 2200);
  }

  /* ----------------------------- 라우팅 ----------------------------- */
  var VIEW_NAMES = ['home', 'intro', 'volunteer', 'archive', 'quiz', 'dashboard'];
  var activeView = 'home';

  function showView(name, opts) {
    if (VIEW_NAMES.indexOf(name) === -1) name = 'home';
    activeView = name;
    VIEW_NAMES.forEach(function (v) {
      var el = $('#view-' + v);
      if (!el) return;
      var on = v === name;
      el.classList.toggle('is-active', on);
      el.hidden = !on;
    });
    $$('.nook-app').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-view') === name);
    });
    if (name === 'quiz') {
      if (!quiz.started || (opts && opts.reset)) quiz.start();
    }
    renderDashboard();
    if ((!opts || opts.scroll !== false) && name !== 'home') {
      var target = $('#content');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    try { history.replaceState(null, '', '#' + name); } catch (err) { /* 무시 */ }
  }

  /* ----------------------------- 렌더: 공통 ----------------------------- */
  function renderHeroCrew() {
    var row = $('#heroCrewRow');
    row.innerHTML = CREW_ORDER.map(function (id) {
      var c = CREW[id];
      return '<span class="crew-chip" title="' + esc(c.nick + ' · ' + c.role) + '">' +
        '<img src="' + c.img + '" alt="' + esc(c.name + ' 크루') + '" width="64" height="64" loading="lazy"></span>';
    }).join('');
  }

  function renderIntroCrew() {
    $('#introCrewGrid').innerHTML = CREW_ORDER.map(function (id) {
      var c = CREW[id];
      return '<div class="crew-tile"><img src="' + c.img + '" alt="' + esc(c.name) + '" loading="lazy"><small>' + esc(c.name) + '</small></div>';
    }).join('');
  }

  function renderTopbar() {
    var btn = $('#loginButton');
    var me = currentUser();
    if (me) {
      btn.innerHTML = '<span class="topbar-avatar"><img src="' + crewOf(me.crew).img + '" alt=""></span>' + esc(me.name);
      btn.setAttribute('data-view', 'dashboard');
      btn.removeAttribute('data-action');
      btn.classList.add('is-user');
    } else {
      btn.textContent = '대원 로그인';
      btn.setAttribute('data-action', 'open-login');
      btn.removeAttribute('data-view');
      btn.classList.remove('is-user');
    }
  }

  function renderHome() {
    renderTopbar();
    var items = [];
    var next = nextSchedule();
    if (next) {
      items.push({
        icon: '🚑',
        html: '<strong>다음 출동 · ' + esc(next.title) + '</strong>' +
          '<span class="b-meta">' + dateLabel(next.date) + ' ' + esc(next.time) + ' · ' + esc(next.place) + '</span>'
      });
    }
    var latest = state.archive.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; })[0];
    if (latest) {
      items.push({
        icon: '📷',
        html: '<strong>새 앨범 · ' + esc(latest.title) + '</strong>' +
          '<span class="b-meta">' + dateLabel(latest.date) + ' · 대원 ' + latest.people + '명</span>'
      });
    }
    items.push({
      icon: '💰',
      html: '<strong>모임 회비 잔액 ' + won(balance()) + '</strong>' +
        '<span class="b-meta">입출금·후원 내역 전부 공개 중</span>'
    });
    var me = currentUser();
    if (me) {
      var nextG = nextGrade(me.joins);
      items.push({
        icon: '📔',
        html: '<strong>' + esc(me.name) + ' 대원 · 출동 ' + me.joins + '회 / ' + me.hours + '시간</strong>' +
          '<span class="b-meta">' + (nextG ? esc(nextG.name) + '까지 ' + (nextG.need - me.joins) + '회 남음' : '최고 등급 달성!') + '</span>'
      });
    } else {
      items.push({
        icon: '🌱',
        html: '<strong>펫티켓 퀴즈로 내 크루 찾기</strong>' +
          '<span class="b-meta">5문제면 끝 · 결과 카드도 저장할 수 있어</span>'
      });
    }
    $('#homeBoard').innerHTML = items.map(function (it) {
      return '<li><span class="b-icon" aria-hidden="true">' + it.icon + '</span><span>' + it.html + '</span></li>';
    }).join('');

    var heroNote = $('#heroNote');
    if (next) heroNote.textContent = dateLabel(next.date) + ' ' + next.place + ' · ' + dday(next.date);

    var cta = $('#memberCta');
    if (me) {
      cta.innerHTML = '<div class="member-cta-icon"><img src="' + crewOf(me.crew).img + '" alt=""></div>' +
        '<div><h3>' + esc(me.name) + ' ' + esc(me.role) + ', 오늘도 출동 준비 완료?</h3>' +
        '<p>출동 ' + me.joins + '회 · 누적 ' + me.hours + '시간 · ' + esc(gradeOf(me.joins).name) + '</p></div>' +
        '<button class="btn btn-red btn-sm" type="button" data-view="dashboard">대원 수첩 열기</button>';
    }
  }

  /* ----------------------------- 렌더: 봉사 일정 ----------------------------- */
  function scheduleCard(sched) {
    var me = currentUser();
    var count = signupCount(sched);
    var pct = Math.min(100, Math.round(count / sched.capacity * 100));
    var full = count >= sched.capacity;
    var signed = me ? isSignedUp(sched.id) : false;
    var action;
    if (me) {
      action = signed
        ? '<button class="btn btn-cream btn-sm" type="button" data-signup="' + sched.id + '">참여 취소</button>' +
          '<span class="signup-state">신청 완료 · 카풀에서 만나!</span>'
        : '<button class="btn btn-red btn-sm" type="button" data-signup="' + sched.id + '"' + (full ? ' disabled aria-disabled="true"' : '') + '>' +
          (full ? '정원 마감' : '참여 신청') + '</button>';
    } else {
      action = '<button class="btn btn-yellow btn-sm" type="button" data-action="open-login">로그인하고 신청하기</button>';
    }
    return '<article class="card schedule-card" id="sched-' + sched.id + '">' +
      '<div class="schedule-top">' +
        '<div class="date-badge"><span class="d">' + parseDate(sched.date).getDate() + '</span><span class="m">' + (parseDate(sched.date).getMonth() + 1) + '월</span></div>' +
        '<div class="schedule-title">' +
          '<h3>' + esc(sched.title) + '</h3>' +
          '<p class="place">' + dateLabel(sched.date) + ' ' + esc(sched.time) + ' · ' + esc(sched.place) + '</p>' +
          '<div class="schedule-tags">' +
            '<span class="tag tag-soft">' + dday(sched.date) + '</span>' +
            '<span class="tag tag-soft">신청 마감 ' + dateLabel(sched.deadline) + '</span>' +
            (full ? '<span class="tag tag-red">마감 임박</span>' : '') +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="meter">' +
        '<div class="meter-head"><span>모집 현황 ' + count + ' / ' + sched.capacity + '명</span><span>' + pct + '%</span></div>' +
        '<div class="meter-bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + sched.capacity + '" aria-valuenow="' + count + '" aria-label="모집 현황"><div class="meter-fill" style="width:' + pct + '%"></div></div>' +
      '</div>' +
      '<div class="schedule-detail">' +
        '<div class="detail-block"><h4>준비물</h4><ul>' + sched.items.map(function (it) { return '<li>' + esc(it) + '</li>'; }).join('') + '</ul></div>' +
        '<div class="detail-block"><h4>카풀 안내</h4><p>' + esc(sched.carpool) + '</p></div>' +
        '<div class="detail-block"><h4>이런 봉사예요</h4><p>' + esc(sched.note) + '</p></div>' +
      '</div>' +
      '<div class="schedule-actions">' + action + '</div>' +
    '</article>';
  }

  function renderSchedules() {
    var list = state.schedules.slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    $('#scheduleList').innerHTML = list.map(scheduleCard).join('');
  }

  /* ----------------------------- 렌더: 앨범 ----------------------------- */
  var archiveFilter = '전체';
  function renderFilters() {
    var cats = ['전체'];
    state.archive.forEach(function (a) { if (cats.indexOf(a.category) === -1) cats.push(a.category); });
    $('#archiveFilters').innerHTML = cats.map(function (c) {
      return '<button class="chip' + (c === archiveFilter ? ' is-active' : '') + '" type="button" data-filter="' + esc(c) + '" aria-pressed="' + (c === archiveFilter) + '">' + esc(c) + '</button>';
    }).join('');
  }
  function renderArchive() {
    renderFilters();
    var list = state.archive.filter(function (a) { return archiveFilter === '전체' || a.category === archiveFilter; });
    list.sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    $('#archiveGrid').innerHTML = list.map(function (a) {
      var c = crewOf(a.crew);
      var photo = a.photoKey
        ? '<img class="photo" src="' + API_BASE + '/api/media/' + encodeURIComponent(a.photoKey) + '" alt="' + esc(a.title) + ' 활동 사진" loading="lazy">'
        : '<img src="' + c.img + '" alt="" loading="lazy">';
      return '<article class="card archive-card">' +
        '<div class="archive-thumb' + (a.photoKey ? ' has-photo' : '') + '" style="background:' + c.tint + '">' +
          '<span class="thumb-tag tag tag-soft">' + esc(a.category) + '</span>' +
          photo +
        '</div>' +
        '<div class="archive-body">' +
          '<h3>' + esc(a.title) + '</h3>' +
          '<p class="a-date">' + longDate(a.date) + ' · ' + dateLabel(a.date) + '</p>' +
          '<p>' + esc(a.summary) + '</p>' +
          '<div class="archive-meta"><span>👥 대원 ' + a.people + '명</span><span>🐾 ' + esc(c.name) + ' 크루</span></div>' +
        '</div>' +
      '</article>';
    }).join('');
  }

  /* ----------------------------- 펫티켓 퀴즈 ----------------------------- */
  var QUESTIONS = [
    {
      speaker: 'firefighter',
      q: '안녕! 나는 소방견 대원이야. 오늘은 5문제로 네 대원 성향을 알아볼 거야. 보호소에 처음 도착했어. 제일 먼저 하는 행동은?',
      choices: [
        { t: '대원들과 인사하고 오늘 할 일을 확인한다', s: ['chick', 'hamster'] },
        { t: '먼저 강아지들 이름부터 외우러 간다', s: ['bichon'] },
        { t: '장갑 챙기고 안전 수칙부터 점검한다', s: ['firefighter'] }
      ]
    },
    {
      speaker: 'calico',
      q: '산책 중에 다른 반려견을 만났어. 나는 어떻게 할까?',
      choices: [
        { t: '목줄을 짧게 당기고 길을 비켜 준다', s: ['firefighter'] },
        { t: '상대 보호자에게 먼저 인사한다', s: ['calico'] },
        { t: '우리 아이 잘했다고 칭찬부터 해 준다', s: ['bichon'] }
      ]
    },
    {
      speaker: 'hamster',
      q: '보호소 봉사에서 내가 제일 자신 있는 일은?',
      choices: [
        { t: '청소하고 빨래처럼 손이 많이 가는 일', s: ['firefighter'] },
        { t: '아이들 이름과 특이사항을 꼼꼼히 기록하기', s: ['hamster'] },
        { t: '처음 온 대원에게 하나부터 열까지 안내하기', s: ['calico'] }
      ]
    },
    {
      speaker: 'bichon',
      q: '펫티켓 캠페인 부스, 내가 맡고 싶은 역할은?',
      choices: [
        { t: '지나가는 사람에게 먼저 말 걸어 오기', s: ['chick'] },
        { t: '리플릿 디자인하고 자료 정리하기', s: ['hamster'] },
        { t: '반려인 고민 상담 들어 주기', s: ['bichon'] }
      ]
    },
    {
      speaker: 'chick',
      q: '마지막 문제! 봉사가 끝나고 가장 뿌듯한 순간은?',
      choices: [
        { t: '아이가 내 손을 핥아 줄 때', s: ['bichon'] },
        { t: '다 같이 사진 찍고 도장 찍을 때', s: ['chick'] },
        { t: '다음 일정표를 벌써 짜고 있을 때', s: ['calico'] }
      ]
    }
  ];

  var quiz = {
    started: false,
    index: 0,
    answers: [],
    scores: null,
    resultCrew: null,
    reset: function () {
      this.started = false;
      this.index = 0;
      this.answers = [];
      this.scores = null;
      this.resultCrew = null;
    },
    start: function () {
      this.reset();
      this.started = true;
      $('#quizResult').hidden = true;
      $('#quizResult').innerHTML = '';
      $('#quizStage').hidden = false;
      this.render();
    },
    render: function () {
      var q = QUESTIONS[this.index];
      var speaker = crewOf(q.speaker);
      $('#speakerName').textContent = speaker.name + ' 대원';
      $('#speakerTab').querySelector('img').src = speaker.img;
      $('#dialogText').textContent = q.q;
      $('#dialogChoices').innerHTML = q.choices.map(function (ch, i) {
        return '<button class="choice-btn" type="button" data-choice="' + i + '">' +
          '<span class="num">' + (i + 1) + '</span><span>' + esc(ch.t) + '</span></button>';
      }).join('');
      $('#quizProgress').innerHTML = QUESTIONS.map(function (_, i) {
        var cls = i < this.index ? 'done' : (i === this.index ? 'now' : '');
        return '<span class="qp-dot ' + cls + '" aria-hidden="true"></span>';
      }, this).join('') +
        '<span class="visually-hidden" style="position:absolute;left:-999px">' + (this.index + 1) + ' / ' + QUESTIONS.length + ' 문제</span>';
    },
    choose: function (choiceIndex) {
      var q = QUESTIONS[this.index];
      var choice = q.choices[choiceIndex];
      if (!choice) return;
      this.answers.push(choice.t);
      if (!this.scores) this.scores = { chick: 0, bichon: 0, firefighter: 0, hamster: 0, calico: 0 };
      choice.s.forEach(function (id) { this.scores[id] = (this.scores[id] || 0) + 1; }, this);
      this.index += 1;
      if (this.index >= QUESTIONS.length) {
        this.finish();
      } else {
        this.render();
      }
    },
    finish: function () {
      var best = null, bestScore = -1;
      CREW_ORDER.forEach(function (id) {
        if (this.scores[id] > bestScore) { bestScore = this.scores[id]; best = id; }
      }, this);
      this.resultCrew = best || 'chick';
      $('#quizStage').hidden = true;
      renderQuizResult(this.resultCrew, this.scores, this.answers);
    }
  };

  function renderQuizResult(crewId, scores, answers) {
    var crew = crewOf(crewId);
    var total = Object.keys(scores).reduce(function (s, k) { return s + scores[k]; }, 0) || 1;
    var bars = CREW_ORDER.map(function (id) {
      var pct = Math.round((scores[id] || 0) / total * 100);
      return '<div class="rbar"><span>' + esc(CREW[id].name) + '</span>' +
        '<span class="track"><span class="fill" style="width:' + Math.max(4, pct) + '%;background:' + CREW[id].color + '"></span></span>' +
        '<span>' + pct + '%</span></div>';
    }).join('');
    var html = '<div class="result-card">' +
      '<p class="result-eyebrow">PETIQUETTE RESULT · 5 / 5</p>' +
      '<div class="result-hero">' +
        '<img src="' + crew.img + '" alt="' + esc(crew.name) + ' 크루">' +
        '<div><h3>나는 「' + esc(crew.nick) + '」<br>' + esc(crew.role) + '!</h3>' +
        '<p class="result-crew">' + esc(crew.name) + ' 크루 · animal 119</p></div>' +
      '</div>' +
      '<p class="result-desc">' + esc(crew.desc) + '</p>' +
      '<div class="result-tags">' + crew.tags.map(function (t) { return '<span class="tag tag-soft">' + esc(t) + '</span>'; }).join('') + '</div>' +
      '<div class="result-bars">' + bars + '</div>' +
      '<div class="result-actions">' +
        '<button class="btn btn-red" type="button" data-action="download-quiz">결과 카드 PNG 저장</button>' +
        '<button class="btn btn-ghost" type="button" data-action="quiz-again">다시 풀기</button>' +
        '<button class="btn btn-yellow" type="button" data-action="claim-crew" data-crew="' + crew.id + '">내 크루로 정하기</button>' +
      '</div>' +
      '<p class="result-note">결과는 재미로 보는 성향 테스트야. 어떤 크루든 대원은 모두 환영!</p>' +
    '</div>';

    var box = $('#quizResult');
    box.innerHTML = html;
    box.hidden = false;
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  /* ---------- Canvas: 결과 카드 ---------- */
  var FONT_STACK = '"Pretendard", "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", system-ui, sans-serif';

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function wrapText(ctx, text, maxWidth) {
    var words = text.split(' ');
    var lines = [];
    var line = '';
    words.forEach(function (w) {
      var test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line); line = w;
      } else {
        line = test;
      }
    });
    if (line) lines.push(line);
    return lines;
  }
  function loadImage(src) {
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { resolve(null); };
      img.src = src;
    });
  }

  function drawResultCard(crewId, scores) {
    var crew = crewOf(crewId);
    var W = 720, H = 1040;
    var canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext('2d');

    // 배경
    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#FFFDF5');
    bg.addColorStop(1, '#FFF3CC');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // 도트 패턴
    ctx.fillStyle = 'rgba(74,55,40,0.07)';
    for (var y = 22; y < H; y += 26) {
      for (var x = 22; x < W; x += 26) {
        ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill();
      }
    }

    // 테두리
    ctx.strokeStyle = '#4A3728';
    ctx.lineWidth = 10;
    roundRect(ctx, 20, 20, W - 40, H - 40, 46);
    ctx.stroke();
    ctx.setLineDash([12, 10]);
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(74,55,40,0.25)';
    roundRect(ctx, 40, 40, W - 80, H - 80, 34);
    ctx.stroke();
    ctx.setLineDash([]);

    // 상단 라벨
    ctx.textAlign = 'center';
    ctx.fillStyle = '#E83E28';
    ctx.font = '800 24px ' + FONT_STACK;
    ctx.fillText('ANIMAL 119 · PETIQUETTE CARD', W / 2, 108);

    return loadImage(crew.img).then(function (img) {
      // 캐릭터 사진
      var px = 90, py = 148, ps = 210;
      ctx.save();
      roundRect(ctx, px, py, ps, ps, 36);
      ctx.clip();
      if (img) {
        ctx.drawImage(img, px, py, ps, ps);
      } else {
        ctx.fillStyle = crew.tint; ctx.fillRect(px, py, ps, ps);
      }
      ctx.restore();
      ctx.strokeStyle = '#4A3728'; ctx.lineWidth = 8;
      roundRect(ctx, px, py, ps, ps, 36); ctx.stroke();

      // 이름
      ctx.textAlign = 'left';
      ctx.fillStyle = '#7B6957';
      ctx.font = '800 22px ' + FONT_STACK;
      ctx.fillText('나는 「' + crew.nick + '」', px + ps + 34, py + 62);
      ctx.fillStyle = '#2C3A47';
      ctx.font = '900 46px ' + FONT_STACK;
      ctx.fillText(crew.role, px + ps + 34, py + 122);
      ctx.fillStyle = '#E83E28';
      ctx.font = '800 24px ' + FONT_STACK;
      ctx.fillText(crew.name + ' 크루 · animal 119', px + ps + 34, py + 166);

      // 설명
      ctx.fillStyle = '#6B5645';
      ctx.font = '600 25px ' + FONT_STACK;
      var lines = wrapText(ctx, crew.desc, W - 160);
      lines.slice(0, 6).forEach(function (line, i) {
        ctx.fillText(line, 80, 440 + i * 40);
      });

      // 태그
      var tagY = 440 + Math.min(lines.length, 6) * 40 + 26;
      var tagX = 80;
      ctx.font = '800 22px ' + FONT_STACK;
      crew.tags.forEach(function (tag) {
        var w = ctx.measureText(tag).width + 40;
        if (tagX + w > W - 80) { tagX = 80; tagY += 54; }
        ctx.fillStyle = '#FFF8E2';
        roundRect(ctx, tagX, tagY - 30, w, 44, 22);
        ctx.fill();
        ctx.strokeStyle = '#D9CBB4'; ctx.lineWidth = 3; ctx.stroke();
        ctx.fillStyle = '#4A3728';
        ctx.fillText(tag, tagX + 20, tagY);
        tagX += w + 12;
      });

      // 성향 바
      var barTop = Math.max(tagY + 66, 800);
      ctx.fillStyle = '#4A3728';
      ctx.font = '900 24px ' + FONT_STACK;
      ctx.fillText('나의 대원 성향', 80, barTop);
      var total = CREW_ORDER.reduce(function (s, id) { return s + (scores[id] || 0); }, 0) || 1;
      CREW_ORDER.forEach(function (id, i) {
        var yy = barTop + 30 + i * 34;
        ctx.fillStyle = '#7B6957';
        ctx.font = '700 19px ' + FONT_STACK;
        ctx.fillText(CREW[id].name, 80, yy + 14);
        ctx.fillStyle = '#EFE6D2';
        roundRect(ctx, 190, yy, 360, 16, 8); ctx.fill();
        ctx.fillStyle = CREW[id].color;
        roundRect(ctx, 190, yy, Math.max(16, 360 * (scores[id] || 0) / total), 16, 8); ctx.fill();
        ctx.fillStyle = '#4A3728';
        ctx.font = '800 18px ' + FONT_STACK;
        ctx.fillText(Math.round((scores[id] || 0) / total * 100) + '%', 566, yy + 14);
      });

      // 푸터
      ctx.fillStyle = '#7B6957';
      ctx.font = '700 21px ' + FONT_STACK;
      ctx.fillText('5문제 완주 · @ani_mal119', 80, H - 78);
      ctx.fillStyle = '#E83E28';
      ctx.font = '900 26px ' + FONT_STACK;
      ctx.fillText('animal 119', W - 250, H - 76);
      return canvas;
    });
  }

  /* ---------- Canvas: 대원 여권 ---------- */
  function drawPassport(member) {
    var crew = crewOf(member.crew);
    var W = 900, H = 560;
    var canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext('2d');

    var bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#FFFDF5');
    bg.addColorStop(1, '#FFF0C2');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(74,55,40,0.06)';
    for (var y = 18; y < H; y += 24) {
      for (var x = 18; x < W; x += 24) { ctx.beginPath(); ctx.arc(x, y, 2, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.strokeStyle = '#4A3728'; ctx.lineWidth = 8;
    roundRect(ctx, 16, 16, W - 32, H - 32, 36); ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(74,55,40,0.35)';
    ctx.font = '900 20px ' + FONT_STACK;
    ctx.fillText('PASSPORT', W - 230, 66);
    ctx.fillStyle = '#E83E28';
    ctx.font = '900 30px ' + FONT_STACK;
    ctx.fillText('animal 119 대원 여권', 56, 82);

    return loadImage(crew.img).then(function (img) {
      var px = 56, py = 110, ps = 180;
      ctx.save();
      roundRect(ctx, px, py, ps, ps, 30); ctx.clip();
      if (img) ctx.drawImage(img, px, py, ps, ps);
      else { ctx.fillStyle = crew.tint; ctx.fillRect(px, py, ps, ps); }
      ctx.restore();
      ctx.strokeStyle = '#4A3728'; ctx.lineWidth = 7;
      roundRect(ctx, px, py, ps, ps, 30); ctx.stroke();

      ctx.fillStyle = '#2C3A47';
      ctx.font = '900 52px ' + FONT_STACK;
      ctx.fillText(member.name, 272, 168);
      ctx.fillStyle = '#E83E28';
      ctx.font = '800 26px ' + FONT_STACK;
      ctx.fillText(member.role + ' · ' + crew.nick + ' ' + crew.role, 272, 210);
      ctx.fillStyle = '#7B6957';
      ctx.font = '700 22px ' + FONT_STACK;
      ctx.fillText('칭호: ' + gradeOf(member.joins).name, 272, 250);

      var stats = [
        ['출동', member.joins + '회'],
        ['누적 봉사', member.hours + '시간'],
        ['입단일', longDate(member.joined)]
      ];
      stats.forEach(function (s, i) {
        var bx = 272 + i * 208;
        ctx.fillStyle = '#FFFFFF';
        roundRect(ctx, bx, 282, 190, 82, 18); ctx.fill();
        ctx.strokeStyle = '#D9CBB4'; ctx.lineWidth = 3; ctx.stroke();
        ctx.fillStyle = '#7B6957';
        ctx.font = '700 18px ' + FONT_STACK;
        ctx.fillText(s[0], bx + 18, 312);
        ctx.fillStyle = '#2C3A47';
        ctx.font = '900 28px ' + FONT_STACK;
        ctx.fillText(s[1], bx + 18, 348);
      });

      ctx.fillStyle = '#7B6957';
      ctx.font = '700 21px ' + FONT_STACK;
      ctx.fillText('1365 자원봉사 실적 인증 · animal 119', 60, H - 66);
      ctx.fillStyle = '#4A3728';
      ctx.font = '800 20px ' + FONT_STACK;
      ctx.fillText('@ani_mal119', 60, H - 34);

      // 도장
      ctx.save();
      ctx.translate(W - 150, H - 120);
      ctx.rotate(-0.12);
      ctx.strokeStyle = 'rgba(232,62,40,0.75)'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.arc(0, 0, 74, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 62, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(232,62,40,0.85)';
      ctx.textAlign = 'center';
      ctx.font = '900 21px ' + FONT_STACK;
      ctx.fillText('animal 119', 0, 2);
      ctx.font = '800 17px ' + FONT_STACK;
      ctx.fillText('DAEWON', 0, 28);
      ctx.restore();

      return canvas;
    });
  }

  function downloadCanvas(canvas, filename) {
    canvas.toBlob(function (blob) {
      if (!blob) { toast('이미지를 만들지 못했어. 다시 시도해 줘.'); return; }
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = filename;
      document.body.appendChild(a); a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
      toast('PNG 파일을 저장했어!');
    }, 'image/png');
  }

  /* ----------------------------- 렌더: 대시보드 ----------------------------- */
  function renderDashboard() {
    var me = currentUser();
    var body = $('#dashboardBody');
    var sub = $('#dashboardSub');

    if (!me) {
      sub.textContent = '로그인하면 내 기록이 열려';
      body.innerHTML = '<div class="card locked-card">' +
        '<img src="assets/mascot-logo.png" alt="">' +
        '<h3>대원 수첩은 로그인 후에 열려</h3>' +
        '<p>여권, 출동 도장판, 투명 회비 통장을 확인하고<br>봉사 신청도 바로 할 수 있어.</p>' +
        '<button class="btn btn-red" type="button" data-action="open-login">대원 로그인</button>' +
      '</div>';
      return;
    }

    var crew = crewOf(me.crew);
    var grade = gradeOf(me.joins);
    var nextG = nextGrade(me.joins);
    var toNext = nextG ? nextG.need - me.joins : 0;
    var progress = nextG ? Math.min(100, Math.round(me.joins / nextG.need * 100)) : 100;
    sub.textContent = me.name + ' ' + me.role + ' · ' + crew.nick + ' ' + crew.role;

    // 여권
    var passport = '<div class="passport">' +
      '<div class="passport-top">' +
        '<div class="passport-photo"><img src="' + crew.img + '" alt="' + esc(crew.name) + ' 크루 캐릭터"></div>' +
        '<div>' +
          '<div class="passport-name">' + esc(me.name) + '</div>' +
          '<div class="passport-title">' + esc(me.role) + ' · ' + esc(grade.name) + '</div>' +
          '<div class="passport-nick">칭호 「' + esc(crew.nick) + ' ' + esc(crew.role) + '」</div>' +
        '</div>' +
      '</div>' +
      '<div class="passport-grid">' +
        '<div class="passport-stat"><b>' + me.joins + '회</b><span>참여 횟수</span></div>' +
        '<div class="passport-stat"><b>' + me.hours + 'h</b><span>누적 봉사</span></div>' +
        '<div class="passport-stat"><b>' + longDate(me.joined).slice(2) + '</b><span>입단일</span></div>' +
      '</div>' +
      '<p class="passport-note">🪪 1365 자원봉사 포털 실적 인증 · 매월 말 일괄 등록</p>' +
      '<div class="picker-label">내 크루 캐릭터</div>' +
      '<div class="crew-picker">' + CREW_ORDER.map(function (id) {
        var c = CREW[id];
        return '<button class="pick' + (id === me.crew ? ' is-active' : '') + '" type="button" data-pick="' + id + '" aria-label="' + esc(c.name) + ' 크루로 변경" aria-pressed="' + (id === me.crew) + '">' +
          '<img src="' + c.img + '" alt=""><span>' + esc(c.name) + '</span></button>';
      }).join('') + '</div>' +
      '<div class="passport-actions">' +
        '<button class="btn btn-yellow btn-sm" type="button" data-action="download-passport">여권 카드 PNG 저장</button>' +
        '<button class="btn btn-ghost btn-sm" type="button" data-action="logout">로그아웃</button>' +
      '</div>' +
    '</div>';

    // 도장판
    var stamps = '';
    for (var i = 1; i <= STAMP_SLOTS; i++) {
      var on = i <= me.joins;
      stamps += '<div class="stamp' + (on ? ' on' : '') + '" aria-label="' + i + '회차 ' + (on ? '도장 완료' : '아직') + '">' +
        (on ? '<img src="assets/favicon.png" alt="">' : '<span style="font-size:11px;font-weight:800;color:#C0AF97">' + i + '</span>') +
        '<span class="stamp-no">' + i + '</span></div>';
    }
    var badgeRow = GRADES.map(function (g) {
      var has = me.joins >= g.need;
      return '<span class="badge' + (has ? ' on' : '') + '">' + g.icon + ' ' + esc(g.name) + ' <b>' + g.need + '회</b></span>';
    }).join('');

    var stampCard = '<div class="card stamp-card">' +
      '<div class="board-title">' +
        '<h2>119 마일리지 출동 도장판</h2>' +
        '<span class="tag tag-yellow">' + me.joins + ' / ' + STAMP_SLOTS + '</span>' +
      '</div>' +
      '<div class="stamp-grid">' + stamps + '</div>' +
      '<div class="grade-row"><span>' + (nextG ? '다음 등급 · ' + esc(nextG.name) + '까지 ' + toNext + '회' : '최고 등급 달성!') + '</span><span>' + progress + '%</span></div>' +
      '<div class="meter-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + progress + '" aria-label="다음 등급까지 진행률"><div class="meter-fill" style="width:' + progress + '%"></div></div>' +
      '<div class="badge-row">' + badgeRow + '</div>' +
    '</div>';

    // 회비 통장
    var ledger = state.ledger.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var ledgerCard = '<div class="card">' +
      '<div class="card-head"><h2>투명 회비 통장</h2><span class="tag tag-mint">공개</span></div>' +
      '<div class="ledger-balance"><span>모임 회비 잔액</span><b>' + won(balance()) + '</b></div>' +
      '<ul class="ledger-list">' + ledger.map(function (item) {
        var amt = Number(item.amount);
        var cls = amt > 0 ? 'in' : (amt < 0 ? 'out' : '');
        var amtText = amt === 0 ? '물품' : (amt > 0 ? '+' : '') + amt.toLocaleString('ko-KR') + '원';
        return '<li><span class="l-date">' + dateLabel(item.date) + '</span>' +
          '<span class="l-title">' + esc(item.title) + ' <span class="l-kind">' + esc(item.kind) + '</span></span>' +
          '<span class="l-amt ' + cls + '">' + amtText + '</span></li>';
      }).join('') + '</ul>' +
    '</div>';

    // 다음 출동 & 신청
    var upcoming = state.schedules.slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; }).slice(0, 3);
    var signupCard = '<div class="card">' +
      '<div class="card-head"><h2>다음 출동 &amp; 신청</h2><span class="tag tag-soft">' + upcoming.length + '건</span></div>' +
      '<ul class="ledger-list">' + upcoming.map(function (s) {
        var signed = isSignedUp(s.id);
        return '<li><span class="l-date">' + dateLabel(s.date) + '</span>' +
          '<span class="l-title">' + esc(s.title) + ' <span class="l-kind">' + dday(s.date) + '</span></span>' +
          '<button class="btn btn-sm ' + (signed ? 'btn-cream' : 'btn-red') + '" type="button" data-signup="' + s.id + '">' + (signed ? '취소' : '신청') + '</button></li>';
      }).join('') + '</ul>' +
    '</div>';

    // 관리자 패널
    var admin = '';
    if (me.admin) {
      admin = '<div class="card admin-card span-2">' +
        '<div class="card-head"><h2>대표 전용 패널</h2><span class="tag tag-red">관리자</span></div>' +
        '<div class="admin-section">' +
          '<h3>① 대원별 출석·도장 찍기</h3>' +
          '<p class="admin-hint">버튼을 누르면 참여 +1회, 봉사시간 +4시간이 바로 반영돼.</p>' +
          '<div class="member-rows" style="margin-top:10px">' + state.members.map(function (m) {
            return '<div class="member-row">' +
              '<img src="' + crewOf(m.crew).img + '" alt="">' +
              '<div class="m-info"><div class="m-name">' + esc(m.name) + ' <span class="l-kind">' + esc(m.role) + '</span></div>' +
              '<div class="m-meta">' + m.joins + '회 · ' + m.hours + '시간</div></div>' +
              '<button class="btn btn-red btn-sm" type="button" data-attend="' + m.id + '">출석 +1</button>' +
            '</div>';
          }).join('') + '</div>' +
        '</div>' +
        '<div class="admin-section">' +
          '<h3>② 새 봉사 일정 등록</h3>' +
          '<form class="admin-form" id="scheduleForm">' +
            '<div class="row">' +
              '<label class="field"><span>날짜</span><input type="date" name="date" required></label>' +
              '<label class="field"><span>시간</span><input type="text" name="time" placeholder="10:00~14:00" required></label>' +
            '</div>' +
            '<label class="field"><span>일정 이름</span><input type="text" name="title" placeholder="예: 1월 정기 봉사" required></label>' +
            '<div class="row">' +
              '<label class="field"><span>장소</span><input type="text" name="place" placeholder="예: 해피독 보호소" required></label>' +
              '<label class="field"><span>정원</span><input type="number" name="capacity" min="1" max="60" value="12" required></label>' +
            '</div>' +
            '<button class="btn btn-red btn-block" type="submit">일정 등록</button>' +
          '</form>' +
        '</div>' +
        '<div class="admin-section">' +
          '<h3>③ 회비·물품 정산 추가</h3>' +
          '<form class="admin-form" id="ledgerForm">' +
            '<div class="row">' +
              '<label class="field"><span>날짜</span><input type="date" name="date" required></label>' +
              '<label class="field"><span>구분</span><select name="kind"><option>회비</option><option>후원</option><option>지출</option><option>물품</option></select></label>' +
            '</div>' +
            '<label class="field"><span>내역</span><input type="text" name="title" placeholder="예: 1월 정기 회비 입금" required></label>' +
            '<label class="field"><span>금액 (지출은 -로 입력)</span><input type="number" name="amount" placeholder="150000" step="1000"></label>' +
            '<button class="btn btn-red btn-block" type="submit">정산 추가</button>' +
          '</form>' +
        '</div>' +
        '<div class="admin-section">' +
          '<h3>④ 추억앨범 추가</h3>' +
          '<form class="admin-form" id="archiveForm">' +
            '<div class="row">' +
              '<label class="field"><span>날짜</span><input type="date" name="date" required></label>' +
              '<label class="field"><span>카테고리</span><select name="category"><option>보호소 봉사</option><option>산책</option><option>캠페인</option><option>후원</option></select></label>' +
            '</div>' +
            '<label class="field"><span>제목</span><input type="text" name="title" placeholder="예: 1월 견사 대청소" required></label>' +
            '<div class="row">' +
              '<label class="field"><span>대표 크루</span><select name="crew"><option value="firefighter">소방견</option><option value="bichon">비숑</option><option value="chick">병아리</option><option value="hamster">햄스터</option><option value="calico">삼색고양이</option></select></label>' +
              '<label class="field"><span>참여 인원</span><input type="number" name="people" min="0" max="200" value="10" required></label>' +
            '</div>' +
            '<label class="field"><span>한 줄 요약</span><input type="text" name="summary" placeholder="예: 견사 14칸 물청소와 목욕까지" required></label>' +
            '<label class="field"><span>활동 사진 (선택 · 8MB 이하)</span><input type="file" name="photo" accept="image/*"></label>' +
            '<button class="btn btn-red btn-block" type="submit">앨범에 추가</button>' +
          '</form>' +
        '</div>' +
      '</div>';
    }

    body.innerHTML = '<div class="dash-stack">' +
      '<div class="dash-stack" style="grid-column:1/-1;gap:16px;display:grid">' +
        passport + stampCard +
      '</div>' +
      ledgerCard + signupCard + admin +
    '</div>';
  }

  /* ----------------------------- 액션 ----------------------------- */
  function uploadPhoto(file) {
    var fd = new FormData();
    fd.append('file', file);
    return api('/api/upload', { method: 'POST', body: fd, form: true }).then(function (data) {
      return data.key;
    });
  }

  function toggleSignup(schedId) {
    var me = currentUser();
    if (!me) { openLogin(); return; }
    var sched = findSchedule(schedId);
    if (!sched) return;
    if (!sched.signedUp && signupCount(sched) >= sched.capacity) { toast('정원이 마감됐어.'); return; }
    api('/api/schedule/apply', { method: 'POST', body: { scheduleId: schedId } })
      .then(function (data) {
        sched.signedUp = data.signedUp;
        sched.signupCount = data.signupCount;
        toast(data.signedUp ? dateLabel(sched.date) + ' 봉사 신청 완료!' : '참여 신청을 취소했어.');
        renderAll();
      })
      .catch(function (err) { toast(err.message); });
  }

  function pickCrew(crewId) {
    var me = currentUser();
    if (!me) return;
    api('/api/member/character', { method: 'POST', body: { crew: crewId } })
      .then(function () {
        me.crew = crewId;
        var m = memberById(me.id);
        if (m) m.crew = crewId;
        renderDashboard();
        renderHome();
        toast(CREW[crewId].name + ' 크루로 바꿨어!');
      })
      .catch(function (err) { toast(err.message); });
  }

  function attend(memberId) {
    var me = currentUser();
    if (!me || !me.admin) { toast('대표만 찍을 수 있어.'); return; }
    api('/api/admin/attendance', { method: 'POST', body: { memberId: memberId } })
      .then(function (data) {
        var target = memberById(memberId);
        if (target && data.member) { target.joins = data.member.joins; target.hours = data.member.hours; }
        if (state.me && data.member && state.me.id === data.member.id) state.me = data.member;
        renderAll();
        toast(data.member.name + ' 대원 출석 도장! (' + data.member.joins + '회 · ' + data.member.hours + '시간)');
      })
      .catch(function (err) { toast(err.message); });
  }

  function openLogin() {
    var modal = $('#loginModal');
    modal.hidden = false;
    $('#loginError').hidden = true;
    setTimeout(function () { $('#loginName').focus(); }, 40);
  }
  function closeLogin() {
    $('#loginModal').hidden = true;
  }
  function showLoginError(msg) {
    var err = $('#loginError');
    err.textContent = msg || '이름이나 PIN이 맞지 않아. 다시 확인해 줘.';
    err.hidden = false;
  }

  function doLogin(name, pin) {
    var submit = $('#loginForm button[type="submit"]');
    if (submit) { submit.disabled = true; submit.textContent = '여는 중…'; }
    api('/api/login', { method: 'POST', body: { name: name, pin: pin } })
      .then(function (data) {
        token = data.token;
        try { localStorage.setItem(TOKEN_KEY, token); } catch (err) { /* 무시 */ }
        applySession(data);
        closeLogin();
        $('#loginForm').reset();
        $('#loginError').hidden = true;
        toast(data.member.name + ' ' + data.member.role + ' 로그인!');
        renderAll();
        showView('dashboard');
      })
      .catch(function (err) {
        showLoginError(err.status === 401 ? '이름이나 PIN이 맞지 않아. 다시 확인해 줘.' : '서버에 연결하지 못했어. 잠시 뒤 다시 시도해 줘.');
      })
      .then(function () {
        if (submit) { submit.disabled = false; submit.textContent = '여권 열기'; }
      });
  }

  function doLogout() {
    api('/api/logout', { method: 'POST' }).catch(function () { /* 무시 */ }).then(function () {
      clearSession();
      refresh().then(renderAll).catch(function () { useFallback(); renderAll(); });
      toast('로그아웃했어. 또 만나!');
      showView('home');
    });
  }

  /* ----------------------------- 이벤트 ----------------------------- */
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-view]');
    if (t) {
      e.preventDefault();
      var name = t.getAttribute('data-view');
      if (name === 'dashboard' && !currentUser()) { openLogin(); return; }
      showView(name);
      return;
    }

    var actionEl = e.target.closest('[data-action]');
    if (actionEl) {
      var action = actionEl.getAttribute('data-action');
      if (action === 'open-login') { openLogin(); return; }
      if (action === 'close-login') { closeLogin(); return; }
      if (action === 'logout') { doLogout(); return; }
      if (action === 'quiz-again') { quiz.start(); return; }
      if (action === 'download-quiz') {
        if (!quiz.resultCrew) return;
        drawResultCard(quiz.resultCrew, quiz.scores).then(function (canvas) {
          downloadCanvas(canvas, 'animal119-펫티켓-' + quiz.resultCrew + '.png');
        });
        return;
      }
      if (action === 'claim-crew') {
        var crewId = actionEl.getAttribute('data-crew');
        var me = currentUser();
        if (!me) { toast('로그인하면 내 크루로 저장할 수 있어!'); openLogin(); return; }
        pickCrew(crewId);
        showView('dashboard');
        return;
      }
      if (action === 'download-passport') {
        var user = currentUser();
        if (!user) return;
        drawPassport(user).then(function (canvas) {
          downloadCanvas(canvas, 'animal119-여권-' + user.name + '.png');
        });
        return;
      }
    }

    var choice = e.target.closest('[data-choice]');
    if (choice) { quiz.choose(Number(choice.getAttribute('data-choice'))); return; }

    var signupBtn = e.target.closest('[data-signup]');
    if (signupBtn) { toggleSignup(signupBtn.getAttribute('data-signup')); return; }

    var pick = e.target.closest('[data-pick]');
    if (pick) { pickCrew(pick.getAttribute('data-pick')); return; }

    var attendBtn = e.target.closest('[data-attend]');
    if (attendBtn) { attend(attendBtn.getAttribute('data-attend')); return; }

    var filter = e.target.closest('[data-filter]');
    if (filter) {
      archiveFilter = filter.getAttribute('data-filter');
      renderArchive();
      return;
    }

    var demo = e.target.closest('[data-demo]');
    if (demo) {
      if (demo.getAttribute('data-demo') === 'kim') doLogin('김민수', '1111');
      else doLogin('권영진', '0329');
      return;
    }
  });

  document.addEventListener('submit', function (e) {
    if (e.target.id === 'loginForm') {
      e.preventDefault();
      var name = $('#loginName').value.trim();
      var pin = $('#loginPin').value.trim();
      if (!name || !/^\d{4}$/.test(pin)) {
        var err = $('#loginError');
        err.textContent = '이름과 PIN 4자리를 모두 입력해 줘.';
        err.hidden = false;
        return;
      }
      doLogin(name, pin);
      return;
    }

    if (e.target.id === 'scheduleForm') {
      e.preventDefault();
      var f = e.target;
      var date = f.date.value;
      var title = f.title.value.trim();
      var place = f.place.value.trim();
      var time = f.time.value.trim();
      var cap = Number(f.capacity.value);
      if (!date || !title || !place || !time || !cap) { toast('모든 항목을 채워 줘.'); return; }
      api('/api/admin/schedule', {
        method: 'POST',
        body: { date: date, time: time, title: title, place: place, capacity: cap }
      }).then(function () {
        f.reset();
        toast('새 일정을 등록했어!');
        return refresh();
      }).then(renderAll).catch(function (err) { toast(err.message); });
      return;
    }

    if (e.target.id === 'archiveForm') {
      e.preventDefault();
      var af = e.target;
      var adate = af.date.value;
      var atitle = af.title.value.trim();
      var asummary = af.summary.value.trim();
      if (!adate || !atitle || !asummary) { toast('날짜·제목·요약을 채워 줘.'); return; }
      var fileInput = af.querySelector('input[name="photo"]');
      var file = fileInput && fileInput.files && fileInput.files[0] ? fileInput.files[0] : null;
      var submitBtn = af.querySelector('button[type="submit"]');
      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = file ? '사진 올리는 중…' : '추가하는 중…'; }
      var photoKey = null;
      var step = file ? uploadPhoto(file).then(function (key) { photoKey = key; }) : Promise.resolve();
      step.then(function () {
        return api('/api/admin/archive', {
          method: 'POST',
          body: {
            date: adate, title: atitle, category: af.category.value, crew: af.crew.value,
            people: Number(af.people.value || 0), summary: asummary, photoKey: photoKey
          }
        });
      }).then(function () {
        af.reset();
        toast('추억앨범에 추가했어!');
        return refresh();
      }).then(renderAll).catch(function (err) {
        toast(err.message);
      }).then(function () {
        if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = '앨범에 추가'; }
      });
      return;
    }

    if (e.target.id === 'ledgerForm') {
      e.preventDefault();
      var lf = e.target;
      var ldate = lf.date.value;
      var ltitle = lf.title.value.trim();
      var lkind = lf.kind.value;
      var amount = Number(lf.amount.value || 0);
      if (!ldate || !ltitle) { toast('날짜와 내역을 채워 줘.'); return; }
      api('/api/admin/ledger', {
        method: 'POST',
        body: { date: ldate, title: ltitle, amount: amount, kind: lkind }
      }).then(function () {
        lf.reset();
        toast('정산 내역을 추가했어.');
        return refresh();
      }).then(renderAll).catch(function (err) { toast(err.message); });
      return;
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !$('#loginModal').hidden) closeLogin();
  });

  /* ----------------------------- 시작 ----------------------------- */
  function firstLoadNotice() {
    var el = $('#homeBoard');
    if (el) el.innerHTML = '<li><span class="b-icon" aria-hidden="true">⏳</span><span>마을 소식을 불러오는 중이야…</span></li>';
  }

  function init() {
    renderHeroCrew();
    renderIntroCrew();
    renderTopbar();
    firstLoadNotice();

    refresh()
      .catch(function () { useFallback(); })
      .then(function () {
        state.loaded = true;
        renderAll();
        if (!state.online) {
          toast('서버에 연결하지 못해 예시 데이터를 보여 주고 있어.');
        }
        var hash = (location.hash || '').replace('#', '');
        if (hash === 'dashboard' && !currentUser()) {
          showView('home', { scroll: false });
          return;
        }
        showView(VIEW_NAMES.indexOf(hash) !== -1 ? hash : 'home', { scroll: false });
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
