-- 0004 · 추억앨범 사진 여러 장
--   - archives.photo_keys : 사진 키 JSON 배열 문자열 (최대 10장)
--   - 기존 photo_key(한 장)는 첫 번째 사진으로 그대로 유지하고 함께 기록합니다.
-- 주의: ALTER TABLE ADD COLUMN 은 한 번만 실행됩니다. 재실행하면 "duplicate column" 오류가 납니다.

ALTER TABLE archives ADD COLUMN photo_keys TEXT;

UPDATE archives
SET photo_keys = json_array(photo_key)
WHERE photo_key IS NOT NULL AND photo_key <> '' AND (photo_keys IS NULL OR photo_keys = '');
