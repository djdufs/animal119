/**
 * animal 119 API · Cloudflare Worker
 * D1(animal119-db) + R2(animal119-media)
 *
 * 인증: POST /api/login → 세션 토큰 발급, 이후 요청은 Authorization: Bearer <token>
 * 관리자 기능(/api/admin/*)은 members.is_admin = 1 인 대원만 사용할 수 있습니다.
 */

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,PATCH,PUT,DELETE,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Max-Age': '86400',
};

const CREWS = ['chick', 'bichon', 'firefighter', 'hamster', 'calico'];
const KINDS = ['회비', '후원', '지출', '물품'];
const CATEGORIES = ['보호소 봉사', '산책', '캠페인', '교육', '후원', '기타'];
const STATUSES = ['pending', 'active', 'rejected'];
const SCHEDULE_KINDS = ['봉사', '기획회의', '정기모임', '교육/기타'];
const ADMIN_ROLES = ['대표', '운영진'];

/* 아이디·비밀번호 규칙 (프론트 안내 문구와 반드시 같게 유지) */
const USERNAME_RE = /^[a-z0-9_]{4,20}$/;
const USERNAME_RULE = '아이디는 영문 소문자·숫자·밑줄(_)로 4~20자로 정해 주세요.';
const PASSWORD_RULE = '비밀번호는 영문과 숫자를 모두 넣어 8자 이상으로 정해 주세요.';
function normalizeUsername(value) {
  return String(value == null ? '' : value).trim().toLowerCase();
}
function strongPassword(value) {
  const pw = String(value == null ? '' : value);
  return pw.length >= 8 && /[A-Za-z]/.test(pw) && /\d/.test(pw);
}
/* password(신규) / pin(구버전 호환) 어느 쪽으로 와도 받아 줍니다. */
function passwordOf(body) {
  if (!body) return '';
  if (body.password != null && String(body.password) !== '') return String(body.password).slice(0, 72);
  if (body.pin != null && String(body.pin) !== '') return String(body.pin).slice(0, 72);
  return '';
}

/* 모임소개·히어로·푸터 문구 기본값 (site_settings 테이블, 대표가 직접 수정) */
const ABOUT_DEFAULTS = {
  heroKicker: '청년 자원봉사 · 반려문화',
  heroTitle: '어서 와,\nanimal 119 마을에!',
  heroDesc: '보호소 청소도, 산책도, 펫티켓 캠페인도.\n마음을 쓰는 청년들이 모여 만든 작은 마을이야.',
  introTitle: '동물을 좋아하는 마음으로\n동네를 조금 더 다정하게',
  introBody1: 'animal 119는 청년 자원봉사·반려문화 모임이야. 한 달에 두 번, 인천 지역 보호소를 찾아 청소와 산책을 돕고, 길에서 만난 반려인과 반려동물이 서로 편안한 마을을 만들기 위해 펫티켓 캠페인을 열어.',
  introBody2: '대원은 20~30대 청년 18명. 각자 본업이 있지만 주말마다 119처럼 달려가는 게 우리 방식이야.',
  act1Title: '보호소 봉사',
  act1Desc: '견사 청소, 물그릇 세척, 아이들 산책까지. 손이 필요한 곳에 손을 보태.',
  act2Title: '반려문화 캠페인',
  act2Desc: '목줄·배변봉투·펫티켓 안내. 서로의 산책이 편안해지도록 알려.',
  act3Title: '후원·나눔 연결',
  act3Desc: '사료와 담요 후원을 보호소에 투명하게 전달하고 정산을 공개해.',
  step1Title: '일정 확인 & 신청',
  step1Desc: '승인된 대원은 『대원 공간 → 봉사 일정』에서 날짜와 준비물을 확인하고 참여를 신청해.',
  step2Title: '카풀 타고 출동',
  step2Desc: '마전역·계산역에서 모여 차량 2~3대로 함께 이동해. 차비는 회비에서 정산.',
  step3Title: '도장 쾅',
  step3Desc: '봉사 후 『대원 공간 → 내 수첩』에 출동 도장이 찍혀. 모을수록 등급이 올라가.',
  joinNote: '반려동물을 좋아하는 마음만 있으면 돼. 봉사 경험은 없어도 괜찮아. 인스타그램 DM이나 아래 안내로 문의해 줘.',
  instagram: 'ani_mal119',
  email: 'animal119.crew@gmail.com',
  hoursNote: '1~2달에 1회 유동적 봉사 · 신입 문의 상시',
  notice: '신청은 봉사 3일 전까지! 정원이 차면 대기 명단으로 넘어가.',
  footerPlace: '인천 마전동',
  footerLead: '대표 권영진',
};
const ABOUT_FIELDS = Object.keys(ABOUT_DEFAULTS);

/* 대외용 FAQ 기본값 (site_settings 'faq_items' 에 JSON으로 저장, 관리자가 고침) */
const FAQ_DEFAULTS = [
  { q: '초보자도 참여할 수 있나요?', a: '봉사 경험이 없어도 괜찮아. 첫 봉사 때 대원이 옆에서 하나부터 알려 줘. 손이 필요한 일이 많아서 처음 온 사람도 바로 도와.' },
  { q: '혼자 신청해도 괜찮나요?', a: '혼자 오는 대원이 더 많아. 접수하면 카풀 자리를 같이 잡아 주고, 봉사 뒤엔 다 같이 사진 찍고 밥도 먹어.' },
  { q: '회비나 참가비가 있나요?', a: '참가비는 따로 없어. 모임 회비는 대원끼리 모아 투명하게 정산하고, 쓰임은 대원 공간의 회비 통장에 그대로 남겨. 자세한 금액은 문의할 때 안내해 줄게.' },
  { q: '주로 어떤 활동을 하나요?', a: '보호소 청소·산책 봉사, 반려문화 캠페인, 동물 관련 교육과 후원 나눔을 함께해. 일정은 한두 달에 한 번씩 열려.' },
  { q: '가입 절차는 어떻게 되나요?', a: '사이트에서 회원가입을 신청하면 대표가 확인해서 승인해 줘. 승인되면 로그인해서 대원 공간을 쓸 수 있어. 보통 하루 안에 확인해.' },
  { q: '봉사할 때 뭘 챙겨 가야 하나요?', a: '일정마다 준비물을 함께 알려 줘. 보통은 움직이기 편한 복장과 개인 물병이면 충분해.' },
];
const FAQ_MAX = 30;
const TIMELINE_MAX = 60;
const INQUIRY_STATUSES = ['pending', 'done'];

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...CORS },
  });
}
function fail(message, status = 400) {
  return json({ error: message }, status);
}

/* ------------------------------ 입력 검증 도구 ------------------------------ */
function str(value, max = 200) {
  return String(value == null ? '' : value).trim().slice(0, max);
}
function toInt(value, fallback = 0) {
  const n = parseInt(value, 10);
  return Number.isFinite(n) ? n : fallback;
}
function clampInt(value, fallback, min, max) {
  return Math.max(min, Math.min(max, toInt(value, fallback)));
}
function isDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(value || ''));
}
function todayISO() {
  return new Date().toISOString().slice(0, 10);
}
function newId(prefix) {
  return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
}

/* ------------------------------ 매핑 ------------------------------ */
function mapMember(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    username: row.username || '',
    role: row.role,
    admin: !!row.is_admin,
    crew: row.crew,
    joins: row.joins,
    hours: row.hours,
    joined: row.joined,
    status: row.status || 'active',
    memo: row.memo || '',
    createdAt: row.created_at || null,
  };
}
function mapSchedule(row, extra = {}) {
  let items = [];
  try { items = JSON.parse(row.items || '[]'); } catch (e) { items = []; }
  return {
    id: row.id,
    date: row.date,
    time: row.time,
    title: row.title,
    place: row.place,
    kind: SCHEDULE_KINDS.includes(row.kind) ? row.kind : '봉사',
    hours: row.hours == null ? 4 : row.hours,
    capacity: row.capacity,
    base: row.base,
    deadline: row.deadline || row.date,
    items,
    carpool: row.carpool || '',
    note: row.note || '',
    signupCount: extra.signupCount ?? row.base,
    signedUp: !!extra.signedUp,
    attended: !!extra.attended,
    attendanceCount: extra.attendanceCount || 0,
  };
}
function mapLedger(row) {
  return { id: row.id, date: row.date, title: row.title, amount: row.amount, kind: row.kind };
}
function mapArchive(row) {
  const keys = archiveKeysOf(row);
  const cover = row.photo_key && keys.indexOf(row.photo_key) !== -1 ? row.photo_key : (keys[0] || null);
  return {
    id: row.id, date: row.date, title: row.title, category: row.category,
    crew: row.crew, people: row.people, summary: row.summary,
    photoKey: cover,
    photoKeys: keys,
    photos: keys.map((k) => '/api/media/' + k),
  };
}
/* 앨범 사진 키 목록: 새 photo_keys(JSON 배열) 우선, 없으면 옛 photo_key 한 장 */
function archiveKeysOf(row) {
  if (!row) return [];
  let keys = [];
  try { keys = JSON.parse(row.photo_keys || '[]'); } catch (e) { keys = []; }
  if (!Array.isArray(keys)) keys = [];
  keys = keys.map((k) => String(k == null ? '' : k).trim()).filter(Boolean);
  if (!keys.length && row.photo_key) keys = [row.photo_key];
  return keys;
}
/* 요청 본문에서 사진 키 배열 추출(photoKeys / photos / photoKey 모두 허용) */
function archiveKeysFromBody(body) {
  if (!body) return [];
  let raw = null;
  if (Array.isArray(body.photoKeys)) raw = body.photoKeys;
  else if (Array.isArray(body.photos)) raw = body.photos;
  else if (body.photoKey) raw = [body.photoKey];
  if (!raw) return [];
  return raw.map((v) => mediaKeyOf(v)).filter(Boolean);
}
const MAX_ARCHIVE_PHOTOS = 10;
function mapSignup(row) {
  return {
    memberId: row.member_id,
    name: row.name,
    role: row.role,
    crew: row.crew,
    appliedAt: row.created_at || null,
  };
}

/* ------------------------------ 데이터 묶음 ------------------------------ */
async function loadSchedules(env, memberId) {
  const { results } = await env.DB.prepare(
    `SELECT s.*, (SELECT COUNT(*) FROM signups g WHERE g.schedule_id = s.id) AS extra_count,
            (SELECT COUNT(*) FROM signups g WHERE g.schedule_id = s.id AND g.member_id = ?1) AS mine,
            (SELECT COUNT(*) FROM schedule_attendance a WHERE a.schedule_id = s.id) AS att_count,
            (SELECT COUNT(*) FROM schedule_attendance a WHERE a.schedule_id = s.id AND a.member_id = ?1) AS mine_att
     FROM schedules s ORDER BY s.date ASC`
  ).bind(memberId || '').all();
  return (results || []).map((r) =>
    mapSchedule(r, {
      signupCount: r.base + (r.extra_count || 0),
      signedUp: (r.mine || 0) > 0,
      attended: (r.mine_att || 0) > 0,
      attendanceCount: r.att_count || 0,
    })
  );
}
async function loadAllAttendance(env) {
  const { results } = await env.DB.prepare('SELECT schedule_id, member_id, hours FROM schedule_attendance ORDER BY created_at ASC').all();
  const map = {};
  (results || []).forEach((row) => {
    if (!map[row.schedule_id]) map[row.schedule_id] = [];
    map[row.schedule_id].push({ memberId: row.member_id, hours: row.hours });
  });
  return map;
}
async function loadAttendance(env, scheduleId) {
  const { results } = await env.DB.prepare(
    'SELECT a.member_id, a.hours, m.name, m.role FROM schedule_attendance a JOIN members m ON m.id = a.member_id WHERE a.schedule_id = ?1 ORDER BY a.created_at ASC'
  ).bind(scheduleId).all();
  return (results || []).map((r) => ({ memberId: r.member_id, hours: r.hours, name: r.name, role: r.role }));
}
async function loadArchives(env) {
  const { results } = await env.DB.prepare('SELECT * FROM archives ORDER BY date DESC').all();
  return (results || []).map(mapArchive);
}
async function loadLedger(env) {
  const { results } = await env.DB.prepare('SELECT * FROM ledger ORDER BY date DESC, created_at DESC').all();
  return (results || []).map(mapLedger);
}
async function loadMembers(env, opts) {
  const onlyActive = !!(opts && opts.onlyActive);
  const sql = onlyActive
    ? "SELECT * FROM members WHERE status = 'active' ORDER BY is_admin DESC, name ASC"
    : "SELECT * FROM members ORDER BY CASE status WHEN 'pending' THEN 0 WHEN 'active' THEN 1 ELSE 2 END, is_admin DESC, name ASC";
  const { results } = await env.DB.prepare(sql).all();
  return (results || []).map(mapMember);
}
async function loadSignups(env, scheduleId) {
  const { results } = await env.DB.prepare(
    `SELECT g.member_id, g.created_at, m.name, m.role, m.crew
     FROM signups g JOIN members m ON m.id = g.member_id
     WHERE g.schedule_id = ?1 ORDER BY g.created_at ASC`
  ).bind(scheduleId).all();
  return (results || []).map(mapSignup);
}
async function loadAllSignups(env) {
  const { results } = await env.DB.prepare(
    `SELECT g.schedule_id, g.member_id, g.created_at, m.name, m.role, m.crew
     FROM signups g JOIN members m ON m.id = g.member_id
     ORDER BY g.created_at ASC`
  ).all();
  const map = {};
  (results || []).forEach((row) => {
    if (!map[row.schedule_id]) map[row.schedule_id] = [];
    map[row.schedule_id].push(mapSignup(row));
  });
  return map;
}
async function summary(env) {
  const balanceRow = await env.DB.prepare('SELECT COALESCE(SUM(amount),0) AS balance FROM ledger').first();
  const memberRow = await env.DB.prepare('SELECT COUNT(*) AS cnt, COALESCE(SUM(hours),0) AS hours FROM members').first();
  const nextRow = await env.DB.prepare("SELECT date, title FROM schedules WHERE date >= date('now') ORDER BY date ASC LIMIT 1").first();
  return {
    balance: balanceRow ? balanceRow.balance : 0,
    memberCount: memberRow ? memberRow.cnt : 0,
    totalHours: memberRow ? memberRow.hours : 0,
    next: nextRow ? { date: nextRow.date, title: nextRow.title } : null,
  };
}
async function adminCount(env) {
  const row = await env.DB.prepare('SELECT COUNT(*) AS cnt FROM members WHERE is_admin = 1').first();
  return row ? row.cnt : 0;
}

/* ------------------------------ 모임소개 문구 ------------------------------ */
async function loadAbout(env) {
  const about = { ...ABOUT_DEFAULTS };
  try {
    const { results } = await env.DB.prepare('SELECT key, value FROM site_settings').all();
    (results || []).forEach((row) => {
      if (Object.prototype.hasOwnProperty.call(about, row.key) && row.value != null) about[row.key] = row.value;
    });
  } catch (e) { /* site_settings 테이블이 아직 없으면 기본 문구 */ }
  return about;
}
async function saveAbout(env, patch) {
  const stmts = [];
  ABOUT_FIELDS.forEach((key) => {
    if (!Object.prototype.hasOwnProperty.call(patch, key)) return;
    stmts.push(
      env.DB.prepare(
        `INSERT INTO site_settings (key, value, updated_at) VALUES (?1, ?2, datetime('now'))
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`
      ).bind(key, str(patch[key], 2000))
    );
  });
  if (stmts.length) await env.DB.batch(stmts);
  return loadAbout(env);
}

/* ------------------------------ 대외용 설정 (FAQ · 임팩트 · 타임라인) ------------------------------ */
async function getSetting(env, key, fallback) {
  try {
    const row = await env.DB.prepare('SELECT value FROM site_settings WHERE key = ?1').bind(key).first();
    if (!row || row.value == null || row.value === '') return fallback;
    return JSON.parse(row.value);
  } catch (e) { return fallback; }
}
async function setSetting(env, key, value) {
  await env.DB.prepare(
    `INSERT INTO site_settings (key, value, updated_at) VALUES (?1, ?2, datetime('now'))
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`
  ).bind(key, JSON.stringify(value)).run();
}
function cleanFaqItem(item) {
  if (!item || typeof item !== 'object') return null;
  const q = str(item.q, 120);
  const a = str(item.a, 600);
  if (!q || !a) return null;
  return { q, a };
}
async function loadFaqs(env) {
  const saved = await getSetting(env, 'faq_items', null);
  if (!Array.isArray(saved) || !saved.length) return FAQ_DEFAULTS.map((f) => ({ ...f }));
  const list = saved.map(cleanFaqItem).filter(Boolean).slice(0, FAQ_MAX);
  return list.length ? list : FAQ_DEFAULTS.map((f) => ({ ...f }));
}

const IMPACT_ZERO = { hours: 0, activities: 0, partners: 0 };
function cleanImpactBase(value) {
  const src = value && typeof value === 'object' ? value : {};
  return {
    hours: clampInt(src.hours, 0, 0, 999999),
    activities: clampInt(src.activities, 0, 0, 999999),
    partners: clampInt(src.partners, 0, 0, 9999),
  };
}
/* 누적 임팩트: 실제 DB 집계(출석 시간·지난 일정 수·함께한 장소) + 관리자 보정값(기본 0).
   회비 금액·잔액은 절대 포함하지 않습니다. */
async function loadImpact(env) {
  let row = null;
  try {
    row = await env.DB.prepare(
      `SELECT
         (SELECT COALESCE(SUM(hours),0) FROM schedule_attendance) AS att_hours,
         (SELECT COUNT(*) FROM schedules WHERE date <= date('now')) AS past_events,
         (SELECT COUNT(DISTINCT place) FROM schedules
            WHERE date <= date('now') AND place IS NOT NULL AND TRIM(place) <> ''
              AND UPPER(TRIM(place)) NOT IN ('ZOOM', '온라인')) AS places,
         (SELECT MIN(joined) FROM members) AS since`
    ).first();
  } catch (e) { row = null; }
  const base = cleanImpactBase(await getSetting(env, 'impact_base', IMPACT_ZERO));
  const computed = {
    hours: row ? toInt(row.att_hours, 0) : 0,
    activities: row ? toInt(row.past_events, 0) : 0,
    partners: row ? toInt(row.places, 0) : 0,
  };
  return {
    hours: computed.hours + base.hours,
    activities: computed.activities + base.activities,
    partners: computed.partners + base.partners,
    since: row && row.since ? String(row.since).slice(0, 4) : '',
    base,
    computed,
  };
}

function cleanYm(value) {
  const raw = str(value, 7);
  if (/^\d{4}-\d{2}$/.test(raw)) return raw;
  if (/^\d{4}$/.test(raw)) return raw;
  return '';
}
function mapTimeline(row) {
  return {
    id: row.id,
    ym: row.ym || '',
    title: row.title || '',
    description: row.description || '',
    icon: row.icon || '🐾',
    sort: toInt(row.sort, 0),
  };
}
async function loadTimelines(env) {
  try {
    const { results } = await env.DB.prepare(
      'SELECT * FROM timelines ORDER BY ym DESC, sort ASC, created_at DESC'
    ).all();
    return (results || []).map(mapTimeline);
  } catch (e) { return []; }
}

/* ------------------------------ 간편 문의함 ------------------------------ */
async function handleInquiryCreate(request, env) {
  const body = await readJson(request);
  if (!body) return fail('요청 형식이 올바르지 않아요.', 422);
  /* 숨김 허니팟: 봇이 채우면 저장하지 않고 접수된 것처럼 응답합니다. */
  if (str(body.website, 200)) return json({ ok: true, message: '문의를 접수했어요.' }, 201);

  const name = str(body.name, 20);
  const contact = str(body.contact, 100);
  const message = str(body.message, 1000);
  if (!name) return fail('이름이나 닉네임을 입력해 주세요.', 422);
  if (contact.length < 3) return fail('연락받을 수단(카톡 ID·연락처·이메일)을 적어 주세요.', 422);
  if (message.length < 5) return fail('문의 내용을 5자 이상 적어 주세요.', 422);
  if (body.agreed !== true) return fail('개인정보 수집·이용에 동의해 주세요.', 422);

  const recent = await env.DB.prepare(
    "SELECT COUNT(*) AS cnt FROM inquiries WHERE created_at > datetime('now','-10 minutes')"
  ).first();
  if ((recent ? recent.cnt : 0) >= 20) return fail('문의가 잠시 몰렸어요. 몇 분 뒤에 다시 남겨 주세요.', 429);

  const id = newId('q');
  await env.DB.prepare(
    `INSERT INTO inquiries (id, name, contact, message, status, admin_note, agreed_at)
     VALUES (?1, ?2, ?3, ?4, 'pending', '', datetime('now'))`
  ).bind(id, name, contact, message).run();
  return json({ ok: true, id, message: '문의를 접수했어요. 확인하고 답장할게요!' }, 201);
}

function mapInquiry(row) {
  return {
    id: row.id,
    name: row.name,
    contact: row.contact,
    message: row.message,
    status: row.status === 'done' ? 'done' : 'pending',
    adminNote: row.admin_note || '',
    createdAt: row.created_at || null,
  };
}
async function loadInquiries(env) {
  const { results } = await env.DB.prepare(
    'SELECT * FROM inquiries ORDER BY CASE status WHEN \'pending\' THEN 0 ELSE 1 END, created_at DESC'
  ).all();
  return (results || []).map(mapInquiry);
}
async function handleAdminInquiries(request, env) {
  const guard = await requireAdmin(request, env);
  if (guard.error) return guard.error;
  const inquiries = await loadInquiries(env);
  return json({ inquiries, pendingCount: inquiries.filter((i) => i.status === 'pending').length });
}
async function handleAdminInquiryUpdate(request, env, inquiryId) {
  const guard = await requireAdmin(request, env);
  if (guard.error) return guard.error;
  const body = await readJson(request);
  if (!body) return fail('요청 형식이 올바르지 않아요.', 422);
  const target = await env.DB.prepare('SELECT * FROM inquiries WHERE id = ?1').bind(inquiryId).first();
  if (!target) return fail('문의를 찾을 수 없어요.', 404);

  const sets = [];
  const values = [];
  const has = (key) => Object.prototype.hasOwnProperty.call(body, key);
  if (has('status')) {
    if (!INQUIRY_STATUSES.includes(body.status)) return fail('상태 값을 확인해 주세요.', 422);
    sets.push('status = ?'); values.push(body.status);
  }
  if (has('adminNote')) { sets.push('admin_note = ?'); values.push(str(body.adminNote, 500)); }
  if (!sets.length) return fail('바꿀 내용이 없어요.', 422);
  await env.DB.prepare(`UPDATE inquiries SET ${sets.join(', ')} WHERE id = ?`).bind(...values, inquiryId).run();

  const inquiries = await loadInquiries(env);
  return json({
    ok: true,
    inquiry: inquiries.filter((i) => i.id === inquiryId)[0] || null,
    inquiries,
    pendingCount: inquiries.filter((i) => i.status === 'pending').length,
  });
}
async function handleAdminInquiryDelete(request, env, inquiryId) {
  const guard = await requireAdmin(request, env);
  if (guard.error) return guard.error;
  const target = await env.DB.prepare('SELECT id FROM inquiries WHERE id = ?1').bind(inquiryId).first();
  if (!target) return fail('문의를 찾을 수 없어요.', 404);
  await env.DB.prepare('DELETE FROM inquiries WHERE id = ?1').bind(inquiryId).run();
  const inquiries = await loadInquiries(env);
  return json({
    ok: true, deleted: inquiryId, inquiries,
    pendingCount: inquiries.filter((i) => i.status === 'pending').length,
  });
}

/* ------------------------------ 관리자 · 대외 설정 ------------------------------ */
async function handleAdminPublicSettings(request, env) {
  const guard = await requireAdmin(request, env);
  if (guard.error) return guard.error;
  const [faqs, timelines, impact] = await Promise.all([loadFaqs(env), loadTimelines(env), loadImpact(env)]);
  return json({ faqs, timelines, impact });
}

async function handleAdminPublicSettingsUpdate(request, env) {
  const guard = await requireAdmin(request, env);
  if (guard.error) return guard.error;
  const body = await readJson(request);
  if (!body) return fail('요청 형식이 올바르지 않아요.', 422);

  if (Object.prototype.hasOwnProperty.call(body, 'faqs')) {
    if (!Array.isArray(body.faqs)) return fail('FAQ 목록 형식을 확인해 주세요.', 422);
    if (body.faqs.length > FAQ_MAX) return fail(`FAQ는 최대 ${FAQ_MAX}개까지 넣을 수 있어요.`, 422);
    const list = body.faqs.map(cleanFaqItem).filter(Boolean);
    if (!list.length) return fail('FAQ는 한 개 이상 남겨 주세요.', 422);
    await setSetting(env, 'faq_items', list);
  }
  if (Object.prototype.hasOwnProperty.call(body, 'impactBase')) {
    await setSetting(env, 'impact_base', cleanImpactBase(body.impactBase));
  }

  const [faqs, timelines, impact] = await Promise.all([loadFaqs(env), loadTimelines(env), loadImpact(env)]);
  return json({ ok: true, faqs, timelines, impact });
}

async function handleAdminTimelineCreate(request, env) {
  const guard = await requireAdmin(request, env);
  if (guard.error) return guard.error;
  const body = await readJson(request);
  if (!body) return fail('요청 형식이 올바르지 않아요.', 422);
  const ym = cleanYm(body.ym);
  const title = str(body.title, 80);
  if (!ym) return fail('연도·월을 YYYY-MM 형식으로 적어 주세요.', 422);
  if (!title) return fail('이정표 제목을 입력해 주세요.', 422);
  const total = await env.DB.prepare('SELECT COUNT(*) AS cnt FROM timelines').first();
  if ((total ? total.cnt : 0) >= TIMELINE_MAX) return fail(`발자취는 최대 ${TIMELINE_MAX}개까지 넣을 수 있어요.`, 422);

  const id = newId('t');
  await env.DB.prepare(
    'INSERT INTO timelines (id, ym, title, description, icon, sort) VALUES (?1, ?2, ?3, ?4, ?5, ?6)'
  ).bind(id, ym, title, str(body.description, 300), str(body.icon, 4) || '🐾', clampInt(body.sort, 0, -999, 999)).run();
  const timelines = await loadTimelines(env);
  return json({ ok: true, id, timelines });
}

async function handleAdminTimelineUpdate(request, env, timelineId) {
  const guard = await requireAdmin(request, env);
  if (guard.error) return guard.error;
  const body = await readJson(request);
  if (!body) return fail('요청 형식이 올바르지 않아요.', 422);
  const target = await env.DB.prepare('SELECT * FROM timelines WHERE id = ?1').bind(timelineId).first();
  if (!target) return fail('발자취 항목을 찾을 수 없어요.', 404);

  const sets = [];
  const values = [];
  const has = (key) => Object.prototype.hasOwnProperty.call(body, key);
  if (has('ym')) {
    const ym = cleanYm(body.ym);
    if (!ym) return fail('연도·월을 YYYY-MM 형식으로 적어 주세요.', 422);
    sets.push('ym = ?'); values.push(ym);
  }
  if (has('title')) {
    const title = str(body.title, 80);
    if (!title) return fail('이정표 제목을 비울 수 없어요.', 422);
    sets.push('title = ?'); values.push(title);
  }
  if (has('description')) { sets.push('description = ?'); values.push(str(body.description, 300)); }
  if (has('icon')) { sets.push('icon = ?'); values.push(str(body.icon, 4) || '🐾'); }
  if (has('sort')) { sets.push('sort = ?'); values.push(clampInt(body.sort, target.sort, -999, 999)); }
  if (!sets.length) return fail('바꿀 내용이 없어요.', 422);
  await env.DB.prepare(`UPDATE timelines SET ${sets.join(', ')} WHERE id = ?`).bind(...values, timelineId).run();

  const timelines = await loadTimelines(env);
  return json({ ok: true, timeline: timelines.filter((t) => t.id === timelineId)[0] || null, timelines });
}

async function handleAdminTimelineDelete(request, env, timelineId) {
  const guard = await requireAdmin(request, env);
  if (guard.error) return guard.error;
  const target = await env.DB.prepare('SELECT id FROM timelines WHERE id = ?1').bind(timelineId).first();
  if (!target) return fail('발자취 항목을 찾을 수 없어요.', 404);
  await env.DB.prepare('DELETE FROM timelines WHERE id = ?1').bind(timelineId).run();
  const timelines = await loadTimelines(env);
  return json({ ok: true, deleted: timelineId, timelines });
}

/* ------------------------------ 인증 ------------------------------ */
async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
async function currentMember(request, env) {
  const auth = request.headers.get('Authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!token) return null;
  const row = await env.DB.prepare(
    `SELECT m.* FROM sessions s JOIN members m ON m.id = s.member_id WHERE s.token = ?1`
  ).bind(token).first();
  return row || null;
}
async function requireAdmin(request, env) {
  const me = await currentMember(request, env);
  if (!me) return { error: fail('로그인이 필요해요.', 401) };
  if (!me.is_admin) return { error: fail('대표만 사용할 수 있는 기능이에요.', 403) };
  return { me };
}

/* ------------------------------ 공개 / 세션 ------------------------------ */
/* 대외용 공개 데이터는 about(모임소개 문구)과 archives(추억앨범) 뿐입니다.
   schedules(봉사 일정)·ledger(회비 통장)·members(대원 목록)·summary(회비 잔액)는
   비로그인 응답에 절대 싣지 않습니다. 대원은 /api/session 으로 받아 갑니다. */
async function handlePublic(env) {
  const [archives, about, faqs, timelines, impact] = await Promise.all([
    loadArchives(env), loadAbout(env), loadFaqs(env), loadTimelines(env), loadImpact(env),
  ]);
  return json({ archives, about, faqs, timelines, impact });
}

async function handleLogin(request, env) {
  const body = await readJson(request);
  if (!body) return fail('요청 형식이 올바르지 않아요.');
  /* 아이디 + 비밀번호로 로그인. 예전에 이름 + 4자리 PIN으로 쓰던 계정도
     그대로 들어올 수 있게 username(없으면 이름)과 기존 pin_hash를 함께 받아 줍니다. */
  const ident = String(body.username || body.name || '').trim();
  const password = passwordOf(body);
  if (!ident || !password) return fail('아이디와 비밀번호를 모두 입력해 주세요.', 422);

  const row = await env.DB.prepare(
    `SELECT * FROM members
     WHERE lower(username) = lower(?1) OR name = ?1
     ORDER BY CASE WHEN lower(username) = lower(?1) THEN 0 ELSE 1 END
     LIMIT 1`
  ).bind(ident).first();
  if (!row) return fail('아이디 또는 비밀번호가 맞지 않아요.', 401);
  const hash = await sha256('animal119:' + password);
  if (hash !== row.pin_hash) return fail('아이디 또는 비밀번호가 맞지 않아요.', 401);

  const status = row.status || 'active';
  if (status === 'pending') {
    return json({ error: 'pending', code: 'pending', message: '대표 승인 대기 중이야!' }, 403);
  }
  if (status !== 'active') {
    return json({ error: '이용할 수 없는 계정이에요. 대표에게 문의해 주세요.', code: 'blocked' }, 403);
  }

  const token = crypto.randomUUID() + crypto.randomUUID().replace(/-/g, '');
  await env.DB.prepare('INSERT INTO sessions (token, member_id) VALUES (?1, ?2)').bind(token, row.id).run();

  const [schedules, ledger, archives, members, sum, about, faqs, timelines, impact] = await Promise.all([
    loadSchedules(env, row.id), loadLedger(env), loadArchives(env),
    loadMembers(env, row.is_admin ? {} : { onlyActive: true }), summary(env), loadAbout(env),
    loadFaqs(env), loadTimelines(env), loadImpact(env),
  ]);
  return json({ token, member: mapMember(row), members, schedules, ledger, archives, summary: sum, about, faqs, timelines, impact });
}

async function handleSignup(request, env) {
  const body = await readJson(request);
  if (!body) return fail('요청 형식이 올바르지 않아요.');
  const name = str(body.name, 20);
  const username = normalizeUsername(body.username);
  const password = passwordOf(body);
  const crew = CREWS.includes(body.crew) ? body.crew : 'chick';
  const memo = str(body.memo, 200);
  const agreedTerms = body.agreedTerms === true;
  const agreedPrivacy = body.agreedPrivacy === true;
  if (!name) return fail('이름을 입력해 주세요.', 422);
  if (!USERNAME_RE.test(username)) return fail(USERNAME_RULE, 422);
  if (!strongPassword(password)) return fail(PASSWORD_RULE, 422);
  if (!agreedTerms || !agreedPrivacy) return fail('이용약관과 개인정보 수집 및 이용에 모두 동의해야 가입할 수 있어요.', 400);

  const dupUser = await env.DB.prepare('SELECT id, status FROM members WHERE lower(username) = ?1').bind(username).first();
  if (dupUser) {
    if ((dupUser.status || 'active') === 'pending') return fail('이미 가입 신청한 아이디야. 대표 승인을 기다려 줘.', 409);
    return fail('이미 사용 중인 아이디예요. 다른 아이디로 신청해 줘.', 409);
  }

  const dup = await env.DB.prepare('SELECT id, status FROM members WHERE name = ?1').bind(name).first();
  if (dup) {
    if ((dup.status || 'active') === 'pending') return fail('이미 가입 신청한 이름이야. 대표 승인을 기다려 줘.', 409);
    return fail('이미 같은 이름의 대원이 있어요. 대표에게 문의해 줘.', 409);
  }

  const id = newId('m');
  const pinHash = await sha256('animal119:' + password);
  await env.DB.prepare(
    `INSERT INTO members (id, name, username, pin_hash, role, is_admin, crew, joins, hours, joined, status, memo, agreed_at)
     VALUES (?1,?2,?3,?4,?5,0,?6,0,0,?7,'pending',?8,datetime('now'))`
  ).bind(id, name, username, pinHash, '일반 대원', crew, todayISO(), memo).run();

  const row = await env.DB.prepare('SELECT * FROM members WHERE id = ?1').bind(id).first();
  return json({
    ok: true,
    status: 'pending',
    message: '가입 신청 완료! 대표 승인 후 로그인할 수 있어.',
    member: mapMember(row),
  }, 201);
}

async function handleSession(request, env) {
  const me = await currentMember(request, env);
  if (!me) return fail('세션이 만료됐어요. 다시 로그인해 주세요.', 401);
  if ((me.status || 'active') !== 'active') return fail('이용할 수 없는 계정이에요. 대표에게 문의해 주세요.', 403);
  const [schedules, ledger, archives, members, sum, about, faqs, timelines, impact] = await Promise.all([
    loadSchedules(env, me.id), loadLedger(env), loadArchives(env),
    loadMembers(env, me.is_admin ? {} : { onlyActive: true }), summary(env), loadAbout(env),
    loadFaqs(env), loadTimelines(env), loadImpact(env),
  ]);
  return json({ member: mapMember(me), members, schedules, ledger, archives, summary: sum, about, faqs, timelines, impact });
}

async function handleLogout(request, env) {
  const auth = request.headers.get('Authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (token) await env.DB.prepare('DELETE FROM sessions WHERE token = ?1').bind(token).run();
  return json({ ok: true });
}

/* 대원 본인의 신청 현황만 돌려 주는 호환 엔드포인트. 신청자 명단은 대표만 봅니다. */
async function handleMemberSignups(request, env) {
  const me = await currentMember(request, env);
  if (!me) return fail('로그인이 필요해요.', 401);
  if ((me.status || 'active') !== 'active') return fail('이용할 수 없는 계정이에요. 대표에게 문의해 주세요.', 403);
  const schedules = await loadSchedules(env, me.id);
  return json({
    schedules: schedules.map((s) => ({
      scheduleId: s.id, title: s.title, date: s.date, time: s.time,
      capacity: s.capacity, signupCount: s.signupCount, signedUp: s.signedUp,
    })),
  });
}

async function handleCharacter(request, env) {
  const me = await currentMember(request, env);
  if (!me) return fail('로그인이 필요해요.', 401);
  const body = await readJson(request);
  const crew = body && body.crew;
  if (!CREWS.includes(crew)) return fail('없는 크루예요.', 422);
  await env.DB.prepare('UPDATE members SET crew = ?1 WHERE id = ?2').bind(crew, me.id).run();
  return json({ ok: true, crew });
}

async function handleApply(request, env) {
  const me = await currentMember(request, env);
  if (!me) return fail('로그인이 필요해요.', 401);
  const body = await readJson(request);
  const id = body && String(body.scheduleId || '');
  const sched = await env.DB.prepare('SELECT * FROM schedules WHERE id = ?1').bind(id).first();
  if (!sched) return fail('일정을 찾을 수 없어요.', 404);

  const existing = await env.DB.prepare(
    'SELECT 1 AS x FROM signups WHERE schedule_id = ?1 AND member_id = ?2'
  ).bind(id, me.id).first();

  if (existing) {
    await env.DB.prepare('DELETE FROM signups WHERE schedule_id = ?1 AND member_id = ?2').bind(id, me.id).run();
  } else {
    const cntRow = await env.DB.prepare('SELECT COUNT(*) AS cnt FROM signups WHERE schedule_id = ?1').bind(id).first();
    if ((cntRow ? cntRow.cnt : 0) + sched.base >= sched.capacity) {
      return fail('정원이 마감됐어요.', 409);
    }
    await env.DB.prepare('INSERT INTO signups (schedule_id, member_id) VALUES (?1, ?2)').bind(id, me.id).run();
  }

  const after = await env.DB.prepare('SELECT COUNT(*) AS cnt FROM signups WHERE schedule_id = ?1').bind(id).first();
  return json({ ok: true, signedUp: !existing, signupCount: sched.base + (after ? after.cnt : 0) });
}

/* ------------------------------ 관리자 · 계정 ------------------------------ */
async function handleAdminMembers(request, env) {
  const guard = await requireAdmin(request, env);
  if (guard.error) return guard.error;
  const [members, sum] = await Promise.all([loadMembers(env), summary(env)]);
  const pending = members.filter((m) => m.status === 'pending');
  return json({ members, summary: sum, me: mapMember(guard.me), pendingCount: pending.length });
}

async function handleAdminAbout(request, env) {
  const guard = await requireAdmin(request, env);
  if (guard.error) return guard.error;
  return json({ about: await loadAbout(env) });
}

async function handleAdminAboutUpdate(request, env) {
  const guard = await requireAdmin(request, env);
  if (guard.error) return guard.error;
  const body = await readJson(request);
  if (!body) return fail('요청 형식이 올바르지 않아요.');
  const patch = body.about && typeof body.about === 'object' ? body.about : body;
  const about = await saveAbout(env, patch);
  return json({ ok: true, about });
}

async function handleAdminMemberCreate(request, env) {
  const guard = await requireAdmin(request, env);
  if (guard.error) return guard.error;
  const body = await readJson(request);
  if (!body) return fail('요청 형식이 올바르지 않아요.');

  const name = str(body.name, 20);
  const username = normalizeUsername(body.username);
  const password = passwordOf(body);
  if (!name) return fail('이름을 입력해 주세요.', 422);
  if (!USERNAME_RE.test(username)) return fail(USERNAME_RULE, 422);
  if (!strongPassword(password)) return fail(PASSWORD_RULE, 422);

  const dupUser = await env.DB.prepare('SELECT id FROM members WHERE lower(username) = ?1').bind(username).first();
  if (dupUser) return fail('이미 사용 중인 아이디예요.', 409);

  const dup = await env.DB.prepare('SELECT id FROM members WHERE name = ?1').bind(name).first();
  if (dup) return fail('같은 이름의 대원이 이미 있어요.', 409);

  const id = newId('m');
  const role = str(body.role, 20) || '일반 대원';
  const crew = CREWS.includes(body.crew) ? body.crew : 'chick';
  /* 대표·운영진은 관리자 권한을 자동으로 갖고, 일반 대원은 관리자 권한이 없다. */
  const isAdmin = ADMIN_ROLES.indexOf(role) !== -1 ? 1 : 0;
  const status = STATUSES.includes(body.status) ? body.status : 'active';
  const memo = str(body.memo, 200);
  const joins = clampInt(body.joins, 0, 0, 9999);
  const hours = clampInt(body.hours, 0, 0, 99999);
  const joined = isDate(body.joined) ? body.joined : todayISO();
  const pinHash = await sha256('animal119:' + password);

  await env.DB.prepare(
    `INSERT INTO members (id, name, username, pin_hash, role, is_admin, crew, joins, hours, joined, status, memo)
     VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12)`
  ).bind(id, name, username, pinHash, role, isAdmin, crew, joins, hours, joined, status, memo).run();

  const row = await env.DB.prepare('SELECT * FROM members WHERE id = ?1').bind(id).first();
  const [members, sum] = await Promise.all([loadMembers(env), summary(env)]);
  return json({ ok: true, member: mapMember(row), members, summary: sum });
}

async function handleAdminMemberUpdate(request, env, memberId) {
  const guard = await requireAdmin(request, env);
  if (guard.error) return guard.error;
  const body = await readJson(request);
  if (!body) return fail('요청 형식이 올바르지 않아요.');

  const target = await env.DB.prepare('SELECT * FROM members WHERE id = ?1').bind(memberId).first();
  if (!target) return fail('대원을 찾을 수 없어요.', 404);

  const sets = [];
  const values = [];
  const has = (key) => Object.prototype.hasOwnProperty.call(body, key);

  if (has('name')) {
    const name = str(body.name, 20);
    if (!name) return fail('이름을 비울 수 없어요.', 422);
    if (name !== target.name) {
      const dup = await env.DB.prepare('SELECT id FROM members WHERE name = ?1 AND id <> ?2').bind(name, memberId).first();
      if (dup) return fail('같은 이름의 대원이 이미 있어요.', 409);
    }
    sets.push('name = ?'); values.push(name);
  }
  if (has('role')) {
    const role = str(body.role, 20) || '일반 대원';
    const nextAdmin = ADMIN_ROLES.indexOf(role) !== -1 ? 1 : 0;
    if (target.is_admin && !nextAdmin) {
      const cnt = await adminCount(env);
      if (cnt <= 1) return fail('관리자가 한 명은 남아 있어야 해요. 다른 대원을 먼저 관리자로 지정해 주세요.', 409);
    }
    sets.push('role = ?'); values.push(role);
    sets.push('is_admin = ?'); values.push(nextAdmin);
  }
  if (has('crew')) {
    if (!CREWS.includes(body.crew)) return fail('없는 크루예요.', 422);
    sets.push('crew = ?'); values.push(body.crew);
  }
  if (has('admin') && !has('role')) {
    const isAdmin = body.admin ? 1 : 0;
    if (target.is_admin && !isAdmin) {
      const cnt = await adminCount(env);
      if (cnt <= 1) return fail('관리자가 한 명은 남아 있어야 해요. 다른 대원을 먼저 관리자로 지정해 주세요.', 409);
    }
    sets.push('is_admin = ?'); values.push(isAdmin);
  }
  if (has('joins')) {
    sets.push('joins = ?'); values.push(clampInt(body.joins, target.joins, 0, 9999));
  }
  if (has('hours')) {
    sets.push('hours = ?'); values.push(clampInt(body.hours, target.hours, 0, 99999));
  }
  if (has('joined') && isDate(body.joined)) {
    sets.push('joined = ?'); values.push(body.joined);
  }
  if (has('status')) {
    if (!STATUSES.includes(body.status)) return fail('상태 값을 확인해 주세요.', 422);
    if (target.is_admin && body.status !== 'active') {
      const cnt = await adminCount(env);
      if (cnt <= 1) return fail('관리자가 한 명은 남아 있어야 해요. 다른 대원을 먼저 관리자로 지정해 주세요.', 409);
    }
    sets.push('status = ?'); values.push(body.status);
  }
  if (has('memo')) {
    sets.push('memo = ?'); values.push(str(body.memo, 200));
  }
  if (has('username')) {
    const username = normalizeUsername(body.username);
    if (!USERNAME_RE.test(username)) return fail(USERNAME_RULE, 422);
    if (username !== (target.username || '')) {
      const dup = await env.DB.prepare('SELECT id FROM members WHERE lower(username) = ?1 AND id <> ?2').bind(username, memberId).first();
      if (dup) return fail('이미 사용 중인 아이디예요.', 409);
    }
    sets.push('username = ?'); values.push(username);
  }
  if (has('password') || has('pin')) {
    const password = passwordOf(body);
    if (password) {
      if (!strongPassword(password)) return fail(PASSWORD_RULE, 422);
      sets.push('pin_hash = ?'); values.push(await sha256('animal119:' + password));
    }
  }

  if (!sets.length) return fail('바꿀 내용이 없어요.', 422);

  await env.DB.prepare(`UPDATE members SET ${sets.join(', ')} WHERE id = ?`).bind(...values, memberId).run();

  const row = await env.DB.prepare('SELECT * FROM members WHERE id = ?1').bind(memberId).first();
  const [members, sum] = await Promise.all([loadMembers(env), summary(env)]);
  return json({ ok: true, member: mapMember(row), members, summary: sum });
}

async function handleAdminMemberDelete(request, env, memberId) {
  const guard = await requireAdmin(request, env);
  if (guard.error) return guard.error;
  const target = await env.DB.prepare('SELECT * FROM members WHERE id = ?1').bind(memberId).first();
  if (!target) return fail('대원을 찾을 수 없어요.', 404);

  if (target.is_admin) {
    const cnt = await adminCount(env);
    if (cnt <= 1) return fail('마지막 관리자는 삭제할 수 없어요. 다른 대원을 먼저 관리자로 지정해 주세요.', 409);
  }

  await env.DB.prepare('DELETE FROM signups WHERE member_id = ?1').bind(memberId).run();
  await env.DB.prepare('DELETE FROM sessions WHERE member_id = ?1').bind(memberId).run();
  await env.DB.prepare('DELETE FROM members WHERE id = ?1').bind(memberId).run();

  const [members, schedules, sum] = await Promise.all([
    loadMembers(env), loadSchedules(env, guard.me.id), summary(env),
  ]);
  return json({ ok: true, deleted: memberId, members, schedules, summary: sum });
}

async function handleAttendance(request, env) {
  const guard = await requireAdmin(request, env);
  if (guard.error) return guard.error;
  const body = await readJson(request);
  const memberId = body && String(body.memberId || '');
  const delta = (body && Number(body.delta)) === -1 ? -1 : 1;
  const target = await env.DB.prepare('SELECT * FROM members WHERE id = ?1').bind(memberId).first();
  if (!target) return fail('대원을 찾을 수 없어요.', 404);
  await env.DB.prepare(
    'UPDATE members SET joins = MAX(0, joins + ?1), hours = MAX(0, hours + ?2) WHERE id = ?3'
  ).bind(delta, delta * 4, memberId).run();
  const updated = await env.DB.prepare('SELECT * FROM members WHERE id = ?1').bind(memberId).first();
  const [members, sum] = await Promise.all([loadMembers(env), summary(env)]);
  return json({ ok: true, delta, member: mapMember(updated), members, summary: sum });
}

/* ------------------------------ 관리자 · 봉사 일정 ------------------------------ */
async function handleAdminSchedules(request, env) {
  const guard = await requireAdmin(request, env);
  if (guard.error) return guard.error;
  const [schedules, signups, attendance] = await Promise.all([
    loadSchedules(env, guard.me.id), loadAllSignups(env), loadAllAttendance(env),
  ]);
  const withSignups = schedules.map((s) => ({
    ...s, signups: signups[s.id] || [], attendance: attendance[s.id] || [],
  }));
  return json({ schedules: withSignups });
}

/* 일정 참여(출석) 체크: 넣으면 joins +1·hours +일정시간, 빼면 그만큼 되돌린다. */
async function handleAdminScheduleAttendance(request, env, scheduleId) {
  const guard = await requireAdmin(request, env);
  if (guard.error) return guard.error;
  const body = await readJson(request);
  const memberId = body && str(body.memberId, 40);
  if (!memberId) return fail('대원을 골라 주세요.', 422);

  const sched = await env.DB.prepare('SELECT * FROM schedules WHERE id = ?1').bind(scheduleId).first();
  if (!sched) return fail('일정을 찾을 수 없어요.', 404);
  const member = await env.DB.prepare('SELECT * FROM members WHERE id = ?1').bind(memberId).first();
  if (!member) return fail('대원을 찾을 수 없어요.', 404);

  const existing = await env.DB.prepare(
    'SELECT * FROM schedule_attendance WHERE schedule_id = ?1 AND member_id = ?2'
  ).bind(scheduleId, memberId).first();
  const schedHours = sched.hours == null ? 4 : sched.hours;
  const want = body && typeof body.present === 'boolean' ? body.present : !existing;

  if (want && !existing) {
    await env.DB.prepare(
      'INSERT INTO schedule_attendance (schedule_id, member_id, hours) VALUES (?1, ?2, ?3)'
    ).bind(scheduleId, memberId, schedHours).run();
    await env.DB.prepare('UPDATE members SET joins = joins + 1, hours = hours + ?1 WHERE id = ?2')
      .bind(schedHours, memberId).run();
  } else if (!want && existing) {
    await env.DB.prepare('DELETE FROM schedule_attendance WHERE schedule_id = ?1 AND member_id = ?2')
      .bind(scheduleId, memberId).run();
    await env.DB.prepare('UPDATE members SET joins = MAX(0, joins - 1), hours = MAX(0, hours - ?1) WHERE id = ?2')
      .bind(existing.hours == null ? schedHours : existing.hours, memberId).run();
  }

  const [attendance, members, schedules] = await Promise.all([
    loadAttendance(env, scheduleId), loadMembers(env), loadSchedules(env, guard.me.id),
  ]);
  const updated = schedules.find((s) => s.id === scheduleId) || null;
  return json({ ok: true, present: want, attendance, members, schedule: updated, schedules });
}

async function handleAdminScheduleCreate(request, env) {
  const guard = await requireAdmin(request, env);
  if (guard.error) return guard.error;
  const body = await readJson(request);
  if (!body) return fail('요청 형식이 올바르지 않아요.');
  const date = str(body.date, 10);
  const title = str(body.title, 80);
  if (!isDate(date)) return fail('날짜를 확인해 주세요.', 422);
  if (!title) return fail('일정 이름을 입력해 주세요.', 422);

  const id = newId('s');
  const time = str(body.time, 30) || '10:00~13:00';
  const place = str(body.place, 120) || '미정';
  const capacity = clampInt(body.capacity, 12, 1, 80);
  const base = clampInt(body.base, 0, 0, 80);
  const deadline = isDate(body.deadline) ? body.deadline : date;
  const items = Array.isArray(body.items) && body.items.length
    ? body.items.map((it) => str(it, 40)).filter(Boolean)
    : ['편한 복장', '개인 물병'];
  const carpool = str(body.carpool, 200) || '추후 공지';
  const note = str(body.note, 300) || '대표가 새로 등록한 일정이에요.';
  const kind = SCHEDULE_KINDS.includes(body.kind) ? body.kind : '봉사';
  const hours = clampInt(body.hours, 4, 0, 24);

  await env.DB.prepare(
    `INSERT INTO schedules (id, date, time, title, place, capacity, base, deadline, items, carpool, note, kind, hours)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13)`
  ).bind(id, date, time, title, place, capacity, base, deadline, JSON.stringify(items), carpool, note, kind, hours).run();

  const schedules = await loadSchedules(env, guard.me.id);
  return json({ ok: true, id, schedules });
}

async function handleAdminScheduleUpdate(request, env, scheduleId) {
  const guard = await requireAdmin(request, env);
  if (guard.error) return guard.error;
  const body = await readJson(request);
  if (!body) return fail('요청 형식이 올바르지 않아요.');

  const target = await env.DB.prepare('SELECT * FROM schedules WHERE id = ?1').bind(scheduleId).first();
  if (!target) return fail('일정을 찾을 수 없어요.', 404);

  const sets = [];
  const values = [];
  const has = (key) => Object.prototype.hasOwnProperty.call(body, key);

  if (has('date')) {
    const date = str(body.date, 10);
    if (!isDate(date)) return fail('날짜를 확인해 주세요.', 422);
    sets.push('date = ?'); values.push(date);
  }
  if (has('time')) {
    const time = str(body.time, 30);
    if (!time) return fail('시간을 입력해 주세요.', 422);
    sets.push('time = ?'); values.push(time);
  }
  if (has('title')) {
    const title = str(body.title, 80);
    if (!title) return fail('일정 이름을 비울 수 없어요.', 422);
    sets.push('title = ?'); values.push(title);
  }
  if (has('place')) {
    const place = str(body.place, 120);
    if (!place) return fail('장소를 비울 수 없어요.', 422);
    sets.push('place = ?'); values.push(place);
  }
  if (has('capacity')) {
    const capacity = clampInt(body.capacity, target.capacity, 1, 80);
    const cntRow = await env.DB.prepare('SELECT COUNT(*) AS cnt FROM signups WHERE schedule_id = ?1').bind(scheduleId).first();
    const taken = target.base + (cntRow ? cntRow.cnt : 0);
    if (capacity < taken) return fail(`이미 신청한 ${taken}명보다 정원을 작게 줄일 수 없어요.`, 409);
    sets.push('capacity = ?'); values.push(capacity);
  }
  if (has('base')) {
    sets.push('base = ?'); values.push(clampInt(body.base, target.base, 0, 80));
  }
  if (has('deadline')) {
    const deadline = str(body.deadline, 10);
    if (deadline && !isDate(deadline)) return fail('신청 마감일을 확인해 주세요.', 422);
    sets.push('deadline = ?'); values.push(deadline || (has('date') ? str(body.date, 10) : target.date));
  }
  if (has('items')) {
    const items = Array.isArray(body.items)
      ? body.items.map((it) => str(it, 40)).filter(Boolean)
      : String(body.items || '').split(/[,\n]/).map((it) => str(it, 40)).filter(Boolean);
    sets.push('items = ?'); values.push(JSON.stringify(items));
  }
  if (has('carpool')) { sets.push('carpool = ?'); values.push(str(body.carpool, 200)); }
  if (has('note')) { sets.push('note = ?'); values.push(str(body.note, 300)); }
  if (has('kind')) {
    if (!SCHEDULE_KINDS.includes(body.kind)) return fail('일정 유형을 확인해 주세요.', 422);
    sets.push('kind = ?'); values.push(body.kind);
  }
  if (has('hours')) { sets.push('hours = ?'); values.push(clampInt(body.hours, target.hours == null ? 4 : target.hours, 0, 24)); }

  if (!sets.length) return fail('바꿀 내용이 없어요.', 422);
  await env.DB.prepare(`UPDATE schedules SET ${sets.join(', ')} WHERE id = ?`).bind(...values, scheduleId).run();

  const [schedules, signups] = await Promise.all([loadSchedules(env, guard.me.id), loadSignups(env, scheduleId)]);
  const updated = schedules.find((s) => s.id === scheduleId) || null;
  return json({ ok: true, schedule: updated ? { ...updated, signups } : null, schedules });
}

async function handleAdminScheduleDelete(request, env, scheduleId) {
  const guard = await requireAdmin(request, env);
  if (guard.error) return guard.error;
  const target = await env.DB.prepare('SELECT * FROM schedules WHERE id = ?1').bind(scheduleId).first();
  if (!target) return fail('일정을 찾을 수 없어요.', 404);

  await env.DB.prepare('DELETE FROM signups WHERE schedule_id = ?1').bind(scheduleId).run();
  /* 출석 기록도 정리하고, 이미 더해 둔 참여 횟수·시간을 되돌린다. */
  const { results: attRows } = await env.DB.prepare('SELECT member_id, hours FROM schedule_attendance WHERE schedule_id = ?1').bind(scheduleId).all();
  for (const row of attRows || []) {
    await env.DB.prepare('UPDATE members SET joins = MAX(0, joins - 1), hours = MAX(0, hours - ?1) WHERE id = ?2')
      .bind(row.hours == null ? 0 : row.hours, row.member_id).run();
  }
  await env.DB.prepare('DELETE FROM schedule_attendance WHERE schedule_id = ?1').bind(scheduleId).run();
  await env.DB.prepare('DELETE FROM schedules WHERE id = ?1').bind(scheduleId).run();

  const [schedules, sum] = await Promise.all([loadSchedules(env, guard.me.id), summary(env)]);
  return json({ ok: true, deleted: scheduleId, schedules, summary: sum });
}

async function handleAdminSignupAdd(request, env, scheduleId) {
  const guard = await requireAdmin(request, env);
  if (guard.error) return guard.error;
  const body = await readJson(request);
  const memberId = body && str(body.memberId, 40);
  if (!memberId) return fail('추가할 대원을 골라 주세요.', 422);

  const sched = await env.DB.prepare('SELECT * FROM schedules WHERE id = ?1').bind(scheduleId).first();
  if (!sched) return fail('일정을 찾을 수 없어요.', 404);
  const member = await env.DB.prepare('SELECT * FROM members WHERE id = ?1').bind(memberId).first();
  if (!member) return fail('대원을 찾을 수 없어요.', 404);

  const exists = await env.DB.prepare(
    'SELECT 1 AS x FROM signups WHERE schedule_id = ?1 AND member_id = ?2'
  ).bind(scheduleId, memberId).first();
  if (exists) return fail(`${member.name} 대원은 이미 신청했어요.`, 409);

  const cntRow = await env.DB.prepare('SELECT COUNT(*) AS cnt FROM signups WHERE schedule_id = ?1').bind(scheduleId).first();
  const taken = sched.base + (cntRow ? cntRow.cnt : 0);
  if (taken >= sched.capacity) return fail('정원이 마감됐어요. 정원을 먼저 늘려 주세요.', 409);

  await env.DB.prepare('INSERT INTO signups (schedule_id, member_id) VALUES (?1, ?2)')
    .bind(scheduleId, memberId).run().catch(function () { /* 중복 */ });

  const [signups, schedules] = await Promise.all([loadSignups(env, scheduleId), loadSchedules(env, guard.me.id)]);
  const updated = schedules.find((s) => s.id === scheduleId) || null;
  return json({ ok: true, signups, schedule: updated ? { ...updated, signups } : null, schedules });
}

async function handleAdminSignupDelete(request, env, scheduleId, memberId) {
  const guard = await requireAdmin(request, env);
  if (guard.error) return guard.error;
  const target = await env.DB.prepare('SELECT * FROM schedules WHERE id = ?1').bind(scheduleId).first();
  if (!target) return fail('일정을 찾을 수 없어요.', 404);

  const exists = await env.DB.prepare(
    'SELECT 1 AS x FROM signups WHERE schedule_id = ?1 AND member_id = ?2'
  ).bind(scheduleId, memberId).first();
  if (!exists) return fail('이미 신청 명단에 없는 대원이에요.', 404);

  await env.DB.prepare('DELETE FROM signups WHERE schedule_id = ?1 AND member_id = ?2').bind(scheduleId, memberId).run();

  const [signups, schedules] = await Promise.all([loadSignups(env, scheduleId), loadSchedules(env, guard.me.id)]);
  const updated = schedules.find((s) => s.id === scheduleId) || null;
  return json({ ok: true, signups, schedule: updated ? { ...updated, signups } : null, schedules });
}

/* ------------------------------ 관리자 · 회비 ------------------------------ */
async function handleAdminLedgerCreate(request, env) {
  const guard = await requireAdmin(request, env);
  if (guard.error) return guard.error;
  const body = await readJson(request);
  if (!body) return fail('요청 형식이 올바르지 않아요.');
  const date = str(body.date, 10);
  const title = str(body.title, 120);
  if (!isDate(date) || !title) return fail('날짜와 내역을 입력해 주세요.', 422);
  const amount = toInt(body.amount, 0);
  const kind = KINDS.includes(body.kind) ? body.kind : '회비';
  const id = newId('l');
  await env.DB.prepare('INSERT INTO ledger (id, date, title, amount, kind) VALUES (?1,?2,?3,?4,?5)')
    .bind(id, date, title, amount, kind).run();
  const [ledger, sum] = await Promise.all([loadLedger(env), summary(env)]);
  return json({ ok: true, id, ledger, summary: sum });
}

async function handleAdminLedgerUpdate(request, env, ledgerId) {
  const guard = await requireAdmin(request, env);
  if (guard.error) return guard.error;
  const body = await readJson(request);
  if (!body) return fail('요청 형식이 올바르지 않아요.');
  const target = await env.DB.prepare('SELECT * FROM ledger WHERE id = ?1').bind(ledgerId).first();
  if (!target) return fail('정산 내역을 찾을 수 없어요.', 404);

  const sets = [];
  const values = [];
  const has = (key) => Object.prototype.hasOwnProperty.call(body, key);
  if (has('date')) {
    const date = str(body.date, 10);
    if (!isDate(date)) return fail('날짜를 확인해 주세요.', 422);
    sets.push('date = ?'); values.push(date);
  }
  if (has('title')) {
    const title = str(body.title, 120);
    if (!title) return fail('내역을 비울 수 없어요.', 422);
    sets.push('title = ?'); values.push(title);
  }
  if (has('amount')) { sets.push('amount = ?'); values.push(toInt(body.amount, target.amount)); }
  if (has('kind')) {
    if (!KINDS.includes(body.kind)) return fail('구분을 확인해 주세요.', 422);
    sets.push('kind = ?'); values.push(body.kind);
  }
  if (!sets.length) return fail('바꿀 내용이 없어요.', 422);

  await env.DB.prepare(`UPDATE ledger SET ${sets.join(', ')} WHERE id = ?`).bind(...values, ledgerId).run();
  const [ledger, sum] = await Promise.all([loadLedger(env), summary(env)]);
  return json({ ok: true, ledger, summary: sum });
}

async function handleAdminLedgerDelete(request, env, ledgerId) {
  const guard = await requireAdmin(request, env);
  if (guard.error) return guard.error;
  const target = await env.DB.prepare('SELECT * FROM ledger WHERE id = ?1').bind(ledgerId).first();
  if (!target) return fail('정산 내역을 찾을 수 없어요.', 404);
  await env.DB.prepare('DELETE FROM ledger WHERE id = ?1').bind(ledgerId).run();
  const [ledger, sum] = await Promise.all([loadLedger(env), summary(env)]);
  return json({ ok: true, deleted: ledgerId, ledger, summary: sum });
}

/* ------------------------------ 관리자 · 앨범 ------------------------------ */
async function handleAdminArchiveCreate(request, env) {
  const guard = await requireAdmin(request, env);
  if (guard.error) return guard.error;
  const body = await readJson(request);
  if (!body) return fail('요청 형식이 올바르지 않아요.');
  const date = str(body.date, 10);
  const title = str(body.title, 100);
  if (!isDate(date) || !title) return fail('날짜와 제목을 입력해 주세요.', 422);
  const id = newId('a');
  const keys = archiveKeysFromBody(body);
  if (keys.length > MAX_ARCHIVE_PHOTOS) return fail(`사진은 최대 ${MAX_ARCHIVE_PHOTOS}장까지 올릴 수 있어요.`, 400);
  const wantCover = body.coverKey ? mediaKeyOf(body.coverKey) : '';
  const coverKey = wantCover && keys.indexOf(wantCover) !== -1 ? wantCover : (keys[0] || null);
  await env.DB.prepare(
    `INSERT INTO archives (id, date, title, category, crew, people, summary, photo_key, photo_keys)
     VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9)`
  ).bind(
    id, date, title,
    CATEGORIES.includes(body.category) ? body.category : (str(body.category, 30) || '보호소 봉사'),
    CREWS.includes(body.crew) ? body.crew : 'firefighter',
    clampInt(body.people, 0, 0, 500), str(body.summary, 400),
    coverKey, JSON.stringify(keys)
  ).run();
  const archives = await loadArchives(env);
  return json({ ok: true, id, archives });
}

async function handleAdminArchiveUpdate(request, env, archiveId) {
  const guard = await requireAdmin(request, env);
  if (guard.error) return guard.error;
  const body = await readJson(request);
  if (!body) return fail('요청 형식이 올바르지 않아요.');
  const target = await env.DB.prepare('SELECT * FROM archives WHERE id = ?1').bind(archiveId).first();
  if (!target) return fail('앨범을 찾을 수 없어요.', 404);

  const sets = [];
  const values = [];
  const has = (key) => Object.prototype.hasOwnProperty.call(body, key);
  if (has('date')) {
    const date = str(body.date, 10);
    if (!isDate(date)) return fail('날짜를 확인해 주세요.', 422);
    sets.push('date = ?'); values.push(date);
  }
  if (has('title')) {
    const title = str(body.title, 100);
    if (!title) return fail('제목을 비울 수 없어요.', 422);
    sets.push('title = ?'); values.push(title);
  }
  if (has('category')) { sets.push('category = ?'); values.push(str(body.category, 30) || '보호소 봉사'); }
  if (has('crew')) {
    if (!CREWS.includes(body.crew)) return fail('없는 크루예요.', 422);
    sets.push('crew = ?'); values.push(body.crew);
  }
  if (has('people')) { sets.push('people = ?'); values.push(clampInt(body.people, target.people, 0, 500)); }
  if (has('summary')) { sets.push('summary = ?'); values.push(str(body.summary, 400)); }

  let removedKeys = [];
  if (has('photoKeys') || has('photos') || has('photoKey')) {
    const keys = archiveKeysFromBody(body);
    if (keys.length > MAX_ARCHIVE_PHOTOS) return fail(`사진은 최대 ${MAX_ARCHIVE_PHOTOS}장까지 올릴 수 있어요.`, 400);
    const wantCover = body.coverKey ? mediaKeyOf(body.coverKey) : '';
    const coverKey = wantCover && keys.indexOf(wantCover) !== -1 ? wantCover : (keys[0] || null);
    sets.push('photo_key = ?'); values.push(coverKey);
    sets.push('photo_keys = ?'); values.push(JSON.stringify(keys));
    removedKeys = archiveKeysOf(target).filter((k) => keys.indexOf(k) === -1);
  } else if (has('coverKey')) {
    const keys = archiveKeysOf(target);
    const wantCover = mediaKeyOf(body.coverKey);
    if (wantCover && keys.indexOf(wantCover) !== -1) {
      sets.push('photo_key = ?'); values.push(wantCover);
    }
  }

  if (!sets.length) return fail('바꿀 내용이 없어요.', 422);
  await env.DB.prepare(`UPDATE archives SET ${sets.join(', ')} WHERE id = ?`).bind(...values, archiveId).run();

  // 빼거나 바꾼 사진은 R2에서도 정리한다.
  for (const key of removedKeys) await deleteMediaObject(env, key);

  const archives = await loadArchives(env);
  return json({ ok: true, archive: archives.find((a) => a.id === archiveId) || null, archives });
}

async function handleAdminArchiveDelete(request, env, archiveId) {
  const guard = await requireAdmin(request, env);
  if (guard.error) return guard.error;
  const target = await env.DB.prepare('SELECT * FROM archives WHERE id = ?1').bind(archiveId).first();
  if (!target) return fail('앨범을 찾을 수 없어요.', 404);
  const oldKeys = archiveKeysOf(target);
  await env.DB.prepare('DELETE FROM archives WHERE id = ?1').bind(archiveId).run();
  for (const key of oldKeys) await deleteMediaObject(env, key);
  const archives = await loadArchives(env);
  return json({ ok: true, deleted: archiveId, archives });
}

function mediaKeyOf(value) {
  let key = String(value || '').trim();
  if (!key) return '';
  if (key.startsWith('/api/media/')) key = key.slice('/api/media/'.length);
  else if (key.startsWith('api/media/')) key = key.slice('api/media/'.length);
  return decodeURIComponent(key.replace(/^\/+/, ''));
}
async function deleteMediaObject(env, value) {
  if (!env.MEDIA) return false;
  const key = mediaKeyOf(value);
  if (!key) return false;
  try { await env.MEDIA.delete(key); return true; } catch (e) { return false; }
}

/* ------------------------------ 업로드 / 미디어 ------------------------------ */
async function handleUpload(request, env) {
  const guard = await requireAdmin(request, env);
  if (guard.error) return guard.error;
  const form = await request.formData();
  const file = form.get('file');
  if (!file || typeof file === 'string') return fail('파일이 없어요.', 422);
  if (file.size > 8 * 1024 * 1024) return fail('8MB 이하 이미지만 올릴 수 있어요.', 413);
  const type = file.type || 'application/octet-stream';
  if (!/^image\//.test(type)) return fail('이미지 파일만 올릴 수 있어요.', 415);
  const ext = (type.split('/')[1] || 'jpg').replace('jpeg', 'jpg');
  const key = `${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}.${ext}`;
  await env.MEDIA.put(key, file.stream(), { httpMetadata: { contentType: type } });
  return json({ ok: true, key, url: `/api/media/${key}` });
}

async function handleMedia(env, key, request) {
  if (!env.MEDIA) return fail('이미지 저장소가 연결되지 않았어요.', 503);
  const obj = await env.MEDIA.get(key);
  if (!obj) return new Response('Not found', { status: 404, headers: CORS });
  const headers = new Headers(CORS);
  headers.set('Content-Type', obj.httpMetadata?.contentType || 'application/octet-stream');
  headers.set('Cache-Control', 'public, max-age=31536000, immutable');
  if (request.headers.get('If-None-Match') === obj.httpEtag) {
    return new Response(null, { status: 304, headers });
  }
  headers.set('ETag', obj.httpEtag);
  return new Response(obj.body, { headers });
}

async function readJson(request) {
  try { return await request.json(); } catch (e) { return null; }
}

/* ------------------------------ 라우터 ------------------------------ */
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';
    const method = request.method;

    if (method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });

    try {
      if (method === 'GET' && (path === '/' || path === '/api')) {
        return json({ name: 'animal 119 API', ok: true, docs: 'GET /api/public, POST /api/login, ...' });
      }
      if (method === 'GET' && path === '/api/health') {
        const row = await env.DB.prepare('SELECT COUNT(*) AS members FROM members').first();
        return json({ ok: true, members: row ? row.members : 0, r2: !!env.MEDIA });
      }
      if (method === 'GET' && path === '/api/public') return handlePublic(env);
      if (method === 'POST' && path === '/api/public/inquiries') return handleInquiryCreate(request, env);
      if (method === 'POST' && path === '/api/inquiries') return handleInquiryCreate(request, env);
      if (method === 'POST' && path === '/api/signup') return handleSignup(request, env);
      if (method === 'POST' && path === '/api/login') return handleLogin(request, env);
      if (method === 'POST' && path === '/api/logout') return handleLogout(request, env);
      /* 인증된 대원 데이터: /api/session 과 별칭(/api/me, /api/member/dashboard) */
      if (method === 'GET' && (path === '/api/session' || path === '/api/me' || path === '/api/member/dashboard')) {
        return handleSession(request, env);
      }
      if (method === 'GET' && path === '/api/signups') return handleMemberSignups(request, env);
      if (method === 'POST' && path === '/api/member/character') return handleCharacter(request, env);
      if (method === 'POST' && path === '/api/schedule/apply') return handleApply(request, env);
      if (method === 'POST' && path === '/api/admin/attendance') return handleAttendance(request, env);

      /* ---- 관리자 · 모임소개 ---- */
      if (path === '/api/admin/about') {
        if (method === 'GET') return handleAdminAbout(request, env);
        if (method === 'PUT' || method === 'PATCH' || method === 'POST') return handleAdminAboutUpdate(request, env);
      }

      /* ---- 관리자 · 대외 설정(FAQ·임팩트·발자취) ---- */
      if (path === '/api/admin/public-settings') {
        if (method === 'GET') return handleAdminPublicSettings(request, env);
        if (method === 'PUT' || method === 'PATCH' || method === 'POST') return handleAdminPublicSettingsUpdate(request, env);
      }
      if (path === '/api/admin/timelines' && method === 'POST') return handleAdminTimelineCreate(request, env);
      let tm = path.match(/^\/api\/admin\/timelines\/([^/]+)$/);
      if (tm) {
        const tlId = decodeURIComponent(tm[1]);
        if (method === 'PATCH' || method === 'PUT') return handleAdminTimelineUpdate(request, env, tlId);
        if (method === 'DELETE') return handleAdminTimelineDelete(request, env, tlId);
      }

      /* ---- 관리자 · 문의함 ---- */
      if (path === '/api/admin/inquiries' && method === 'GET') return handleAdminInquiries(request, env);
      let qm = path.match(/^\/api\/admin\/inquiries\/([^/]+)$/);
      if (qm) {
        const qId = decodeURIComponent(qm[1]);
        if (method === 'PATCH' || method === 'PUT') return handleAdminInquiryUpdate(request, env, qId);
        if (method === 'DELETE') return handleAdminInquiryDelete(request, env, qId);
      }

      /* ---- 관리자 · 계정 ---- */
      if (path === '/api/admin/members') {
        if (method === 'GET') return handleAdminMembers(request, env);
        if (method === 'POST') return handleAdminMemberCreate(request, env);
      }
      let m = path.match(/^\/api\/admin\/members\/([^/]+)$/);
      if (m) {
        const id = decodeURIComponent(m[1]);
        if (method === 'PATCH' || method === 'PUT') return handleAdminMemberUpdate(request, env, id);
        if (method === 'DELETE') return handleAdminMemberDelete(request, env, id);
      }

      /* ---- 관리자 · 봉사 일정 ---- */
      if (path === '/api/admin/schedules') {
        if (method === 'GET') return handleAdminSchedules(request, env);
        if (method === 'POST') return handleAdminScheduleCreate(request, env);
      }
      if (method === 'POST' && path === '/api/admin/schedule') return handleAdminScheduleCreate(request, env);
      m = path.match(/^\/api\/admin\/schedules\/([^/]+)\/attendance$/);
      if (m) {
        const scheduleId = decodeURIComponent(m[1]);
        if (method === 'POST') return handleAdminScheduleAttendance(request, env, scheduleId);
        if (method === 'GET') {
          const guard = await requireAdmin(request, env);
          if (guard.error) return guard.error;
          return json({ attendance: await loadAttendance(env, scheduleId) });
        }
      }
      m = path.match(/^\/api\/admin\/schedules\/([^/]+)\/signups\/([^/]+)$/);
      if (m) {
        const scheduleId = decodeURIComponent(m[1]);
        const memberId = decodeURIComponent(m[2]);
        if (method === 'DELETE') return handleAdminSignupDelete(request, env, scheduleId, memberId);
      }
      m = path.match(/^\/api\/admin\/schedules\/([^/]+)\/signups$/);
      if (m) {
        const scheduleId = decodeURIComponent(m[1]);
        if (method === 'POST') return handleAdminSignupAdd(request, env, scheduleId);
        if (method === 'GET') {
          const guard = await requireAdmin(request, env);
          if (guard.error) return guard.error;
          return json({ signups: await loadSignups(env, scheduleId) });
        }
      }
      m = path.match(/^\/api\/admin\/schedules\/([^/]+)$/);
      if (m) {
        const id = decodeURIComponent(m[1]);
        if (method === 'PATCH' || method === 'PUT') return handleAdminScheduleUpdate(request, env, id);
        if (method === 'DELETE') return handleAdminScheduleDelete(request, env, id);
      }

      /* ---- 관리자 · 회비 ---- */
      if (path === '/api/admin/ledger' && method === 'POST') return handleAdminLedgerCreate(request, env);
      m = path.match(/^\/api\/admin\/ledger\/([^/]+)$/);
      if (m) {
        const id = decodeURIComponent(m[1]);
        if (method === 'PATCH' || method === 'PUT') return handleAdminLedgerUpdate(request, env, id);
        if (method === 'DELETE') return handleAdminLedgerDelete(request, env, id);
      }

      /* ---- 관리자 · 앨범 ---- */
      if (path === '/api/admin/archives' && method === 'POST') return handleAdminArchiveCreate(request, env);
      m = path.match(/^\/api\/admin\/archives\/([^/]+)$/);
      if (m) {
        const id = decodeURIComponent(m[1]);
        if (method === 'PATCH' || method === 'PUT') return handleAdminArchiveUpdate(request, env, id);
        if (method === 'DELETE') return handleAdminArchiveDelete(request, env, id);
      }

      /* ---- 업로드 / 미디어 ---- */
      if (method === 'POST' && path === '/api/upload') return handleUpload(request, env);
      if (method === 'GET' && path.startsWith('/api/media/')) {
        return handleMedia(env, decodeURIComponent(path.slice('/api/media/'.length)), request);
      }
      return fail('없는 주소예요.', 404);
    } catch (err) {
      return json({ error: '서버 오류가 났어요.', detail: String(err && err.message ? err.message : err) }, 500);
    }
  },

  async scheduled(event, env, ctx) {
    // 오래된 세션 정리 (90일)
    await env.DB.prepare("DELETE FROM sessions WHERE created_at < datetime('now', '-90 days')").run();
  },
};
