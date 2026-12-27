import { useEffect, useState } from 'react';
import { Incident } from '../api/incidents';
import {
  aroundDetection,
  fetchErrorLogs,
  fetchMetrics,
  LogResult,
  MetricResult,
  TelemetrySettings,
  TimeRange,
  wholeIncident,
} from '../api/telemetry';

export type Span = 'around' | 'whole';

export interface Telemetry {
  span: Span;
  setSpan: (span: Span) => void;
  range: TimeRange;
  metrics?: MetricResult;
  logs?: LogResult;
}

// 지표와 로그는 몇 초 늦게 쌓여서, 범위가 끝난 뒤에도 잠깐 더 조회해요.
const LATE_MS = 30_000;

/** 백엔드가 주지 않는 지표와 로그를 Grafana 데이터 소스에서 직접 읽어요. */
export function useTelemetry(incident: Incident, now: number, settings?: TelemetrySettings): Telemetry {
  const [span, setSpan] = useState<Span>('around');
  const [result, setResult] = useState<{ span: Span; metrics: MetricResult; logs: LogResult }>();
  const range = span === 'around' ? aroundDetection(incident) : wholeIncident(incident, now);
  const { from, to } = range;
  const { service } = incident;
  // 범위가 끝나면 값이 더 바뀌지 않아서 다시 조회하지 않아요. (NFR-PER-04)
  const until = Math.min(now, to + LATE_MS);

  useEffect(() => {
    if (!settings) {
      return;
    }
    let current = true;
    Promise.all([
      fetchMetrics(service, { from, to }, settings.prometheusUid),
      fetchErrorLogs(service, { from, to }, settings, until),
    ]).then(([metrics, logs]) => {
      if (current) {
        setResult({ span, metrics, logs });
      }
    });
    return () => {
      current = false;
    };
  }, [service, from, to, until, span, settings]);

  const shown = result?.span === span ? result : undefined;
  return { span, setSpan, range, metrics: shown?.metrics, logs: shown?.logs };
}
