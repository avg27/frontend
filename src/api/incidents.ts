import { getBackendSrv } from '@grafana/runtime';
import { lastValueFrom } from 'rxjs';
import pluginJson from '../plugin.json';

/** GET /incidents가 지금 돌려주는 값이에요. title은 아직 백엔드에 없어요. */
export interface Incident {
  id: number;
  environment: string;
  service: string;
  alertName: string;
  status: string;
  startedAt: string;
  alertResolvedAt: string | null;
  alertCount: number;
  title?: string;
}

export interface MetricPoint {
  at: string;
  /** 주문 실패율(%) */
  errorRate: number;
  /** 응답 시간 p95(ms). 서비스가 자료를 내보내지 않으면 없어요. */
  p95?: number;
}

export type StepState = 'waiting' | 'running' | 'passed' | 'failed';

export interface Step {
  name: string;
  state: StepState;
  result: string;
}

export interface Rollback {
  actionId: string;
  currentVersion: string;
  targetVersion: string;
  compatibility: string;
  impact: string;
  expiresAt: string;
  decision?: Decision;
  reason?: string;
}

export interface Evidence {
  /** fact는 로그나 지표로 확인한 것, guess는 추정한 원인이에요. */
  kind: 'fact' | 'guess';
  text: string;
  source?: string;
  detail?: string;
}

export interface TimelineEntry {
  at: string;
  text: string;
  actor: string;
}

export interface SimilarAction {
  action: string;
  tried: number;
  recovered: number;
  usualTime?: string;
}

/**
 * 상세 화면이 필요로 하는 값이에요. 응답 형식은 아직 확정 전이라 백엔드와 맞춰야 해요.
 * 백엔드가 주지 않은 항목은 화면에서 "아직 받은 자료가 없어요"로 보여줘요.
 */
export interface IncidentDetail extends Incident {
  summary?: string;
  metrics?: MetricPoint[];
  markers?: Array<{ at: string; label: string }>;
  rollback?: Rollback;
  evidence?: Evidence[];
  checks?: Step[];
  verification?: Step[];
  similar?: SimilarAction[];
  timeline?: TimelineEntry[];
}

export type Decision = 'APPROVE' | 'HOLD' | 'REJECT';

export interface DecisionRequest {
  decision: Decision;
  /** 담당자가 화면에서 확인한 버전이에요. 그새 바뀌었으면 백엔드가 거부해요. */
  currentVersion: string;
  targetVersion: string;
  reason?: string;
}

export interface IncidentSource {
  list(): Promise<Incident[]>;
  detail(id: number): Promise<IncidentDetail>;
  decide(actionId: string, request: DecisionRequest): Promise<void>;
}

const proxy = `/api/plugin-proxy/${pluginJson.id}`;

const call = async <T>(path: string, options: { method?: string; data?: unknown } = {}): Promise<T> =>
  (await lastValueFrom(getBackendSrv().fetch<T>({ url: `${proxy}/${path}`, showErrorAlert: false, ...options }))).data;

/** plugin.json의 routes를 거쳐 백엔드를 불러요. */
export const backendSource: IncidentSource = {
  list: () => call('incidents'),
  detail: (id) => call(`incidents/${id}`),
  decide: (actionId, data) => call(`actions/${encodeURIComponent(actionId)}/decision`, { method: 'POST', data }),
};
