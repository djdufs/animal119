-- 0005 · 일정 유형·소요 시간 + 출석(참여 인원) 기록
--   - schedules.kind  : 봉사 / 기획회의 / 정기모임 / 교육·기타
--   - schedules.hours : 일정 소요 시간(기본 4시간), 출석 시 대원 누적 시간에 더해짐
--   - schedule_attendance : 일정별 출석 기록(중복 카운팅 방지를 위해 (schedule_id, member_id) PK)
-- 주의: ALTER TABLE ADD COLUMN 은 한 번만 실행됩니다. 재실행하면 "duplicate column" 오류가 납니다.

ALTER TABLE schedules ADD COLUMN kind TEXT NOT NULL DEFAULT '봉사';
ALTER TABLE schedules ADD COLUMN hours INTEGER NOT NULL DEFAULT 4;

CREATE TABLE IF NOT EXISTS schedule_attendance (
  schedule_id TEXT NOT NULL,
  member_id   TEXT NOT NULL,
  hours       INTEGER NOT NULL DEFAULT 4,
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (schedule_id, member_id)
);

CREATE INDEX IF NOT EXISTS idx_attendance_member ON schedule_attendance (member_id);
