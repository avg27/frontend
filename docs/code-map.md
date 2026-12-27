# 코드 지도

`main`에는 Grafana App Plugin이 있다. 독자 서비스 시제품은 `feat/standalone-web` 브랜치의 `web/`에 있고 아직 합치지 않았다.

| 고칠 것                           | 위치                                                   |
| --------------------------------- | ------------------------------------------------------ |
| 장애 화면의 시작점, 주기적 조회   | `src/pages/Incidents.tsx`                              |
| 목록, 상세, 그래프, 로그, 확인 창 | `src/incidents/`                                       |
| 상태 이름과 제목                  | `src/incidents/status.ts`                              |
| 색과 모양, 라이트·다크            | `src/incidents/styles.ts`, `src/incidents/useMode.tsx` |
| 백엔드 호출과 응답 형식           | `src/api/incidents.ts`                                 |
| Prometheus와 Loki 조회            | `src/api/telemetry.ts`                                 |
| 예시 데이터와 다섯 가지 결과      | `src/api/sample.ts`                                    |
| 차별점 비교 화면                  | `src/pages/Compare.tsx`, `src/compare/`                |
| 주문 API 대시보드                 | `src/dashboards/order-api.json`                        |

## 백엔드와 맞지 않는 부분

- `IncidentDetail`의 추가 항목과 `POST /actions/{id}/decision`은 화면에서 제안한 형식이다. 백엔드에는 아직 없다.
- 승인, 직전 재확인과 복구 결과는 예시 데이터로만 확인했다.

## 헷갈리기 쉬운 점

- `.config/`와 플러그인 ID·종류는 바꾸지 않는다.
- 대시보드 파일을 고치면 `package.json` 버전을 올려야 이미 켜진 Grafana에 반영된다.
- `plugin.json`을 고치면 Grafana를 다시 시작해야 한다.
