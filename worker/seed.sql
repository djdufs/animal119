-- animal 119 · 초기 시드 데이터 (animal119-db)
-- PIN은 'animal119:' + PIN 의 SHA-256 해시로 저장됩니다.

INSERT OR IGNORE INTO members (id,name,pin_hash,role,is_admin,crew,joins,hours,joined) VALUES ('kwon','권영진','336a04b5e625eee380b53ecc168ac82b9a29eaca1ba2cea7221ef29ca99d7cb4','대표',1,'calico',12,48,'2024-11-02');
INSERT OR IGNORE INTO members (id,name,pin_hash,role,is_admin,crew,joins,hours,joined) VALUES ('kim','김민수','d0a2f58593d5f722abbf2fe04cd9d30417dfe86f22137935c712ad3550af49c4','일반 대원',0,'bichon',7,28,'2025-03-15');
INSERT OR IGNORE INTO members (id,name,pin_hash,role,is_admin,crew,joins,hours,joined) VALUES ('choi','최유나','03ef014116052f919c99011e33040cf4eb2d9d0cafc7dc2562c894f46fc26f48','일반 대원',0,'firefighter',9,36,'2025-01-19');
INSERT OR IGNORE INTO members (id,name,pin_hash,role,is_admin,crew,joins,hours,joined) VALUES ('lee','이서연','e56fc7b25cbeb8dc7f8ac85d018b299c27992d36cf769d0008553f7baea864ec','일반 대원',0,'hamster',5,20,'2025-06-08');
INSERT OR IGNORE INTO members (id,name,pin_hash,role,is_admin,crew,joins,hours,joined) VALUES ('park','박지훈','38ef4da9e2b9be033db9accd681fd3ef356be2d6fbf035f7160a301e09a3e0a3','일반 대원',0,'chick',2,8,'2026-09-14');

INSERT OR IGNORE INTO schedules (id,date,time,title,place,capacity,base,deadline,items,carpool,note) VALUES ('s1','2026-12-13','10:00~14:00','해피독 보호소 견사 대청소','인천 서구 해피독 보호소',14,7,'2026-12-10','["긴팔·긴바지", "미끄러지지 않는 운동화", "개인 물병", "손소독제"]','마전역 5번 출구 09:20 · 차량 2대 (대표 1대, 유나 1대)','견사 14칸 물청소 + 아이들 발 씻기. 장갑과 방수 앞치마는 보호소에서 제공돼.');
INSERT OR IGNORE INTO schedules (id,date,time,title,place,capacity,base,deadline,items,carpool,note) VALUES ('s2','2026-12-20','13:00~16:00','인천대공원 유기견 산책 봉사','인천대공원 반려동물놀이터',10,2,'2026-12-17','["방한 장갑", "따뜻한 겉옷", "배변봉투(모임 지급)", "개인 물병"]','계산역 3번 출구 12:20 · 차량 1대 (서연)','산책이 익숙하지 않은 아이들이 있어서 천천히 걸어 줄 대원을 찾고 있어.');
INSERT OR IGNORE INTO schedules (id,date,time,title,place,capacity,base,deadline,items,carpool,note) VALUES ('s3','2026-12-27','10:00~15:00','연말 정기 봉사 & 사료 나눔','마전동 모임방 → 해피독 보호소',16,1,'2026-12-24','["편한 복장", "차량 이동 가능하면 알려줘", "개인 물병", "간식(대원용)"]','마전역 5번 출구 09:30 · 차량 3대 예정','오전엔 모임방에서 후원 사료를 나누고, 오후엔 보호소에 전달하러 가. 연말 총회 겸 뒤풀이도 있어.');

INSERT OR IGNORE INTO signups (schedule_id,member_id) VALUES ('s1','kim');
INSERT OR IGNORE INTO signups (schedule_id,member_id) VALUES ('s1','lee');

INSERT OR IGNORE INTO ledger (id,date,title,amount,kind) VALUES ('l1','2026-12-07','보호소 간식 · 배변패드 구입',-68000,'지출');
INSERT OR IGNORE INTO ledger (id,date,title,amount,kind) VALUES ('l2','2026-12-01','12월 정기 회비 입금 (15명)',150000,'회비');
INSERT OR IGNORE INTO ledger (id,date,title,amount,kind) VALUES ('l3','2026-11-23','겨울 담요 20장 후원 물품 전달',0,'물품');
INSERT OR IGNORE INTO ledger (id,date,title,amount,kind) VALUES ('l4','2026-11-10','사료 후원금 입금',120000,'후원');
INSERT OR IGNORE INTO ledger (id,date,title,amount,kind) VALUES ('l5','2026-11-05','11월 정기 회비 입금 (15명)',150000,'회비');
INSERT OR IGNORE INTO ledger (id,date,title,amount,kind) VALUES ('l6','2026-10-28','이동식 진료 지원 차량비',-52000,'지출');
INSERT OR IGNORE INTO ledger (id,date,title,amount,kind) VALUES ('l7','2026-10-05','10월 정기 회비 입금 (15명)',150000,'회비');
INSERT OR IGNORE INTO ledger (id,date,title,amount,kind) VALUES ('l8','2026-09-30','봉사 물품(장갑·앞치마) 구입',-30000,'지출');

INSERT OR IGNORE INTO archives (id,date,title,category,crew,people,summary) VALUES ('a1','2026-12-06','12월 견사 대청소 & 목욕','보호소 봉사','firefighter',14,'견사 14칸 물청소와 아이들 목욕까지. 마지막엔 다 같이 붕어빵 먹었어.');
INSERT OR IGNORE INTO archives (id,date,title,category,crew,people,summary) VALUES ('a2','2026-11-22','사료 120kg · 담요 20장 전달','후원','hamster',11,'대원들이 모은 후원금과 물품을 해피독 보호소에 전달했어. 정산 내역은 회비 통장에 공개.');
INSERT OR IGNORE INTO archives (id,date,title,category,crew,people,summary) VALUES ('a3','2026-11-08','이동식 진료 지원','보호소 봉사','bichon',9,'수의사 선생님과 함께 아이들 건강 검진을 도왔어. 겁먹은 아이 손잡아 주기가 제일 힘들었다는 후문.');
INSERT OR IGNORE INTO archives (id,date,title,category,crew,people,summary) VALUES ('a4','2026-10-25','인천대공원 펫티켓 캠페인','캠페인','calico',12,'목줄 착용과 배변봉투 안내, 반려인 고민 상담 부스를 운영했어. 200명 넘게 들렀어.');
INSERT OR IGNORE INTO archives (id,date,title,category,crew,people,summary) VALUES ('a5','2026-10-11','가을 유기견 산책 봉사','산책','chick',8,'낙엽 길을 천천히. 산책이 처음인 아이 셋이 끝까지 걸었어.');
INSERT OR IGNORE INTO archives (id,date,title,category,crew,people,summary) VALUES ('a6','2026-09-27','가을맞이 견사 청소','보호소 봉사','hamster',13,'여름 묵은 때를 벗겨내는 대청소. 창문까지 닦아서 견사가 환해졌어.');
INSERT OR IGNORE INTO archives (id,date,title,category,crew,people,summary) VALUES ('a7','2026-09-13','반려문화 토크 & 영화 상영','캠페인','calico',16,'"개와 산책한다는 것"을 주제로 모여 이야기하고 영화 한 편을 봤어.');
INSERT OR IGNORE INTO archives (id,date,title,category,crew,people,summary) VALUES ('a8','2026-08-23','여름 물놀이 & 미용 봉사','보호소 봉사','firefighter',10,'더위에 지친 아이들을 시원하게 씻기고 발톱·귀 청소까지.');

-- 모임소개 문구 기본값 (대표가 관리자 모드 > 모임소개에서 직접 고칠 수 있어요)
INSERT OR IGNORE INTO site_settings (key,value) VALUES ('heroKicker','청년 자원봉사 · 반려문화');
INSERT OR IGNORE INTO site_settings (key,value) VALUES ('heroTitle','어서 와,
animal 119 마을에!');
INSERT OR IGNORE INTO site_settings (key,value) VALUES ('heroDesc','보호소 청소도, 산책도, 펫티켓 캠페인도.
마음을 쓰는 청년들이 모여 만든 작은 마을이야.');
INSERT OR IGNORE INTO site_settings (key,value) VALUES ('introTitle','동물을 좋아하는 마음으로
동네를 조금 더 다정하게');
INSERT OR IGNORE INTO site_settings (key,value) VALUES ('introBody1','animal 119는 청년 자원봉사·반려문화 모임이야. 한 달에 두 번, 인천 지역 보호소를 찾아 청소와 산책을 돕고, 길에서 만난 반려인과 반려동물이 서로 편안한 마을을 만들기 위해 펫티켓 캠페인을 열어.');
INSERT OR IGNORE INTO site_settings (key,value) VALUES ('introBody2','대원은 20~30대 청년 18명. 각자 본업이 있지만 주말마다 119처럼 달려가는 게 우리 방식이야.');
INSERT OR IGNORE INTO site_settings (key,value) VALUES ('act1Title','보호소 봉사');
INSERT OR IGNORE INTO site_settings (key,value) VALUES ('act1Desc','견사 청소, 물그릇 세척, 아이들 산책까지. 손이 필요한 곳에 손을 보태.');
INSERT OR IGNORE INTO site_settings (key,value) VALUES ('act2Title','반려문화 캠페인');
INSERT OR IGNORE INTO site_settings (key,value) VALUES ('act2Desc','목줄·배변봉투·펫티켓 안내. 서로의 산책이 편안해지도록 알려.');
INSERT OR IGNORE INTO site_settings (key,value) VALUES ('act3Title','후원·나눔 연결');
INSERT OR IGNORE INTO site_settings (key,value) VALUES ('act3Desc','사료와 담요 후원을 보호소에 투명하게 전달하고 정산을 공개해.');
INSERT OR IGNORE INTO site_settings (key,value) VALUES ('step1Title','일정 확인 & 신청');
INSERT OR IGNORE INTO site_settings (key,value) VALUES ('step1Desc','승인된 대원은 『대원 공간 → 봉사 일정』에서 날짜와 준비물을 확인하고 참여를 신청해.');
INSERT OR IGNORE INTO site_settings (key,value) VALUES ('step2Title','카풀 타고 출동');
INSERT OR IGNORE INTO site_settings (key,value) VALUES ('step2Desc','마전역·계산역에서 모여 차량 2~3대로 함께 이동해. 차비는 회비에서 정산.');
INSERT OR IGNORE INTO site_settings (key,value) VALUES ('step3Title','도장 쾅');
INSERT OR IGNORE INTO site_settings (key,value) VALUES ('step3Desc','봉사 후 『대원 공간 → 내 수첩』에 출동 도장이 찍혀. 모을수록 등급이 올라가.');
INSERT OR IGNORE INTO site_settings (key,value) VALUES ('joinNote','반려동물을 좋아하는 마음만 있으면 돼. 봉사 경험은 없어도 괜찮아. 인스타그램 DM이나 아래 안내로 문의해 줘.');
INSERT OR IGNORE INTO site_settings (key,value) VALUES ('instagram','ani_mal119');
INSERT OR IGNORE INTO site_settings (key,value) VALUES ('email','animal119.crew@gmail.com');
INSERT OR IGNORE INTO site_settings (key,value) VALUES ('hoursNote','1~2달에 1회 유동적 봉사 · 신입 문의 상시');
INSERT OR IGNORE INTO site_settings (key,value) VALUES ('notice','신청은 봉사 3일 전까지! 정원이 차면 대기 명단으로 넘어가.');
INSERT OR IGNORE INTO site_settings (key,value) VALUES ('footerPlace','인천 마전동');
INSERT OR IGNORE INTO site_settings (key,value) VALUES ('footerLead','대표 권영진');
