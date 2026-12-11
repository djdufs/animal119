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
      id: 'chick', name: '삐약이', nick: '삐약', role: '새내기 탐험가',
      color: '#6C8CD5', tint: '#E7EDFB', img: 'assets/crew-chick.webp',
      desc: '궁금한 게 많아서 제일 먼저 달려가는 타입. 낯선 곳에서도 먼저 인사하고, 새로 온 대원에게 먼저 말을 걸어. 마을의 분위기를 밝히는 에너지 담당이야.',
      tags: ['먼저 인사하기', '새 대원 길잡이', '현장 분위기 메이커']
    },
    bichon: {
      id: 'bichon', name: '밥톨이', nick: '몽글', role: '다정한 돌봄 요원',
      color: '#E8C34A', tint: '#FBF3D4', img: 'assets/crew-bichon.webp',
      desc: '아이들의 기분을 먼저 알아채는 타입. 손이 느려도 마음이 먼저 가 있어서, 겁먹은 아이도 네 앞에서는 금세 마음을 열어.',
      tags: ['아이 마음 읽기', '포근한 돌봄', '칭찬 부자']
    },
    firefighter: {
      id: 'firefighter', name: '소방견', nick: '불끈', role: '현장 돌파 대원',
      color: '#EE7C93', tint: '#FCE3E8', img: 'assets/crew-firefighter.webp',
      desc: '무거운 물건, 힘든 청소, 급한 상황에서 제일 먼저 손을 드는 타입. 안전 수칙은 꼭꼭 챙기고, 몸으로 뛰는 걸 두려워하지 않아.',
      tags: ['힘 쓰는 일 1순위', '안전 수칙 준수', '위기 상황 침착']
    },
    hamster: {
      id: 'hamster', name: '햄식이', nick: '호드득', role: '꼼꼼 기록 담당',
      color: '#63BF9B', tint: '#DFF4EA', img: 'assets/crew-hamster.webp',
      desc: '명단, 준비물, 사진, 회비까지 빠짐없이 챙기는 타입. 눈에 안 보이는 일을 조용히 해내서 마을이 굴러가게 만드는 사람이야.',
      tags: ['기록·정산 담당', '준비물 체크', '마무리 깔끔']
    },
    calico: {
      id: 'calico', name: '삼식이', nick: '나비', role: '마을 안내 대장',
      color: '#A87FC9', tint: '#F0E4F8', img: 'assets/crew-calico.webp',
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

  /* ----------------------------- 모임소개 기본값 -----------------------------
     DB(site_settings)에 저장된 문구가 있으면 그 값을 쓰고, 없으면 이 기본값으로 그립니다. */
  var ABOUT_FALLBACK = {
    heroKicker: '청년 자원봉사 · 반려문화',
    heroTitle: '어서 와,\nanimal 119 마을에!',
    heroDesc: '보호소 청소도, 산책도, 펫티켓 캠페인도.\n마음을 쓰는 청년들이 모여 만든 작은 마을이야.',
    introTitle: '동물을 좋아하는 마음으로\n반려동물과 함께하는 마을을 조금 더 다정하게',
    introBody1: 'animal 119는 청년 자원봉사·반려문화 모임이야. 여러 보호소를 찾아 청소와 산책을 돕고, 길에서 만난 반려인과 반려동물이 에티켓을 준수하고 배려하는 마을을 만들기 위해 펫티켓 캠페인을 열어.',
    introBody2: '대원은 20~30대 청년 10명 내외. 각자 본업이 있지만 주말마다 119처럼 달려가는 게 우리 방식이야.',
    act1Title: '보호소 봉사',
    act1Desc: '견사 청소, 물그릇 세척, 아이들 산책까지. 손이 필요한 곳에 손을 보태.',
    act2Title: '반려문화 캠페인',
    act2Desc: '목줄·배변봉투·펫티켓 안내. 서로의 산책이 편안해지도록 알려.',
    act3Title: '후원·나눔 연결',
    act3Desc: '사료와 패드 등 보호소에 필요한 물품을 모금해 투명하게 전달하고 정산을 공개해.',
    step1Title: '일정 확인 & 신청',
    step1Desc: '승인된 대원은 『대원 공간 → 봉사 일정』에서 날짜와 준비물을 확인하고 참여를 신청해.',
    step2Title: '봉사장소 집합',
    step2Desc: '봉사장소로 집합 해. 필요에 따라 차량 카풀 등 모임 내 회원과 같이 이동할 수 있어.',
    step3Title: '도장 쾅',
    step3Desc: '봉사 후 『대원 공간 → 내 수첩』에 출동 도장이 찍혀. 모을수록 등급이 올라가.',
    joinNote: '반려동물을 좋아하는 마음만 있으면 돼. 봉사 경험은 없어도 괜찮아. 인스타그램 DM이나 아래 안내로 문의해 줘.',
    instagram: 'ani_mal119',
    email: 'animal119.crew@gmail.com',
    hoursNote: '1~2달에 1회 유동적 봉사 · 신입 문의 상시',
    notice: '신청은 봉사 3일 전까지! 정원이 차면 대기 명단으로 넘어가.',
    footerPlace: '인천 마전동',
    footerLead: '대표 권영진'
  };
  var ABOUT_FIELDS = Object.keys(ABOUT_FALLBACK);
  var CREW_OPTIONS = CREW_ORDER.map(function (id) {
    return { value: id, label: CREW[id].name + ' · ' + CREW[id].nick };
  });

  /* ----------------------------- 약관 / 개인정보 동의 전문 ----------------------------- */
  var LEGAL = {
    terms: {
      title: '이용약관',
      sub: '청년모임 애니멀119 · 대원 공간 서비스 이용약관',
      intro: '본 약관은 청년모임 애니멀119(이하 “모임”)가 운영하는 웹사이트 및 대원 공간 서비스의 이용에 관한 사항을 정한 것입니다.',
      sections: [
        { h: '제1조 (목적)', p: '이 약관은 청년모임 애니멀119(이하 “모임”)가 운영하는 웹사이트 및 대원 공간 서비스(이하 “서비스”)의 이용 조건과 절차, 모임과 회원의 권리·의무를 규정하는 것을 목적으로 합니다.' },
        { h: '제2조 (정의)', p: '1. “서비스”란 모임이 웹사이트를 통해 제공하는 대원 공간, 일정 신청·출석 관리, 회비 통장, 추억앨범 등 일체의 기능을 말합니다.\n2. “이용자”란 서비스에 접속하여 서비스를 이용하는 방문자와 대원을 말합니다.\n3. “대원”이란 회원가입을 신청한 뒤 모임 관리자의 승인을 받아 정식으로 서비스를 이용하는 회원을 말합니다.\n4. “관리자”란 모임의 대표 및 운영진으로서 대원 가입 승인과 서비스 운영 권한을 가진 사람을 말합니다.' },
        { h: '제3조 (약관의 게시 및 개정)', p: '1. 이 약관은 회원가입 화면과 웹사이트 하단(푸터)에 게시합니다.\n2. 모임은 약관을 개정할 경우 시행일과 변경 내용을 사전에 공지합니다.\n3. 회원께서 변경된 약관에 동의하지 않으실 경우 서비스 이용을 중단하시거나 탈퇴를 요청하실 수 있습니다.' },
        { h: '제4조 (회원가입 및 승인)', p: '1. 서비스는 만 14세 이상인 분을 대상으로 이용하실 수 있습니다.\n2. 회원가입 시 허위 정보를 입력하시거나 타인의 명의를 도용하실 수 없습니다.\n3. 가입 신청 후 모임 대표·운영진의 승인을 거치셔야 정식으로 서비스를 이용하실 수 있습니다.\n4. 승인 전에는 대원 전용 화면(내 수첩·봉사 일정·회비 통장 등)의 이용이 제한됩니다.' },
        { h: '제5조 (계정 관리 및 회원의 의무)', p: '1. 아이디와 비밀번호의 관리 책임은 회원 본인에게 있으며, 이를 다른 사람에게 양도하거나 대여하실 수 없습니다.\n2. 회원께서는 다음 각 호의 행위를 하실 수 없습니다.\n· 다른 사람의 명예를 훼손하거나 사생활을 침해하는 행위\n· 서비스를 무단으로 영리 목적으로 이용하는 행위\n· 다른 회원의 개인정보를 무단으로 수집하거나 외부에 공개하는 행위' },
        { h: '제6조 (모임의 의무 및 서비스 제공)', p: '1. 모임은 안정적인 서비스 제공을 위해 노력하며, 시스템 점검 등 부득이한 경우 서비스 제공을 일시적으로 중단할 수 있습니다.\n2. 모임은 회비·일정·앨범을 투명하게 운영하고, 그 내역을 대원에게 공개합니다.' },
        { h: '제7조 (게시물 및 사진 저작권·관리)', p: '1. 웹사이트에 게시된 사진과 자료를 무단으로 복제하시거나 상업적으로 이용하실 수 없습니다.\n2. 다른 사람의 저작권·초상권을 침해하는 게시물에 대해서는 삭제 또는 임시조치를 요청하실 수 있으며, 모임은 요청을 받은 뒤 지체 없이 조치합니다.' },
        { h: '제8조 (이용 제한 및 자격 상실)', p: '1. 회원은 언제든지 탈퇴를 요청하실 수 있습니다.\n2. 회원께서 이 약관을 위반하시거나 모임의 취지에 반하는 행위를 하신 경우, 모임은 사전에 통지한 뒤 서비스 이용을 제한하거나 계정을 삭제할 수 있습니다.' }
      ],
      foot: '부칙 · 본 약관은 2026년 12월 8일부터 시행합니다.'
    },
    privacy: {
      title: '개인정보처리방침',
      sub: '청년모임 애니멀119 · 개인정보 수집 및 이용 동의',
      intro: '청년모임 애니멀119(이하 “모임”)는 대원 가입과 봉사 활동 관리를 위해 아래와 같이 개인정보를 수집·이용하며, 이용자의 개인정보를 안전하게 보호하기 위해 본 방침을 두고 있습니다.',
      sections: [
        { h: '제1조 (수집하는 개인정보 항목 및 방법)', p: '· [필수] 아이디, 비밀번호(단방향 암호화 해시로 저장), 이름, 약관·개인정보 동의 일시\n· [선택] 가입 시 입력하시는 한 줄 소개(메모)\n· [활동 기록] 크루 선택, 일정 신청 및 출석 이력(참여 횟수·시간), 회비 내역(운영 시)\n· 수집 방법: 회원가입 및 대원 공간 이용 과정에서 이용자가 직접 입력하신 정보와 서비스 이용 중 자동으로 생성되는 정보를 수집합니다.' },
        { h: '제2조 (개인정보의 수집 및 이용 목적)', p: '· 대원 본인 식별 및 가입 승인 관리\n· 봉사·회의·교육 일정의 신청 및 출석 관리\n· 회비 내역의 투명한 공개\n· 공지 전달과 민원·문의 처리' },
        { h: '제3조 (보유 및 이용 기간)', p: '회원 탈퇴 또는 삭제 요청 시까지 보유하며, 수집 목적을 달성하면 지체 없이 파기합니다. 다만 관계 법령에 따라 보존이 필요한 경우에는 해당 기간 동안 보관합니다.' },
        { h: '제4조 (개인정보의 제3자 제공 및 인프라 처리)', p: '1. 모임은 이용자의 개인정보를 원칙적으로 외부 제3자에게 제공하지 않습니다. 다만 법령에 따른 적법한 요청이 있는 경우에는 예외로 합니다.\n2. 서비스 운영을 위해 보안 인프라(Cloudflare D1·R2, GitHub Pages)를 통해 개인정보를 안전하게 저장·처리하고 있습니다.' },
        { h: '제5조 (개인정보의 파기 절차 및 방법)', p: '1. 파기 절차: 보유 기간이 끝나거나 수집 목적이 달성된 개인정보는 지체 없이 파기합니다.\n2. 파기 방법: 전자적 파일 형태는 복구할 수 없는 기술적 방법으로 영구 삭제하며, 출력물은 분쇄 또는 소각하여 파기합니다.' },
        { h: '제6조 (정보주체의 권리·의무 및 행사 방법)', p: '1. 이용자는 언제든지 본인의 개인정보에 대한 열람·정정·삭제·처리 정지를 요청하실 수 있습니다.\n2. 위 요청은 관리자 또는 개인정보관리 담당자에게 하실 수 있으며, 모임은 요청을 받은 뒤 지체 없이 조치합니다.\n3. 동의를 철회하실 경우 회원 탈퇴로 처리될 수 있습니다.' },
        { h: '제7조 (개인정보의 안전성 확보 조치)', p: '· 비밀번호는 단방향 암호화(해시)하여 저장하며, 원문은 보관하지 않습니다.\n· 관리자 접근 권한을 최소한으로 제한합니다.\n· 세션 토큰 기반의 접근 통제로 인증된 대원만 대원 공간에 접근할 수 있습니다.' },
        { h: '제8조 (개인정보관리 담당자 및 권익침해 구제방법)', p: '애니멀119는 정보통신부의 개인정보보호지침에 의거하여 개인정보 관리 책임자 및 담당자를 아래와 같이 지정하여 개인정보를 보호합니다.\n· 성명 : 권영진\n· 직위 : 개발담당자\n· 전화번호 : 010-5553-9508\n· 이메일 : honganimal119@gmail.com\n\n개인정보 침해에 대한 신고·상담은 아래 기관에 문의하실 수 있습니다.\n· 개인정보침해신고센터 : 국번 없이 118, privacy.kisa.or.kr\n· 개인정보분쟁조정위원회 : 1833-6972, www.kopico.go.kr\n· 대검찰청 : 1301\n· 경찰청 : 182' },
        { h: '제9조 (동의 거부 권리 및 불이익)', p: '이용자는 필수 항목에 대한 동의를 거부하실 수 있습니다. 다만 거부하실 경우 대원 가입과 회원 전용 서비스 이용이 제한됩니다.' }
      ],
      foot: '부칙 · 본 방침은 2026년 12월 8일부터 시행합니다.'
    }
  };

  function openLegal(key) {
    var doc = LEGAL[key] || LEGAL.terms;
    var modal = $('#legalModal');
    if (!modal) return;
    $('#legalTitle').textContent = doc.title;
    $('#legalSub').textContent = doc.sub;
    var html = '';
    if (doc.intro) html += '<p class="legal-intro">' + esc(doc.intro) + '</p>';
    html += (doc.sections || []).map(function (s) {
      return '<section class="legal-sec"><h4>' + esc(s.h) + '</h4><p>' + esc(s.p).replace(/\n/g, '<br>') + '</p></section>';
    }).join('');
    if (doc.foot) html += '<p class="legal-foot">' + esc(doc.foot) + '</p>';
    $('#legalBody').innerHTML = html;
    $('#legalBody').scrollTop = 0;
    modal.hidden = false;
  }
  function closeLegal() {
    var modal = $('#legalModal');
    if (modal) modal.hidden = true;
  }

  /* ----------------------------- 빈 상태 데이터 ----------------------------- */
  // 실서비스에는 더미 데이터가 없다. 서버에 닿지 않으면 빈 상태로 보여 준다.
  function emptyState() {
    return {
      version: 1,
      session: null,
      members: [],
      schedules: [],
      signups: {},
      ledger: [],
      archive: []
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
    about: null,
    faqs: [],
    timelines: [],
    impact: null,
    adminSchedules: null,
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
          err.code = (data && (data.code || data.error)) || null;
          err.data = data || null;
          err.message = (data && data.message) || err.message;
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
    if (data.about) state.about = data.about;
    if (Array.isArray(data.faqs)) state.faqs = data.faqs;
    if (Array.isArray(data.timelines)) state.timelines = data.timelines;
    if (data.impact) state.impact = data.impact;
    state.online = true;
  }

  function applySession(data) {
    state.me = data.member || null;
    state.members = data.members || [];
    state.schedules = data.schedules || [];
    state.ledger = data.ledger || [];
    state.archive = data.archives || [];
    state.summary = data.summary || state.summary;
    if (data.about) state.about = data.about;
    if (Array.isArray(data.faqs)) state.faqs = data.faqs;
    if (Array.isArray(data.timelines)) state.timelines = data.timelines;
    if (data.impact) state.impact = data.impact;
    state.online = true;
  }

  function clearSession() {
    token = null;
    state.me = null;
    state.members = [];
    state.ledger = [];
    state.schedules = [];
    state.summary = { balance: 0, memberCount: 0, totalHours: 0, next: null };
    memberTab = 'notebook';
    try { localStorage.removeItem(TOKEN_KEY); } catch (err) { /* 무시 */ }
  }

  // 서버에 닿지 않을 때: 더미 데이터 대신 빈 상태로 두고 안내만 띄웁니다.
  function useFallback() {
    var empty = emptyState();
    state.schedules = empty.schedules;
    state.archive = empty.archive;
    state.members = empty.members;
    state.ledger = empty.ledger;
    state.summary = { balance: 0, memberCount: 0, totalHours: 0, next: null };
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
    renderNav();
    renderHeroCta();
    renderAbout();
    renderHome();
    renderImpact();
    renderTimeline();
    renderFaq();
    renderSchedules();
    renderArchive();
    renderDashboard();
    renderAdminScreen();
    if (activeView === 'admin' && !isAdmin()) showView(currentUser() ? 'dashboard' : 'home', { scroll: false });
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

  /* ----------------------------- 모임소개 문구 ----------------------------- */
  function about() {
    var out = {};
    ABOUT_FIELDS.forEach(function (key) {
      var v = state.about && state.about[key] != null ? state.about[key] : ABOUT_FALLBACK[key];
      out[key] = String(v == null ? '' : v);
    });
    return out;
  }
  function rich(text, tag) {
    return esc(text == null ? '' : text).split('animal 119').join('<' + tag + '>animal 119</' + tag + '>');
  }
  function lineHtml(text, tag) {
    return String(text == null ? '' : text).split('\n').map(function (line) { return rich(line, tag); }).join('<br>');
  }
  function setText(sel, value) {
    var el = $(sel);
    if (el) el.textContent = value == null ? '' : value;
  }
  function setHtml(sel, value) {
    var el = $(sel);
    if (el) el.innerHTML = value == null ? '' : value;
  }
  function instagramUrl(handle) {
    var id = String(handle || 'ani_mal119').replace(/^@/, '').replace(/[^\w.]/g, '');
    return 'https://www.instagram.com/' + (id || 'ani_mal119') + '/';
  }

  function renderAbout() {
    var a = about();
    // 구분 점은 CSS(.kicker span + span::before)가 그린다. 저장 문구에 점이 겹쳐 있어도 빈 조각은 버린다.
    setHtml('#heroKicker', a.heroKicker.split('·').map(function (part) { return part.trim(); })
      .filter(Boolean).map(function (part) { return '<span>' + esc(part) + '</span>'; }).join(''));
    setHtml('#heroTitle', lineHtml(a.heroTitle, 'em'));
    setHtml('#heroDesc', lineHtml(a.heroDesc, 'strong'));
    setHtml('#introTitle', lineHtml(a.introTitle, 'strong'));
    setHtml('#introBody1', rich(a.introBody1, 'strong'));
    setHtml('#introBody2', rich(a.introBody2, 'strong'));
    setHtml('#aboutAct1Title', esc(a.act1Title));
    setHtml('#aboutAct1Desc', esc(a.act1Desc));
    setHtml('#aboutAct2Title', esc(a.act2Title));
    setHtml('#aboutAct2Desc', esc(a.act2Desc));
    setHtml('#aboutAct3Title', esc(a.act3Title));
    setHtml('#aboutAct3Desc', esc(a.act3Desc));
    setHtml('#aboutStep1Title', esc(a.step1Title));
    setHtml('#aboutStep1Desc', rich(a.step1Desc, 'strong'));
    setHtml('#aboutStep2Title', esc(a.step2Title));
    setHtml('#aboutStep2Desc', rich(a.step2Desc, 'strong'));
    setHtml('#aboutStep3Title', esc(a.step3Title));
    setHtml('#aboutStep3Desc', rich(a.step3Desc, 'strong'));
    setHtml('#aboutJoinNote', esc(a.joinNote));
    setText('#aboutEmail', a.email);
    setText('#aboutHours', a.hoursNote);
    setText('#aboutFooterPlace', a.footerPlace);
    setText('#aboutFooterLead', a.footerLead);

    var handle = String(a.instagram || '').replace(/^@/, '');
    var link = $('#aboutInstagram');
    if (link) { link.href = instagramUrl(handle); link.textContent = '인스타그램 @' + handle; }
    var cta = $('#aboutInstagramCta');
    if (cta) cta.href = instagramUrl(handle);
  }

  /* ----------------------------- 라우팅 ----------------------------- */
  var VIEW_NAMES = ['home', 'intro', 'archive', 'quiz', 'connect', 'dashboard', 'admin'];
  var activeView = 'home';

  function isAdmin() {
    var me = currentUser();
    return !!(me && me.admin);
  }

  function showView(name, opts) {
    if (VIEW_NAMES.indexOf(name) === -1 && name !== 'volunteer') name = 'home';
    // 관리자 화면은 대표만 열 수 있어. 주소로 바로 들어와도 되돌려 보낸다.
    if (name === 'admin' && !isAdmin()) {
      toast('관리자 화면은 대표만 열 수 있어.');
      name = currentUser() ? 'dashboard' : 'home';
    }
    // 봉사 일정은 대원 공간 안으로 옮겼어. 비로그인은 열 수 없다.
    if (name === 'volunteer') {
      if (!currentUser()) {
        toast('봉사 일정은 승인된 대원의 『대원 공간』에서 볼 수 있어.');
        name = 'home';
      } else {
        name = 'dashboard';
        memberTab = 'volunteer';
      }
    }
    if (opts && opts.memberTab) memberTab = opts.memberTab;
    activeView = name;
    document.body.classList.toggle('admin-mode', name === 'admin');
    VIEW_NAMES.forEach(function (v) {
      var el = $('#view-' + v);
      if (!el) return;
      var on = v === name;
      el.classList.toggle('is-active', on);
      el.hidden = !on;
    });
    renderNav();
    $$('.nook-app').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-view') === name);
    });
    $$('.member-tab').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-member-tab') === memberTab);
      btn.setAttribute('aria-selected', btn.getAttribute('data-member-tab') === memberTab ? 'true' : 'false');
    });
    if (name === 'quiz') {
      if (!quiz.started || (opts && opts.reset)) quiz.start();
    }
    if (name === 'admin') renderAdminScreen();
    renderDashboard();
    if ((!opts || opts.scroll !== false) && name !== 'home') {
      var target = $('#content');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    try { history.replaceState(null, '', '#' + name); } catch (err) { /* 무시 */ }
  }

  /* ----------------------------- 렌더: 공통 ----------------------------- */
  /* 대외용 메뉴 4개 + 로그인한 대원에게만 『대원 공간』 */
  var NAV_PUBLIC = [
    { view: 'home', icon: '🏠', label: '홈', cls: 'icon-home' },
    { view: 'intro', icon: '🏡', label: '모임소개', cls: 'icon-intro' },
    { view: 'archive', icon: '📷', label: '추억앨범', cls: 'icon-archive' },
    { view: 'quiz', icon: '💬', label: '펫티켓', cls: 'icon-quiz' },
    { view: 'connect', icon: '💌', label: '문의·FAQ', cls: 'icon-connect' }
  ];
  var NAV_MEMBER = { view: 'dashboard', icon: '🪪', label: '대원 공간', cls: 'icon-member' };

  /* 메뉴는 두 곳에 같은 항목으로 그린다.
     PC(721px~): 상단 바 안의 알약 메뉴(#topNav) · 모바일(~720px): 하단 탭바(#nookNav) */
  function renderNav() {
    var items = NAV_PUBLIC.slice();
    if (currentUser()) items.push(NAV_MEMBER);
    var nav = $('#nookNav');
    if (nav) {
      nav.innerHTML = items.map(function (it) {
        var on = activeView === it.view;
        return '<button class="nook-app' + (on ? ' is-active' : '') + '" type="button" data-view="' + it.view + '"' + (on ? ' aria-current="page"' : '') + '>' +
          '<span class="app-icon ' + it.cls + '" aria-hidden="true">' + it.icon + '</span>' +
          '<span class="app-label">' + it.label + '</span></button>';
      }).join('');
    }
    var top = $('#topNav');
    if (top) {
      top.innerHTML = items.map(function (it) {
        var on = activeView === it.view;
        return '<button class="top-app' + (on ? ' is-active' : '') + '" type="button" data-view="' + it.view + '"' + (on ? ' aria-current="page"' : '') + '>' +
          '<span class="top-ico ' + it.cls + '" aria-hidden="true">' + it.icon + '</span>' +
          '<span>' + it.label + '</span></button>';
      }).join('');
    }
  }

  function renderHeroCta() {
    var box = $('#heroCta');
    if (!box) return;
    if (currentUser()) {
      box.innerHTML = '<button class="btn btn-red" type="button" data-view="dashboard"><span aria-hidden="true">🪪</span> 대원 공간 열기</button>' +
        '<button class="btn btn-ghost" type="button" data-view="quiz">펫티켓 퀴즈 시작</button>';
    } else {
      // 로그인은 상단 바에 있으니 히어로는 두 개만: 함께하기(문의) · 모임소개
      box.innerHTML = '<button class="btn btn-red" type="button" data-view="connect"><span aria-hidden="true">🐾</span> 함께하고 싶어요</button>' +
        '<button class="btn btn-ghost" type="button" data-view="intro">모임소개 보기</button>';
    }
  }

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
      return '<div class="crew-tile"><img src="' + c.img + '" alt="' + esc(c.name) + '" loading="lazy">' +
        '<small>' + esc(c.name) + '</small>' +
        '<em class="crew-role">' + esc(c.role) + '</em></div>';
    }).join('');
  }

  function renderTopbar() {
    var btn = $('#loginButton');
    var logout = $('#logoutButton');
    var adminBtn = $('#adminButton');
    var me = currentUser();
    if (logout) logout.hidden = !me;
    if (adminBtn) adminBtn.hidden = !(me && me.admin);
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

  function upcomingSchedules() {
    var today = new Date(); today.setHours(0, 0, 0, 0);
    return state.schedules.filter(function (s) { return parseDate(s.date) >= today; })
      .sort(function (a, b) { return a.date < b.date ? -1 : 1; });
  }

  /* 대외용 홈 게시판 — 모임소개·앨범·퀴즈 같은 공개 정보만 싣는다.
     봉사 일정·회비 잔액은 로그인한 대원의 『대원 공간』에서만 보인다. */
  function renderHome() {
    renderTopbar();
    var me = currentUser();

    // 최근 활동: 앨범 최신 3건 (사진이 없으면 크루 캐릭터로 채움)
    var recent = state.archive.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).slice(0, 3);
    var recentGrid = $('#homeRecentGrid');
    if (recentGrid) {
      recentGrid.setAttribute('data-count', String(recent.length));
      recentGrid.innerHTML = recent.length ? recent.map(function (a) {
        var c = crewOf(a.crew);
        var keys = photoKeysOf(a);
        var first = a.photoKey && keys.indexOf(a.photoKey) !== -1 ? a.photoKey : keys[0];
        var img = first
          ? '<img class="photo" src="' + photoSrc(first) + '" alt="' + esc(a.title) + ' 활동 사진" loading="lazy">'
          : '<img src="' + c.img + '" alt="" loading="lazy">';
        return '<article class="recent-item" data-archive-open="' + a.id + '" role="button" tabindex="0" aria-label="' + esc(a.title) + ' 사진 보기">' +
          '<div class="recent-thumb' + (first ? ' has-photo' : '') + '" style="background:' + c.tint + '">' + img + '</div>' +
          '<div class="recent-body">' +
            '<span class="tag tag-soft">' + esc(a.category) + '</span>' +
            '<h3>' + esc(a.title) + '</h3>' +
            '<p>' + dateLabel(a.date) + ' · 대원 ' + a.people + '명</p>' +
          '</div>' +
        '</article>';
      }).join('') : '<p class="recent-empty"><span aria-hidden="true">📷</span> 첫 활동 사진을 기다리고 있어. 다녀온 날의 이야기가 여기에 모일 거야.</p>';
    }

    // 우리가 하는 일: 모임소개와 같은 문구(관리자 『모임소개』 탭에서 고침)
    var acts = $('#homeActs');
    if (acts) {
      var a = about();
      acts.innerHTML = [
        { icon: '🧹', cls: 'act-green', t: a.act1Title, d: a.act1Desc },
        { icon: '🐕', cls: 'act-sky', t: a.act2Title, d: a.act2Desc },
        { icon: '🤝', cls: 'act-cream', t: a.act3Title, d: a.act3Desc }
      ].map(function (x) {
        return '<article class="card act-card"><span class="act-ico ' + x.cls + '" aria-hidden="true">' + x.icon + '</span>' +
          '<div><h3>' + esc(x.t) + '</h3><p>' + esc(x.d) + '</p></div></article>';
      }).join('');
    }

    var faces = $('#quizBannerFaces');
    if (faces && !faces.childElementCount) {
      faces.innerHTML = CREW_ORDER.map(function (id) {
        return '<img src="' + CREW[id].img + '" alt="" width="44" height="44" loading="lazy">';
      }).join('');
    }

    // 비회원에게는 『함께하는 방법』, 로그인한 대원에게는 대원 공간 바로가기
    var join = $('#joinCard');
    if (join) join.hidden = !!me;

    // 히어로 안내 칩: 대외용에서는 감추고, 로그인한 대원에게만 내 다음 출동을 보여 준다.
    var heroNote = $('#heroNote');
    if (heroNote) {
      var next = me ? upcomingSchedules()[0] : null;
      if (next) {
        heroNote.hidden = false;
        heroNote.textContent = '내 다음 출동 · ' + dateLabel(next.date) + ' ' + next.time + ' · ' + next.place + ' · ' + dday(next.date);
      } else {
        heroNote.hidden = true;
        heroNote.textContent = '';
      }
    }

    var cta = $('#memberCta');
    if (cta) cta.hidden = !me;
    if (me && cta) {
      cta.innerHTML = '<div class="member-cta-icon"><img src="' + crewOf(me.crew).img + '" alt=""></div>' +
        '<div><h3>' + esc(me.name) + ' ' + esc(me.role) + ', 오늘도 출동 준비 완료?</h3>' +
        '<p>출동 ' + me.joins + '회 · 누적 ' + me.hours + '시간 · ' + esc(gradeOf(me.joins).name) + '</p></div>' +
        '<button class="btn btn-red btn-sm" type="button" data-view="dashboard">대원 공간 열기</button>';
    }
  }

  /* ----------------------------- 대외용: 누적 임팩트 보드 -----------------------------
     실제 DB 집계(봉사 출석 시간 · 지난 일정 수 · 함께한 장소) + 관리자 보정값.
     회비 금액·잔액 같은 내부 숫자는 여기에 싣지 않는다. */
  function renderImpact() {
    var grid = $('#impactGrid');
    if (!grid) return;
    var im = state.impact || {};
    var since = $('#impactSince');
    if (since) since.textContent = im.since ? 'since ' + im.since : '함께한 시간';
    var cards = [
      { icon: '🕒', label: '누적 봉사', value: Number(im.hours || 0), unit: '시간' },
      { icon: '🐾', label: '함께한 활동', value: Number(im.activities || 0), unit: '회' },
      { icon: '🏡', label: '함께한 곳', value: Number(im.partners || 0), unit: '곳' }
    ];
    // 아직 0인 숫자는 '기록 준비 중'으로 비워 두지 않고 숨긴다. 전부 0이면 카드째 숨김.
    cards = cards.filter(function (c) { return c.value > 0; });
    var card = $('#impactCard');
    if (card) card.hidden = !cards.length;
    grid.setAttribute('data-count', String(cards.length));
    grid.innerHTML = cards.map(function (c) {
      var has = c.value > 0;
      return '<div class="impact-stat">' +
        '<span class="is-icon" aria-hidden="true">' + c.icon + '</span>' +
        '<span class="is-fig' + (has ? '' : ' is-zero') + '"><b>' + (has ? c.value.toLocaleString('ko-KR') : '—') + '</b>' +
          (has ? '<span>' + c.unit + '</span>' : '<span>기록 준비 중</span>') + '</span>' +
        '<span class="is-label">' + c.label + '</span>' +
      '</div>';
    }).join('');
  }

  /* ----------------------------- 대외용: 발자취 타임라인 ----------------------------- */
  function ymLabel(ym) {
    var s = String(ym == null ? '' : ym);
    if (/^\d{4}-\d{2}$/.test(s)) return s.slice(0, 4) + '.' + s.slice(5, 7);
    return s;
  }
  function renderTimeline() {
    var listEl = $('#timelineList');
    if (!listEl) return;
    var items = state.timelines || [];
    var count = $('#timelineCount');
    if (count) count.textContent = items.length ? items.length + '개 이정표' : '이정표';
    var empty = $('#timelineEmpty');
    if (empty) empty.hidden = !!items.length;
    listEl.innerHTML = items.map(function (t, i) {
      return '<li class="tl-item' + (i === 0 ? ' is-latest' : '') + '">' +
        '<span class="tl-dot" aria-hidden="true">' + esc(t.icon || '🐾') + '</span>' +
        '<div class="tl-body">' +
          '<span class="tl-ym">' + esc(ymLabel(t.ym)) + '</span>' +
          '<h3 class="tl-title">' + esc(t.title || '') + '</h3>' +
          (t.description ? '<p class="tl-desc">' + esc(t.description) + '</p>' : '') +
        '</div>' +
      '</li>';
    }).join('');
  }

  /* ----------------------------- 대외용: FAQ ----------------------------- */
  var faqOpen = 0;
  function renderFaq() {
    var box = $('#faqList');
    if (!box) return;
    var faqs = state.faqs || [];
    var cnt = $('#faqCount');
    if (cnt) cnt.textContent = faqs.length ? faqs.length + '개' : 'FAQ';
    if (!faqs.length) {
      box.innerHTML = '<p class="admin-empty">자주 묻는 질문을 준비 중이야. 아래 간편 문의로 바로 물어봐도 돼.</p>';
      return;
    }
    box.innerHTML = faqs.map(function (f, i) {
      var open = faqOpen === i;
      return '<div class="faq-item' + (open ? ' is-open' : '') + '">' +
        '<button class="faq-q" type="button" data-faq="' + i + '" aria-expanded="' + (open ? 'true' : 'false') + '">' +
          '<span class="faq-mark" aria-hidden="true">Q</span>' +
          '<span class="faq-text">' + esc(f.q) + '</span>' +
          '<span class="faq-arrow" aria-hidden="true">' + (open ? '−' : '+') + '</span>' +
        '</button>' +
        (open ? '<div class="faq-a">' + esc(f.a) + '</div>' : '') +
      '</div>';
    }).join('');
  }

  /* ----------------------------- 대외용: 펫티켓 미니 가이드 ----------------------------- */
  var GUIDES = [
    {
      icon: '🐕', label: '산책 에티켓', title: '같이 걷는 모두가 편한 산책',
      lead: '목줄 하나, 봉투 한 장이 동네의 하루를 바꿔.',
      tips: [
        '목줄은 2m 이내로, 사람이 많은 곳에서는 더 짧게 잡아.',
        '배변봉투는 여유 있게 두 장 이상 챙기고, 남기지 말고 바로 치워.',
        '다른 반려견과 마주치면 한쪽으로 비켜서고, 인사는 상대 보호자 의향을 먼저 물어.',
        '엘리베이터·좁은 골목에서는 안아 들거나 한 번 기다려 줘.',
        '어린이·노인이 지나가면 짧게 멈춰서 공간을 비켜 주자.'
      ],
      foot: '산책 매너는 결국 서로에 대한 배려야. 우리 아이만 편하면 반쪽짜리 산책이야.'
    },
    {
      icon: '🚨', label: '유기동물 발견', title: '길에서 유기견·유기묘를 만났다면',
      lead: '안타까운 마음보다 먼저, 안전하게 알리는 순서야.',
      tips: [
        '차도·인도에 있으면 무리하게 쫓지 말고 안전한 곳에서 지켜봐.',
        '사람이 다칠 위험이 있으면 119, 일반 구조·보호는 시·군·구 동물보호 담당 부서나 동물보호관리시스템(animal.go.kr)에 신고해.',
        '가능하면 발견 위치와 사진을 함께 알려 줘. 구조가 훨씬 빨라져.',
        '다친 아이는 억지로 안고 옮기지 말고 가까운 동물병원에 먼저 전화해.',
        '우리 집에 임시로 데려오기 전엔 보호소·병원과 상의해 줘.'
      ],
      foot: '신고 한 통이 아이의 하루를 바꿔. 기억해 둬: 119는 사람 위급, 유기동물 신고는 지자체·보호소.'
    },
    {
      icon: '🧹', label: '첫 보호소 봉사', title: '처음 가는 보호소, 이렇게 준비해',
      lead: '잘하려고 애쓰기보다, 아이들 리듬에 맞춰 주는 게 먼저야.',
      tips: [
        '움직이기 편한 복장과 미끄러지지 않는 신발, 개인 물병을 챙겨.',
        '도착하면 아이들 이름·성향·주의사항을 먼저 물어봐.',
        '손 씻기와 소독은 기본. 견사 사이 이동 동선도 지켜.',
        '사진은 보호소 규칙을 확인하고, 얼굴·시설이 드러나지 않게 찍어.',
        '무리한 스킨십보다 조용히 옆에 있어 주는 것만으로도 도움이 돼.'
      ],
      foot: '오늘 처음 온 대원이 내일의 오래된 대원이야. 천천히 익숙해지면 돼.'
    },
    {
      icon: '🩹', label: '응급처치', title: '반려동물 응급처치 기초',
      lead: '상황이 생기면 당황하지 말고, 이 네 가지만 기억해.',
      tips: [
        '출혈: 깨끗한 천으로 상처를 5분 이상 꾹 눌러 멈춰. 물로 자주 씻어 내지 마.',
        '이물질을 삼켰거나 숨이 가쁘면 억지로 빼내지 말고 바로 병원으로 가.',
        '열사병(헉헉·침 흘림·비틀거림): 그늘로 옮기고 미지근한 물로 몸을 식혀.',
        '경련·쓰러짐: 주변 위험물만 치우고 시간을 기록해. 입에 손이나 물건을 넣지 마.',
        '사람이 먹는 약(타이레놀·이부프로펜 등)은 절대 먹이면 안 돼.'
      ],
      foot: '이건 기본 안내야. 응급 상황은 망설이지 말고 동물병원에 먼저 전화해.'
    }
  ];
  var guideOpen = 0;
  function renderGuide() {
    var tabs = $('#guideTabs');
    var panel = $('#guidePanel');
    if (!tabs || !panel) return;
    tabs.innerHTML = GUIDES.map(function (g, i) {
      var on = guideOpen === i;
      return '<button class="guide-tab' + (on ? ' is-active' : '') + '" type="button" role="tab" aria-selected="' + on + '" data-guide="' + i + '">' +
        '<span class="gt-icon" aria-hidden="true">' + g.icon + '</span>' +
        '<span class="tab-label">' + esc(g.label) + '</span></button>';
    }).join('');
    var g = GUIDES[guideOpen] || GUIDES[0];
    panel.innerHTML = '<div class="guide-head"><h3>' + g.icon + ' ' + esc(g.title) + '</h3><p>' + esc(g.lead) + '</p></div>' +
      '<ul class="guide-list">' + g.tips.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' +
      '<div class="guide-foot"><p>' + esc(g.foot) + '</p>' +
        '<button class="btn btn-red btn-sm" type="button" data-action="guide-quiz">퀴즈로 확인하기</button>' +
      '</div>';
  }

  /* ----------------------------- 일정 유형 / 월간 캘린더 ----------------------------- */
  var SCHEDULE_KINDS = ['봉사', '기획회의', '정기모임', '교육/기타'];
  var KIND_META = {
    '봉사': { icon: '🐾', cls: 'kind-vol' },
    '기획회의': { icon: '📝', cls: 'kind-meet' },
    '정기모임': { icon: '🎉', cls: 'kind-gather' },
    '교육/기타': { icon: '📚', cls: 'kind-edu' }
  };
  var calState = { y: null, m: null, selected: null };

  function kindMeta(kind) { return KIND_META[kind] || KIND_META['봉사']; }
  function calendarInit() {
    if (calState.y == null) {
      var now = new Date();
      calState.y = now.getFullYear();
      calState.m = now.getMonth();
    }
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function isoOf(y, m, d) { return y + '-' + pad2(m + 1) + '-' + pad2(d); }
  function todayIso() { return isoOf(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()); }

  function calStartTime(t) {
    var s = String(t == null ? '' : t).split('~')[0].trim();
    return s;
  }

  function calChipHtml(s) {
    var km = kindMeta(s.kind);
    var t = calStartTime(s.time);
    var title = s.title || '일정';
    return '<span class="cal-ev ' + km.cls + '" title="' + esc((t ? t + ' ' : '') + title) + '">' +
      (t ? '<b class="cal-ev-t">' + esc(t) + '</b>' : '') +
      '<span class="cal-ev-n">' + esc(title) + '</span></span>';
  }

  // 날짜 셀 하나: 좌측 상단 날짜 숫자 + 셀 안 일정 제목 배지(최대 3개, 넘치면 +N)
  function calDayHtml(iso, dayNum, inMonth, list, today) {
    var dt = parseDate(iso);
    var dow = dt.getDay();
    var cls = 'cal-day' + (inMonth ? '' : ' is-out') +
      (dow === 0 ? ' is-sun' : (dow === 6 ? ' is-sat' : '')) +
      (iso === today ? ' is-today' : '') +
      (iso === calState.selected ? ' is-selected' : '');
    var showD = 3;
    var chips = list.slice(0, showD).map(calChipHtml).join('');
    var more = '';
    if (list.length > 2) more += '<span class="cal-more cal-more-m">+' + (list.length - 2) + '</span>';
    if (list.length > showD) more += '<span class="cal-more cal-more-d">+' + (list.length - showD) + '</span>';
    var label = (dt.getMonth() + 1) + '월 ' + dayNum + '일';
    if (!inMonth) label = dt.getFullYear() + '년 ' + label;
    if (list.length) label += ', 일정 ' + list.length + '건: ' + list.map(function (s) { return s.title; }).join(', ');
    return '<button class="' + cls + '" type="button" data-cal-day="' + iso + '" aria-label="' + esc(label) + '"' +
      (iso === calState.selected ? ' aria-current="date"' : '') + '>' +
      '<span class="cal-num">' + dayNum + '</span>' +
      '<span class="cal-evs">' + chips + more + '</span>' +
    '</button>';
  }

  function calendarHtml() {
    calendarInit();
    var y = calState.y, m = calState.m;
    var firstDow = new Date(y, m, 1).getDay();
    var days = new Date(y, m + 1, 0).getDate();
    var total = Math.ceil((firstDow + days) / 7) * 7;
    var byDate = {};
    state.schedules.forEach(function (s) {
      if (!byDate[s.date]) byDate[s.date] = [];
      byDate[s.date].push(s);
    });
    Object.keys(byDate).forEach(function (k) {
      byDate[k].sort(function (a, b) {
        var ta = calStartTime(a.time), tb = calStartTime(b.time);
        return ta < tb ? -1 : (ta > tb ? 1 : 0);
      });
    });
    var today = todayIso();
    var cells = [];
    for (var i = 0; i < total; i++) {
      var dt = new Date(y, m, i - firstDow + 1);
      var iso = isoOf(dt.getFullYear(), dt.getMonth(), dt.getDate());
      cells.push(calDayHtml(iso, dt.getDate(), dt.getMonth() === m, byDate[iso] || [], today));
    }
    var monthCount = state.schedules.filter(function (s) {
      return s.date.slice(0, 7) === y + '-' + pad2(m + 1);
    }).length;
    return '<div class="card cal-card">' +
      '<div class="cal-head">' +
        '<div class="cal-head-left">' +
          '<strong class="cal-month">' + y + '.' + pad2(m + 1) + '</strong>' +
          '<span class="cal-navs">' +
            '<button class="cal-nav" type="button" data-cal-nav="-1" aria-label="이전 달">‹</button>' +
            '<button class="cal-nav" type="button" data-cal-nav="1" aria-label="다음 달">›</button>' +
          '</span>' +
          '<button class="cal-today" type="button" data-cal-today aria-label="오늘 날짜로 이동">오늘</button>' +
        '</div>' +
        '<span class="cal-count">일정 ' + monthCount + '건</span>' +
      '</div>' +
      '<div class="cal-dows">' +
        ['일', '월', '화', '수', '목', '금', '토'].map(function (w, i) {
          return '<span class="cal-dow' + (i === 0 ? ' is-sun' : (i === 6 ? ' is-sat' : '')) + '">' + w + '</span>';
        }).join('') +
      '</div>' +
      '<div class="cal-grid">' + cells.join('') + '</div>' +
      '<div class="cal-legend">' + SCHEDULE_KINDS.map(function (k) {
        return '<span><i class="cal-dot ' + kindMeta(k).cls + '"></i>' + k + '</span>';
      }).join('') + '</div>' +
    '</div>';
  }

  // 보고 있는 화면(대원 공간 / 관리자)의 달력만 골라 낸다.
  function activeCalCard() {
    var views = document.querySelectorAll('.view.is-active');
    for (var i = 0; i < views.length; i++) {
      var card = views[i].querySelector('.cal-card');
      if (card) return card;
    }
    return null;
  }

  function goToday() {
    calendarInit();
    var now = new Date();
    calState.y = now.getFullYear();
    calState.m = now.getMonth();
    calState.selected = todayIso();
    rerenderCalendars();
    var card = activeCalCard();
    var cell = card ? card.querySelector('.cal-day.is-today') : null;
    if (cell && cell.scrollIntoView) cell.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  // 날짜를 고르면 그 날짜의 상세 일정 카드로 시선을 옮겨 준다.
  function focusCalList() {
    var view = document.querySelector('.view.is-active');
    if (!view) return;
    var head = view.querySelector('#memberScheduleList .sched-list-head') || view.querySelector('.admin-toolbar');
    if (!head) return;
    var rect = head.getBoundingClientRect();
    if (rect.top < 64 || rect.top > window.innerHeight - 160) {
      head.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    head.classList.remove('is-flash');
    void head.offsetWidth;
    head.classList.add('is-flash');
    window.setTimeout(function () { head.classList.remove('is-flash'); }, 1300);
  }

  function shiftCalendarMonth(delta) {
    calendarInit();
    var m = calState.m + delta;
    calState.y += Math.floor(m / 12);
    calState.m = ((m % 12) + 12) % 12;
    calState.selected = null;
    rerenderCalendars();
  }

  function selectCalendarDay(iso) {
    calendarInit();
    calState.selected = calState.selected === iso ? null : iso;
    if (calState.selected) {
      var parts = iso.split('-');
      calState.y = parseInt(parts[0], 10);
      calState.m = parseInt(parts[1], 10) - 1;
    }
    rerenderCalendars();
    focusCalList();
  }

  function rerenderCalendars() {
    if (memberTab === 'volunteer' && currentUser()) renderSchedules();
    if (isAdmin() && adminState.tab === 'schedules') renderAdminPanel();
  }

  function scheduleCard(sched) {
    var me = currentUser();
    var count = signupCount(sched);
    var pct = Math.min(100, Math.round(count / sched.capacity * 100));
    var full = count >= sched.capacity;
    var signed = me ? isSignedUp(sched.id) : false;
    var km = kindMeta(sched.kind);
    var past = sched.date < todayIso();
    var action;
    if (me) {
      action = signed
        ? '<button class="btn btn-cream btn-sm" type="button" data-signup="' + sched.id + '">참여 취소</button>' +
          '<span class="signup-state">신청 완료 · 카풀에서 만나!</span>'
        : '<button class="btn btn-red btn-sm" type="button" data-signup="' + sched.id + '"' + (full || past ? ' disabled aria-disabled="true"' : '') + '>' +
          (past ? '지난 일정' : (full ? '정원 마감' : '참여 신청')) + '</button>';
    } else {
      action = '<button class="btn btn-yellow btn-sm" type="button" data-action="open-login">로그인하고 신청하기</button>';
    }
    return '<article class="card schedule-card' + (past ? ' is-past' : '') + '" id="sched-' + sched.id + '">' +
      '<div class="schedule-top">' +
        '<div class="date-badge"><span class="d">' + parseDate(sched.date).getDate() + '</span><span class="m">' + (parseDate(sched.date).getMonth() + 1) + '월</span></div>' +
        '<div class="schedule-title">' +
          '<h3>' + esc(sched.title) + '</h3>' +
          '<p class="place">' + dateLabel(sched.date) + ' ' + esc(sched.time) + ' · ' + esc(sched.place) + '</p>' +
          '<div class="schedule-tags">' +
            '<span class="tag tag-kind ' + km.cls + '">' + km.icon + ' ' + esc(sched.kind || '봉사') + '</span>' +
            '<span class="tag tag-soft">' + (sched.hours == null ? 4 : sched.hours) + '시간</span>' +
            (sched.attended ? '<span class="tag tag-mint">✅ 출석 완료</span>' : '') +
            '<span class="tag tag-soft">' + (past ? '지난 일정' : dday(sched.date)) + '</span>' +
            (past ? '' : '<span class="tag tag-soft">신청 마감 ' + dateLabel(sched.deadline) + '</span>') +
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
    var box = $('#memberScheduleList');
    if (!box) return;
    calendarInit();
    var all = state.schedules.slice();
    var list = calState.selected
      ? all.filter(function (s) { return s.date === calState.selected; })
      : all.slice().sort(function (a, b) {
          var today = todayIso();
          var aPast = a.date < today, bPast = b.date < today;
          if (aPast !== bPast) return aPast ? 1 : -1;   // 다가오는 일정 먼저, 지난 일정 뒤
          return aPast ? (a.date < b.date ? 1 : -1) : (a.date < b.date ? -1 : 1);
        });
    var head = calendarHtml();
    var listHead = '<div class="sched-list-head">' +
      '<h3>' + (calState.selected ? dateLabel(calState.selected) + ' 일정' : '전체 일정') + '</h3>' +
      '<span class="admin-count">' + list.length + '건</span>' +
      (calState.selected ? '<button class="link-btn" type="button" data-cal-clear>전체 보기</button>' : '') +
      '</div>';
    if (!list.length) {
      box.innerHTML = head + listHead + '<div class="card empty-card">' +
        '<span class="empty-emoji" aria-hidden="true">🐾</span>' +
        '<h3>' + (calState.selected ? '이 날은 일정이 없어' : '아직 등록된 일정이 없어') + '</h3>' +
        '<p>' + (calState.selected ? '다른 날짜를 눌러 봐.' : '새 일정이 올라오면 여기에서 바로 신청할 수 있어.') + '</p>' +
      '</div>';
      return;
    }
    box.innerHTML = head + listHead + list.map(scheduleCard).join('');
  }

  /* ----------------------------- 렌더: 앨범 ----------------------------- */
  var archiveFilter = '전체';
  var MAX_ARCHIVE_PHOTOS = 10;

  function photoKeysOf(a) {
    if (!a) return [];
    if (Array.isArray(a.photoKeys) && a.photoKeys.length) return a.photoKeys.filter(Boolean);
    return a.photoKey ? [a.photoKey] : [];
  }
  function photoSrc(key) { return API_BASE + '/api/media/' + encodeURIComponent(key); }
  function renderFilters() {
    var box = $('#archiveFilters');
    if (!box) return;
    if (!state.archive.length) { box.innerHTML = ''; box.style.display = 'none'; return; }
    box.style.display = '';
    var cats = ['전체'];
    state.archive.forEach(function (a) { if (cats.indexOf(a.category) === -1) cats.push(a.category); });
    box.innerHTML = cats.map(function (c) {
      return '<button class="chip' + (c === archiveFilter ? ' is-active' : '') + '" type="button" data-filter="' + esc(c) + '" aria-pressed="' + (c === archiveFilter) + '">' + esc(c) + '</button>';
    }).join('');
  }
  function renderArchive() {
    renderFilters();
    var grid = $('#archiveGrid');
    var list = state.archive.filter(function (a) { return archiveFilter === '전체' || a.category === archiveFilter; });
    list.sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    if (grid) grid.setAttribute('data-count', String(Math.min(list.length, 3)));
    if (!list.length) {
      if (grid) grid.removeAttribute('data-count');
      $('#archiveGrid').innerHTML = '<div class="card empty-card">' +
        '<span class="empty-emoji" aria-hidden="true">📷</span>' +
        '<h3>' + (state.archive.length ? '이 카테고리엔 아직 사진이 없어' : '앨범을 채울 첫 봉사를 기다리고 있어') + '</h3>' +
        '<p>' + (state.archive.length ? '다른 카테고리를 눌러 봐.' : '봉사 다녀온 날의 사진과 이야기를 여기에 모아 둘게.<br>지난 활동은 인스타그램에서도 볼 수 있어.') + '</p>' +
      '</div>';
      return;
    }
    $('#archiveGrid').innerHTML = list.map(function (a) {
      var c = crewOf(a.crew);
      var keys = photoKeysOf(a);
      var first = a.photoKey && keys.indexOf(a.photoKey) !== -1 ? a.photoKey : keys[0];
      var photo = first
        ? '<img class="photo" src="' + photoSrc(first) + '" alt="' + esc(a.title) + ' 활동 사진" loading="lazy">'
        : '<img src="' + c.img + '" alt="" loading="lazy">';
      return '<article class="card archive-card" data-archive-open="' + a.id + '" role="button" tabindex="0" aria-label="' + esc(a.title) + ' 사진 보기">' +
        '<div class="archive-thumb' + (first ? ' has-photo' : '') + '" style="background:' + c.tint + '">' +
          '<span class="thumb-tag tag tag-soft">' + esc(a.category) + '</span>' +
          (keys.length > 1 ? '<span class="photo-badge">📷 ' + keys.length + '장</span>' : '') +
          photo +
        '</div>' +
        '<div class="archive-body">' +
          '<h3>' + esc(a.title) + '</h3>' +
          '<p class="a-date">' + longDate(a.date) + ' · ' + dateLabel(a.date) + '</p>' +
          '<p>' + esc(a.summary) + '</p>' +
          '<div class="archive-meta"><span>👥 대원 ' + a.people + '명</span>' +
            (keys.length > 1 ? '<span>📷 사진 ' + keys.length + '장</span>' : '') + '</div>' +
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
      ctx.fillText('animal 119 · 청년 자원봉사 · 반려문화 모임', 60, H - 66);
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

  /* ----------------------------- 렌더: 대원 공간 (회원 전용) -----------------------------
     대외용 화면과 구분되는 회원 전용 화면. 승인된 대원이 로그인했을 때만 열린다.
     『내 수첩』 · 『봉사 일정』 · 『회비 통장』 세 서브탭으로 정리했다. */
  var memberTab = 'notebook';
  var MEMBER_TABS = [
    { id: 'notebook', icon: '📔', label: '내 수첩' },
    { id: 'volunteer', icon: '📅', label: '일정 캘린더' },
    { id: 'ledger', icon: '💰', label: '회비 통장' }
  ];

  function memberHeadHtml(me) {
    var crew = crewOf(me.crew);
    var grade = gradeOf(me.joins);
    return '<div class="member-head">' +
      '<div class="member-head-label">' +
        '<span class="member-badge">🪪 회원 전용</span>' +
        '<span class="member-head-name">대원 공간</span>' +
      '</div>' +
      '<div class="member-id">' +
        '<div class="member-id-photo"><img src="' + crew.img + '" alt="' + esc(crew.name) + ' 크루 캐릭터"></div>' +
        '<div class="member-id-text">' +
          '<h2>' + esc(me.name) + ' <small>' + esc(me.role) + '</small></h2>' +
          '<p>' + esc(crew.name) + ' ' + esc(crew.nick) + ' · ' + grade.icon + ' ' + esc(grade.name) + '</p>' +
        '</div>' +
        '<div class="member-id-stats">' +
          '<span><b>' + me.joins + '</b>출동</span>' +
          '<span><b>' + me.hours + '</b>시간</span>' +
          '<span><b>' + longDate(me.joined).slice(2) + '</b>입단</span>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function memberTabsHtml() {
    return '<div class="member-tabs" role="tablist" aria-label="대원 공간 메뉴">' +
      MEMBER_TABS.map(function (t) {
        var on = memberTab === t.id;
        return '<button class="member-tab' + (on ? ' is-active' : '') + '" type="button" role="tab" aria-selected="' + (on ? 'true' : 'false') + '" data-member-tab="' + t.id + '">' +
          '<span class="tab-ico" aria-hidden="true">' + t.icon + '</span>' +
          '<span class="tab-label">' + esc(t.label) + '</span></button>';
      }).join('') +
    '</div>';
  }

  /* 다음 출동: 가장 가까운 일정 하나를 크게. 신청 버튼은 일정 카드와 같은 data-signup 을 쓴다. */
  function memberNextHtml() {
    var next = upcomingSchedules()[0];
    if (!next) {
      return '<div class="card member-next is-empty">' +
        '<span class="mn-icon" aria-hidden="true">🐾</span>' +
        '<div class="mn-text"><strong>아직 예정된 봉사가 없어</strong><span>새 일정이 열리면 『일정 캘린더』 탭에서 바로 알려 줄게.</span></div>' +
      '</div>';
    }
    var signed = isSignedUp(next.id);
    var count = signupCount(next);
    var cap = Number(next.capacity) || 0;
    var pct = cap ? Math.min(100, Math.round(count / cap * 100)) : 0;
    var full = cap && count >= cap;
    var items = (next.items || []).slice(0, 4);
    var action = signed
      ? '<span class="mn-done">✅ 신청 완료 · 카풀에서 만나!</span>' +
        '<button class="btn btn-ghost btn-sm" type="button" data-signup="' + next.id + '">참여 취소</button>'
      : '<button class="btn btn-red mn-apply" type="button" data-signup="' + next.id + '"' + (full ? ' disabled aria-disabled="true"' : '') + '>' +
          (full ? '정원 마감' : '<span aria-hidden="true">🚒</span> 참여 신청') + '</button>';
    return '<div class="card member-next">' +
      '<div class="mn-top"><span class="mn-label">🚑 다음 출동</span><span class="mn-dday">' + dday(next.date) + '</span></div>' +
      '<h3 class="mn-title">' + esc(next.title) + '</h3>' +
      '<p class="mn-meta">' + dateLabel(next.date) + ' ' + esc(next.time) + ' · ' + esc(next.place) + '</p>' +
      (cap ? '<div class="meter mn-meter"><div class="meter-head"><span>모집 ' + count + ' / ' + cap + '명</span><span>' + pct + '%</span></div>' +
        '<div class="meter-bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + cap + '" aria-valuenow="' + count + '" aria-label="모집 현황"><div class="meter-fill" style="width:' + pct + '%"></div></div></div>' : '') +
      (items.length ? '<div class="mn-items">' + items.map(function (it) { return '<span>' + esc(it) + '</span>'; }).join('') + '</div>' : '') +
      '<div class="mn-actions">' + action +
        '<button class="link-btn" type="button" data-member-tab="volunteer">일정 전체 보기 ›</button></div>' +
    '</div>';
  }

  function passportCard(me) {
    var crew = crewOf(me.crew);
    var grade = gradeOf(me.joins);
    return '<div class="passport">' +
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
      '<p class="passport-note">🪪 animal 119 대원 여권</p>' +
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
  }

  function stampCardHtml(me) {
    var nextG = nextGrade(me.joins);
    var toNext = nextG ? nextG.need - me.joins : 0;
    var progress = nextG ? Math.min(100, Math.round(me.joins / nextG.need * 100)) : 100;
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

    return '<div class="card stamp-card">' +
      '<div class="board-title">' +
        '<h2>119 마일리지 출동 도장판</h2>' +
        '<span class="tag tag-yellow">' + me.joins + ' / ' + STAMP_SLOTS + '</span>' +
      '</div>' +
      '<div class="stamp-grid">' + stamps + '</div>' +
      '<div class="grade-row"><span>' + (nextG ? '다음 등급 · ' + esc(nextG.name) + '까지 ' + toNext + '회' : '최고 등급 달성!') + '</span><span>' + progress + '%</span></div>' +
      '<div class="meter-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + progress + '" aria-label="다음 등급까지 진행률"><div class="meter-fill" style="width:' + progress + '%"></div></div>' +
      '<div class="badge-row">' + badgeRow + '</div>' +
    '</div>';
  }

  function ledgerCardHtml() {
    var ledger = state.ledger.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    return '<div class="card">' +
      '<div class="card-head"><h2>투명 회비 통장</h2><span class="tag tag-mint">대원 공개</span></div>' +
      '<div class="ledger-balance"><span>모임 회비 잔액</span><b>' + won(balance()) + '</b></div>' +
      '<ul class="ledger-list">' + (ledger.length ? ledger.map(function (item) {
        var amt = Number(item.amount);
        var cls = amt > 0 ? 'in' : (amt < 0 ? 'out' : '');
        var amtText = amt === 0 ? '물품' : (amt > 0 ? '+' : '') + amt.toLocaleString('ko-KR') + '원';
        return '<li><span class="l-date">' + dateLabel(item.date) + '</span>' +
          '<span class="l-title">' + esc(item.title) + ' <span class="l-kind">' + esc(item.kind) + '</span></span>' +
          '<span class="l-amt ' + cls + '">' + amtText + '</span></li>';
      }).join('') : '<li class="ledger-empty">아직 기록된 입출금이 없어. 첫 회비가 들어오면 여기에 남을게.</li>') + '</ul>' +
      '<p class="member-note">회비 잔액과 입출금·후원 내역은 대원에게만 공개돼. 궁금한 내역은 대표에게 물어봐.</p>' +
    '</div>';
  }

  function volunteerPanelHtml() {
    var a = about();
    return '<div class="card notice-strip">' +
        '<span class="ci">📢</span>' +
        '<p>' + esc(a.notice) + '</p>' +
      '</div>' +
      '<div class="schedule-list" id="memberScheduleList"></div>';
  }

  function renderDashboard() {
    var me = currentUser();
    var body = $('#dashboardBody');
    if (!body) return;

    if (!me) {
      body.innerHTML = '<div class="card locked-card">' +
        '<img src="assets/mascot-logo.webp" alt="">' +
        '<h3>대원 공간은 로그인 후에 열려</h3>' +
        '<p>대원 여권, 출동 도장판, 일정 캘린더, 투명 회비 통장을<br>『대원 공간』에서 확인할 수 있어.</p>' +
        '<button class="btn btn-red" type="button" data-action="open-login">대원 로그인</button>' +
      '</div>';
      return;
    }

    if (!MEMBER_TABS.filter(function (t) { return t.id === memberTab; }).length) memberTab = 'notebook';

    // 대표에게는 관리자 화면으로 가는 문을 대원 공간 위에 열어 둔다.
    var adminEntry = me.admin
      ? '<button class="admin-entry-card" type="button" data-view="admin">' +
          '<span class="aec-icon" aria-hidden="true">🛠️</span>' +
          '<span class="aec-text"><strong>관리자 화면</strong><small>계정 · 일정 · 회비 · 앨범 · 모임소개 관리</small></span>' +
          '<span class="aec-arrow" aria-hidden="true">→</span>' +
        '</button>'
      : '';

    var panel;
    if (memberTab === 'volunteer') {
      panel = volunteerPanelHtml();
    } else if (memberTab === 'ledger') {
      panel = '<div class="dash-stack member-single">' + ledgerCardHtml() + '</div>';
    } else {
      panel = memberNextHtml() +
        '<div class="dash-stack member-grid">' + passportCard(me) + stampCardHtml(me) + '</div>';
    }

    body.innerHTML = memberHeadHtml(me) + adminEntry + memberTabsHtml() +
      '<div class="member-panel">' + panel + '</div>';

    if (memberTab === 'volunteer') renderSchedules();
  }

  function setMemberTab(id) {
    if (!currentUser()) return;
    if (!MEMBER_TABS.filter(function (t) { return t.id === id; }).length) return;
    memberTab = id;
    renderDashboard();
    $$('.member-tab').forEach(function (btn) {
      var on = btn.getAttribute('data-member-tab') === id;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    if (id === 'volunteer') renderSchedules();
  }

  /* ==========================================================================\n     관리자 모드 (대표 전용) — 5개 서브탭
     👥 계정 관리 · 📅 봉사 관리 · 💰 회비·정산 · 📸 앨범 관리 · 📝 모임소개
     ========================================================================== */
  var STATUS_LABEL = { pending: '승인 대기', active: '정식 대원', rejected: '거절됨' };
  var ROLE_OPTIONS = ['대표', '운영진', '일반 대원'];
  var STATUS_OPTIONS = [
    { value: 'active', label: '정식 대원' },
    { value: 'pending', label: '승인 대기' },
    { value: 'rejected', label: '거절됨' }
  ];
  var CATEGORY_OPTIONS = ['보호소 봉사', '산책', '캠페인', '교육', '후원', '기타'];
  var KIND_OPTIONS = ['회비', '후원', '지출', '물품'];

  var adminState = { tab: 'today', openSignups: null, openAttendance: null, openMember: null, loadingSchedules: false, inquiries: null, inquiryPending: 0, loadingInquiries: false };

  function pendingMembers() {
    return state.members.filter(function (m) { return m.status === 'pending'; });
  }
  function activeMembers() {
    return state.members.filter(function (m) { return m.status !== 'pending'; });
  }
  function crewImg(crew) { return crewOf(crew).img; }
  function kindClass(amount) {
    var n = Number(amount);
    return n > 0 ? 'in' : (n < 0 ? 'out' : '');
  }
  function amountText(amount) {
    var n = Number(amount);
    if (n === 0) return '물품';
    return (n > 0 ? '+' : '') + n.toLocaleString('ko-KR') + '원';
  }

  /* ---------- 관리자 화면 (별도 뷰) ---------- */
  function renderAdminScreen() {
    var tabsEl = $('#adminTabs');
    var panel = $('#adminPanel');
    if (!tabsEl || !panel) return;
    if (!isAdmin()) {
      tabsEl.innerHTML = '';
      panel.innerHTML = '';
      return;
    }
    var tabs = [
      { id: 'today', icon: '🌤️', label: '오늘 할 일' },
      { id: 'members', icon: '👥', label: '계정 관리' },
      { id: 'schedules', icon: '📅', label: '일정 관리' },
      { id: 'ledger', icon: '💰', label: '회비·정산' },
      { id: 'archive', icon: '📸', label: '앨범 관리' },
      { id: 'inquiries', icon: '💌', label: '문의함' },
      { id: 'public', icon: '🌟', label: '대외 설정' },
      { id: 'about', icon: '📝', label: '모임소개' }
    ];
    var pendingCount = pendingMembers().length;
    var inquiryPending = adminState.inquiryPending || 0;
    var html = '';
    tabs.forEach(function (t) {
      var on = adminState.tab === t.id;
      var badge = '';
      if (t.id === 'members' && pendingCount) badge = '<span class="tab-badge">' + pendingCount + '</span>';
      if (t.id === 'inquiries' && inquiryPending) badge = '<span class="tab-badge">' + inquiryPending + '</span>';
      html += '<button class="admin-tab' + (on ? ' is-active' : '') + '" type="button" role="tab" aria-selected="' + on + '" data-admin-tab="' + t.id + '">' +
        '<span class="tab-ico" aria-hidden="true">' + t.icon + '</span>' +
        '<span class="tab-label">' + esc(t.label) + '</span>' + badge + '</button>';
    });
    tabsEl.innerHTML = html;
    panel.innerHTML = adminPanelHtml();
    if (adminState.inquiries === null && !adminState.loadingInquiries) loadAdminInquiries();
  }

  function renderAdminPanel() {
    var panel = $('#adminPanel');
    if (panel) panel.innerHTML = adminPanelHtml();
  }

  function adminPanelHtml() {
    if (adminState.tab === 'today') return adminTodayHtml();
    if (adminState.tab === 'schedules') return adminSchedulesHtml();
    if (adminState.tab === 'ledger') return adminLedgerHtml();
    if (adminState.tab === 'archive') return adminArchiveHtml();
    if (adminState.tab === 'inquiries') return adminInquiriesHtml();
    if (adminState.tab === 'public') return adminPublicHtml();
    if (adminState.tab === 'about') return adminAboutHtml();
    return adminMembersHtml();
  }

  /* ---------- 🌤️ 오늘 할 일 ----------
     처리할 것(가입 승인·새 문의)과 다가오는 일정을 한 화면에 모은다. 숫자 칸을 누르면 해당 탭으로 간다. */
  function adminTodayHtml() {
    var pending = pendingMembers();
    var inq = adminState.inquiries;
    var inqPending = inq ? inq.filter(function (q) { return q.status === 'pending'; }) : [];
    var inqCount = inq ? inqPending.length : (adminState.inquiryPending || 0);
    var soon = new Date(); soon.setHours(0, 0, 0, 0); soon.setDate(soon.getDate() + 14);
    var upcoming = upcomingSchedules();
    var within = upcoming.filter(function (sc) { return parseDate(sc.date) <= soon; });
    var tiles = [
      { tab: 'members', icon: '⏳', label: '가입 승인 대기', value: pending.length + '명', hot: pending.length > 0, cls: 'tt-coral' },
      { tab: 'inquiries', icon: '💌', label: '새 문의', value: inqCount + '건', hot: inqCount > 0, cls: 'tt-pink' },
      { tab: 'schedules', icon: '📅', label: '2주 안 일정', value: within.length + '개', hot: false, cls: 'tt-green' },
      { tab: 'ledger', icon: '💰', label: '회비 잔액', value: won(balance()), hot: false, cls: 'tt-cream' }
    ];
    var html = '<div class="today-head"><div><h3>오늘 할 일</h3><p>처리할 것만 먼저 모아 봤어.</p></div>' +
      '<button class="btn btn-red btn-sm" type="button" data-admin-tab="schedules">📅 일정 관리로</button></div>' +
      '<div class="today-tiles">' + tiles.map(function (t) {
        return '<button class="today-tile ' + t.cls + (t.hot ? ' is-hot' : '') + '" type="button" data-admin-tab="' + t.tab + '">' +
          '<span class="tt-ico" aria-hidden="true">' + t.icon + '</span>' +
          '<span class="tt-label">' + t.label + '</span><b class="tt-value">' + esc(t.value) + '</b></button>';
      }).join('') + '</div>';

    html += '<div class="today-grid">';
    html += '<section class="today-card"><div class="today-card-head"><h4>⏳ 가입 승인 대기</h4>' +
      '<button class="link-btn" type="button" data-admin-tab="members">계정 관리 ›</button></div>' +
      (pending.length ? '<div class="pending-list">' + pending.slice(0, 4).map(pendingRow).join('') + '</div>'
        : '<p class="today-empty">🐾 기다리는 신청이 없어.</p>') + '</section>';
    html += '<section class="today-card"><div class="today-card-head"><h4>💌 새 문의</h4>' +
      '<button class="link-btn" type="button" data-admin-tab="inquiries">문의함 ›</button></div>' +
      (!inq ? '<p class="today-empty">문의함을 불러오는 중이야…</p>'
        : (inqPending.length ? '<ul class="today-list">' + inqPending.slice(0, 4).map(function (q) {
            return '<li><span class="tl-badge">새 문의</span><div><b>' + esc(q.name) + '</b><span>' + esc(String(q.message || '').slice(0, 60)) + '</span></div></li>';
          }).join('') + '</ul>' : '<p class="today-empty">🐾 처리할 문의가 없어. 깔끔해!</p>')) + '</section>';
    html += '</div>';

    html += '<section class="today-card"><div class="today-card-head"><h4>📅 다가오는 일정</h4>' +
      '<button class="link-btn" type="button" data-admin-tab="schedules">신청자·출석 관리 ›</button></div>' +
      (upcoming.length ? '<ul class="today-list today-sched">' + upcoming.slice(0, 4).map(function (sc) {
        var cap = Number(sc.capacity) || 0;
        return '<li><span class="ts-date"><b>' + parseDate(sc.date).getDate() + '</b>' + (parseDate(sc.date).getMonth() + 1) + '월</span>' +
          '<div><b>' + esc(sc.title) + '</b><span>' + dateLabel(sc.date) + ' ' + esc(sc.time || '') + ' · 신청 ' + signupCount(sc) + (cap ? ' / ' + cap : '') + '명</span></div>' +
          '<span class="tag tag-soft">' + dday(sc.date) + '</span></li>';
      }).join('') + '</ul>' : '<p class="today-empty">🐾 예정된 일정이 없어. 새 일정을 열어 볼까?</p>') + '</section>';
    return html;
  }

  /* ---------- 👥 계정 관리 ---------- */
  function adminMembersHtml() {
    var pending = pendingMembers();
    var members = activeMembers();
    var html = '';
    if (pending.length) {
      html += '<div class="pending-box">' +
        '<div class="pending-head"><h3>⏳ 가입 승인 대기</h3><span class="tag tag-yellow">' + pending.length + '명</span></div>' +
        '<p class="admin-hint">승인하면 바로 로그인할 수 있어. 거절하면 계정이 삭제돼.</p>' +
        '<div class="pending-list">' + pending.map(pendingRow).join('') + '</div>' +
      '</div>';
    }
    html += '<div class="admin-toolbar">' +
      '<h3>대원 목록 <span class="admin-count">' + members.length + '명</span></h3>' +
      '<button class="btn btn-red btn-sm" type="button" data-admin-add="member">+ 새 대원 추가</button>' +
    '</div>' +
    '<div class="member-rows">' + members.map(memberAdminRow).join('') + '</div>';
    if (!members.length) html += '<p class="admin-empty">아직 등록된 대원이 없어.</p>';
    return html;
  }

  function pendingRow(m) {
    return '<div class="admin-item is-pending">' +
      '<div class="ai-top">' +
        '<img class="ai-avatar" src="' + crewImg(m.crew) + '" alt="">' +
        '<div class="ai-info">' +
          '<div class="m-name">' + esc(m.name) + ' <span class="badge-status">승인 대기</span></div>' +
          '<div class="m-meta">' + (m.username ? '<span class="m-username">@' + esc(m.username) + '</span> · ' : '') + esc(crewOf(m.crew).name) + ' 크루 · 신청 ' + esc(m.joined || '') + '</div>' +
          (m.memo ? '<div class="m-memo">“' + esc(m.memo) + '”</div>' : '') +
        '</div>' +
      '</div>' +
      '<div class="ai-actions">' +
        '<button class="btn btn-mint btn-xs" type="button" data-approve="' + m.id + '">승인</button>' +
        '<button class="btn btn-ghost btn-xs danger" type="button" data-reject="' + m.id + '">거절</button>' +
      '</div>' +
    '</div>';
  }

  function memberAdminRow(m) {
    var statusTag = m.status && m.status !== 'active'
      ? ' <span class="badge-status">' + esc(STATUS_LABEL[m.status] || m.status) + '</span>' : '';
    var open = adminState.openMember === m.id;
    return '<div class="admin-item' + (m.admin ? ' is-admin' : '') + (open ? ' is-open' : '') + '">' +
      '<div class="ai-top">' +
        '<img class="ai-avatar" src="' + crewImg(m.crew) + '" alt="">' +
        '<div class="ai-info">' +
          '<div class="m-name">' + esc(m.name) +
            (m.admin ? ' <span class="badge-admin">관리자</span>' : '') + statusTag + '</div>' +
          '<div class="m-meta">' + (m.username ? '<span class="m-username">@' + esc(m.username) + '</span> · ' : '') + esc(m.role) + ' · ' + esc(crewOf(m.crew).name) + ' · ' + m.joins + '회 · ' + m.hours + '시간</div>' +
          (m.memo ? '<div class="m-memo">“' + esc(m.memo) + '”</div>' : '') +
        '</div>' +
      '</div>' +
      '<div class="ai-primary">' +
        '<button class="btn btn-mint btn-xs" type="button" data-attend="' + m.id + '">출석 +1</button>' +
        '<button class="btn btn-ghost btn-xs more-toggle' + (open ? ' is-open' : '') + '" type="button" data-member-more="' + m.id + '" aria-expanded="' + (open ? 'true' : 'false') + '">' +
          (open ? '관리 닫기' : '관리') + '</button>' +
      '</div>' +
      (open ? '<div class="ai-more">' +
        '<button class="btn btn-ghost btn-xs" type="button" data-attend-minus="' + m.id + '">출석 −1 되돌리기</button>' +
        '<button class="btn btn-ghost btn-xs" type="button" data-member-edit="' + m.id + '">정보 수정</button>' +
        '<button class="btn btn-ghost btn-xs danger" type="button" data-member-del="' + m.id + '">대원 삭제</button>' +
      '</div>' : '') +
    '</div>';
  }

  /* ---------- 📅 일정 관리 ---------- */
  function adminSchedulesHtml() {
    var all = state.adminSchedules || state.schedules;
    calendarInit();
    var list = calState.selected ? all.filter(function (s) { return s.date === calState.selected; }) : all.slice();
    var html = calendarHtml() +
      '<div class="admin-toolbar">' +
      '<h3>' + (calState.selected ? dateLabel(calState.selected) + ' 일정' : '등록된 일정') + ' <span class="admin-count">' + list.length + '건</span></h3>' +
      '<button class="btn btn-red btn-sm" type="button" data-admin-add="schedule">+ 새 일정</button>' +
    '</div>';
    if (calState.selected) {
      html += '<p class="admin-hint"><button class="link-btn" type="button" data-cal-clear>← 전체 일정 보기</button></p>';
    }
    if (!state.adminSchedules) {
      html += '<p class="admin-hint">' + (adminState.loadingSchedules ? '신청자·출석 명단을 불러오는 중…' : '신청자·출석 명단을 불러오지 못했어.') + '</p>';
    }
    html += '<div class="admin-list">' + list.map(adminScheduleCard).join('') + '</div>';
    if (!list.length && state.adminSchedules) {
      html += '<p class="admin-empty">' + (calState.selected ? '이 날은 일정이 없어.' : '등록된 일정이 없어. 위의 <strong>+ 새 일정</strong>으로 추가해 줘.') + '</p>';
    }
    return html;
  }

  function adminScheduleCard(s) {
    var signups = s.signups || [];
    var attendance = s.attendance || [];
    var open = adminState.openSignups === s.id;
    var openAtt = adminState.openAttendance === s.id;
    var count = signupCount(s);
    var d = parseDate(s.date);
    var km = kindMeta(s.kind);
    return '<div class="admin-item' + (open ? ' is-open' : '') + (openAtt ? ' is-open' : '') + '">' +
      '<div class="ai-top">' +
        '<div class="date-badge sm"><span class="d">' + d.getDate() + '</span><span class="m">' + (d.getMonth() + 1) + '월</span></div>' +
        '<div class="ai-info">' +
          '<div class="m-name">' + esc(s.title) + ' <span class="tag tag-kind ' + km.cls + '">' + km.icon + ' ' + esc(s.kind || '봉사') + '</span></div>' +
          '<div class="m-meta">' + dateLabel(s.date) + ' ' + esc(s.time) + ' · ' + esc(s.place) + ' · ' + (s.hours == null ? 4 : s.hours) + '시간</div>' +
          '<div class="m-meta">신청 ' + count + '/' + s.capacity + '명 · 출석 ' + attendance.length + '명 · ' + dday(s.date) + ' · 마감 ' + dateLabel(s.deadline) + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="ai-actions">' +
        '<button class="btn btn-mint btn-xs" type="button" data-sched-attend="' + s.id + '">출석 체크 (' + attendance.length + '명)</button>' +
        '<button class="btn btn-cream btn-xs" type="button" data-sched-signups="' + s.id + '">신청자 보기 (' + signups.length + '/' + s.capacity + ')</button>' +
        '<button class="link-btn" type="button" data-sched-edit="' + s.id + '">수정</button>' +
        '<button class="link-btn danger" type="button" data-sched-del="' + s.id + '">삭제</button>' +
      '</div>' +
      (open ? signupPanel(s, signups) : '') +
      (openAtt ? attendancePanel(s, attendance) : '') +
    '</div>';
  }

  function attendancePanel(s, attendance) {
    var attIds = attendance.map(function (a) { return a.memberId; });
    var members = state.members.filter(function (m) { return m.status === 'active'; });
    var hours = s.hours == null ? 4 : s.hours;
    return '<div class="signup-panel attend-panel">' +
      '<p class="admin-hint">체크하면 그 대원의 참여 횟수 +1 · 봉사 시간 +' + hours + '시간이 자동으로 더해져. 해제하면 되돌려져.</p>' +
      '<div class="attend-list">' + members.map(function (m) {
        var on = attIds.indexOf(m.id) !== -1;
        return '<label class="attend-row' + (on ? ' is-on' : '') + '">' +
          '<input type="checkbox" data-attend-check="' + s.id + '|' + m.id + '"' + (on ? ' checked' : '') + '>' +
          '<span class="ar-name">' + esc(m.name) + (m.username ? ' <small>@' + esc(m.username) + '</small>' : '') + '</span>' +
          '<span class="ar-meta">' + esc(m.role) + ' · ' + m.joins + '회 ' + m.hours + 'h</span>' +
        '</label>';
      }).join('') + '</div>' +
      '<p class="admin-hint">출석 ' + attendance.length + '명 · 일정 시간 ' + hours + '시간</p>' +
    '</div>';
  }

  function signupPanel(s, signups) {
    var taken = signups.map(function (g) { return g.memberId; });
    var selectable = state.members.filter(function (m) {
      return m.status === 'active' && taken.indexOf(m.id) === -1;
    });
    var list = signups.length
      ? '<ul class="signup-list">' + signups.map(function (g) {
          return '<li><img src="' + crewImg(g.crew) + '" alt=""><span class="su-name">' + esc(g.name) +
            '<small>' + esc(g.role || '') + '</small></span>' +
            '<button class="link-btn danger" type="button" data-signup-remove="' + s.id + '|' + g.memberId + '">제외</button></li>';
        }).join('') + '</ul>'
      : '<p class="admin-hint">아직 신청한 대원이 없어.</p>';
    var adder = selectable.length
      ? '<div class="signup-add"><select id="signupAdd-' + s.id + '" aria-label="추가할 대원">' +
          selectable.map(function (m) {
            return '<option value="' + m.id + '">' + esc(m.name) + ' · ' + esc(m.role) + '</option>';
          }).join('') + '</select>' +
          '<button class="btn btn-mint btn-xs" type="button" data-signup-add="' + s.id + '">대원 추가</button></div>'
      : '<p class="admin-hint">추가할 수 있는 대원이 없어.</p>';
    return '<div class="signup-panel">' + list + adder + '</div>';
  }

  /* ---------- 💰 회비·정산 ---------- */
  function adminLedgerHtml() {
    var list = state.ledger.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var html = '<div class="admin-toolbar">' +
      '<h3>정산 내역 <span class="admin-count">' + list.length + '건</span></h3>' +
      '<button class="btn btn-red btn-sm" type="button" data-admin-add="ledger">+ 새 정산</button>' +
    '</div>' +
    '<div class="ledger-balance"><span>모임 회비 잔액</span><b>' + won(balance()) + '</b></div>' +
    '<ul class="admin-ledger">' + list.map(function (item) {
      return '<li>' +
        '<div class="al-main">' +
          '<span class="l-date">' + dateLabel(item.date) + '</span>' +
          '<span class="l-title">' + esc(item.title) + ' <span class="l-kind">' + esc(item.kind) + '</span></span>' +
          '<span class="l-amt ' + kindClass(item.amount) + '">' + amountText(item.amount) + '</span>' +
        '</div>' +
        '<div class="al-actions">' +
          '<button class="link-btn" type="button" data-ledger-edit="' + item.id + '">수정</button>' +
          '<button class="link-btn danger" type="button" data-ledger-del="' + item.id + '">삭제</button>' +
        '</div>' +
      '</li>';
    }).join('') + '</ul>';
    if (!list.length) html += '<p class="admin-empty">아직 기록된 정산 내역이 없어.</p>';
    return html;
  }

  /* ---------- 📸 앨범 관리 ---------- */
  function adminArchiveHtml() {
    var list = state.archive.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var html = '<div class="admin-toolbar">' +
      '<h3>추억앨범 <span class="admin-count">' + list.length + '장</span></h3>' +
      '<button class="btn btn-red btn-sm" type="button" data-admin-add="archive">+ 새 앨범</button>' +
    '</div>' +
    '<div class="admin-list">' + list.map(function (a) {
      var keys = photoKeysOf(a);
      var photo = keys.length
        ? '<img class="ai-thumb" src="' + photoSrc(keys[0]) + '" alt="">'
        : '<img class="ai-thumb" src="assets/mascot-logo-sm.webp" alt="">';
      return '<div class="admin-item">' +
        '<div class="ai-top">' + photo +
          '<div class="ai-info">' +
            '<div class="m-name">' + esc(a.title) + '</div>' +
            '<div class="m-meta">' + longDate(a.date) + ' · ' + esc(a.category) + ' · 대원 ' + a.people + '명 · 사진 ' + keys.length + '장</div>' +
            '<div class="m-memo">' + esc(a.summary || '') + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="ai-actions">' +
          '<button class="link-btn" type="button" data-archive-edit="' + a.id + '">수정</button>' +
          '<button class="link-btn danger" type="button" data-archive-del="' + a.id + '">삭제</button>' +
        '</div>' +
      '</div>';
    }).join('') + '</div>';
    if (!list.length) html += '<p class="admin-empty">아직 앨범이 없어. 위의 <strong>+ 새 앨범</strong>으로 첫 사진을 올려 보자.</p>';
    return html;
  }

  /* ---------- 📝 모임소개 ---------- */
  function aboutField(key, label, opts) {
    opts = opts || {};
    var a = about();
    var help = opts.help ? '<small class="field-help">' + esc(opts.help) + '</small>' : '';
    if (opts.textarea) {
      return '<label class="field"><span>' + esc(label) + '</span>' +
        '<textarea name="' + key + '" rows="' + (opts.rows || 3) + '" maxlength="2000">' + esc(a[key]) + '</textarea>' +
        help + '</label>';
    }
    return '<label class="field"><span>' + esc(label) + '</span>' +
      '<input type="text" name="' + key + '" maxlength="2000" value="' + esc(a[key]) + '">' + help + '</label>';
  }

  function adminAboutHtml() {
    return '<form class="about-form" id="aboutForm">' +
      '<p class="admin-hint">여기 적은 문구가 홈·모임소개 화면에 그대로 보여. 저장하면 바로 반영돼.</p>' +
      '<div class="admin-section"><h3>🏠 히어로</h3>' +
        aboutField('heroKicker', '배지 문구', { help: '가운데 점(·)으로 나누면 두 개 배지로 보여.' }) +
        aboutField('heroTitle', '제목', { textarea: true, rows: 2, help: '줄바꿈으로 줄을 나눌 수 있어. "animal 119"는 자동으로 강조돼.' }) +
        aboutField('heroDesc', '부제', { textarea: true, rows: 2 }) +
      '</div>' +
      '<div class="admin-section"><h3>🏡 모임소개</h3>' +
        aboutField('introTitle', '소개 제목', { textarea: true, rows: 2 }) +
        aboutField('introBody1', '소개 문단 1', { textarea: true, rows: 4 }) +
        aboutField('introBody2', '소개 문단 2', { textarea: true, rows: 3 }) +
      '</div>' +
      '<div class="admin-section"><h3>🐾 주요 활동 카드</h3>' +
        aboutField('act1Title', '활동 1 제목') +
        aboutField('act1Desc', '활동 1 설명', { textarea: true, rows: 2 }) +
        aboutField('act2Title', '활동 2 제목') +
        aboutField('act2Desc', '활동 2 설명', { textarea: true, rows: 2 }) +
        aboutField('act3Title', '활동 3 제목') +
        aboutField('act3Desc', '활동 3 설명', { textarea: true, rows: 2 }) +
      '</div>' +
      '<div class="admin-section"><h3>🧭 활동 방식 (3단계)</h3>' +
        aboutField('step1Title', '1단계 제목') +
        aboutField('step1Desc', '1단계 설명', { textarea: true, rows: 2 }) +
        aboutField('step2Title', '2단계 제목') +
        aboutField('step2Desc', '2단계 설명', { textarea: true, rows: 2 }) +
        aboutField('step3Title', '3단계 제목') +
        aboutField('step3Desc', '3단계 설명', { textarea: true, rows: 2 }) +
      '</div>' +
      '<div class="admin-section"><h3>✉️ 가입·문의 안내</h3>' +
        aboutField('joinNote', '새로 오고 싶다면', { textarea: true, rows: 3 }) +
        aboutField('instagram', '인스타그램 아이디', { help: '@ 없이 적어 줘. 예: ani_mal119' }) +
        aboutField('email', '문의 메일') +
        aboutField('hoursNote', '봉사 주기 안내') +
        aboutField('notice', '봉사안내 공지', { textarea: true, rows: 2 }) +
      '</div>' +
      '<div class="admin-section"><h3>🦶 푸터</h3>' +
        aboutField('footerPlace', '지역 표기') +
        aboutField('footerLead', '대표 표기') +
      '</div>' +
      '<div class="about-actions">' +
        '<button class="btn btn-red btn-block" type="submit">모임소개 저장</button>' +
        '<button class="btn btn-ghost btn-sm" type="button" data-action="about-reset">기본 문구 불러오기</button>' +
      '</div>' +
    '</form>';
  }

  function saveAboutForm(form) {
    var data = {};
    ABOUT_FIELDS.forEach(function (key) {
      var el = form.elements[key];
      if (el) data[key] = el.value;
    });
    var btn = form.querySelector('button[type="submit"]');
    if (btn) { btn.disabled = true; btn.textContent = '저장 중…'; }
    return api('/api/admin/about', { method: 'PUT', body: { about: data } })
      .then(function (res) {
        if (res.about) state.about = res.about;
        renderAbout();
        renderAdminPanel();
        toast('모임소개를 저장했어! 홈·모임소개에 바로 반영됐어.');
      })
      .catch(function (err) { toast(err.message || '저장하지 못했어.'); })
      .then(function () {
        var again = $('#aboutForm button[type="submit"]');
        if (again) { again.disabled = false; again.textContent = '모임소개 저장'; }
        else if (btn) { btn.disabled = false; btn.textContent = '모임소개 저장'; }
      });
  }

  function resetAboutForm() {
    var form = $('#aboutForm');
    if (!form) return;
    ABOUT_FIELDS.forEach(function (key) {
      var el = form.elements[key];
      if (el) el.value = ABOUT_FALLBACK[key];
    });
    toast('기본 문구를 불러왔어. 저장을 눌러야 반영돼.');
  }

  /* ---------- 💌 문의함 ---------- */
  function loadAdminInquiries() {
    if (adminState.loadingInquiries) return Promise.resolve();
    adminState.loadingInquiries = true;
    return api('/api/admin/inquiries')
      .then(function (res) {
        adminState.inquiries = res.inquiries || [];
        adminState.inquiryPending = res.pendingCount || 0;
        adminState.loadingInquiries = false;
        renderAdminScreen();
      })
      .catch(function (err) {
        adminState.inquiries = [];
        adminState.loadingInquiries = false;
        toast(err.message || '문의함을 불러오지 못했어.');
        renderAdminScreen();
      });
  }

  function inquiryRow(q) {
    var done = q.status === 'done';
    return '<div class="admin-item inq-item' + (done ? ' is-done' : '') + '">' +
      '<div class="ai-top">' +
        '<span class="inq-badge' + (done ? ' is-done' : '') + '" aria-hidden="true">' + (done ? '✅' : '💌') + '</span>' +
        '<div class="ai-info">' +
          '<div class="m-name">' + esc(q.name) +
            ' <span class="badge-status' + (done ? '' : ' is-pending') + '">' + (done ? '처리 완료' : '대기') + '</span></div>' +
          '<div class="m-meta">' + esc(q.contact) + ' · 접수 ' + esc(q.createdAt || '') + '</div>' +
          '<div class="m-memo inq-msg">' + esc(q.message) + '</div>' +
          '<label class="field inq-note"><span>관리 메모</span>' +
            '<input type="text" data-inq-note="' + q.id + '" maxlength="500" value="' + esc(q.adminNote || '') + '" placeholder="예: 12/10 답장 완료"></label>' +
        '</div>' +
      '</div>' +
      '<div class="ai-actions">' +
        '<button class="btn btn-mint btn-xs" type="button" data-inq-save="' + q.id + '">메모 저장</button>' +
        '<button class="btn btn-ghost btn-xs" type="button" data-inq-toggle="' + q.id + '">' + (done ? '대기로 되돌리기' : '처리 완료') + '</button>' +
        '<button class="link-btn danger" type="button" data-inq-del="' + q.id + '">삭제</button>' +
      '</div>' +
    '</div>';
  }

  function adminInquiriesHtml() {
    var list = adminState.inquiries;
    if (!list) return '<p class="admin-empty">' + (adminState.loadingInquiries ? '문의함을 불러오는 중이야…' : '문의함을 열고 있어…') + '</p>';
    var pending = list.filter(function (q) { return q.status === 'pending'; });
    var done = list.filter(function (q) { return q.status === 'done'; });
    var html = '<div class="admin-toolbar">' +
      '<h3>간편 문의 <span class="admin-count">' + list.length + '건</span></h3>' +
      '<button class="btn btn-ghost btn-sm" type="button" data-inq-reload>새로고침</button>' +
    '</div>' +
    '<p class="admin-hint">사이트 『문의 · FAQ』에서 비로그인 방문자가 남긴 문의야. 메모는 나만 볼 수 있어.</p>' +
    '<div class="inq-group"><div class="inq-group-head"><span>⏳ 대기</span><b>' + pending.length + '</b></div>' +
      (pending.length ? pending.map(inquiryRow).join('') : '<p class="admin-empty">처리할 문의가 없어. 깔끔해!</p>') + '</div>';
    if (done.length) {
      html += '<div class="inq-group"><div class="inq-group-head"><span>✅ 처리 완료</span><b>' + done.length + '</b></div>' +
        done.map(inquiryRow).join('') + '</div>';
    }
    return html;
  }

  function applyInquiries(res) {
    if (res.inquiries) adminState.inquiries = res.inquiries;
    if (typeof res.pendingCount === 'number') adminState.inquiryPending = res.pendingCount;
    renderAdminScreen();
  }

  function toggleInquiry(id) {
    var q = (adminState.inquiries || []).filter(function (x) { return x.id === id; })[0];
    if (!q) return;
    var next = q.status === 'done' ? 'pending' : 'done';
    api('/api/admin/inquiries/' + encodeURIComponent(id), { method: 'PATCH', body: { status: next } })
      .then(function (res) {
        applyInquiries(res);
        toast(next === 'done' ? '문의를 처리 완료로 표시했어.' : '문의를 대기로 되돌렸어.');
      })
      .catch(function (err) { toast(err.message); });
  }

  function saveInquiryNote(id) {
    var input = document.querySelector('[data-inq-note="' + id + '"]');
    var note = input ? input.value : '';
    api('/api/admin/inquiries/' + encodeURIComponent(id), { method: 'PATCH', body: { adminNote: note } })
      .then(function (res) { applyInquiries(res); toast('메모를 저장했어.'); })
      .catch(function (err) { toast(err.message); });
  }

  function deleteInquiry(id) {
    var q = (adminState.inquiries || []).filter(function (x) { return x.id === id; })[0];
    openConfirm({
      emoji: '💌',
      title: (q ? q.name : '이') + '님 문의를 삭제할까?',
      text: '문의 내용과 메모가 함께 삭제되고 되돌릴 수 없어.',
      okLabel: '삭제',
      onOk: function () {
        return api('/api/admin/inquiries/' + encodeURIComponent(id), { method: 'DELETE' })
          .then(function (res) { closeConfirm(); applyInquiries(res); toast('문의를 삭제했어.'); })
          .catch(function (err) { toast(err.message); });
      }
    });
  }

  /* ---------- 🌟 대외 설정 (임팩트 보정 · FAQ · 발자취) ---------- */
  function timelineAdminRow(t) {
    return '<div class="admin-item">' +
      '<div class="ai-top">' +
        '<span class="tl-admin-icon" aria-hidden="true">' + esc(t.icon || '🐾') + '</span>' +
        '<div class="ai-info">' +
          '<div class="m-name">' + esc(t.title) + '</div>' +
          '<div class="m-meta">' + esc(ymLabel(t.ym)) + '</div>' +
          (t.description ? '<div class="m-memo">' + esc(t.description) + '</div>' : '') +
        '</div>' +
      '</div>' +
      '<div class="ai-actions">' +
        '<button class="link-btn" type="button" data-tl-edit="' + t.id + '">수정</button>' +
        '<button class="link-btn danger" type="button" data-tl-del="' + t.id + '">삭제</button>' +
      '</div>' +
    '</div>';
  }

  function adminPublicHtml() {
    var faqs = state.faqs || [];
    var tl = state.timelines || [];
    var im = state.impact || null;
    var base = (im && im.base) || { hours: 0, activities: 0, partners: 0 };
    var computed = (im && im.computed) || { hours: 0, activities: 0, partners: 0 };
    var html = '<div class="admin-section"><h3>📊 누적 임팩트 보드</h3>' +
      '<p class="admin-hint">홈에 보이는 숫자는 실제 기록(봉사 ' + computed.hours + '시간 · 지난 일정 ' + computed.activities + '건 · 장소 ' + computed.partners + '곳)에 아래 보정값을 더한 값이야. 회비·잔액 같은 내부 숫자는 넣지 마.</p>' +
      '<div class="impact-edit">' +
        '<label class="field"><span>봉사 시간 보정</span><input type="number" min="0" step="1" id="impactBaseHours" value="' + (base.hours || 0) + '"></label>' +
        '<label class="field"><span>활동 건수 보정</span><input type="number" min="0" step="1" id="impactBaseActivities" value="' + (base.activities || 0) + '"></label>' +
        '<label class="field"><span>기관 수 보정</span><input type="number" min="0" step="1" id="impactBasePartners" value="' + (base.partners || 0) + '"></label>' +
      '</div>' +
      '<p class="admin-hint">지금 홈에 보이는 값 · 봉사 ' + (im ? im.hours : 0) + '시간 · 활동 ' + (im ? im.activities : 0) + '건 · 기관 ' + (im ? im.partners : 0) + '곳</p>' +
    '</div>';

    html += '<div class="admin-section"><h3>❓ 자주 묻는 질문</h3>' +
      '<p class="admin-hint">『문의 · FAQ』 화면에 그대로 보여. 고치거나 빼고 싶은 질문을 정리한 뒤 아래 저장을 눌러 줘.</p>' +
      '<div class="faq-edit-list" id="faqEditList">' + faqs.map(function (f) {
        return '<div class="faq-edit-row">' +
          '<label class="field"><span>질문</span><input type="text" data-faq-q maxlength="120" value="' + esc(f.q) + '"></label>' +
          '<label class="field"><span>답변</span><textarea rows="2" data-faq-a maxlength="600">' + esc(f.a) + '</textarea></label>' +
          '<button class="link-btn danger" type="button" data-faq-remove>이 질문 빼기</button>' +
        '</div>';
      }).join('') + '</div>' +
      '<button class="btn btn-ghost btn-sm" type="button" data-faq-add>+ FAQ 추가</button>' +
    '</div>';

    html += '<div class="admin-section"><h3>🕰️ 발자취 타임라인 <span class="admin-count">' + tl.length + '개</span></h3>' +
      '<p class="admin-hint">모임소개 화면에 최신순으로 보여. 연도·월은 2026-01 처럼 적어 줘.</p>' +
      '<div class="admin-list">' + (tl.length ? tl.map(timelineAdminRow).join('') : '<p class="admin-empty">아직 이정표가 없어.</p>') + '</div>' +
      '<div class="about-actions"><button class="btn btn-red btn-sm" type="button" data-tl-add>+ 새 이정표</button></div>' +
    '</div>';

    html += '<div class="about-actions"><button class="btn btn-red btn-block" type="button" data-public-save>대외 설정 저장 (FAQ · 임팩트)</button></div>';
    return html;
  }

  function collectFaqEdit() {
    return $$('#faqEditList .faq-edit-row').map(function (row) {
      var qEl = row.querySelector('[data-faq-q]');
      var aEl = row.querySelector('[data-faq-a]');
      return { q: qEl ? qEl.value : '', a: aEl ? aEl.value : '' };
    });
  }

  function savePublicSettings() {
    var faqs = collectFaqEdit();
    var payload = {
      faqs: faqs,
      impactBase: {
        hours: Number($('#impactBaseHours') ? $('#impactBaseHours').value : 0) || 0,
        activities: Number($('#impactBaseActivities') ? $('#impactBaseActivities').value : 0) || 0,
        partners: Number($('#impactBasePartners') ? $('#impactBasePartners').value : 0) || 0
      }
    };
    return api('/api/admin/public-settings', { method: 'PUT', body: payload })
      .then(function (res) {
        if (res.faqs) state.faqs = res.faqs;
        if (res.timelines) state.timelines = res.timelines;
        if (res.impact) state.impact = res.impact;
        faqOpen = 0;
        renderAll();
        toast('대외 설정을 저장했어.');
      })
      .catch(function (err) { toast(err.message); });
  }

  function openTimelineForm(item) {
    var editing = !!item;
    var t = item || {};
    openFormModal({
      title: editing ? '발자취 이정표 수정' : '새 이정표 추가',
      sub: '모임소개 화면에 연대기로 보여.',
      submitLabel: editing ? '수정 저장' : '이정표 추가',
      fields: [
        { name: 'ym', label: '연도·월', value: t.ym || '', maxlength: 7, placeholder: '예: 2026-03', help: 'YYYY-MM 또는 YYYY' },
        { name: 'title', label: '제목', value: t.title || '', maxlength: 80, placeholder: '예: 첫 보호소 정기 봉사' },
        { name: 'description', label: '한 줄 설명', type: 'textarea', rows: 2, value: t.description || '', placeholder: '그날의 이야기를 한 줄로' },
        { name: 'icon', label: '아이콘', value: t.icon || '🐾', maxlength: 4, placeholder: '🐾' }
      ],
      onSubmit: function (data) {
        var payload = { ym: data.ym, title: data.title, description: data.description, icon: data.icon };
        var path = editing ? '/api/admin/timelines/' + encodeURIComponent(t.id) : '/api/admin/timelines';
        return api(path, { method: editing ? 'PATCH' : 'POST', body: payload }).then(function (res) {
          if (res.timelines) state.timelines = res.timelines;
          closeFormModal();
          renderTimeline();
          renderAdminScreen();
          toast(editing ? '이정표를 수정했어.' : '이정표를 추가했어.');
        });
      }
    });
  }

  function deleteTimeline(id) {
    var t = (state.timelines || []).filter(function (x) { return x.id === id; })[0];
    openConfirm({
      emoji: '🕰️',
      title: (t ? t.title : '이') + ' 이정표를 삭제할까?',
      text: '모임소개 발자취에서 빠져. 되돌릴 수 없어.',
      okLabel: '삭제',
      onOk: function () {
        return api('/api/admin/timelines/' + encodeURIComponent(id), { method: 'DELETE' })
          .then(function (res) {
            if (res.timelines) state.timelines = res.timelines;
            closeConfirm();
            renderTimeline();
            renderAdminScreen();
            toast('이정표를 삭제했어.');
          })
          .catch(function (err) { toast(err.message); });
      }
    });
  }

  /* ---------- 관리자 폼 모달 ---------- */
  var formHandler = null;

  function closeFormModal() {
    $('#formModal').hidden = true;
    formHandler = null;
  }

  function fieldHtml(f) {
    var label = esc(f.label);
    var value = f.value == null ? '' : f.value;
    if (f.type === 'checkbox') {
      return '<label class="check-field"><input type="checkbox" name="' + f.name + '"' + (value ? ' checked' : '') + '>' +
        '<span>' + label + '</span></label>';
    }
    if (f.type === 'select') {
      var opts = (f.options || []).map(function (o) {
        var val = (o && typeof o === 'object') ? o.value : o;
        var text = (o && typeof o === 'object') ? o.label : o;
        return '<option value="' + esc(val) + '"' + (String(val) === String(value) ? ' selected' : '') + '>' + esc(text) + '</option>';
      }).join('');
      return '<label class="field"><span>' + label + '</span><select name="' + f.name + '">' + opts + '</select>' +
        (f.help ? '<small class="field-help">' + esc(f.help) + '</small>' : '') + '</label>';
    }
    if (f.type === 'textarea') {
      return '<label class="field"><span>' + label + '</span><textarea name="' + f.name + '" rows="' + (f.rows || 3) + '"' +
        ' placeholder="' + esc(f.placeholder || '') + '">' + esc(value) + '</textarea>' +
        (f.help ? '<small class="field-help">' + esc(f.help) + '</small>' : '') + '</label>';
    }
    if (f.type === 'file') {
      return '<label class="field"><span>' + label + '</span><input type="file" name="' + f.name + '" accept="image/*">' +
        (f.help ? '<small class="field-help">' + esc(f.help) + '</small>' : '') + '</label>';
    }
    var attrs = 'type="' + (f.type || 'text') + '" name="' + f.name + '" value="' + esc(value) + '"' +
      ' placeholder="' + esc(f.placeholder || '') + '"' +
      (f.min != null ? ' min="' + f.min + '"' : '') +
      (f.max != null ? ' max="' + f.max + '"' : '') +
      (f.step != null ? ' step="' + f.step + '"' : '') +
      (f.maxlength ? ' maxlength="' + f.maxlength + '"' : '') +
      (f.inputmode ? ' inputmode="' + f.inputmode + '"' : '');
    return '<label class="field"><span>' + label + '</span><input ' + attrs + '>' +
      (f.help ? '<small class="field-help">' + esc(f.help) + '</small>' : '') + '</label>';
  }

  function openFormModal(opts) {
    formHandler = opts.onSubmit || null;
    $('#formModalTitle').textContent = opts.title || '입력';
    $('#formModalSub').textContent = opts.sub || '';
    $('#entityFields').innerHTML = (opts.fields || []).map(fieldHtml).join('') + (opts.extraHtml || '');
    $('#entityError').hidden = true;
    $('#entityError').textContent = '';
    $('#entitySubmit').textContent = opts.submitLabel || '저장';
    $('#entitySubmit').disabled = false;
    $('#formModal').hidden = false;
    setTimeout(function () {
      var first = $('#entityFields input, #entityFields select, #entityFields textarea');
      if (first) first.focus();
      if (typeof opts.onReady === 'function') opts.onReady();
    }, 40);
  }

  function collectForm(form) {
    var data = {};
    Array.prototype.forEach.call(form.elements, function (el) {
      if (!el.name) return;
      if (el.type === 'checkbox') data[el.name] = el.checked;
      else if (el.type === 'file') data[el.name] = el.files && el.files[0] ? el.files[0] : null;
      else data[el.name] = el.value;
    });
    return data;
  }

  function applyMembers(res) {
    if (res.members) state.members = res.members;
    if (res.summary) state.summary = res.summary;
    if (res.member && state.me && res.member.id === state.me.id) state.me = res.member;
    renderAll();
  }

  function openMemberForm(member) {
    var editing = !!member;
    var m = member || {};
    var fields = [
      { name: 'name', label: '이름', value: m.name || '', maxlength: 20, placeholder: '예: 홍길동' },
      { name: 'username', label: '아이디', value: m.username || '', maxlength: 20, placeholder: '예: happy_dog', help: '영문 소문자·숫자·밑줄(_) 4~20자' },
      { name: 'password', label: editing ? '새 비밀번호 (바꿀 때만)' : '비밀번호', type: 'password', value: '', maxlength: 72, placeholder: '영문+숫자 8자 이상', help: editing ? '비우면 지금 비밀번호 그대로 둬.' : '영문과 숫자를 모두 넣어 8자 이상' },
      { name: 'role', label: '역할', type: 'select', value: m.role || '일반 대원', options: ROLE_OPTIONS },
      { name: 'crew', label: '크루', type: 'select', value: m.crew || 'chick', options: CREW_OPTIONS },
      { name: 'joins', label: '참여 횟수', type: 'number', min: 0, max: 9999, value: m.joins != null ? m.joins : 0 },
      { name: 'hours', label: '봉사 시간', type: 'number', min: 0, max: 99999, value: m.hours != null ? m.hours : 0 }
    ];
    if (editing) fields.push({ name: 'status', label: '계정 상태', type: 'select', value: m.status || 'active', options: STATUS_OPTIONS });
    fields.push({ name: 'memo', label: '한 줄 메모', value: m.memo || '', maxlength: 80, placeholder: '선택' });
    fields.push({ name: 'admin', label: '관리자 권한 (대표·운영진 자동)', type: 'checkbox', value: !!m.admin });

    openFormModal({
      title: editing ? '대원 정보 수정' : '새 대원 추가',
      sub: editing ? (m.name + ' 대원의 정보를 고쳐.') : '이름·아이디·비밀번호만 있으면 바로 추가돼.',
      submitLabel: editing ? '수정 저장' : '대원 추가',
      fields: fields,
      onReady: function () {
        var roleSel = $('#entityFields [name="role"]');
        var adminBox = $('#entityFields [name="admin"]');
        if (!roleSel || !adminBox) return;
        var sync = function () {
          var isAdminRole = roleSel.value === '대표' || roleSel.value === '운영진';
          adminBox.checked = isAdminRole;
          adminBox.disabled = true;
          var wrap = adminBox.closest('.check-field');
          if (wrap) {
            wrap.classList.toggle('is-on', isAdminRole);
            wrap.title = isAdminRole ? '대표·운영진은 관리자 권한이 자동으로 켜져.' : '일반 대원은 관리자 권한이 없어.';
          }
        };
        roleSel.addEventListener('change', sync);
        sync();
      },
      onSubmit: function (data) {
        var payload = {
          name: data.name, username: data.username, role: data.role, crew: data.crew,
          joins: Number(data.joins || 0), hours: Number(data.hours || 0),
          memo: data.memo, admin: !!data.admin
        };
        if (data.password) payload.password = data.password;
        if (editing && data.status) payload.status = data.status;
        var path = editing ? '/api/admin/members/' + encodeURIComponent(m.id) : '/api/admin/members';
        return api(path, { method: editing ? 'PATCH' : 'POST', body: payload }).then(function (res) {
          closeFormModal();
          applyMembers(res);
          toast(editing ? (res.member ? res.member.name : m.name) + ' 대원 정보를 저장했어.' :
            (res.member ? res.member.name : data.name) + ' 대원을 추가했어!');
        });
      }
    });
  }

  function openScheduleForm(sched) {
    var editing = !!sched;
    var s = sched || {};
    openFormModal({
      title: editing ? '봉사 일정 수정' : '새 봉사 일정 등록',
      sub: editing ? s.title : '날짜·시간·장소·정원을 채워 줘.',
      submitLabel: editing ? '수정 저장' : '일정 등록',
      fields: [
        { name: 'date', label: '날짜', type: 'date', value: s.date || '' },
        { name: 'kind', label: '일정 유형', type: 'select', value: s.kind || '봉사', options: SCHEDULE_KINDS },
        { name: 'hours', label: '소요 시간 (시간 단위)', type: 'number', min: 0, max: 24, step: 1, value: s.hours != null ? s.hours : 4, help: '출석 체크 때 대원 누적 봉사 시간에 이만큼 더해져.' },
        { name: 'time', label: '시간', value: s.time || '10:00~13:00', placeholder: '10:00~14:00' },
        { name: 'title', label: '일정 이름', value: s.title || '', placeholder: '예: 1월 정기 봉사' },
        { name: 'place', label: '장소', value: s.place || '', placeholder: '예: 해피독 보호소' },
        { name: 'capacity', label: '정원', type: 'number', min: 1, max: 80, value: s.capacity != null ? s.capacity : 12 },
        { name: 'base', label: '이미 확정된 인원', type: 'number', min: 0, max: 80, value: s.base != null ? s.base : 0, help: '모임 밖에서 이미 신청된 인원이야. 보통 0이야.' },
        { name: 'deadline', label: '신청 마감일', type: 'date', value: s.deadline || s.date || '' },
        { name: 'carpool', label: '카풀 안내', value: s.carpool || '', placeholder: '마전역 5번 출구 09:20 · 차량 2대' },
        { name: 'items', label: '준비물 (쉼표로 구분)', type: 'textarea', rows: 2, value: (s.items || []).join(', '), placeholder: '긴팔·긴바지, 개인 물병' },
        { name: 'note', label: '이런 봉사예요', type: 'textarea', rows: 3, value: s.note || '' }
      ],
      onSubmit: function (data) {
        var payload = {
          date: data.date,
          kind: data.kind,
          hours: Number(data.hours || 4),
          time: data.time,
          title: data.title,
          place: data.place,
          capacity: Number(data.capacity || 1),
          base: Number(data.base || 0),
          deadline: data.deadline || data.date,
          carpool: data.carpool,
          note: data.note,
          items: String(data.items || '').split(/[,\n]/).map(function (x) { return x.trim(); }).filter(Boolean)
        };
        var path = editing ? '/api/admin/schedules/' + encodeURIComponent(s.id) : '/api/admin/schedules';
        return api(path, { method: editing ? 'PATCH' : 'POST', body: payload }).then(function () {
          closeFormModal();
          toast(editing ? '봉사 일정을 수정했어.' : '새 봉사 일정을 등록했어!');
          if (editing) {
            return loadAdminSchedules().then(function () {
              return refresh().then(renderAll);
            });
          }
          return refresh().then(function () {
            renderAll();
            return loadAdminSchedules();
          });
        });
      }
    });
  }

  function openLedgerForm(item) {
    var editing = !!item;
    var it = item || {};
    openFormModal({
      title: editing ? '정산 내역 수정' : '새 정산 추가',
      sub: editing ? it.title : '회비·후원·지출을 기록해.',
      submitLabel: editing ? '수정 저장' : '정산 추가',
      fields: [
        { name: 'date', label: '날짜', type: 'date', value: it.date || '' },
        { name: 'kind', label: '구분', type: 'select', value: it.kind || '회비', options: KIND_OPTIONS },
        { name: 'title', label: '내역', value: it.title || '', placeholder: '예: 1월 정기 회비 입금' },
        { name: 'amount', label: '금액 (지출은 -로)', type: 'number', step: 1000, value: it.amount != null ? it.amount : '', placeholder: '150000' }
      ],
      onSubmit: function (data) {
        var payload = { date: data.date, kind: data.kind, title: data.title, amount: Number(data.amount || 0) };
        var path = editing ? '/api/admin/ledger/' + encodeURIComponent(it.id) : '/api/admin/ledger';
        return api(path, { method: editing ? 'PATCH' : 'POST', body: payload }).then(function (res) {
          if (res.ledger) state.ledger = res.ledger;
          if (res.summary) state.summary = res.summary;
          closeFormModal();
          renderAll();
          toast(editing ? '정산 내역을 수정했어.' : '정산 내역을 추가했어.');
        });
      }
    });
  }

  function openArchiveForm(item) {
    var editing = !!item;
    var a = item || {};
    var picked = { existing: photoKeysOf(a).slice(), added: [], cover: null, seq: 0 };
    picked.cover = a.photoKey && picked.existing.indexOf(a.photoKey) !== -1
      ? 'k:' + a.photoKey
      : (picked.existing[0] ? 'k:' + picked.existing[0] : null);

    function total() { return picked.existing.length + picked.added.length; }

    function thumbHtml(idKey, src, isCover, delToken) {
      return '<figure class="photo-thumb' + (isCover ? ' is-cover' : '') + '">' +
        '<img src="' + src + '" alt="">' +
        (isCover ? '<span class="photo-cover-badge">⭐ 대표</span>' : '') +
        '<button type="button" class="photo-pick" data-photo-cover="' + idKey + '" aria-label="이 사진을 대표 사진으로 지정"></button>' +
        '<button type="button" class="photo-del" data-photo-del="' + delToken + '" aria-label="사진 빼기">×</button>' +
      '</figure>';
    }

    function renderPicker() {
      var box = $('#photoThumbs');
      if (!box) return;
      var html = picked.existing.map(function (key, i) {
        return thumbHtml('k:' + key, photoSrc(key), picked.cover === 'k:' + key, 'e:' + i);
      }).concat(picked.added.map(function (item, i) {
        return thumbHtml('a:' + item.id, URL.createObjectURL(item.file), picked.cover === 'a:' + item.id, 'a:' + i);
      }));
      box.innerHTML = html.join('');
      var cnt = $('#photoCount');
      if (cnt) { cnt.textContent = total() + ' / ' + MAX_ARCHIVE_PHOTOS + '장'; cnt.classList.toggle('is-full', total() >= MAX_ARCHIVE_PHOTOS); }
      var add = $('#photoAddBtn');
      if (add) add.classList.toggle('is-full', total() >= MAX_ARCHIVE_PHOTOS);
    }

    function pickFiles(files) {
      var room = MAX_ARCHIVE_PHOTOS - total();
      if (files.length > room) toast('사진은 최대 ' + MAX_ARCHIVE_PHOTOS + '장까지 올릴 수 있어!');
      files.slice(0, Math.max(0, room)).forEach(function (f) {
        if (!/^image\//.test(f.type)) { toast('이미지 파일만 올릴 수 있어.'); return; }
        picked.seq += 1;
        picked.added.push({ file: f, id: 'p' + picked.seq });
      });
      if (!picked.cover && total()) {
        picked.cover = picked.existing.length ? 'k:' + picked.existing[0] : 'a:' + picked.added[0].id;
      }
      renderPicker();
    }

    function removePhoto(kind, idx) {
      if (kind === 'e') {
        var key = picked.existing[idx];
        picked.existing.splice(idx, 1);
        if (picked.cover === 'k:' + key) picked.cover = picked.existing[0] ? 'k:' + picked.existing[0] : null;
      } else {
        var item = picked.added[idx];
        picked.added.splice(idx, 1);
        if (item && picked.cover === 'a:' + item.id) picked.cover = null;
      }
      if (!picked.cover && total()) {
        picked.cover = picked.existing.length ? 'k:' + picked.existing[0] : 'a:' + picked.added[0].id;
      }
      renderPicker();
    }

    function setCover(token) {
      if (!token) return;
      picked.cover = token;
      renderPicker();
    }

    archivePickHelper = { picked: picked, render: renderPicker, remove: removePhoto, setCover: setCover };

    openFormModal({
      title: editing ? '추억앨범 수정' : '새 추억앨범 추가',
      sub: editing ? a.title : '활동 사진과 한 줄 요약을 남겨 봐.',
      submitLabel: editing ? '수정 저장' : '앨범에 추가',
      fields: [
        { name: 'date', label: '날짜', type: 'date', value: a.date || '' },
        { name: 'category', label: '카테고리', type: 'select', value: a.category || '보호소 봉사', options: CATEGORY_OPTIONS },
        { name: 'title', label: '제목', value: a.title || '', placeholder: '예: 1월 견사 대청소' },
        { name: 'people', label: '참여 인원', type: 'number', min: 0, max: 500, value: a.people != null ? a.people : 10 },
        { name: 'summary', label: '한 줄 요약', type: 'textarea', rows: 3, value: a.summary || '' }
      ],
      extraHtml: '<div class="photo-picker">' +
        '<div class="photo-picker-head"><span>활동 사진 (최대 ' + MAX_ARCHIVE_PHOTOS + '장)</span><span class="photo-count" id="photoCount">0 / ' + MAX_ARCHIVE_PHOTOS + '장</span></div>' +
        '<div class="photo-thumbs" id="photoThumbs"></div>' +
        '<label class="photo-add" id="photoAddBtn"><input type="file" id="archivePhotoInput" accept="image/*" multiple hidden>＋ 사진 추가</label>' +
        '<small class="field-help">장당 8MB 이하 · 여러 장 한 번에 고를 수 있어</small>' +
      '</div>',
      onReady: function () {
        renderPicker();
        var input = $('#archivePhotoInput');
        if (input) {
          input.addEventListener('change', function () {
            pickFiles(Array.prototype.slice.call(input.files || []));
            input.value = '';
          });
        }
      },
      onSubmit: function (data) {
        var uploads = picked.added.map(function (item) { return uploadPhoto(item.file); });
        return Promise.all(uploads).then(function (keys) {
          var all = picked.existing.concat(keys);
          var coverKey = null;
          if (picked.cover && picked.cover.indexOf('k:') === 0) coverKey = picked.cover.slice(2);
          else if (picked.cover && picked.cover.indexOf('a:') === 0) {
            var wantId = picked.cover.slice(2);
            var at = -1;
            picked.added.forEach(function (item, i) { if (item.id === wantId) at = i; });
            if (at >= 0) coverKey = keys[at];
          }
          if (!coverKey) coverKey = all[0] || null;
          var payload = {
            date: data.date, category: data.category, title: data.title,
            people: Number(data.people || 0), summary: data.summary,
            photoKeys: all, coverKey: coverKey
          };
          var path = editing ? '/api/admin/archives/' + encodeURIComponent(a.id) : '/api/admin/archives';
          return api(path, { method: editing ? 'PATCH' : 'POST', body: payload });
        }).then(function (res) {
          if (res.archives) state.archive = res.archives;
          closeFormModal();
          renderAll();
          toast(editing ? '앨범을 수정했어.' : '추억앨범에 추가했어!');
        });
      }
    });
  }

  /* 앨범 사진 갤러리(라이트박스) */
  var photoState = { keys: [], index: 0 };
  var archivePickHelper = null;

  function openPhotoModal(archiveId, start) {
    var a = state.archive.filter(function (x) { return x.id === archiveId; })[0];
    if (!a) return;
    var keys = photoKeysOf(a);
    if (!keys.length) { toast('아직 올린 사진이 없어.'); return; }
    photoState.keys = keys;
    var startIdx = (start == null) ? Math.max(0, keys.indexOf(a.photoKey || '')) : start;
    photoState.index = Math.max(0, Math.min(startIdx || 0, keys.length - 1));
    $('#photoTitle').textContent = a.title;
    $('#photoMeta').textContent = (a.category || '') + ' · ' + longDate(a.date) + ' · 대원 ' + a.people + '명 · 사진 ' + keys.length + '장';
    $('#photoSummary').textContent = a.summary || '';
    renderPhotoModal();
    $('#photoModal').hidden = false;
  }

  function renderPhotoModal() {
    var keys = photoState.keys;
    if (!keys.length) return;
    $('#photoImg').src = photoSrc(keys[photoState.index]);
    $('#photoCounter').textContent = (photoState.index + 1) + ' / ' + keys.length + '장';
    $('#photoThumbRow').innerHTML = keys.map(function (k, i) {
      return '<button class="lb-thumb' + (i === photoState.index ? ' is-active' : '') + '" type="button" data-photo-goto="' + i + '" aria-label="' + (i + 1) + '번째 사진">' +
        '<img src="' + photoSrc(k) + '" alt=""></button>';
    }).join('');
    var multi = keys.length > 1;
    var prev = $('#photoPrev');
    var next = $('#photoNext');
    if (prev) prev.hidden = !multi;
    if (next) next.hidden = !multi;
  }

  function stepPhoto(delta) {
    var n = photoState.keys.length;
    if (!n) return;
    photoState.index = (photoState.index + delta + n) % n;
    renderPhotoModal();
  }
  function closePhotoModal() {
    var modal = $('#photoModal');
    if (modal) modal.hidden = true;
    var img = $('#photoImg');
    if (img) img.removeAttribute('src');
  }

  function openAdd(kind) {
    if (kind === 'member') return openMemberForm(null);
    if (kind === 'schedule') return openScheduleForm(null);
    if (kind === 'ledger') return openLedgerForm(null);
    if (kind === 'archive') return openArchiveForm(null);
  }

  /* ---------- 확인 모달 ---------- */
  var confirmHandler = null;
  function openConfirm(opts) {
    confirmHandler = opts.onOk || null;
    $('#confirmEmoji').textContent = opts.emoji || '🗑️';
    $('#confirmTitle').textContent = opts.title || '정말 할까?';
    $('#confirmText').textContent = opts.text || '';
    $('#confirmOk').textContent = opts.okLabel || '삭제';
    $('#confirmModal').hidden = false;
  }
  function closeConfirm() {
    $('#confirmModal').hidden = true;
    confirmHandler = null;
  }

  /* ---------- 관리자 동작 ---------- */
  function loadAdminSchedules() {
    adminState.loadingSchedules = true;
    if (adminState.tab === 'schedules') renderAdminPanel();
    return api('/api/admin/schedules').then(function (res) {
      state.adminSchedules = res.schedules || [];
      adminState.loadingSchedules = false;
      if (adminState.tab === 'schedules') renderAdminPanel();
    }).catch(function (err) {
      adminState.loadingSchedules = false;
      if (adminState.tab === 'schedules') renderAdminPanel();
      toast(err.message || '신청자 명단을 불러오지 못했어.');
    });
  }

  function approveMember(id) {
    var m = memberById(id);
    api('/api/admin/members/' + encodeURIComponent(id), { method: 'PATCH', body: { status: 'active' } })
      .then(function (res) {
        applyMembers(res);
        toast((m ? m.name : '대원') + ' 대원 가입을 승인했어! 이제 로그인할 수 있어.');
      })
      .catch(function (err) { toast(err.message); });
  }

  function deleteMember(id) {
    var m = memberById(id);
    if (!m) return;
    openConfirm({
      emoji: '🗑️',
      title: m.name + ' 대원을 삭제할까?',
      text: '봉사 신청 내역과 로그인 세션도 함께 정리돼. 되돌릴 수 없어.',
      okLabel: '삭제',
      onOk: function () {
        return api('/api/admin/members/' + encodeURIComponent(id), { method: 'DELETE' })
          .then(function (res) {
            closeConfirm();
            applyMembers(res);
            toast(m.name + ' 대원을 삭제했어.');
          })
          .catch(function (err) { toast(err.message); });
      }
    });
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

  function attend(memberId, delta) {
    var me = currentUser();
    if (!me || !me.admin) { toast('대표만 찍을 수 있어.'); return; }
    api('/api/admin/attendance', { method: 'POST', body: { memberId: memberId, delta: delta === -1 ? -1 : 1 } })
      .then(function (data) {
        if (data.members) state.members = data.members;
        if (data.summary) state.summary = data.summary;
        var target = memberById(memberId);
        if (target && data.member) { target.joins = data.member.joins; target.hours = data.member.hours; }
        if (state.me && data.member && state.me.id === data.member.id) state.me = data.member;
        renderAll();
        var m = data.member;
        toast(m.name + ' 대원 ' + (data.delta === -1 ? '출석 −1' : '출석 도장!') + ' (' + m.joins + '회 · ' + m.hours + '시간)');
      })
      .catch(function (err) { toast(err.message); });
  }

  /* 일정 출석 체크: 넣으면 참여 +1·시간 +, 빼면 되돌림 */
  function toggleAttendance(scheduleId, memberId, present) {
    api('/api/admin/schedules/' + encodeURIComponent(scheduleId) + '/attendance', {
      method: 'POST', body: { memberId: memberId, present: !!present }
    }).then(function (res) {
      if (res.members) {
        state.members = res.members;
        if (state.me) {
          var mine = res.members.filter(function (m) { return m.id === state.me.id; })[0];
          if (mine) state.me = mine;
        }
      }
      if (state.adminSchedules && res.attendance) {
        state.adminSchedules = state.adminSchedules.map(function (s) {
          if (s.id !== scheduleId) return s;
          return Object.assign({}, s, { attendance: res.attendance, attendanceCount: res.attendance.length });
        });
      }
      if (res.schedules) {
        var map = {};
        res.schedules.forEach(function (s) { map[s.id] = s; });
        state.schedules = state.schedules.map(function (s) {
          var fresh = map[s.id];
          return fresh ? Object.assign({}, s, { attended: fresh.attended, attendanceCount: fresh.attendanceCount }) : s;
        });
      }
      renderAdminPanel();
      var m = memberById(memberId);
      if (m) toast(m.name + ' · ' + (present ? '출석 체크! ' + m.joins + '회 ' + m.hours + '시간' : '출석을 해제했어. ' + m.joins + '회 ' + m.hours + '시간'));
    }).catch(function (err) {
      toast(err.message || '출석 체크를 바꾸지 못했어.');
      renderAdminPanel();
    });
  }

  function showAuthNotice(msg) {
    var el = $('#authNotice');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
  }

  function switchAuthTab(tab) {
    var isSignup = tab === 'signup';
    $$('.auth-tab').forEach(function (btn) {
      var on = btn.getAttribute('data-auth-tab') === tab;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    var loginPane = $('#authLoginPane');
    var signupPane = $('#authSignupPane');
    if (loginPane) loginPane.hidden = isSignup;
    if (signupPane) signupPane.hidden = !isSignup;
    var sub = $('#loginSub');
    if (sub) sub.textContent = isSignup ? '마을 대원이 되고 싶다고? 가입 신청을 남겨 봐.' : '대원 여권에 도장을 찍으러 왔구나!';
    var notice = $('#authNotice');
    if (notice) notice.hidden = true;
  }

  function openLogin() {
    var modal = $('#loginModal');
    modal.hidden = false;
    $('#loginError').hidden = true;
    $('#signupError').hidden = true;
    switchAuthTab('login');
    setTimeout(function () { $('#loginUsername').focus(); }, 40);
  }
  function closeLogin() {
    $('#loginModal').hidden = true;
  }
  function showLoginError(msg) {
    var err = $('#loginError');
    err.textContent = msg || '아이디 또는 비밀번호가 맞지 않아. 다시 확인해 줘.';
    err.hidden = false;
  }

  function doLogin(username, password) {
    var submit = $('#loginForm button[type="submit"]');
    if (submit) { submit.disabled = true; submit.textContent = '여는 중…'; }
    api('/api/login', { method: 'POST', body: { username: username, password: password } })
      .then(function (data) {
        token = data.token;
        try { localStorage.setItem(TOKEN_KEY, token); } catch (err) { /* 무시 */ }
        applySession(data);
        adminState.tab = 'today';
        adminState.openSignups = null;
        state.adminSchedules = null;
        closeLogin();
        $('#loginForm').reset();
        $('#loginError').hidden = true;
        toast(data.member.name + ' ' + data.member.role + ' 로그인!');
        memberTab = 'notebook';
        renderAll();
        showView('dashboard');
      })
      .catch(function (err) {
        if (err.code === 'pending') {
          showAuthNotice('⏳ ' + (err.message || '대표 승인 대기 중이야!'));
          showLoginError('대표 승인 대기 중이야. 승인되면 로그인할 수 있어!');
          return;
        }
        if (err.status === 401) { showLoginError('아이디 또는 비밀번호가 맞지 않아. 다시 확인해 줘.'); return; }
        if (err.status === 403) { showLoginError(err.message || '지금은 로그인할 수 없어. 대표에게 문의해 줘.'); return; }
        showLoginError('서버에 연결하지 못했어. 잠시 뒤 다시 시도해 줘.');
      })
      .then(function () {
        if (submit) { submit.disabled = false; submit.textContent = '여권 열기'; }
      });
  }

  var USERNAME_RE = /^[a-z0-9_]{4,20}$/;
  var PASSWORD_RULE = '비밀번호는 영문과 숫자를 모두 넣어 8자 이상으로 정해 줘.';
  function strongPassword(pw) {
    return typeof pw === 'string' && pw.length >= 8 && /[A-Za-z]/.test(pw) && /\d/.test(pw);
  }

  function doSignup(form) {
    var name = $('#signupName').value.trim();
    var username = $('#signupUsername').value.trim().toLowerCase();
    var password = $('#signupPassword').value;
    var password2 = $('#signupPassword2').value;
    var memo = $('#signupMemo').value.trim();
    var agreedTerms = !!($('#agreeTerms') && $('#agreeTerms').checked);
    var agreedPrivacy = !!($('#agreePrivacy') && $('#agreePrivacy').checked);
    var errEl = $('#signupError');
    errEl.hidden = true;
    function showErr(msg) { errEl.textContent = msg; errEl.hidden = false; }
    if (!USERNAME_RE.test(username)) { showErr('아이디는 영문 소문자·숫자·밑줄(_)로 4~20자로 정해 줘.'); return; }
    if (!strongPassword(password)) { showErr(PASSWORD_RULE); return; }
    if (password !== password2) { showErr('비밀번호 확인이 달라. 똑같이 입력해 줘.'); return; }
    if (!name) { showErr('이름을 입력해 줘.'); return; }
    if (!agreedTerms || !agreedPrivacy) { showErr('이용약관과 개인정보 수집 및 이용에 모두 동의하셔야 가입할 수 있습니다.'); return; }

    var submit = form.querySelector('button[type="submit"]');
    if (submit) { submit.disabled = true; submit.textContent = '신청 중…'; }
    api('/api/signup', {
      method: 'POST',
      body: {
        username: username, password: password, name: name, memo: memo,
        agreedTerms: agreedTerms, agreedPrivacy: agreedPrivacy
      }
    })
      .then(function (res) {
        form.reset();
        switchAuthTab('login');
        $('#loginUsername').value = username;
        $('#agreeAll').checked = false;
        showAuthNotice('✅ ' + (res.message || '가입 신청 완료! 대표 승인 후 로그인할 수 있어.'));
        toast('가입 신청 완료! 대표 승인을 기다려 줘.');
      })
      .catch(function (err) {
        if (err.status === 409) { showErr(err.message); return; }
        showErr(err.message || '가입 신청을 보내지 못했어. 잠시 뒤 다시 시도해 줘.');
      })
      .then(function () {
        if (submit) { submit.disabled = false; submit.textContent = '가입 신청'; }
      });
  }

  function doLogout() {
    api('/api/logout', { method: 'POST' }).catch(function () { /* 무시 */ }).then(function () {
      clearSession();
      adminState.tab = 'today';
      adminState.openSignups = null;
      state.adminSchedules = null;
      refresh().then(renderAll).catch(function () { useFallback(); renderAll(); });
      toast('로그아웃했어. 또 만나!');
      showView('home');
    });
  }

  /* 대외용 간편 문의 접수 (비로그인) */
  function submitInquiry(form) {
    var errEl = $('#inquiryError');
    var btn = $('#inquirySubmit');
    var data = collectForm(form);
    var showErr = function (msg) {
      if (!errEl) return;
      errEl.textContent = msg;
      errEl.hidden = false;
    };
    if (errEl) { errEl.hidden = true; errEl.textContent = ''; }
    if (!String(data.name || '').trim()) return showErr('이름이나 닉네임을 적어 줘.');
    if (String(data.contact || '').trim().length < 3) return showErr('답장받을 수 있는 연락 수단을 적어 줘.');
    if (String(data.message || '').trim().length < 5) return showErr('문의 내용을 5자 이상 적어 줘.');
    if (!data.agreed) return showErr('개인정보 수집·이용에 동의해 줘.');

    if (btn) { btn.disabled = true; btn.textContent = '보내는 중…'; }
    api('/api/public/inquiries', {
      method: 'POST',
      body: {
        name: data.name,
        contact: data.contact,
        message: data.message,
        agreed: true,
        website: data.website || ''
      }
    }).then(function (res) {
      var formEl = $('#inquiryForm');
      var doneEl = $('#inquiryDone');
      if (formEl) formEl.hidden = true;
      if (doneEl) {
        doneEl.hidden = false;
        doneEl.innerHTML = '<span class="inq-done-emoji" aria-hidden="true">💌</span>' +
          '<h3>접수 완료!</h3>' +
          '<p>' + esc((res && res.message) || '확인하고 답장할게.') + '</p>' +
          '<button class="btn btn-ghost btn-sm" type="button" data-action="inquiry-again">한 번 더 남기기</button>';
      }
      form.reset();
      if (doneEl) doneEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }).catch(function (err) {
      showErr((err && err.message) || '문의를 보내지 못했어. 잠시 뒤 다시 해 줘.');
    }).then(function () {
      if (btn) { btn.disabled = false; btn.textContent = '문의 남기기'; }
    });
  }

  /* ----------------------------- 이벤트 ----------------------------- */
  document.addEventListener('click', function (e) {
    var memberTabBtn = e.target.closest('[data-member-tab]');
    if (memberTabBtn) {
      e.preventDefault();
      setMemberTab(memberTabBtn.getAttribute('data-member-tab'));
      return;
    }

    var t = e.target.closest('[data-view]');
    if (t) {
      e.preventDefault();
      var name = t.getAttribute('data-view');
      if (name === 'dashboard' && !currentUser()) { openLogin(); return; }
      showView(name);
      return;
    }

    var authTab = e.target.closest('[data-auth-tab]');
    if (authTab) { switchAuthTab(authTab.getAttribute('data-auth-tab')); return; }

    /* ---------- 대외용: FAQ · 미니 가이드 ---------- */
    var faqBtn = e.target.closest('[data-faq]');
    if (faqBtn) {
      var faqIdx = parseInt(faqBtn.getAttribute('data-faq'), 10);
      faqOpen = faqOpen === faqIdx ? -1 : faqIdx;
      renderFaq();
      return;
    }

    var guideBtn = e.target.closest('[data-guide]');
    if (guideBtn) {
      guideOpen = parseInt(guideBtn.getAttribute('data-guide'), 10) || 0;
      renderGuide();
      return;
    }

    var actionEl = e.target.closest('[data-action]');
    if (actionEl) {
      var action = actionEl.getAttribute('data-action');
      if (action === 'open-login') { openLogin(); return; }
      if (action === 'close-login') { closeLogin(); return; }
      if (action === 'open-legal') { openLegal(actionEl.getAttribute('data-legal')); return; }
      if (action === 'close-legal') { closeLegal(); return; }
      if (action === 'close-photo') { closePhotoModal(); return; }
      if (action === 'photo-prev') { stepPhoto(-1); return; }
      if (action === 'photo-next') { stepPhoto(1); return; }
      if (action === 'logout') { doLogout(); return; }
      if (action === 'close-form') { closeFormModal(); return; }
      if (action === 'close-confirm') { closeConfirm(); return; }
      if (action === 'about-reset') { resetAboutForm(); return; }
      if (action === 'quiz-again') { quiz.start(); return; }
      if (action === 'guide-quiz') {
        var stage = $('#quizStage');
        if (stage) { stage.hidden = false; stage.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
        return;
      }
      if (action === 'inquiry-again') {
        var doneBox = $('#inquiryDone');
        if (doneBox) { doneBox.hidden = true; doneBox.innerHTML = ''; }
        var iqForm = $('#inquiryForm');
        if (iqForm) { iqForm.hidden = false; iqForm.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
        return;
      }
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

    /* ---------- 추억앨범: 사진 갤러리 · 사진 선택 ---------- */
    var photoDel = e.target.closest('[data-photo-del]');
    if (photoDel) {
      var token = photoDel.getAttribute('data-photo-del') || '';
      var kind = token.slice(0, 1);
      var idx = parseInt(token.slice(2), 10);
      if (archivePickHelper) archivePickHelper.remove(kind, idx);
      return;
    }

    var photoCover = e.target.closest('[data-photo-cover]');
    if (photoCover) {
      if (archivePickHelper) archivePickHelper.setCover(photoCover.getAttribute('data-photo-cover'));
      return;
    }

    var photoGoto = e.target.closest('[data-photo-goto]');
    if (photoGoto) {
      photoState.index = parseInt(photoGoto.getAttribute('data-photo-goto'), 10) || 0;
      renderPhotoModal();
      return;
    }

    var archiveOpen = e.target.closest('[data-archive-open]');
    if (archiveOpen) {
      openPhotoModal(archiveOpen.getAttribute('data-archive-open'));
      return;
    }

    /* ---------- 관리자 모드 ---------- */
    var adminTab = e.target.closest('[data-admin-tab]');
    if (adminTab) {
      adminState.tab = adminTab.getAttribute('data-admin-tab');
      adminState.openSignups = null;
      adminState.openMember = null;
      renderAdminScreen();
      var adminTop = $('#view-admin');
      if (adminTop) adminTop.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (adminState.tab === 'schedules' && !state.adminSchedules) loadAdminSchedules();
      return;
    }

    var memberMore = e.target.closest('[data-member-more]');
    if (memberMore) {
      var moreId = memberMore.getAttribute('data-member-more');
      adminState.openMember = adminState.openMember === moreId ? null : moreId;
      renderAdminPanel();
      return;
    }

    var addBtn = e.target.closest('[data-admin-add]');
    if (addBtn) { openAdd(addBtn.getAttribute('data-admin-add')); return; }

    var approveBtn = e.target.closest('[data-approve]');
    if (approveBtn) { approveMember(approveBtn.getAttribute('data-approve')); return; }

    var rejectBtn = e.target.closest('[data-reject]');
    if (rejectBtn) {
      var rejectId = rejectBtn.getAttribute('data-reject');
      var rm = memberById(rejectId);
      openConfirm({
        emoji: '🙅',
        title: (rm ? rm.name : '이') + ' 가입을 거절할까?',
        text: '가입 신청을 지워. 대원이 다시 신청할 수는 있어.',
        okLabel: '거절',
        onOk: function () {
          return api('/api/admin/members/' + encodeURIComponent(rejectId), { method: 'DELETE' })
            .then(function (res) {
              closeConfirm();
              applyMembers(res);
              toast((rm ? rm.name : '대원') + ' 가입을 거절했어.');
            })
            .catch(function (err) { toast(err.message); });
        }
      });
      return;
    }

    var memberEdit = e.target.closest('[data-member-edit]');
    if (memberEdit) { openMemberForm(memberById(memberEdit.getAttribute('data-member-edit'))); return; }

    var memberDel = e.target.closest('[data-member-del]');
    if (memberDel) { deleteMember(memberDel.getAttribute('data-member-del')); return; }

    var attendMinus = e.target.closest('[data-attend-minus]');
    if (attendMinus) { attend(attendMinus.getAttribute('data-attend-minus'), -1); return; }

    var schedEdit = e.target.closest('[data-sched-edit]');
    if (schedEdit) {
      var seId = schedEdit.getAttribute('data-sched-edit');
      var found = (state.adminSchedules || []).filter(function (s) { return s.id === seId; })[0] || findSchedule(seId);
      if (!found) { toast('일정을 찾지 못했어. 새로고침해 줘.'); return; }
      openScheduleForm(found);
      return;
    }

    var schedDel = e.target.closest('[data-sched-del]');
    if (schedDel) {
      var sdId = schedDel.getAttribute('data-sched-del');
      var sd = (state.adminSchedules || []).filter(function (s) { return s.id === sdId; })[0] || findSchedule(sdId);
      openConfirm({
        emoji: '🗓️',
        title: (sd ? sd.title : '이 일정') + '을(를) 삭제할까?',
        text: '신청한 대원 명단도 함께 지워져. 되돌릴 수 없어.',
        okLabel: '삭제',
        onOk: function () {
          return api('/api/admin/schedules/' + encodeURIComponent(sdId), { method: 'DELETE' })
            .then(function (res) {
              closeConfirm();
              if (res.schedules) state.schedules = res.schedules;
              if (state.adminSchedules) {
                state.adminSchedules = state.adminSchedules.filter(function (s) { return s.id !== sdId; });
              }
              if (adminState.openSignups === sdId) adminState.openSignups = null;
              renderAll();
              toast('봉사 일정을 삭제했어.');
            })
            .catch(function (err) { toast(err.message); });
        }
      });
      return;
    }

    var schedSignups = e.target.closest('[data-sched-signups]');
    if (schedSignups) {
      var ssId = schedSignups.getAttribute('data-sched-signups');
      adminState.openSignups = adminState.openSignups === ssId ? null : ssId;
      adminState.openAttendance = null;
      renderAdminPanel();
      return;
    }

    var schedAttend = e.target.closest('[data-sched-attend]');
    if (schedAttend) {
      var atId = schedAttend.getAttribute('data-sched-attend');
      adminState.openAttendance = adminState.openAttendance === atId ? null : atId;
      adminState.openSignups = null;
      renderAdminPanel();
      return;
    }

    var calToday = e.target.closest('[data-cal-today]');
    if (calToday) { goToday(); return; }

    var calNav = e.target.closest('[data-cal-nav]');
    if (calNav) { shiftCalendarMonth(parseInt(calNav.getAttribute('data-cal-nav'), 10) || 0); return; }

    var calDay = e.target.closest('[data-cal-day]');
    if (calDay) { selectCalendarDay(calDay.getAttribute('data-cal-day')); return; }

    var calClear = e.target.closest('[data-cal-clear]');
    if (calClear) { calState.selected = null; rerenderCalendars(); return; }

    var signupAdd = e.target.closest('[data-signup-add]');
    if (signupAdd) {
      var saId = signupAdd.getAttribute('data-signup-add');
      var select = $('#signupAdd-' + saId);
      if (!select || !select.value) { toast('추가할 대원을 골라 줘.'); return; }
      api('/api/admin/schedules/' + encodeURIComponent(saId) + '/signups', { method: 'POST', body: { memberId: select.value } })
        .then(function (res) {
          if (res.schedules) state.schedules = res.schedules;
          if (state.adminSchedules) {
            state.adminSchedules = state.adminSchedules.map(function (s) {
              return s.id === saId ? Object.assign({}, s, { signups: res.signups || [], signupCount: res.schedule ? res.schedule.signupCount : s.signupCount }) : s;
            });
          }
          adminState.openSignups = saId;
          renderAdminPanel();
          renderSchedules();
          toast('봉사 신청 명단에 추가했어.');
        })
        .catch(function (err) { toast(err.message); });
      return;
    }

    var signupRemove = e.target.closest('[data-signup-remove]');
    if (signupRemove) {
      var pair = signupRemove.getAttribute('data-signup-remove').split('|');
      api('/api/admin/schedules/' + encodeURIComponent(pair[0]) + '/signups/' + encodeURIComponent(pair[1]), { method: 'DELETE' })
        .then(function (res) {
          if (res.schedules) state.schedules = res.schedules;
          if (state.adminSchedules) {
            state.adminSchedules = state.adminSchedules.map(function (s) {
              return s.id === pair[0] ? Object.assign({}, s, { signups: res.signups || [], signupCount: res.schedule ? res.schedule.signupCount : s.signupCount }) : s;
            });
          }
          adminState.openSignups = pair[0];
          renderAdminPanel();
          renderSchedules();
          toast('신청 명단에서 제외했어.');
        })
        .catch(function (err) { toast(err.message); });
      return;
    }

    var ledgerEdit = e.target.closest('[data-ledger-edit]');
    if (ledgerEdit) {
      var leId = ledgerEdit.getAttribute('data-ledger-edit');
      var le = state.ledger.filter(function (x) { return x.id === leId; })[0];
      if (le) openLedgerForm(le);
      return;
    }

    var ledgerDel = e.target.closest('[data-ledger-del]');
    if (ledgerDel) {
      var ldId = ledgerDel.getAttribute('data-ledger-del');
      var ld = state.ledger.filter(function (x) { return x.id === ldId; })[0];
      openConfirm({
        emoji: '💰',
        title: '정산 내역을 삭제할까?',
        text: ld ? ld.title + ' (' + amountText(ld.amount) + ')' : '이 내역을 지워.',
        okLabel: '삭제',
        onOk: function () {
          return api('/api/admin/ledger/' + encodeURIComponent(ldId), { method: 'DELETE' })
            .then(function (res) {
              if (res.ledger) state.ledger = res.ledger;
              if (res.summary) state.summary = res.summary;
              closeConfirm();
              renderAll();
              toast('정산 내역을 삭제했어.');
            })
            .catch(function (err) { toast(err.message); });
        }
      });
      return;
    }

    var archiveEdit = e.target.closest('[data-archive-edit]');
    if (archiveEdit) {
      var aeId = archiveEdit.getAttribute('data-archive-edit');
      var ae = state.archive.filter(function (x) { return x.id === aeId; })[0];
      if (ae) openArchiveForm(ae);
      return;
    }

    var archiveDel = e.target.closest('[data-archive-del]');
    if (archiveDel) {
      var adId = archiveDel.getAttribute('data-archive-del');
      var ad = state.archive.filter(function (x) { return x.id === adId; })[0];
      openConfirm({
        emoji: '📸',
        title: '앨범을 삭제할까?',
        text: ad ? ad.title + ' — 사진도 함께 지워져.' : '이 앨범을 지워.',
        okLabel: '삭제',
        onOk: function () {
          return api('/api/admin/archives/' + encodeURIComponent(adId), { method: 'DELETE' })
            .then(function (res) {
              if (res.archives) state.archive = res.archives;
              closeConfirm();
              renderAll();
              toast('앨범을 삭제했어.');
            })
            .catch(function (err) { toast(err.message); });
        }
      });
      return;
    }

    /* ---------- 관리자: 문의함 · 대외 설정 ---------- */
    var inqReload = e.target.closest('[data-inq-reload]');
    if (inqReload) { adminState.inquiries = null; loadAdminInquiries(); return; }

    var inqSave = e.target.closest('[data-inq-save]');
    if (inqSave) { saveInquiryNote(inqSave.getAttribute('data-inq-save')); return; }

    var inqToggle = e.target.closest('[data-inq-toggle]');
    if (inqToggle) { toggleInquiry(inqToggle.getAttribute('data-inq-toggle')); return; }

    var inqDel = e.target.closest('[data-inq-del]');
    if (inqDel) { deleteInquiry(inqDel.getAttribute('data-inq-del')); return; }

    var tlAdd = e.target.closest('[data-tl-add]');
    if (tlAdd) { openTimelineForm(null); return; }

    var tlEdit = e.target.closest('[data-tl-edit]');
    if (tlEdit) {
      var tlId = tlEdit.getAttribute('data-tl-edit');
      var tlItem = (state.timelines || []).filter(function (x) { return x.id === tlId; })[0];
      if (tlItem) openTimelineForm(tlItem);
      return;
    }

    var tlDel = e.target.closest('[data-tl-del]');
    if (tlDel) { deleteTimeline(tlDel.getAttribute('data-tl-del')); return; }

    var faqAdd = e.target.closest('[data-faq-add]');
    if (faqAdd) {
      var listEl = $('#faqEditList');
      if (listEl) {
        var row = document.createElement('div');
        row.className = 'faq-edit-row';
        row.innerHTML = '<label class="field"><span>질문</span><input type="text" data-faq-q maxlength="120" placeholder="예: 주차는 어디에 하나요?"></label>' +
          '<label class="field"><span>답변</span><textarea rows="2" data-faq-a maxlength="600" placeholder="답변을 적어 줘"></textarea></label>' +
          '<button class="link-btn danger" type="button" data-faq-remove>이 질문 빼기</button>';
        listEl.appendChild(row);
        var firstInput = row.querySelector('[data-faq-q]');
        if (firstInput) firstInput.focus();
      }
      return;
    }

    var faqRemove = e.target.closest('[data-faq-remove]');
    if (faqRemove) {
      var faqRow = faqRemove.closest('.faq-edit-row');
      if (faqRow) faqRow.parentNode.removeChild(faqRow);
      return;
    }

    var publicSave = e.target.closest('[data-public-save]');
    if (publicSave) { savePublicSettings(); return; }

    var confirmOk = e.target.closest('#confirmOk');
    if (confirmOk) {
      if (confirmHandler) {
        confirmOk.disabled = true;
        var p = confirmHandler();
        if (p && p.then) p.then(function () { confirmOk.disabled = false; }, function () { confirmOk.disabled = false; });
        else confirmOk.disabled = false;
      }
      return;
    }

    var choice = e.target.closest('[data-choice]');
    if (choice) { quiz.choose(Number(choice.getAttribute('data-choice'))); return; }

    var signupBtn = e.target.closest('[data-signup]');
    if (signupBtn) { toggleSignup(signupBtn.getAttribute('data-signup')); return; }

    var pick = e.target.closest('[data-pick]');
    if (pick) { pickCrew(pick.getAttribute('data-pick')); return; }

    var attendBtn = e.target.closest('[data-attend]');
    if (attendBtn) { attend(attendBtn.getAttribute('data-attend'), 1); return; }

    var filter = e.target.closest('[data-filter]');
    if (filter) {
      archiveFilter = filter.getAttribute('data-filter');
      renderArchive();
      return;
    }

  });

  /* 회원가입 약관 동의: 전체 동의 ↔ 개별 체크 동기화 */
  document.addEventListener('change', function (e) {
    var attEl = e.target.closest ? e.target.closest('[data-attend-check]') : null;
    if (attEl) {
      var pair = (attEl.getAttribute('data-attend-check') || '').split('|');
      if (pair.length === 2) toggleAttendance(pair[0], pair[1], attEl.checked);
      return;
    }
    var id = e.target && e.target.id;
    if (id === 'agreeAll') {
      var on = !!e.target.checked;
      ['agreeTerms', 'agreePrivacy'].forEach(function (key) {
        var el = $('#' + key);
        if (el) el.checked = on;
      });
      return;
    }
    if (id === 'agreeTerms' || id === 'agreePrivacy') {
      var all = $('#agreeAll');
      var t = $('#agreeTerms');
      var p = $('#agreePrivacy');
      if (all && t && p) all.checked = !!(t.checked && p.checked);
    }
  });

  document.addEventListener('submit', function (e) {
    if (e.target.id === 'loginForm') {
      e.preventDefault();
      var loginId = $('#loginUsername').value.trim();
      var loginPw = $('#loginPassword').value;
      if (!loginId || !loginPw) {
        var err = $('#loginError');
        err.textContent = '아이디와 비밀번호를 모두 입력해 줘.';
        err.hidden = false;
        return;
      }
      doLogin(loginId, loginPw);
      return;
    }

    if (e.target.id === 'signupForm') {
      e.preventDefault();
      doSignup(e.target);
      return;
    }

    if (e.target.id === 'entityForm') {
      e.preventDefault();
      if (!formHandler) return;
      var errEl = $('#entityError');
      var btn = $('#entitySubmit');
      var label = btn ? btn.textContent : '';
      errEl.hidden = true;
      if (btn) { btn.disabled = true; btn.textContent = '저장 중…'; }
      var result;
      try {
        result = formHandler(collectForm(e.target));
      } catch (err) {
        result = Promise.reject(err);
      }
      Promise.resolve(result).catch(function (err) {
        errEl.textContent = (err && err.message) || '저장하지 못했어.';
        errEl.hidden = false;
      }).then(function () {
        if (btn) { btn.disabled = false; btn.textContent = label; }
      });
      return;
    }

    if (e.target.id === 'inquiryForm') {
      e.preventDefault();
      submitInquiry(e.target);
      return;
    }

    if (e.target.id === 'aboutForm') {
      e.preventDefault();
      saveAboutForm(e.target);
      return;
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (!$('#photoModal').hidden) { closePhotoModal(); return; }
    if (!$('#legalModal').hidden) { closeLegal(); return; }
    if (!$('#confirmModal').hidden) { closeConfirm(); return; }
    if (!$('#formModal').hidden) { closeFormModal(); return; }
    if (!$('#loginModal').hidden) closeLogin();
  });

  /* ----------------------------- 시작 ----------------------------- */
  function firstLoadNotice() {
    var el = $('#homeRecentGrid');
    if (el) el.innerHTML = '<p class="recent-empty"><span aria-hidden="true">⏳</span> 마을 소식을 불러오는 중이야…</p>';
  }

  function init() {
    renderHeroCrew();
    renderIntroCrew();
    renderTopbar();
    renderGuide();
    firstLoadNotice();

    refresh()
      .catch(function () { useFallback(); })
      .then(function () {
        state.loaded = true;
        renderAll();
        if (!state.online) {
          toast('서버에 연결하지 못했어. 잠시 뒤 새로고침해 줘.');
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
