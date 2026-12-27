import {
  Candidate,
  DecisionRequest,
  Incident,
  IncidentDetail,
  Deploy,
  FailedJob,
  MetricPoint,
  Source,
  Step,
  TimelineEntry,
} from './incidents';

/** 백엔드 없이 화면을 볼 때 쓰는 예시예요. 실제 서버의 값이 아니에요. */
const ORDERS = ['원두 500g', '머그컵', '드립백 10개입'];
const CANDIDATES: Candidate[] = [
  { version: 'v1.8.5', note: '쿠폰 없는 주문 수정', orders: ORDERS.map((name) => ({ name, passes: true })) },
  {
    version: 'v1.8.4',
    note: '쿠폰 계산 정리',
    orders: ORDERS.map((name, index) => ({ name, passes: index < 2 })),
  },
  { version: 'v1.8.2', note: '할인 계산 수정, 배송비 안내', causedIncident: 1043, orders: [] },
];

export const OUTCOMES = {
  recovered: '복구 성공',
  stillFailing: '되돌려도 주문 실패',
  newVersion: '승인 뒤 새 버전 배포',
  selfRecovered: '저절로 정상화',
  noMetrics: '지표가 끊김',
} as const;
export type Outcome = keyof typeof OUTCOMES;

const SECOND = 1000;
const DAY = 86_400 * SECOND;
const ACTIVE_ID = 1043;

const FAILED_ORDERS = 38;

const PAST = [
  { id: 1038, title: '배송지 없는 주문', days: 18, tookSeconds: 221, from: 'v1.8.0', to: 'v1.7.9' },
  { id: 1031, title: '회원 등급 없는 주문', days: 22, tookSeconds: 242, from: 'v1.7.8', to: 'v1.7.7' },
  { id: 1027, title: '재고 정보 없는 주문', days: 23, tookSeconds: 316, from: 'v1.7.6', to: 'v1.7.5' },
];

export interface SampleSource extends Source {
  reset(outcome: Outcome): void;
}

export function createSampleSource(now: () => number = Date.now): SampleSource {
  let outcome: Outcome = 'recovered';
  let started = now() - 80 * SECOND;
  let decided: { at: number; request: DecisionRequest } | undefined;
  const loaded = now();

  const iso = (time: number) => new Date(time).toISOString();
  const base = { environment: 'demo', service: 'order-api', alertName: 'OrderErrorRate' };

  const active = (): IncidentDetail => {
    const time = now();
    const deployed = started - 11 * SECOND;
    const seconds = decided?.request.decision === 'APPROVE' ? (time - decided.at) / SECOND : -1;
    const approved = seconds >= 0;
    // 승인하고 2초 동안 다시 확인, 4초에 롤백 완료, 7초까지 주문, 13초까지 오류율 관찰 (화면용으로 줄인 시간)
    const stopped = (outcome === 'newVersion' && seconds >= 0.5) || (outcome === 'selfRecovered' && seconds >= 1);
    const rolledBack = !stopped && seconds >= 4;
    const firstOrderFailed = outcome === 'stillFailing' && seconds >= 5;
    const finished = !stopped && !firstOrderFailed && seconds >= 13;
    const current = rolledBack ? 'v1.8.1' : outcome === 'newVersion' && stopped ? 'v1.8.3' : 'v1.8.2';

    const status = !decided
      ? 'WAITING_ACTION'
      : !approved
        ? 'WAITING_ACTION'
        : stopped
          ? outcome === 'selfRecovered'
            ? 'RECOVERED'
            : 'WAITING_ACTION'
          : firstOrderFailed
            ? 'NOT_RECOVERED'
            : finished
              ? outcome === 'noMetrics'
                ? 'NEEDS_CHECK'
                : 'RECOVERED'
              : rolledBack
                ? 'VERIFYING'
                : 'EXECUTING';

    const step = (index: number, name: string, before: string, after: string, failed?: string): Step => {
      const done = seconds >= (index + 1) * 0.5;
      const reached = !stopped || done;
      if (!approved || !reached) {
        return { name, state: 'waiting', result: before };
      }
      return done
        ? { name, state: failed ? 'failed' : 'passed', result: failed ?? after }
        : { name, state: 'running', result: '확인 중' };
    };
    const checks = [
      step(0, '배포 버전', 'v1.8.2', 'v1.8.2 그대로', outcome === 'newVersion' ? 'v1.8.3으로 바뀜' : undefined),
      step(1, '쿠폰 없는 주문', '실패', outcome === 'selfRecovered' ? '이제 통과해요' : '여전히 실패'),
      step(2, '승인 기한', '30분', '남아 있음'),
      step(3, '다른 복구 작업', '없음', '없음'),
    ];
    if (outcome === 'newVersion' && stopped) {
      checks.slice(1).forEach((check) => Object.assign(check, { state: 'waiting', result: '확인 안 함' }));
    }
    if (outcome === 'selfRecovered' && stopped) {
      checks.slice(2).forEach((check) => Object.assign(check, { state: 'waiting', result: '확인 안 함' }));
    }

    const rate =
      rolledBack && !firstOrderFailed && outcome !== 'stillFailing' ? Math.max(0.3, 38 - (seconds - 4) * 9) : 38;
    const verification: Step[] = ORDERS.map((name, index) => {
      const at = 5 + index;
      if (!rolledBack || (firstOrderFailed && index > 0)) {
        return { name, state: 'waiting', result: '아직 안 보냄' };
      }
      if (seconds < at) {
        return {
          name,
          state: seconds >= at - 1 ? 'running' : 'waiting',
          result: seconds >= at - 1 ? '보내는 중' : '아직 안 보냄',
        };
      }
      return firstOrderFailed
        ? { name, state: 'failed', result: '또 실패' }
        : { name, state: 'passed', result: '통과' };
    });
    const watching = rolledBack && !firstOrderFailed && seconds >= 7;
    verification.push({
      name: '1분 오류율 1% 미만',
      state: !watching ? 'waiting' : finished ? (outcome === 'noMetrics' ? 'failed' : 'passed') : 'running',
      result: !watching
        ? '아직 안 봄'
        : outcome === 'noMetrics' && seconds >= 9
          ? '지표가 끊김'
          : `${rate.toFixed(1)}%, ${Math.min(60, Math.round((seconds - 7) * 10))}초`,
    });

    const metrics: MetricPoint[] = [
      [-60, 0.2],
      [-11, 0.2],
      [0, 0.2],
      [9, 14],
      [23, 34],
      [33, 38],
    ].map(([at, value]) => ({ at: iso(started + at * SECOND), errorRate: value, p95: p95(value) }));
    if (rolledBack) {
      metrics.push({ at: iso(decided!.at + 4 * SECOND), errorRate: 38, p95: p95(38) });
    }
    const lastSeen = decided && finished ? decided.at + 13 * SECOND : stopped ? decided!.at + SECOND : time;
    const lastRate = outcome === 'selfRecovered' && stopped ? 0.3 : rate;
    if (!(outcome === 'noMetrics' && seconds >= 9)) {
      metrics.push({ at: iso(lastSeen), errorRate: lastRate, p95: p95(lastRate) });
    }

    const timeline: TimelineEntry[] = [
      { at: iso(deployed), text: 'v1.8.2 배포', actor: 'GitHub Actions' },
      { at: iso(started), text: '쿠폰 없는 주문이 실패하기 시작', actor: 'order-api' },
      { at: iso(started + 40 * SECOND), text: '오류율 경보 발생', actor: 'Grafana' },
    ];
    if (decided) {
      const { decision, reason } = decided.request;
      const label = { APPROVE: 'v1.8.1로 되돌리기 승인', HOLD: '보류', REJECT: '거절' }[decision];
      timeline.push({ at: iso(decided.at), text: reason ? `${label}: ${reason}` : label, actor: '나' });
      const add = (at: number, text: string) =>
        timeline.push({ at: iso(decided!.at + at * SECOND), text, actor: '백엔드' });
      if (stopped) {
        add(
          outcome === 'newVersion' ? 0.5 : 1,
          outcome === 'newVersion' ? '새 버전이 배포돼 승인 취소' : '이미 정상이라 되돌리지 않음'
        );
      }
      if (rolledBack) {
        add(4, 'v1.8.1로 되돌리기 완료');
      }
      if (firstOrderFailed) {
        add(5, '주문이 또 실패해 자동 조치 중단');
      }
      if (finished) {
        add(13, outcome === 'noMetrics' ? '지표가 끊겨 정상 여부를 판정하지 못함' : '주문 3번 통과, 1분 오류율 0.3%');
      }
    }

    return {
      ...base,
      id: ACTIVE_ID,
      title: '쿠폰 없는 주문',
      status,
      startedAt: iso(started),
      alertResolvedAt: status === 'RECOVERED' ? iso(time) : null,
      alertCount: 5,
      summary: '최근 주문 100건 중 38건이 실패했어요. v1.8.2를 배포한 뒤부터예요.',
      metrics,
      markers: [
        { at: iso(deployed), label: 'v1.8.2 배포' },
        ...(rolledBack ? [{ at: iso(decided!.at + 4 * SECOND), label: '롤백' }] : []),
      ],
      rollback: {
        actionId: 'sample-1043',
        currentVersion: current,
        targetVersion: 'v1.8.1',
        compatibility: 'DB 구조가 같아 되돌릴 수 있어요',
        impact: '주문 API가 약 10초 동안 느려질 수 있어요',
        lost: ['배송비 안내'],
        expiresAt: iso(loaded + 1800 * SECOND),
        // 버전이 바뀌면 이전 승인은 쓸 수 없어서 다시 결정해야 해요.
        decision: outcome === 'newVersion' && stopped ? undefined : decided?.request.decision,
        reason: decided?.request.reason,
      },
      evidence: [
        {
          kind: 'fact',
          text: '쿠폰이 없는 주문만 실패해요',
          source: '로그',
          detail: 'NullPointerException: coupon is null\n  at OrderService.discount(OrderService.java:42)',
        },
        {
          kind: 'fact',
          text: 'v1.8.2에서 할인 계산 코드가 바뀌었어요',
          source: '변경 파일',
          detail: 'OrderService.java 38~45줄',
        },
        { kind: 'guess', text: '쿠폰이 없을 때를 처리하지 않은 것 같아요' },
      ],
      checks,
      verification,
      errors: [
        {
          title: 'NullPointerException: coupon is null',
          count: FAILED_ORDERS,
          firstAt: iso(started),
          text: 'ERROR POST /orders 500\njava.lang.NullPointerException: coupon is null\n  at OrderService.discount(OrderService.java:42)\n  at OrderController.place(OrderController.java:22)',
        },
      ],
      timeline,
    };
  };

  const past = ({ id, title, days, tookSeconds, from, to }: (typeof PAST)[number]): IncidentDetail => {
    const start = loaded - days * DAY;
    const end = start + tookSeconds * SECOND;
    const back = end - 70 * SECOND;
    return {
      ...base,
      id,
      title,
      status: 'RECOVERED',
      startedAt: iso(start),
      alertResolvedAt: iso(end),
      alertCount: 3,
      metrics: [
        [start - 40 * SECOND, 0.2],
        [start, 0.2],
        [start + 20 * SECOND, 30],
        [start + 32 * SECOND, 36],
        [back, 36],
        [back + 12 * SECOND, 4],
        [back + 22 * SECOND, 0.3],
        [end, 0.3],
      ].map(([at, value]) => ({ at: iso(at), errorRate: value, p95: p95(value) })),
      markers: [
        { at: iso(start - 9 * SECOND), label: `${from} 배포` },
        { at: iso(back), label: '롤백' },
      ],
      timeline: [
        { at: iso(start - 9 * SECOND), text: `${from} 배포`, actor: 'GitHub Actions' },
        { at: iso(start), text: `${title}이 실패하기 시작`, actor: 'order-api' },
        { at: iso(back), text: `${to}로 되돌리기 완료`, actor: '백엔드' },
        { at: iso(end), text: '주문 3번 통과, 1분 오류율 0.3%', actor: '백엔드' },
      ],
    };
  };

  const deploys = (): Deploy[] => {
    const { rollback, markers = [], timeline = [] } = active();
    const undone = markers.find(({ label }) => label === '롤백');
    const replaced = timeline.find(({ text }) => text.startsWith('새 버전'));
    return [
      ...(undone ? [{ at: undone.at, version: rollback!.targetVersion, rolledBack: true }] : []),
      ...(replaced ? [{ at: replaced.at, version: rollback!.currentVersion }] : []),
      { at: iso(started - 11 * SECOND), version: 'v1.8.2', incidentId: ACTIVE_ID },
      { at: iso(loaded - 3 * DAY), version: 'v1.8.1' },
      { at: iso(loaded - 18 * DAY + 151 * SECOND), version: 'v1.7.9', rolledBack: true },
      { at: iso(loaded - 18 * DAY - 9 * SECOND), version: 'v1.8.0', incidentId: 1038 },
    ];
  };

  const jobs = (): FailedJob[] => {
    const recovered = active().status === 'RECOVERED';
    // 복구된 뒤에 다시 주문했는지 봐요. 예시에서는 세 건만 남아요.
    const make = (incidentId: number, first: number, count: number, at: number, waiting: boolean) =>
      Array.from({ length: count }, (_, index): FailedJob => ({
        name: `주문 ${first + index}`,
        incidentId,
        at: iso(at + index * 2 * SECOND),
        state: waiting ? 'waiting' : [0, 3, 9].includes(index) ? 'open' : 'retried',
      }));
    return [
      ...make(ACTIVE_ID, 2071, FAILED_ORDERS, started, !recovered),
      ...make(1038, 1412, 12, loaded - 18 * DAY, false),
    ];
  };

  const all = () => [active(), ...PAST.map(past)];
  return {
    snapshot: async () => ({
      incidents: all().map(
        ({ id, environment, service, alertName, status, startedAt, alertResolvedAt, alertCount, title }): Incident => ({
          id,
          environment,
          service,
          alertName,
          status,
          startedAt,
          alertResolvedAt,
          alertCount,
          title,
        })
      ),
      deploys: deploys(),
      candidates: CANDIDATES,
      jobs: jobs(),
    }),
    detail: async (id) => {
      const found = all().find((incident) => incident.id === id);
      if (!found) {
        throw new Error(`장애를 찾을 수 없어요: ${id}`);
      }
      return found;
    },
    decide: async (_actionId, request) => {
      const { rollback } = active();
      // 같은 결정을 두 번 보내도 처음 결정만 남아요. 보류한 뒤에는 다시 결정할 수 있어요.
      if (rollback?.decision && rollback.decision !== 'HOLD') {
        return;
      }
      if (rollback?.currentVersion === 'v1.8.3') {
        // 새 버전 기준으로 다시 승인하면 이번에는 끝까지 진행해요.
        outcome = 'recovered';
      }
      decided = { at: now(), request };
    },
    reset: (next) => {
      outcome = next;
      started = now() - 80 * SECOND;
      decided = undefined;
    },
  };
}

const p95 = (errorRate: number) => Math.round(120 + (Math.max(0, errorRate - 0.2) / 37.8) * 735);
