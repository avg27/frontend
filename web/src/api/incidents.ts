/** 화면이 백엔드에서 받을 자료예요. 형식은 아직 백엔드와 맞추기 전이에요. */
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
  /** 되돌리면 오류와 함께 사라지는 기능 */
  lost: string[];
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

export interface ErrorGroup {
  title: string;
  count: number;
  firstAt: string;
  text: string;
}

export interface IncidentDetail extends Incident {
  summary?: string;
  metrics?: MetricPoint[];
  markers?: Array<{ at: string; label: string }>;
  errors?: ErrorGroup[];
  rollback?: Rollback;
  evidence?: Evidence[];
  checks?: Step[];
  verification?: Step[];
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

export interface Deploy {
  at: string;
  version: string;
  /** 이전 버전으로 되돌린 배포 */
  rolledBack?: boolean;
  /** 이 버전이 낸 장애 */
  incidentId?: number;
}

/** 올리기 전 검사. 지난번 실패한 주문을 시험 환경에서 다시 보내요. */
export interface Candidate {
  version: string;
  note: string;
  /** 이미 장애를 낸 버전이면 그 장애 번호 */
  causedIncident?: number;
  orders: Array<{ name: string; passes: boolean }>;
}

export interface FailedJob {
  /** 이름과 연락처는 받지 않고 번호만 써요. */
  name: string;
  incidentId: number;
  at: string;
  /** waiting: 장애가 끝나야 확인할 수 있음 */
  state: 'waiting' | 'open' | 'retried';
}

export interface Snapshot {
  incidents: Incident[];
  deploys: Deploy[];
  candidates: Candidate[];
  jobs: FailedJob[];
}

export interface Source {
  snapshot(): Promise<Snapshot>;
  detail(id: number): Promise<IncidentDetail>;
  decide(actionId: string, request: DecisionRequest): Promise<void>;
}
