import { getBackendSrv } from '@grafana/runtime';
import { lastValueFrom } from 'rxjs';
import { Incident, MetricPoint } from './incidents';

/** 플러그인 설정에서 바꿀 수 있어요. 기본값은 infra 저장소의 데이터 소스 이름이에요. */
export interface TelemetrySettings {
  prometheusUid: string;
  lokiUid: string;
  dashboardUid: string;
  /** 로그 보관 기간(일). 모르면 비워 둬요. */
  logRetentionDays?: number;
}

export const TELEMETRY_DEFAULTS: TelemetrySettings = {
  prometheusUid: 'prometheus',
  lokiUid: 'loki',
  dashboardUid: 'avg27-order-api',
};

export interface TimeRange {
  from: number;
  to: number;
}

export interface LogLine {
  at: number;
  text: string;
}

export type LogResult =
  | { state: 'found'; lines: LogLine[]; limited: boolean }
  /** expired: 보관 기간이 지남, none: 오류 로그 없음, missing: 로그 자체가 없음, failed: 조회 실패 */
  | { state: 'expired' | 'none' | 'missing' | 'failed' };

export type MetricResult = { state: 'found'; points: MetricPoint[] } | { state: 'missing' | 'failed' };

interface Frame {
  schema: { fields: Array<{ name: string; type?: string }> };
  data: { values: unknown[][] };
}
type QueryResponse = { results: Record<string, { error?: string; frames?: Frame[] }> };

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const LOG_LIMIT = 500;
// Loki가 로그를 받을 때 서비스 이름으로 직접 만드는 이름표예요. 수집기가 바뀌어도 같아요.
const SERVICE_LABEL = 'service_name';

/** 화면 초안의 조회 범위인 감지 전후 1분이에요. (FR-UI-02) */
export const aroundDetection = ({ startedAt }: Incident): TimeRange => {
  const at = Date.parse(startedAt);
  return { from: at - MINUTE, to: at + MINUTE };
};

/** 감지 1분 전부터 경보가 풀린 1분 뒤까지예요. 아직 안 풀렸으면 지금까지 봐요. */
export const wholeIncident = (incident: Incident, now: number): TimeRange => ({
  from: aroundDetection(incident).from,
  to: Math.min(now, incident.alertResolvedAt ? Date.parse(incident.alertResolvedAt) + MINUTE : now),
});

const quote = (value: string) => JSON.stringify(value);

const query = async (range: TimeRange, queries: Array<{ refId: string } & Record<string, unknown>>) => {
  const { results } = (
    await lastValueFrom(
      getBackendSrv().fetch<QueryResponse>({
        url: '/api/ds/query',
        method: 'POST',
        showErrorAlert: false,
        data: { from: String(range.from), to: String(range.to), queries },
      })
    )
  ).data;
  return (refId: string): Frame[] => {
    const result = results[refId];
    if (!result || result.error) {
      throw new Error(result?.error ?? `${refId} 결과가 없어요`);
    }
    return result.frames ?? [];
  };
};

const column = (frame: Frame, match: (field: { name: string; type?: string }) => boolean) =>
  frame.data.values[frame.schema.fields.findIndex(match)] ?? [];

const series = (frames: Frame[]): Array<[number, number]> =>
  frames.flatMap((frame) => {
    const values = column(frame, ({ type }) => type === 'number');
    return (column(frame, ({ type }) => type === 'time') as number[]).flatMap((at, index): Array<[number, number]> => {
      const value = values[index];
      // 주문이 없던 구간은 계산할 수 없어요. 0%로 바꾸지 않고 비워 둬요.
      return typeof value === 'number' && Number.isFinite(value) ? [[at, value]] : [];
    });
  });

export async function fetchMetrics(service: string, range: TimeRange, uid: string): Promise<MetricResult> {
  const step = Math.max(5_000, Math.ceil((range.to - range.from) / 300 / 1000) * 1000);
  const window = `${Math.max(60, step / 1000)}s`;
  // 경보 규칙(infra의 order-error-rate.yml)과 같은 계산이에요.
  const orders = `service=${quote(service)},uri="/orders"`;
  const total = `sum(rate(http_server_requests_seconds_count{${orders}}[${window}]))`;
  const base = {
    datasource: { uid, type: 'prometheus' },
    range: true,
    instant: false,
    intervalMs: step,
    maxDataPoints: 1000,
  };
  try {
    const frames = await query(range, [
      {
        ...base,
        refId: 'rate',
        expr: `100 * (sum(rate(http_server_requests_seconds_count{${orders},status=~"5.."}[${window}])) or vector(0)) / ${total}`,
      },
      {
        ...base,
        refId: 'p95',
        expr: `1000 * histogram_quantile(0.95, sum by (le) (rate(http_server_requests_seconds_bucket{${orders}}[${window}])))`,
      },
    ]);
    const p95 = new Map(series(frames('p95')));
    const points = series(frames('rate')).map(([at, errorRate]) => ({
      at: new Date(at).toISOString(),
      errorRate,
      p95: p95.get(at),
    }));
    return points.length > 0 ? { state: 'found', points } : { state: 'missing' };
  } catch {
    return { state: 'failed' };
  }
}

export async function fetchErrorLogs(
  service: string,
  range: TimeRange,
  { lokiUid, logRetentionDays }: TelemetrySettings,
  now: number
): Promise<LogResult> {
  if (logRetentionDays && range.to < now - logRetentionDays * DAY) {
    return { state: 'expired' };
  }
  const stream = `{${SERVICE_LABEL}=${quote(service)}}`;
  const base = { datasource: { uid: lokiUid, type: 'loki' }, queryType: 'range', direction: 'forward' };
  try {
    const frames = await query(range, [
      { ...base, refId: 'errors', expr: `${stream} |~ "(?i)error|exception"`, maxLines: LOG_LIMIT },
      { ...base, refId: 'any', expr: stream, maxLines: 1 },
    ]);
    const read = (refId: string): LogLine[] =>
      frames(refId).flatMap((frame) => {
        const texts = column(frame, ({ name }) => name === 'Line' || name === 'body') as string[];
        return (column(frame, ({ type }) => type === 'time') as number[]).map((at, index) => ({
          at,
          text: texts[index],
        }));
      });
    const lines = read('errors').sort((a, b) => a.at - b.at);
    if (lines.length > 0) {
      return { state: 'found', lines, limited: lines.length >= LOG_LIMIT };
    }
    return { state: read('any').length > 0 ? 'none' : 'missing' };
  } catch {
    return { state: 'failed' };
  }
}

export interface LogGroup {
  title: string;
  count: number;
  first: LogLine;
}

/** 예외 이름과 이유가 같은 로그를 하나로 묶어요. 여러 겹이면 가장 안쪽 원인을 써요. */
export function groupLogs(lines: LogLine[]): LogGroup[] {
  const groups = new Map<string, LogGroup>();
  for (const line of lines) {
    const causes = [...line.text.matchAll(/^(?:Caused by: )?[\w.$]*?(\w+(?:Exception|Error)\b(?::.*)?)$/gm)];
    const title = causes.at(-1)?.[1] ?? line.text.split('\n')[0].replace(/^\S*\d{2}:\d{2}:\d{2}\S*\s+/, '');
    const group = groups.get(title);
    if (group) {
      group.count += 1;
    } else {
      groups.set(title, { title, count: 1, first: line });
    }
  }
  return [...groups.values()].sort((a, b) => b.count - a.count);
}

/** 서비스와 절대 시간 범위를 그대로 가져가요. (FR-UI-07) */
export const dashboardUrl = (uid: string, { service, environment }: Incident, { from, to }: TimeRange) =>
  `/d/${encodeURIComponent(uid)}?${new URLSearchParams({
    from: String(from),
    to: String(to),
    'var-service': service,
    'var-env': environment,
  })}`;
