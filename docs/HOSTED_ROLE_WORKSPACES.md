# 이코 Development — 역할별 호스팅 런타임

2026-12-18. 공개 시연판과 수상본은 계속 유지한다. 기존 Node SQLite 합성 개발판과 운영용 D1/ChatGPT Sites 어댑터의 실행 진입점을 각각 유지한다.

## 구성 및 실행

- `role-app/domain.mjs`, `role-app/practice.mjs` 및 `app/portal/domain/practice.ts`는 기억·연습문제 업무 규칙을 제공한다.
- `role-app/application.mjs`, `role-app/attempts.mjs`, `role-app/practice-coach.mjs`, `app/portal/application/practice.ts`는 주입된 포트로 기억, 풀이, 코칭을 처리한다.
- `role-app/d1.mjs`, `role-app/attempts-d1.mjs`, `role-app/session-repository.mjs`, `role-app/practice-catalog.mjs`는 D1과 자체 제작 문제 데이터 원천을 연결한다.
- `role-app/worker.mjs`에서 역할 고정과 로그인, 세션, 요청 검증, 경로 연결을 수행한다. 세 대시보드는 각각 별도 Worker와 D1을 구성한다.
- `role-app/hosting/drizzle`은 DB 마이그레이션이다. 운영 D1은 요청 중에 스키마를 생성하지 않는다.

`npm test`는 기존 합성 개발판과 호스팅 런타임 테스트를 실행한다. 호스팅 SQL을 실제 SQLite에 적용해 DB 저장·권한·만료·재시도·삭제를 검증한다. 역할별 호스팅 체크아웃의 .openai/hosting.json에 각 Site ID와 DB 바인딩을 준비하고, 개발본에서 `npm install` 이후 `node scripts/prepare_role_site.mjs learner /absolute/site/checkout`을 실행한다. instructor/admin도 각각 다른 Site 체크아웃과 DB로 준비한다. 플랫폼의 검증된 로그인 헤더를 사용하며, instructor/admin은 플랫폼 Site 초대 정책에 더해 서버 환경변수 ROLE_ALLOWED_EMAILS 또는 ROLE_ALLOWED_IDS에 등록된 계정만 허용한다. 이메일 및 실제 로그인 식별자는 이 저장소에 저장하지 않는다.

## 기능과 데이터

- 54문항(3세트 × 3과목 × 6문항)으로 서버 채점 및 문항별 규칙 기반 코칭을 제공한다. 이 문제 세트는 종전 공개 독립 제작 연습 데이터이다. 공식 기출 원문, 교재, 실제 개인 풀이, 강의 전사 및 원본 디자인 파일을 이 브랜치에 넣지 않는다.
- 채점 기록은 계정에 귀속되고 90일 동안 최대 100회 보존되며 조회, 저장된 풀이 재검토, 삭제를 지원한다. 재시도는 같은 풀이 ID로 처리하며 채팅은 서버에 저장된 풀이로 답한다.
- 단기 메모와 코칭 문답은 현재 세션에서 24시간, 장기 메모는 직접 선택할 때만 계정에 저장하며 본인 삭제를 지원한다. 최대 80개 단기/100개 장기 메모. 만료 레코드는 읽기·쓰기 시 물리적으로 제거한다. 실제 사용자 간 공유 기능은 별도 승인된 연결이 필요하다.
- 강사 화면은 본인이 기록한 반 전체 보강·개별 지도, 운영 화면은 등록 문항 수와 점검 기록을 제공한다. 실제 학생 집계를 제공하지 않는다.
- 문항의 채점 근거는 자체 제작 정답표이며 공식 법령 또는 교재의 정답 해설, RAG/LLM 추론 결과로 표시하지 않는다. 문항 관련 개인 기억은 근거와 분리한다.
- 360문항 원본 확인 및 정답·권리 검수는 기존 `scripts/check-mock-inventory.mjs` 게이트와 연계할 예정이며 실제 원본이 제공될 때까지 반입 보류. 120개 개발/최종 평가 계획이 원본 반입과 다르다.
- Creative Fabrica 세 후보 Elinggo, SchoolHub, Dashbyte를 참고한 독자 레이아웃. 라이선스 원본 미포함.

## 2026-12-18 호스팅 검증

- 3개의 독립된 비공개 역할 환경 v1 배포 완료. 각 환경에서 `role_memory`, `role_study_sessions`, `role_attempts` 테이블을 확인했다.
- 개발본 `npm test` 42건 통과(합성 개발판 28건, 역할 런타임 14건). 각 역할 번들에 비공개 원본 문항 표식이 포함되지 않았음을 확인했다.
- 소유자 로그인으로 학습자 환경에서 6문항 서버 채점, 저장된 정답과 선택에 따른 코칭, 단기 기억과 수동 장기 기억 저장, 새로고침 후 복원과 새 세션에서 단기/장기 분리, 저장된 채점 기록 재검토를 확인했다. 다른 두 역할 환경에 이 학습자의 메모가 표시되지 않았다. 테스트로 만든 메모와 풀이를 삭제하고 새로고침 후 빈 목록을 확인했다.
- 운영 화면의 실제 등록 수 54문항을 확인했다. 공개 시연판 v10은 변경하지 않았다.

## 남은 검증

기존 전체 앱의 모든 보관/심사자 경로와 원본 Mac 앱을 통합한 것이 아니다. 별도 초대 사용자 계정, 강사와 학습자 코호트 연결 및 실제 효과, 유료 모델 호출, 360문항 반입, 원본 UI 에셋 반입은 별도 검증 항목이다. 공개 사이트의 동작이나 접근 범위를 바꾸지 않는다.
