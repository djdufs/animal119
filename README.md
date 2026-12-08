# animal 119 · 마을 사이트

청년 자원봉사·반려문화 모임 **animal 119**의 통합 웹사이트입니다.
빌드 없이 GitHub Pages(`main` 브랜치 / 루트)에서 바로 서빙되는 순수 HTML·CSS·JS 구조예요.

- 사이트: https://djdufs.github.io/animal119/
- 예전 '반려동물 동네지도' 코드: `legacy-map` 브랜치에 그대로 보존

## 화면 구성

| 탭 | 내용 | 로그인 |
| --- | --- | --- |
| 마을 게시판 (홈) | 다음 출동 D-day, 새 앨범, 회비 잔액, 내 기록 요약 | 누구나 |
| 모임소개 | 소개·활동 방식 3단계·인스타그램 `@ani_mal119`·신입 문의 | 누구나 |
| 봉사안내 | 다가오는 보호소 봉사 카드(모집 현황·준비물·카풀) + 참여 신청/취소 | 신청은 로그인 후 |
| 추억앨범 | 지난 활동 카드 + 카테고리 필터 | 누구나 |
| 펫티켓 퀴즈 | 모동숲 주민 대화창 스타일 5문제 → 크루 성향 결과 카드(PNG 저장) | 누구나 |
| 대원 수첩 | 여권(크루 선택·PNG 저장), 119 마일리지 도장판, 투명 회비 통장, 다음 출동 신청 | 로그인 후 |
| 대표 패널 | 대원별 출석 도장(+1회·+4시간), 새 봉사 일정 등록, 회비·물품 정산 추가 | 대표만 |

### 체험 계정

| 이름 | PIN | 권한 | 크루 |
| --- | --- | --- | --- |
| 김민수 | 1111 | 일반 대원 | 비숑 |
| 권영진 | 0329 | 대표(관리자) | 삼색고양이 |

## 파일 구조

```
index.html      화면 마크업 (히어로·너굴폰 메뉴·각 탭·로그인 모달)
styles.css      디자인 토큰과 전체 스타일 (모바일 우선, 560px/860px 브레이크포인트)
app.js          데이터 시드, 상태 저장, 렌더링, 퀴즈, Canvas 카드 생성
assets/
  mascot-logo.png   메인 마스코트(소방관 헬멧 강아지, 배경 투명)
  crew-chick.png    파랑 병아리
  crew-bichon.png   노랑 비숑
  crew-firefighter.png  핑크 소방견
  crew-hamster.png  민트 햄스터
  crew-calico.png   연보라 삼색고양이
  favicon.png
```

## 데이터 저장

지금은 브라우저 `localStorage`(`animal119:v1`)에 저장합니다.
대원 명단·일정·신청·회비 내역·앨범이 모두 이 한 덩어리(state)에 들어 있어요.

서버로 옮길 때는 `app.js`의 `store` 객체 두 함수만 바꾸면 됩니다.

```js
var store = {
  load: function () { /* Supabase select → state 형태로 반환 */ },
  save: function (state) { /* Supabase upsert */ }
};
```

### Supabase로 옮길 때 (권장 스키마)

```sql
create table members (
  id text primary key, name text not null, pin text not null,
  role text not null default '일반 대원', admin boolean default false,
  crew text default 'chick', joins int default 0, hours int default 0,
  joined date not null
);

create table schedules (
  id text primary key, date date not null, time text, title text not null,
  place text, capacity int default 12, base int default 0,
  deadline date, items text[], carpool text, note text
);

create table signups (
  schedule_id text references schedules(id) on delete cascade,
  member_id text references members(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (schedule_id, member_id)
);

create table ledger (
  id text primary key, date date not null, title text not null,
  amount int default 0, kind text default '회비'
);

create table archive (
  id text primary key, date date not null, title text not null,
  category text, crew text, people int, summary text
);
```

- 사진 앨범을 많이 올릴 계획이면 Supabase Storage(무료 1GB)보다 Cloudflare R2(무료 10GB)나
  Google Drive를 붙이는 편이 여유롭습니다.
- 무료 Supabase는 7일 미사용 시 일시정지되므로, 트래픽이 적은 모임 사이트라면
  Cloudflare D1(5GB) + Pages 조합도 가볍게 쓸 수 있어요.
- 로그인은 지금 PIN 비교를 클라이언트에서 합니다. 서버로 옮기면 Supabase Auth(매직링크)나
  간단한 RPC(`login(pin)`)로 바꾸고, `pin` 컬럼은 해시로 저장하세요.

## 배포

```bash
git add -A
git commit -m "..."
git push origin main
```

GitHub Pages 설정: **Settings → Pages → Source: Deploy from a branch → main / (root)**.
빌드 단계가 없어서 푸시 후 1분 안에 반영됩니다. `.github/workflows`는 쓰지 않습니다.

## 참고

- 마스코트와 5종 크루 이미지는 모임에서 받은 원본(`attachments/2026-12-08/`)을
  잘라 배경을 투명하게 처리해 `assets/`에 넣었습니다.
- 퀴즈 결과 카드·여권 카드는 HTML5 Canvas로 그 자리에서 PNG를 만들어 내려받습니다.
- 색·모서리·그림자 값은 `styles.css` 맨 위 `:root` 토큰만 바꾸면 전체 톤이 바뀝니다.
