## Project knowledge

This repository contains a **Grafana plugin**. You must Read @./.config/AGENTS/instructions.md before doing changes.

## 공통 문서

이 저장소는 "AI 장애 분석과 복구 자동화" 프로젝트의 일부다. 장애 근거를 보여 주고 담당자의 롤백 결정을 전달하는 Grafana 플러그인이다.

작업 전에 공통 지침 `../docs/AGENTS.md`를 먼저 읽고, 거기서 안내하는 문서 중 지금 작업에 필요한 것만 연다.
`docs` 저장소가 옆 폴더에 없으면 [avg27/docs](https://github.com/avg27/docs/blob/main/AGENTS.md)에서 읽는다. 읽지 못했다면 내용을 추측하지 말고 그 사실을 알린다.

이 저장소에서 자주 보는 문서:

- 기능별 요구사항: `../docs/features/README.md` ([링크](https://github.com/avg27/docs/blob/main/features/README.md))
- 장애 조사 화면: `../docs/features/incident-monitoring.md` ([링크](https://github.com/avg27/docs/blob/main/features/incident-monitoring.md))
- 롤백 승인 화면: `../docs/features/rollback-approval.md` ([링크](https://github.com/avg27/docs/blob/main/features/rollback-approval.md))
- API 초안: `../docs/contracts/openapi.yaml` ([링크](https://github.com/avg27/docs/blob/main/contracts/openapi.yaml))
- 서비스별 책임: `../docs/architecture/boundaries.md` ([링크](https://github.com/avg27/docs/blob/main/architecture/boundaries.md))

## 이 저장소의 문서

코드를 고치기 전에 `docs/README.md`를 읽고 필요한 문서만 연다. 코드 위치와 구현 상태는 `docs/code-map.md`, 검사 방법은 `docs/checks.md`에 있다.
작업으로 내용이 달라지면 같은 PR에서 함께 고친다.

## 지킬 것

- 버튼을 숨기는 것으로 권한 검사를 대신하지 않는다. 권한은 백엔드가 확인한다.
- 화면 디자인은 맥 시스템 설정과 비슷한 시안으로 우선 작업 중이다. 팀이 확정한 것은 아니다.
- 요구사항 내용은 여기에 옮겨 적지 않는다. 원본은 `docs` 저장소에만 둔다.
- 비밀값과 `.env`는 커밋하지 않는다.

## 확인 명령

```bash
npm run test:ci && npm run typecheck && npm run lint
```

실행한 검사와 결과를 보고하고, 실행하지 못한 검사는 이유를 적는다.
