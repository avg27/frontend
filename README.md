# frontend

장애 근거를 확인하고 롤백을 승인하는 Grafana App Plugin이에요. (플러그인 ID: `avg27-incidentrecovery-app`)

- 기술: React · TypeScript · Grafana App Plugin (`@grafana/create-plugin`으로 생성)
- 백엔드 API: [avg27/backend](https://github.com/avg27/backend) — Grafana 데이터 프록시로 호출해요
- 전체 실행: [avg27/infra](https://github.com/avg27/infra)는 이 저장소의 `dist/`를 마운트해요

## 개발

```bash
npm install
npm run dev            # 변경 감지 빌드
docker compose up      # 플러그인 단독 개발용 Grafana (localhost:3000)
npm run test:ci && npm run typecheck && npm run lint
```

### 백엔드 없이 화면 보기

플러그인 설정의 **예시 데이터로 보기**를 켜면 예시 장애로 전체 흐름을 볼 수 있어요. 이 저장소의 개발용 Grafana는 켜진 상태로 시작해요.

### 차별점 비교 화면

메뉴의 **차별점 비교**에서 같은 예시 데이터를 Grafana 기본 패널과 우리 플러그인 화면으로 번갈아 볼 수 있어요. 코드는 `src/pages/Compare.tsx`와 `src/compare/`에 있어요. "새로 제안"으로 표시한 기능은 요구사항에 없어서 팀 동의가 필요해요.

### 실제 지표와 로그 연결

장애 화면은 Grafana의 Prometheus와 Loki를 바로 조회해요. 기본값은 infra의 데이터 소스 UID(`prometheus`, `loki`)이고 플러그인 설정에서 바꿀 수 있어요. "대시보드에서 보기"는 플러그인에 들어 있는 `주문 API 상태` 대시보드를 열어요. 대시보드 파일을 고치면 `package.json` 버전을 올려야 이미 켜져 있던 Grafana에도 반영돼요.

연결에 필요한 것:

- **로그:** Loki에 `service` 또는 `service_name` 이름표로 서비스 이름이 있어야 해요. infra에는 아직 로그 수집기가 없어서, 그전에는 "쌓인 로그가 없어요"라고 나와요.
- **응답 p95:** 주문 API가 `http_server_requests_seconds_bucket`을 내보내야 보여요. 지금은 없어서 숨겨요.
- **배포 시점:** 백엔드 상세 API가 `markers`로 줘야 해요. 그전에는 첫 오류, 감지, 경보 해제만 표시해요.

### 독립 웹 시제품

Grafana를 열지 않고 쓰는 웹 화면은 [`web/`](web/README.md)에 있어요. 팀에서 정하기 전의 제안이에요.

## 화면 계획 (기획서 FRONTEND 기준)

화면은 `src/pages/Incidents.tsx`에서 시작하고, 부분별 코드는 `src/incidents/`에 있어요.
디자인은 맥 시스템 설정과 비슷한 시안으로 우선 작업 중이고, 팀에서 확정한 것은 아니에요.

- [x] 장애 목록, 검색, 필터 (FR-UI-01)
- [x] 라이트·다크 모드 (자동은 Grafana 설정을 따라요)
- [x] 승인·보류·거절과 확인 창 (FR-05, NFR-USE-02). 예시 데이터로만 확인했어요
- [x] 직전 재확인과 주문 검증 결과 표시 (FR-06, FR-07). 예시 데이터로만 확인했어요
- [ ] 상세·결정 API 응답 형식을 백엔드와 확정 (`src/api/incidents.ts`의 `IncidentDetail`은 제안)
- [x] Prometheus·Loki에서 실제 지표와 로그 조회 (FR-UI-02). p95와 배포 시점은 아래 "연결에 필요한 것" 참고
- [ ] AI 원인 후보 연결 (FR-UI-03)
- [x] 기존 대시보드로 이동, 로그를 볼 수 없는 이유 표시 (FR-UI-07)
- [ ] 비슷한 장애 기록은 요구사항에 없어서 팀 동의 필요
- [ ] 코드 변경 검토 (2단계)

---

# Grafana app plugin template

This template is a starting point for building an app plugin for Grafana.

## What are Grafana app plugins?

App plugins can let you create a custom out-of-the-box monitoring experience by custom pages, nested data sources and panel plugins.

## Get started

### Frontend

1. Install dependencies

   ```bash
   npm install
   ```

2. Build plugin in development mode and run in watch mode

   ```bash
   npm run dev
   ```

3. Build plugin in production mode

   ```bash
   npm run build
   ```

4. Run the tests (using Jest)

   ```bash
   # Runs the tests and watches for changes, requires git init first
   npm run test

   # Exits after running all the tests
   npm run test:ci
   ```

5. Spin up a Grafana instance and run the plugin inside it (using Docker)

   ```bash
   npm run server
   ```

6. Run the E2E tests (using Playwright)

   ```bash
   # Spins up a Grafana instance first that we tests against
   npm run server

   # If you wish to start a certain Grafana version. If not specified will use latest by default
   GRAFANA_VERSION=11.3.0 npm run server

   # Starts the tests
   npm run e2e
   ```

7. Run the linter

   ```bash
   npm run lint

   # or

   npm run lint:fix
   ```

# Distributing your plugin

When distributing a Grafana plugin either within the community or privately the plugin must be signed so the Grafana application can verify its authenticity. This can be done with the `@grafana/sign-plugin` package.

_Note: It's not necessary to sign a plugin during development. The docker development environment that is scaffolded with `@grafana/create-plugin` caters for running the plugin without a signature._

## Initial steps

Before signing a plugin please read the Grafana [plugin publishing and signing criteria](https://grafana.com/legal/plugins/#plugin-publishing-and-signing-criteria) documentation carefully.

`@grafana/create-plugin` has added the necessary commands and workflows to make signing and distributing a plugin via the grafana plugins catalog as straightforward as possible.

Before signing a plugin for the first time please consult the Grafana [plugin signature levels](https://grafana.com/legal/plugins/#what-are-the-different-classifications-of-plugins) documentation to understand the differences between the types of signature level.

1. Create a [Grafana Cloud account](https://grafana.com/signup).
2. Make sure that the first part of the plugin ID matches the slug of your Grafana Cloud account.
   - _You can find the plugin ID in the `plugin.json` file inside your plugin directory. For example, if your account slug is `acmecorp`, you need to prefix the plugin ID with `acmecorp-`._
3. Create a Grafana Cloud API key with the `PluginPublisher` role.
4. Keep a record of this API key as it will be required for signing a plugin

## Signing a plugin

### Using Github actions release workflow

If the plugin is using the github actions supplied with `@grafana/create-plugin` signing a plugin is included out of the box. The [release workflow](./.github/workflows/release.yml) can prepare everything to make submitting your plugin to Grafana as easy as possible. Before being able to sign the plugin however a secret needs adding to the Github repository.

1. Please navigate to "settings > secrets > actions" within your repo to create secrets.
2. Click "New repository secret"
3. Name the secret "GRAFANA_API_KEY"
4. Paste your Grafana Cloud API key in the Secret field
5. Click "Add secret"

#### Push a version tag

To trigger the workflow we need to push a version tag to github. This can be achieved with the following steps:

1. Run `npm version <major|minor|patch>`
2. Run `git push origin main --follow-tags`

## Learn more

Below you can find source code for existing app plugins and other related documentation.

- [Basic app plugin example](https://github.com/grafana/grafana-plugin-examples/tree/master/examples/app-basic#readme)
- [`plugin.json` documentation](https://grafana.com/developers/plugin-tools/reference/plugin-json)
- [Sign a plugin](https://grafana.com/developers/plugin-tools/publish-a-plugin/sign-a-plugin)
