-- animal 119 · 관리자 모드 + 회원가입 승인 + 모임소개 문구 마이그레이션
-- 이미 만들어져 있는 animal119-db 에 그대로 적용할 수 있습니다.
-- 주의: 아래 ALTER 두 줄은 '컬럼이 없을 때만' 실행하세요. 이미 status/memo 가 있으면
--       "duplicate column name" 으로 멈추니 그 두 줄을 빼고 나머지만 실행하면 됩니다.
--
--   npx wrangler d1 execute animal119-db --remote --file worker/migrations/0002-admin-about-signup.sql
--
-- members.status : 'pending'(가입 승인 대기) | 'active'(정식 대원) | 'rejected'
-- 기존 대원은 DEFAULT 'active' 로 자동 승격됩니다.

ALTER TABLE members ADD COLUMN status TEXT NOT NULL DEFAULT 'active';
ALTER TABLE members ADD COLUMN memo TEXT NOT NULL DEFAULT '';

UPDATE members SET status = 'active' WHERE status IS NULL OR status = '';

CREATE TABLE IF NOT EXISTS site_settings (
  key        TEXT PRIMARY KEY,
  value      TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_members_status ON members (status);
