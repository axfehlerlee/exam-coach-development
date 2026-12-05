# 이코 Development 신규 기반 — 2026-12-05

Refs #4, #2. 기존 공개 사이트나 수상본과 분리된 비공개 개발판의 합성 데이터 전용 실행 기반. `main`의 기존 부분 이관 코드는 보존한다. 원격에 전체 기존 앱이 없으므로 기존 앱 전체의 헥사고날 전환·배포 완료가 아니다.

## 1. 의존성 및 실행

`src/domain` (순수 규칙) ← `src/application` (유스케이스, outbound port 계약) ← `src/adapters` (HTTP/SQLite/합성 인증·데이터/UI). `src/start.mjs`에서만 구성한다. 도메인·유스케이스는 Node, DB, HTTP, 모델 SDK를 직접 호출하지 않는다. 기존 `app/`, `study-worker/`는 레거시 이관 후보로 남겨 회귀 방지. 운영 OCR/LLM 호출 없음.

Node 22.13 이상 필요 (`node:sqlite`는 Node 22에서 실험적 API). 의존성 추가 설치 없음.

```sh
node --test tests/hexagonal-workspace.test.mjs tests/mock-inventory.test.mjs
# 각각 별도 터미널, 로컬 개발 전용
ICO_MODE=synthetic node src/start.mjs learner
ICO_MODE=synthetic node src/start.mjs instructor
ICO_MODE=synthetic node src/start.mjs operator
```

학습자 http://127.0.0.1:4311, 교수자 http://127.0.0.1:4312, 운영자 http://127.0.0.1:4313. 각 프로세스가 출력한 임시 개발 세션 토큰을 해당 화면에만 입력. 실제 로그인·SSO 아님. 토큰 소스 저장/전송 금지. 프로세스 종료 후 토큰 폐기. 외부 네트워크에 바인딩하지 않음. 운영 인증 adapter와 HTTPS, 초대/멤버십·코호트 부여 및 DB 계정/네트워크 격리는 실제 운영 전 별도 구현/검증 필요. 개발 권한 모델은 learner/instructor/operator 세 경계이며 강사·조교 및 학원 관리자/내부 관리자 세부 권한은 production RBAC에서 분리할 것.

## 2. 기억 및 개인정보

개발용 SQLite 파일 `.ico-dev/learner.sqlite`, `instructor.sqlite`, `operator.sqlite`는 각각 독립. 학습자 `attempts`, `short_memory`, `long_memory` 저장을 원자적으로 수행. actor는 서버가 발급한 합성 식별자만 사용; client에서 role/tenant/subject를 받지 않는다. 단기 24h, 장기 90일은 합성 개발 기본값이지 운영 보존정책 확정 아님. 접근 시 만료 정리 및 본인 기록 삭제 지원. 새 세션에서는 과거 단기를 읽을 수 없고 장기만 유지. 프로세스 재시작 이후에도 장기 DB 유지. 실제 개인 식별정보·대화 원문·강의 자료·운영 계정은 없음. 운영 전 삭제/백업/보존·암호화·감사·동의 및 자동 만료 작업 검증 필요. 교수자와 운영자는 합성 read model만 제공하며 실제 학생별 기억 접근 또는 교차 DB 공유는 구현하지 않는다.

## 3. 코칭 및 데이터 반입

가상 규칙 1문항으로 오답 선지별 원인 후보·취약 키워드·다음 학습 행동·근거 연결. 학습자의 선택과 지식 근거는 분리하며 실제 심리 원인으로 단정하지 않음. 코칭은 제출 후 세 가지 의도에 대해 규칙 기반 응답. 장/단기 기록도 별도 memoryContext로 전달. 실제 RAG/LLM 챗봇·학습 효과 검증 아님.

기존 360문항은 인계상 1~3회차(하/중/상), 3과목×40문항씩. 원본 내용·권리·최종 검수 상태는 현재 미확인. 재생성/업로드하지 않는다. 원본이 있는 로컬 환경에서 metadata inventory를 구성한 후 `node scripts/check-mock-inventory.mjs /path/to/inventory.json`으로 9개 그룹·중복 ID/해시·신고된 검수/권리/승인 상태를 점검. 입력은 `id, subject, round, difficulty, contentSha256, reviewStatus, rightsStatus, approvalStatus`만 허용. 과목 코드 `insurance-business`, `insurance-contract`, `loss-adjustment-theory`, 난이도 `low/medium/high`; 상태값 `pending/verified`, `pending/confirmed`, `pending/approved`. checker는 신고된 metadata만 확인하며 실제 원문·정답·권리를 검증하거나 데이터를 반입하지 않는다. 운영 연결 전 원문/해시/승인 근거를 담당자가 대조하고 별도 승인된 adapter를 작성해야 한다. 실제 자료는 Git 밖에 둔다.

## 4. 역할별 UI 및 외부 자산

학습자: 현재 문항/선택지, 진단, 복습, 문항 기반 코칭, 장단기 기록. 교수자: 반 전체 보강/개별 보충 지도 예시 구분. 운영자: 합성 문항 수와 원본 반입 상태. 독자 구현한 기본 UI이며 Creative Fabrica 파일은 포함하지 않는다. 공개 상품 소개 후보: [Elinggo](https://www.creativefabrica.com/product/elinggo-exam-prep-app-design/), [SchoolHub](https://www.creativefabrica.com/product/schoolhub-school-management-dashboard/), [Dashbyte](https://www.creativefabrica.com/product/dashbyte-dashboard-ui-kit/). [구독 라이선스 v1.6](https://www.creativefabrica.com/subscription-license/)의 앱 내 파일 삽입·서버 설치·원본 공유 제한 때문에 실제 구독/다운로드 권한 및 앱 이용에 필요한 허가를 확인하기 전 파일 반입/임베딩/공유 금지. 로그인된 외부 브라우저 및 원본 미확보, 후보 선정만 가능. 결제/다운로드 없음.

## 5. 검증 범위와 남은 작업

신규 테스트로 계층 import 제한, 합성 문항 계약, 정답 사전 노출 차단, 오답별 행동, 기억 만료/재접속/삭제/DB 재개방, subject/tenant/role 격리, 세 HTTP 서비스 권한 차단, 채팅 근거 구분, 360 metadata 반입 게이트를 확인한다. 기존 14 focused 및 이전 72/20 실패 집단과 분리. 기존 전체 앱/실제 모델/운영 인증/운영 DB/실제 강사 집계/브라우저 시각 검증/360문항 원본 반입은 미완료. 로컬 원본 및 Issue #2의 안전한 이관, 운영용 port adapters 및 정식 권한 테스트가 다음 통합의 선행조건. 사용자 승인 없이 공개 사이트, main, 배포를 변경하지 않는다.
