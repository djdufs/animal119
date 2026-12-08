-- animal 119 · D1 스키마 (animal119-db)
-- 로그인은 아이디(username) + 비밀번호. 비밀번호는 'animal119:' + 비밀번호 의 SHA-256 해시(pin_hash)로 저장합니다.

CREATE TABLE IF NOT EXISTS members (
  id        TEXT PRIMARY KEY,
  name      TEXT NOT NULL UNIQUE,
  username  TEXT UNIQUE,
  pin_hash  TEXT NOT NULL,
  role      TEXT NOT NULL DEFAULT '일반 대원',
  is_admin  INTEGER NOT NULL DEFAULT 0,
  crew      TEXT NOT NULL DEFAULT 'chick',
  joins     INTEGER NOT NULL DEFAULT 0,
  hours     INTEGER NOT NULL DEFAULT 0,
  joined    TEXT NOT NULL,
  status    TEXT NOT NULL DEFAULT 'active',
  memo      TEXT NOT NULL DEFAULT '',
  agreed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS schedules (
  id        TEXT PRIMARY KEY,
  date      TEXT NOT NULL,
  time      TEXT,
  title     TEXT NOT NULL,
  place     TEXT,
  capacity  INTEGER NOT NULL DEFAULT 12,
  base      INTEGER NOT NULL DEFAULT 0,
  deadline  TEXT,
  items     TEXT,
  carpool   TEXT,
  note      TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS signups (
  schedule_id TEXT NOT NULL,
  member_id   TEXT NOT NULL,
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (schedule_id, member_id)
);

CREATE TABLE IF NOT EXISTS ledger (
  id        TEXT PRIMARY KEY,
  date      TEXT NOT NULL,
  title     TEXT NOT NULL,
  amount    INTEGER NOT NULL DEFAULT 0,
  kind      TEXT NOT NULL DEFAULT '회비',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS archives (
  id        TEXT PRIMARY KEY,
  date      TEXT NOT NULL,
  title     TEXT NOT NULL,
  category  TEXT,
  crew      TEXT,
  people    INTEGER DEFAULT 0,
  summary   TEXT,
  photo_key TEXT,
  photo_keys TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 모임소개·히어로·푸터 문구처럼 대표가 직접 고치는 문구 (키-값)
CREATE TABLE IF NOT EXISTS site_settings (
  key        TEXT PRIMARY KEY,
  value      TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  token     TEXT PRIMARY KEY,
  member_id TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);


-- 간편 문의함 (비로그인 방문자가 남기는 가입·봉사 문의)
CREATE TABLE IF NOT EXISTS inquiries (
  id         TEXT PRIMARY KEY,
  name       TEXT NOT NULL,
  contact    TEXT NOT NULL,
  message    TEXT NOT NULL,
  status     TEXT NOT NULL DEFAULT 'pending',   -- pending | done
  admin_note TEXT NOT NULL DEFAULT '',
  agreed_at  TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 발자취 타임라인 (모임소개 화면)
CREATE TABLE IF NOT EXISTS timelines (
  id          TEXT PRIMARY KEY,
  ym          TEXT NOT NULL,                    -- 'YYYY-MM' 또는 'YYYY'
  title       TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  icon        TEXT NOT NULL DEFAULT '🐾',
  sort        INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_signups_schedule ON signups (schedule_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_members_username ON members (lower(username));
CREATE INDEX IF NOT EXISTS idx_schedules_date ON schedules (date);
CREATE INDEX IF NOT EXISTS idx_archives_date ON archives (date);
CREATE INDEX IF NOT EXISTS idx_sessions_member ON sessions (member_id);
CREATE INDEX IF NOT EXISTS idx_inquiries_status ON inquiries (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_timelines_ym ON timelines (ym DESC);
