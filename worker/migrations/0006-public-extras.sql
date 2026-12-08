-- 0006 · 대외용 화면 확장: 간편 문의함 + 발자취 타임라인
-- FAQ 목록과 임팩트 보정값은 site_settings(key-value)에 JSON으로 저장합니다.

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
CREATE INDEX IF NOT EXISTS idx_inquiries_status ON inquiries (status, created_at DESC);

CREATE TABLE IF NOT EXISTS timelines (
  id          TEXT PRIMARY KEY,
  ym          TEXT NOT NULL,                    -- 'YYYY-MM' 또는 'YYYY'
  title       TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  icon        TEXT NOT NULL DEFAULT '🐾',
  sort        INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_timelines_ym ON timelines (ym DESC);

-- 실서버가 비어 있어도 어색하지 않게 창단 이정표 1개만 기본으로 넣습니다.
INSERT INTO timelines (id, ym, title, description, icon, sort)
SELECT 'tl-origin', '2024-11', 'animal 119 창단', '동물을 좋아하는 청년들이 모여 작은 마을을 열었어.', '🌱', 0
WHERE NOT EXISTS (SELECT 1 FROM timelines);
