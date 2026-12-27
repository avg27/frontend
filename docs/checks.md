# 확인 방법

```bash
npm run test:ci && npm run typecheck && npm run lint
npm run build
```

| 바꾼 곳                  | 추가로 확인할 것                                 |
| ------------------------ | ------------------------------------------------ |
| 장애 화면                | `src/pages/Incidents.test.tsx`                   |
| 지표와 로그 조회         | `src/api/telemetry.test.ts`                      |
| 차별점 비교              | `src/pages/Compare.test.tsx`                     |
| 메뉴, 설정, Grafana 연동 | `npm run server`로 Grafana를 켠 뒤 `npm run e2e` |

## 화면을 고칠 때

- 폭 320, 390, 768, 1440px에서 라이트와 다크를 모두 확인한다. 옆으로 넘치거나 글자가 겹치면 안 된다.
- 키보드만으로 버튼, 목록과 확인 창을 쓸 수 있어야 한다.
- 예시 데이터로 본 결과와 실제 백엔드로 본 결과를 구분해 보고한다.
