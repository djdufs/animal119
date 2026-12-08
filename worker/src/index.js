/**
 * animal 119 API · Cloudflare Worker
 * D1(animal119-db) + R2(animal119-media)
 *
 * 인증: POST /api/login → 세션 토큰 발급, 이후 요청은 Authorization: Bearer <token>
 * 관리자 기능은 members.is_admin = 1 인 대원만 사용할 수 있습니다.
 */

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Max-Age': '86400',
};

const CREWS = ['chick', 'bichon', 'firefighter', 'hamster', 'calico'];

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...CORS },
  });
}
function fail(message, status = 400) {
  return json({ error: message }, status);
}

/* ------------------------------ 매핑 ------------------------------ */
function mapMember(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    role: row.role,
    admin: !!row.is_admin,
    crew: row.crew,
    joins: row.joins,
    hours: row.hours,
    joined: row.joined,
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
    capacity: row.capacity,
    base: row.base,
    deadline: row.deadline || row.date,
    items,
    carpool: row.carpool || '',
    note: row.note || '',
    signupCount: extra.signupCount ?? row.base,
    signedUp: !!extra.signedUp,
  };
}
function mapLedger(row) {
  return { id: row.id, date: row.date, title: row.title, amount: row.amount, kind: row.kind };
}
function mapArchive(row) {
  return {
    id: row.id, date: row.date, title: row.title, category: row.category,
    crew: row.crew, people: row.people, summary: row.summary, photoKey: row.photo_key || null,
  };
}

/* ------------------------------ 데이터 묶음 ------------------------------ */
async function loadSchedules(env, memberId) {
  const { results } = await env.DB.prepare(
    `SELECT s.*, (SELECT COUNT(*) FROM signups g WHERE g.schedule_id = s.id) AS extra_count,
            (SELECT COUNT(*) FROM signups g WHERE g.schedule_id = s.id AND g.member_id = ?1) AS mine
     FROM schedules s ORDER BY s.date ASC`
  ).bind(memberId || '').all();
  return (results || []).map((r) =>
    mapSchedule(r, { signupCount: r.base + (r.extra_count || 0), signedUp: (r.mine || 0) > 0 })
  );
}
async function loadArchives(env) {
  const { results } = await env.DB.prepare('SELECT * FROM archives ORDER BY date DESC').all();
  return (results || []).map(mapArchive);
}
async function loadLedger(env) {
  const { results } = await env.DB.prepare('SELECT * FROM ledger ORDER BY date DESC, created_at DESC').all();
  return (results || []).map(mapLedger);
}
async function loadMembers(env) {
  const { results } = await env.DB.prepare('SELECT * FROM members ORDER BY is_admin DESC, name ASC').all();
  return (results || []).map(mapMember);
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

/* ------------------------------ 핸들러 ------------------------------ */
async function handlePublic(env) {
  const [schedules, archives, sum] = await Promise.all([loadSchedules(env), loadArchives(env), summary(env)]);
  return json({ schedules, archives, summary: sum });
}

async function handleLogin(request, env) {
  const body = await readJson(request);
  if (!body) return fail('요청 형식이 올바르지 않아요.');
  const name = String(body.name || '').trim();
  const pin = String(body.pin || '' ).trim();
  if (!name || !/^\d{4}$/.test(pin)) return fail('이름과 PIN 4자리를 확인해 주세요.', 422);

  const row = await env.DB.prepare('SELECT * FROM members WHERE name = ?1').bind(name).first();
  if (!row) return fail('이름이나 PIN이 맞지 않아요.', 401);
  const hash = await sha256('animal119:' + pin);
  if (hash !== row.pin_hash) return fail('이름이나 PIN이 맞지 않아요.', 401);

  const token = crypto.randomUUID() + crypto.randomUUID().replace(/-/g, '');
  await env.DB.prepare('INSERT INTO sessions (token, member_id) VALUES (?1, ?2)').bind(token, row.id).run();

  const [schedules, ledger, archives, members, sum] = await Promise.all([
    loadSchedules(env, row.id), loadLedger(env), loadArchives(env), loadMembers(env), summary(env),
  ]);
  return json({ token, member: mapMember(row), members, schedules, ledger, archives, summary: sum });
}

async function handleSession(request, env) {
  const me = await currentMember(request, env);
  if (!me) return fail('세션이 만료됐어요. 다시 로그인해 주세요.', 401);
  const [schedules, ledger, archives, members, sum] = await Promise.all([
    loadSchedules(env, me.id), loadLedger(env), loadArchives(env), loadMembers(env), summary(env),
  ]);
  return json({ member: mapMember(me), members, schedules, ledger, archives, summary: sum });
}

async function handleLogout(request, env) {
  const auth = request.headers.get('Authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (token) await env.DB.prepare('DELETE FROM sessions WHERE token = ?1').bind(token).run();
  return json({ ok: true });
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

async function handleAttendance(request, env) {
  const guard = await requireAdmin(request, env);
  if (guard.error) return guard.error;
  const body = await readJson(request);
  const memberId = body && String(body.memberId || '');
  const target = await env.DB.prepare('SELECT * FROM members WHERE id = ?1').bind(memberId).first();
  if (!target) return fail('대원을 찾을 수 없어요.', 404);
  await env.DB.prepare('UPDATE members SET joins = joins + 1, hours = hours + 4 WHERE id = ?1').bind(memberId).run();
  const updated = await env.DB.prepare('SELECT * FROM members WHERE id = ?1').bind(memberId).first();
  return json({ ok: true, member: mapMember(updated) });
}

async function handleAdminSchedule(request, env) {
  const guard = await requireAdmin(request, env);
  if (guard.error) return guard.error;
  const body = await readJson(request);
  if (!body) return fail('요청 형식이 올바르지 않아요.');
  const date = String(body.date || '');
  const title = String(body.title || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return fail('날짜를 확인해 주세요.', 422);
  if (!title) return fail('일정 이름을 입력해 주세요.', 422);
  const id = 's' + Date.now().toString(36);
  const capacity = Math.max(1, Math.min(80, parseInt(body.capacity, 10) || 12));
  await env.DB.prepare(
    `INSERT INTO schedules (id, date, time, title, place, capacity, base, deadline, items, carpool, note)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, 0, ?2, ?7, ?8, ?9)`
  ).bind(
    id, date, String(body.time || '10:00~13:00'), title, String(body.place || '미정'), capacity,
    JSON.stringify(['편한 복장', '개인 물병']), String(body.carpool || '추후 공지'),
    String(body.note || '대표가 새로 등록한 일정이에요.')
  ).run();
  const schedules = await loadSchedules(env, guard.me.id);
  return json({ ok: true, id, schedules });
}

async function handleAdminLedger(request, env) {
  const guard = await requireAdmin(request, env);
  if (guard.error) return guard.error;
  const body = await readJson(request);
  if (!body) return fail('요청 형식이 올바르지 않아요.');
  const date = String(body.date || '');
  const title = String(body.title || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !title) return fail('날짜와 내역을 입력해 주세요.', 422);
  const amount = parseInt(body.amount, 10) || 0;
  const kind = ['회비', '후원', '지출', '물품'].includes(body.kind) ? body.kind : '회비';
  const id = 'l' + Date.now().toString(36);
  await env.DB.prepare('INSERT INTO ledger (id, date, title, amount, kind) VALUES (?1,?2,?3,?4,?5)')
    .bind(id, date, title, amount, kind).run();
  const [ledger, sum] = await Promise.all([loadLedger(env), summary(env)]);
  return json({ ok: true, id, ledger, summary: sum });
}

async function handleAdminArchive(request, env) {
  const guard = await requireAdmin(request, env);
  if (guard.error) return guard.error;
  const body = await readJson(request);
  if (!body) return fail('요청 형식이 올바르지 않아요.');
  const date = String(body.date || '');
  const title = String(body.title || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !title) return fail('날짜와 제목을 입력해 주세요.', 422);
  const id = 'a' + Date.now().toString(36);
  await env.DB.prepare(
    `INSERT INTO archives (id, date, title, category, crew, people, summary, photo_key)
     VALUES (?1,?2,?3,?4,?5,?6,?7,?8)`
  ).bind(
    id, date, title, String(body.category || '보호소 봉사'), CREWS.includes(body.crew) ? body.crew : 'firefighter',
    parseInt(body.people, 10) || 0, String(body.summary || ''), body.photoKey ? String(body.photoKey) : null
  ).run();
  const archives = await loadArchives(env);
  return json({ ok: true, id, archives });
}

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

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });

    try {
      if (request.method === 'GET' && (path === '/' || path === '/api')) {
        return json({ name: 'animal 119 API', ok: true, docs: 'GET /api/public, POST /api/login, ...' });
      }
      if (request.method === 'GET' && path === '/api/health') {
        const row = await env.DB.prepare('SELECT COUNT(*) AS members FROM members').first();
        return json({ ok: true, members: row ? row.members : 0, r2: !!env.MEDIA });
      }
      if (request.method === 'GET' && path === '/api/public') return handlePublic(env);
      if (request.method === 'POST' && path === '/api/login') return handleLogin(request, env);
      if (request.method === 'POST' && path === '/api/logout') return handleLogout(request, env);
      if (request.method === 'GET' && path === '/api/session') return handleSession(request, env);
      if (request.method === 'POST' && path === '/api/member/character') return handleCharacter(request, env);
      if (request.method === 'POST' && path === '/api/schedule/apply') return handleApply(request, env);
      if (request.method === 'POST' && path === '/api/admin/attendance') return handleAttendance(request, env);
      if (request.method === 'POST' && path === '/api/admin/schedule') return handleAdminSchedule(request, env);
      if (request.method === 'POST' && path === '/api/admin/ledger') return handleAdminLedger(request, env);
      if (request.method === 'POST' && path === '/api/admin/archive') return handleAdminArchive(request, env);
      if (request.method === 'POST' && path === '/api/upload') return handleUpload(request, env);
      if (request.method === 'GET' && path.startsWith('/api/media/')) {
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
