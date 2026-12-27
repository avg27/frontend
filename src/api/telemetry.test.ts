import { of, throwError } from 'rxjs';
import { Incident } from './incidents';
import {
  aroundDetection,
  dashboardUrl,
  fetchErrorLogs,
  fetchMetrics,
  groupLogs,
  TELEMETRY_DEFAULTS,
  wholeIncident,
} from './telemetry';

const mockFetch = jest.fn();
jest.mock('@grafana/runtime', () => ({ getBackendSrv: () => ({ fetch: mockFetch }) }));

const incident: Incident = {
  id: 1,
  environment: 'demo',
  service: 'order-api',
  alertName: 'OrderErrorRate',
  status: 'DETECTED',
  startedAt: '2026-12-23T06:00:00Z',
  alertResolvedAt: null,
  alertCount: 1,
};
const start = Date.parse(incident.startedAt);
const DAY = 86_400_000;
const range = aroundDetection(incident);

const numbers = (...rows: Array<[number, number | null]>) => ({
  frames: [
    {
      schema: {
        fields: [
          { name: 'Time', type: 'time' },
          { name: 'Value', type: 'number' },
        ],
      },
      data: { values: [rows.map(([at]) => at), rows.map(([, value]) => value)] },
    },
  ],
});
const logs = (...rows: Array<[number, string]>) => ({
  frames: [
    {
      schema: {
        fields: [
          { name: 'labels', type: 'other' },
          { name: 'Time', type: 'time' },
          { name: 'Line', type: 'string' },
        ],
      },
      data: { values: [rows.map(() => ({})), rows.map(([at]) => at), rows.map(([, line]) => line)] },
    },
  ],
});
const empty = { frames: [{ schema: { fields: [] }, data: { values: [] } }] };
const answer = (results: object) => mockFetch.mockReturnValue(of({ data: { results } }));

beforeEach(() => mockFetch.mockReset());

test('감지 전후 1분을 조회하고, 값이 없는 시점은 0으로 바꾸지 않는다', async () => {
  answer({ rate: numbers([start, 0], [start + 5000, null], [start + 10_000, 38]), p95: empty });
  const result = await fetchMetrics('order-api', range, 'prometheus');
  expect(mockFetch.mock.calls[0][0].data).toMatchObject({
    from: String(start - 60_000),
    to: String(start + 60_000),
  });
  expect(result).toEqual({
    state: 'found',
    points: [
      { at: '2026-12-23T06:00:00.000Z', errorRate: 0, p95: undefined },
      { at: '2026-12-23T06:00:10.000Z', errorRate: 38, p95: undefined },
    ],
  });
});

test('지표가 없는 것과 조회 실패를 구분한다', async () => {
  answer({ rate: empty, p95: empty });
  expect(await fetchMetrics('order-api', range, 'prometheus')).toEqual({ state: 'missing' });
  answer({ rate: { error: 'bad query' }, p95: empty });
  expect(await fetchMetrics('order-api', range, 'prometheus')).toEqual({ state: 'failed' });
  mockFetch.mockReturnValue(throwError(() => new Error('down')));
  expect(await fetchMetrics('order-api', range, 'prometheus')).toEqual({ state: 'failed' });
});

test('로그가 없는 이유를 구분한다', async () => {
  const read = (settings = {}, now = start) =>
    fetchErrorLogs('order-api', range, { ...TELEMETRY_DEFAULTS, ...settings }, now);
  answer({ errors: empty, any: logs([start, 'started']) });
  expect(await read()).toEqual({ state: 'none' });
  answer({ errors: empty, any: empty });
  expect(await read()).toEqual({ state: 'missing' });
  mockFetch.mockReturnValue(throwError(() => new Error('down')));
  expect(await read()).toEqual({ state: 'failed' });

  mockFetch.mockClear();
  expect(await read({ logRetentionDays: 7 }, start + 8 * DAY)).toEqual({ state: 'expired' });
  expect(mockFetch).not.toHaveBeenCalled();
});

test('같은 예외를 묶어 세고 처음 시각을 남긴다', () => {
  const npe = (thread: number) =>
    `2026-12-27T04:15:20.444Z ERROR 1 --- [nio-${thread}] threw exception\n\njava.lang.NullPointerException: "coupon" is null\n\tat OrderService.place(OrderService.java:13)`;
  const wrapped =
    'java.lang.IllegalStateException: a\n\tat A.a(A.java:1)\nCaused by: java.io.IOException: timeout\n\tat B';
  const groups = groupLogs([
    { at: 1, text: npe(1) },
    { at: 2, text: wrapped },
    { at: 3, text: npe(2) },
    { at: 4, text: '2026-12-27T04:15:20.444Z ERROR payment refused' },
  ]);
  expect(groups.map(({ title, count, first }) => [title, count, first.at])).toEqual([
    ['NullPointerException: "coupon" is null', 2, 1],
    ['IOException: timeout', 1, 2],
    ['ERROR payment refused', 1, 4],
  ]);
});

test('전체 보기는 경보가 풀린 1분 뒤에서 끝나고, 안 풀렸으면 지금까지다', () => {
  const now = start + DAY;
  expect(wholeIncident(incident, now).to).toBe(now);
  expect(wholeIncident({ ...incident, alertResolvedAt: '2026-12-23T06:05:00Z' }, now).to).toBe(start + 6 * 60_000);
});

test('대시보드로 갈 때 서비스와 절대 시간을 가져간다', () => {
  expect(dashboardUrl('avg27-order-api', incident, range)).toBe(
    `/d/avg27-order-api?from=${start - 60_000}&to=${start + 60_000}&var-service=order-api&var-env=demo`
  );
});
