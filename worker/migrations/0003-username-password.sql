-- 0003 · 아이디 + 비밀번호 체계, 약관 동의 시각
--   - members.username : 로그인 아이디 (소문자·숫자·밑줄 4~20자, 대소문자 무시 UNIQUE)
--   - members.agreed_at : 회원가입 시 이용약관·개인정보 수집 동의 시각
--   - 기존 대표 계정(권영진)은 아이디 'admin' 을 받고, 기존 pin_hash(0329) 그대로 로그인 가능
-- 주의: ALTER TABLE ADD COLUMN 은 한 번만 실행됩니다. 재실행하면 "duplicate column" 오류가 납니다.

ALTER TABLE members ADD COLUMN username TEXT;
ALTER TABLE members ADD COLUMN agreed_at TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_members_username ON members (lower(username));

UPDATE members SET username = 'admin' WHERE name = '권영진' AND (username IS NULL OR username = '');
