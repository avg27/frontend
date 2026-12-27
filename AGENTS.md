## Project knowledge

This repository contains a **Grafana plugin**. You must Read @./.config/AGENTS/instructions.md before doing changes.

## 프로젝트

이 저장소는 "AI 장애 분석과 복구 자동화" 프로젝트의 일부다. 장애 근거를 보여 주고 담당자의 롤백 결정을 전달하는 Grafana 플러그인이다.

## 지킬 것

- 버튼을 숨기는 것으로 권한 검사를 대신하지 않는다. 권한은 백엔드가 확인한다.
- 화면 디자인은 맥 시스템 설정과 비슷한 시안으로 우선 작업 중이다. 팀이 확정한 것은 아니다.
- 비밀값과 `.env`는 커밋하지 않는다.

## 확인 명령

```bash
npm run test:ci && npm run typecheck && npm run lint
```

실행한 검사와 결과를 보고하고, 실행하지 못한 검사는 이유를 적는다.
