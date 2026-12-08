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

화면은 **대외용 / 회원용 / 관리자용** 세 단계로 나뉩니다.

### 🌐 대외용 (비로그인 방문자)

| 탭 | 내용 |
| --- | --- |
| 홈 (마을 게시판) | 새 앨범·펫티켓 퀴즈·모임소개·문의 안내 + **📊 누적 임팩트 보드**(누적 봉사 시간·함께한 활동·함께한 곳, 회비는 없음) |
| 모임소개 | 소개·활동 방식 3단계·**🕰️ 발자취 타임라인**·인스타그램 `@ani_mal119`·신입 문의·가입 안내 |
| 추억앨범 | 지난 활동 카드 + 카테고리 필터 (R2에 올린 활동 사진 표시) |
| 펫티켓 | **📘 펫티켓 미니 가이드 4종**(산책·유기동물 발견·보호소 첫 봉사·응급처치) + 모동숲 주민 대화창 스타일 5문제 → 크루 성향 결과 카드(PNG 저장) |
| 문의·FAQ | 자주 묻는 질문 아코디언 + **간편 문의 폼**(이름·연락 수단·내용 → D1 `inquiries`, 관리자 문의함으로) |

임팩트 보드 숫자는 실제 집계(출석 시간 · 지난 일정 수 · 함께한 장소)에 관리자 보정값을 더한 값입니다.
같은 FAQ·발자취·임팩트는 `/api/public`으로 내려가고, 회비·일정·대원 명단은 여전히 싣지 않습니다.

히어로에는 `펫티켓 퀴즈 시작` · `모임소개 보기` · `대원 로그인 · 가입`만 두고, 내부 봉사 일정 칩은 없습니다.
로그인 모달의 `회원가입` 탭은 대외용에서도 그대로 쓸 수 있습니다.

### 🪪 회원용 (승인된 대원 로그인 후)

로그인하면 하단 메뉴에 **`🪪 대원 공간`**이 더해지고, 그 화면으로 이동합니다. 상단에 `회원 전용` 배지와
대원 정보 헤더가 붙고, 아래 세 서브탭으로 정리돼 있습니다.

| 서브탭 | 내용 |
| --- | --- |
| 📔 내 수첩 | 다음 출동 요약 · 대원 여권(크루 선택·출동·시간·등급·PNG 저장·로그아웃) · 119 마일리지 출동 도장판 |
| 📅 봉사 일정 | 네이버 캘린더식 **7열 월간 격자 달력**(2026.12 · ‹ › · 오늘, 오늘/선택일 하이라이트, 셀 안 일정 제목 배지·+N) + 날짜를 누르면 그 날짜의 봉사 카드(모집 현황·D-day·준비물·카풀)와 참여 신청/취소 |
| 💰 회비 통장 | 모임 회비 잔액과 입출금·후원 내역 |

### 🛠️ 관리자용 (대표 로그인 시)

대원 공간 위의 `관리자 화면` 카드나 상단 `관리자` 버튼으로 `#admin` 별도 화면에 들어갑니다.
7개 서브탭 — 👥 계정 관리(가입 승인 포함) · 📅 일정 관리(대원 화면과 같은 월간 격자 달력) · 💰 회비·정산 · 📸 앨범 관리 · 💌 문의함(상태·메모) · 🌟 대외 설정(임팩트 보정·FAQ·발자취) · 📝 모임소개.
일반 대원이 `#admin`으로 들어오면 대원 공간으로 되돌아갑니다.

### 약관 · 개인정보

이용약관·개인정보처리방침 전문은 `app.js`의 `LEGAL` 객체 한 곳에서 관리하며, 모두 존댓말입니다.
회원가입 탭의 `보기` 버튼과 **푸터의 `이용약관 | 개인정보처리방침`** 버튼이 같은 모달(`#legalModal`)을 열기 때문에
로그인 여부와 상관없이 누구나 읽을 수 있습니다(관리자 화면에서는 푸터를 감춥니다).

### 회원가입 · 승인 흐름

1. 로그인 모달 → **회원가입** 탭에서 이름·PIN 4자리·크루·한 줄 소개를 넣고 신청합니다.
2. 새 계정은 `status = 'pending'`으로 저장되고, 그 상태로 로그인하면 **403 `{error:'pending', message:'대표 승인 대기 중이야!'}`** 로 막힙니다.
3. 대표가 관리자 모드 → 👥 계정 관리 → **⏳ 가입 승인 대기** 카드에서 `승인`(status=active) 또는 `거절`(삭제)을 누릅니다.
4. 승인된 계정만 로그인할 수 있고, 공개/일반 대원 화면의 대원 목록에는 `active` 대원만 보입니다(대기·거절 계정은 관리자에게만 보임).

### 계정 · 로그인

- 로그인은 **이름 + PIN 4자리**입니다. PIN은 화면에 공개하지 않고, 계정은 대표가 관리자 모드에서 직접 만들거나 가입 신청을 승인합니다.
- 운영 DB에는 대표 계정 하나(`권영진`, 관리자)만 있으며, PIN은 저장소·README에 적지 않습니다.
- 회원가입으로 들어온 계정은 대표가 승인해야 로그인됩니다(`status = 'active'`).

### 개발용 시드

`worker/seed.sql`은 로컬·테스트용 예시 데이터입니다. 운영 D1에는 넣지 않으며, 실서비스는 대표 계정 1개 + 빈 일정·회비·앨범으로 시작합니다.

## 파일 구조

```
index.html      화면 마크업
styles.css      디자인 토큰과 전체 스타일 (모바일 우선, 560px/860px 브레이크포인트)
app.js          API 호출, 상태, 렌더링, 퀴즈, Canvas 카드 생성
assets/         마스코트·크루 5종·파비콘
worker/
  src/index.js  Cloudflare Worker (API 전체)
  schema.sql    D1 테이블 정의
  seed.sql      초기 시드 (대원·일정·회비·앨범·모임소개)
  migrations/   이미 만든 D1에 적용하는 변경 SQL
  wrangler.toml Worker 배포 설정
```

## API

모든 응답은 JSON. 인증이 필요한 요청은 `Authorization: Bearer <token>`.

| 메서드 | 경로 | 권한 | 설명 |
| --- | --- | --- | --- |
| GET | `/api/public` | 누구나 | **대외 공개 데이터만** — `archives`(추억앨범) + `about`(모임소개 문구) + `faqs`(FAQ) + `timelines`(발자취) + `impact`(누적 임팩트 집계). 일정·회비·대원·요약은 싣지 않습니다 |
| POST | `/api/public/inquiries` (`/api/inquiries` 별칭) | 누구나 | 간편 문의 접수 `{name,contact,message,agreed}` → 201 (허니팟 `website` 필드, 10분에 20건 초과 시 429) |
| POST | `/api/signup` | 누구나 | 가입 신청 `{name,pin,crew,memo}` → `status='pending'` (이름 중복 409) |
| POST | `/api/login` | 누구나 | 이름+PIN → 토큰 + 대원 데이터 전체 (pending이면 403 `error:'pending'`) |
| GET | `/api/session` (`/api/me`, `/api/member/dashboard` 별칭) | 대원 | 토큰으로 내 정보·`schedules`·`ledger`·`members`·`archives`·`summary`·`about` 다시 받기 |
| GET | `/api/signups` | 대원 | 내 신청 현황 `{schedules:[{scheduleId,signedUp,signupCount,...}]}` (신청자 명단은 대표만) |
| POST | `/api/logout` | 대원 | 토큰 폐기 |
| POST | `/api/member/character` | 대원 | 크루 변경 `{crew}` |
| POST | `/api/schedule/apply` | 대원 | 봉사 신청/취소 토글 `{scheduleId}` |
| POST | `/api/admin/attendance` | 대표 | 출석 보정 `{memberId, delta}` → `delta=1`이면 +1회·+4시간, `-1`이면 −1회·−4시간 |
| GET | `/api/admin/members` | 대표 | 전체 대원(대기 포함) 목록 `{members, summary, me, pendingCount}` |
| POST | `/api/admin/members` | 대표 | 대원 추가 `{name,pin,role,crew,admin,joins,hours,memo,status}` |
| PATCH/PUT | `/api/admin/members/:id` | 대표 | 대원 수정/승인 `{name,role,crew,admin,joins,hours,pin,status,memo}` (마지막 관리자 해제 불가) |
| DELETE | `/api/admin/members/:id` | 대표 | 대원 삭제(신청·세션 정리, 마지막 관리자 삭제 불가) |
| GET | `/api/admin/schedules` | 대표 | 일정 + 일정별 신청자 명단(`signups`) |
| POST | `/api/admin/schedules` | 대표 | 일정 추가 `{date,time,title,place,capacity,base,deadline,items,carpool,note}` |
| PATCH/PUT | `/api/admin/schedules/:id` | 대표 | 일정 수정(정원을 신청 인원보다 작게 줄이면 409) |
| DELETE | `/api/admin/schedules/:id` | 대표 | 일정 삭제(신청 정리) |
| POST | `/api/admin/schedules/:id/signups` | 대표 | 대원 수동 신청 `{memberId}` (중복·정원 초과 409) |
| DELETE | `/api/admin/schedules/:id/signups/:memberId` | 대표 | 신청 제외 |
| POST | `/api/admin/ledger` | 대표 | 정산 추가 `{date,title,amount,kind}` |
| PATCH/DELETE | `/api/admin/ledger/:id` | 대표 | 정산 수정·삭제 |
| POST | `/api/admin/archives` | 대표 | 앨범 추가 `{date,title,category,crew,people,summary,photoKey}` |
| PATCH/PUT | `/api/admin/archives/:id` | 대표 | 앨범 수정(사진 교체 시 이전 R2 객체 정리) |
| DELETE | `/api/admin/archives/:id` | 대표 | 앨범 삭제(R2 사진도 삭제) |
| GET | `/api/admin/about` | 대표 | 저장된 모임소개 문구 |
| PUT | `/api/admin/about` | 대표 | 모임소개 문구 저장 `{about:{heroTitle,...}}` → `/api/public` 즉시 반영 |
| GET | `/api/admin/public-settings` | 대표 | 대외 설정 `{faqs, timelines, impact}` (impact에 `base`·`computed` 포함) |
| PUT | `/api/admin/public-settings` | 대표 | FAQ·임팩트 보정 저장 `{faqs:[{q,a}], impactBase:{hours,activities,partners}}` |
| POST | `/api/admin/timelines` | 대표 | 발자취 이정표 추가 `{ym,title,description,icon}` (`ym`은 `YYYY-MM` 또는 `YYYY`) |
| PATCH/DELETE | `/api/admin/timelines/:id` | 대표 | 이정표 수정·삭제 |
| GET | `/api/admin/inquiries` | 대표 | 간편 문의함 목록 `{inquiries, pendingCount}` (대기 → 최신 순) |
| PATCH | `/api/admin/inquiries/:id` | 대표 | 문의 상태·메모 `{status:'done'|'pending', adminNote}` |
| DELETE | `/api/admin/inquiries/:id` | 대표 | 문의 삭제 |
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

이미 운영 중인 D1에 관리자 모드·가입 승인·모임소개 컬럼을 더할 때:

```bash
npx wrangler d1 execute animal119-db --remote --file=./migrations/0002-admin-about-signup.sql
```

DB를 처음부터 다시 넣을 때:

```bash
npx wrangler d1 execute animal119-db --remote --file=./schema.sql
npx wrangler d1 execute animal119-db --remote --file=./seed.sql
```

API 주소가 바뀌면 `app.js` 맨 위 `API_BASE` 한 줄만 고치면 됩니다.

## 동작 방식

1. 페이지가 열리면 `GET /api/public`으로 대외용 화면(모임소개·앨범)을 먼저 그립니다. 이 응답에는 봉사 일정·회비·대원 목록이 들어 있지 않습니다.
2. 로그인하면 토큰을 `localStorage`(`animal119:token`)에 두고 새로고침해도 `GET /api/session`으로 이어집니다.
3. 신청·크루 변경·출석·일정·정산·앨범은 모두 API를 거쳐 D1에 저장되고, 사진은 R2에 올라갑니다.
4. 서버에 닿지 않으면 더미 데이터 없이 빈 상태(로그인 전 대외 화면)로 두고 안내 토스트를 띄웁니다.
5. 모임소개·히어로·푸터 문구는 `site_settings`(키-값)에서 옵니다. 저장된 값이 없으면 `app.js`의 `ABOUT_FALLBACK`과 Worker의 `ABOUT_DEFAULTS` 기본 문구를 씁니다.
6. 관리자 모드의 모든 `/api/admin/*` 요청은 `is_admin = 1`인 세션만 통과하고, 일반 대원 토큰은 403입니다.
7. 봉사 일정·회비 통장은 로그인 응답과 `/api/session`으로만 받아 오고, 비로그인 화면은 그 데이터를 쓰지 않습니다. 로그아웃하면 `state`에서도 비웁니다.

## 참고

- 마스코트와 5종 크루 이미지는 모임에서 받은 원본을 잘라 배경을 투명하게 처리해 `assets/`에 넣었습니다.
- 퀴즈 결과 카드·여권 카드는 HTML5 Canvas로 그 자리에서 PNG를 만들어 내려받습니다.
- 색·모서리·그림자 값은 `styles.css` 맨 위 `:root` 토큰만 바꾸면 전체 톤이 바뀝니다.
