# animal 119 · 마을 사이트 + API

청년 자원봉사·반려문화 모임 **animal 119**의 통합 웹사이트입니다.
프론트는 빌드 없는 순수 HTML·CSS·JS(GitHub Pages), 데이터는 Cloudflare Worker + D1 + R2에서 옵니다.

| 구성 | 주소 / 위치 |
| --- | --- |
| 사이트(프론트) | `main` 브랜치 루트 · GitHub Pages |
| API(Worker) | https://animal119-api.djdufs.workers.dev |
| DB(D1) | `animal119-db` (id `a99c6998-f97d-49a8-a191-c904e95d690f`) |
| 이미지(R2) | `animal119-media` |
| 예전 '반려동물 동네지도' | `legacy-map` 브랜치 |

## 화면 구성

| 탭 | 내용 | 로그인 |
| --- | --- | --- |
| 마을 게시판 (홈) | 다음 출동 D-day, 새 앨범, 회비 잔액, 내 기록 요약 | 누구나 |
| 모임소개 | 소개·활동 방식 3단계·인스타그램 `@ani_mal119`·신입 문의 | 누구나 |
| 봉사안내 | 다가오는 보호소 봉사 카드(모집 현황·준비물·카풀) + 참여 신청/취소 | 신청은 로그인 후 |
| 추억앨범 | 지난 활동 카드 + 카테고리 필터 (R2에 올린 활동 사진 표시) | 누구나 |
| 펫티켓 퀴즈 | 모동숲 주민 대화창 스타일 5문제 → 크루 성향 결과 카드(PNG 저장) | 누구나 |
| 대원 수첩 | 여권(크루 선택·PNG 저장), 119 마일리지 도장판, 투명 회비 통장, 다음 출동 신청 | 로그인 후 |
| 대표 패널 | 출석 도장(+1회·+4시간), 일정 등록, 회비·물품 정산, 추억앨범+사진 추가 | 대표만 |

### 체험 계정

| 이름 | PIN | 권한 | 크루 |
| --- | --- | --- | --- |
| 김민수 | 1111 | 일반 대원 | 비숑 |
| 권영진 | 0329 | 대표(관리자) | 삼색고양이 |

## 파일 구조

```
index.html      화면 마크업
styles.css      디자인 토큰과 전체 스타일 (모바일 우선, 560px/860px 브레이크포인트)
app.js          API 호출, 상태, 렌더링, 퀴즈, Canvas 카드 생성
assets/         마스코트·크루 5종·파비콘
worker/
  src/index.js  Cloudflare Worker (API 전체)
  schema.sql    D1 테이블 정의
  seed.sql      초기 시드 (대원·일정·회비·앨범)
  wrangler.toml Worker 배포 설정
```

## API

모든 응답은 JSON. 인증이 필요한 요청은 `Authorization: Bearer <token>`.

| 메서드 | 경로 | 권한 | 설명 |
| --- | --- | --- | --- |
| GET | `/api/public` | 누구나 | 일정·앨범·요약(잔액·대원 수·다음 일정) |
| POST | `/api/login` | 누구나 | 이름+PIN → 토큰 + 대시보드 데이터 전체 |
| GET | `/api/session` | 대원 | 토큰으로 내 정보·전체 데이터 다시 받기 |
| POST | `/api/logout` | 대원 | 토큰 폐기 |
| POST | `/api/member/character` | 대원 | 크루 변경 `{crew}` |
| POST | `/api/schedule/apply` | 대원 | 봉사 신청/취소 토글 `{scheduleId}` |
| POST | `/api/admin/attendance` | 대표 | 출석 도장 `{memberId}` → 참여 +1, 시간 +4 |
| POST | `/api/admin/schedule` | 대표 | 일정 추가 `{date,time,title,place,capacity}` |
| POST | `/api/admin/ledger` | 대표 | 정산 추가 `{date,title,amount,kind}` |
| POST | `/api/admin/archive` | 대표 | 앨범 추가 `{date,title,category,crew,people,summary,photoKey}` |
| POST | `/api/upload` | 대표 | R2 업로드(multipart `file`, 8MB 이하 이미지) → `{key,url}` |
| GET | `/api/media/<key>` | 누구나 | R2 이미지 스트리밍 |
| GET | `/api/health` | 누구나 | 상태 확인 |

- PIN은 `sha256('animal119:' + PIN)` 해시로 `members.pin_hash`에 저장하고, 로그인은 서버에서만 검증합니다.
- 세션 토큰은 `sessions` 테이블에 있고 90일 뒤 정리 대상입니다.
- CORS는 `*` 허용(정적 사이트가 다른 도메인에서 호출).

## 배포

### 프론트 (GitHub Pages)

```bash
git add -A && git commit -m "..." && git push origin main
```
Settings → Pages → Deploy from a branch → **main / (root)**. 빌드 단계 없음.

### API (Cloudflare Worker)

```bash
cd worker
export CLOUDFLARE_API_TOKEN=...      # 절대 커밋하지 마세요
export CLOUDFLARE_ACCOUNT_ID=...
npx wrangler deploy
```

DB를 처음부터 다시 넣을 때:

```bash
npx wrangler d1 execute animal119-db --remote --file=./schema.sql
npx wrangler d1 execute animal119-db --remote --file=./seed.sql
```

API 주소가 바뀌면 `app.js` 맨 위 `API_BASE` 한 줄만 고치면 됩니다.

## 동작 방식

1. 페이지가 열리면 `GET /api/public`으로 비로그인 화면을 먼저 그립니다.
2. 로그인하면 토큰을 `localStorage`(`animal119:token`)에 두고 새로고침해도 `GET /api/session`으로 이어집니다.
3. 신청·크루 변경·출석·일정·정산·앨범은 모두 API를 거쳐 D1에 저장되고, 사진은 R2에 올라갑니다.
4. 서버에 닿지 않으면 화면이 비지 않도록 예시 데이터로 보여 주고 안내 토스트를 띄웁니다.

## 참고

- 마스코트와 5종 크루 이미지는 모임에서 받은 원본을 잘라 배경을 투명하게 처리해 `assets/`에 넣었습니다.
- 퀴즈 결과 카드·여권 카드는 HTML5 Canvas로 그 자리에서 PNG를 만들어 내려받습니다.
- 색·모서리·그림자 값은 `styles.css` 맨 위 `:root` 토큰만 바꾸면 전체 톤이 바뀝니다.
