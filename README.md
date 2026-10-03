# AI Exam Coach development (private)

2026-10-03 사용자 승인으로 현재 Mac 개발 작업본을 개발 원본으로 지정했다. 이 draft는 재사용 가능한 최소 라이브러리·합성 예제·검증만 옮긴 부분 기준본이며, 전체 앱의 이관/출시 완료가 아니다.

## 확인

Node >=22.13에서 `npm test`: Jev shadow/키워드 예비 답안 검토 14개 검증. 외부 provider 호출 없이 mocked OCR의 동의/크기/설정 경계를 확인한다. 키워드 검토는 의미 채점이 아니다. 강사 UI, 원본 설계/DB/전체 앱 연결은 로컬 원본에 보존하며 이번 PR에 포함하지 않았다. 이 저장소는 원래 개발본의 검토한 부분과 연결하는 출발점이다.

수상 참조: https://github.com/axfehlerlee/exam-coach-agent-forge
공개 합성 데모: https://github.com/axfehlerlee/exam-coach-daytona-hacksprint-2026-09-19-public

[이관 상태와 검증 한계](MIGRATION.md)를 먼저 읽는다. 공통 개인 AI 기준은 private my-ai-context의 AI_CONTEXT.md에 유지한다. 코드·설계·테스트 원본은 프로젝트에 둔다. 사용자 지시가 우선하며 Codex 개발/Claude 실제 학습 담당 체계는 유지한다. 다른 AI/Drive에 자동 복사하거나 게시를 AI 채택으로 취급하지 않는다. Issue → branch → draft PR → 검증, 자동 merge 없음.

이전 공개 v0.1 MIT 범위를 소급 변경하지 않는다. 이후 미공개 코드에 새 OSS 라이선스를 부여하지 않는다. 원본 자료/개인 답안/env/기존 Git 이력은 업로드하지 않았다.
