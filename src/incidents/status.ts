import { IncidentDetail } from '../api/incidents';

type Tone = 'bad' | 'busy' | 'good';

/** 서비스 상태 (PRD FR-08). 백엔드가 확정한 코드는 아직 DETECTED뿐이라 나머지는 맞춰야 해요. */
const STATUS: Record<string, { label: string; tone: Tone }> = {
  DETECTED: { label: '감지', tone: 'bad' },
  WAITING_ACTION: { label: '조치 대기', tone: 'bad' },
  EXECUTING: { label: '실행 중', tone: 'busy' },
  VERIFYING: { label: '검증 중', tone: 'busy' },
  RECOVERED: { label: '정상화', tone: 'good' },
  NOT_RECOVERED: { label: '미복구', tone: 'bad' },
  NEEDS_CHECK: { label: '확인 필요', tone: 'bad' },
};

export const STATUS_OPTIONS = Object.entries(STATUS).map(([value, { label }]) => ({ value, label }));

export const statusOf = (status: string) => STATUS[status] ?? { label: status, tone: 'bad' as const };

export const isRunning = (status: string) => status === 'EXECUTING' || status === 'VERIFYING';

/** 더 바뀔 일이 없는 장애예요. 이 상태에서는 다시 조회하지 않아요. (NFR-PER-04) */
export const isClosed = (status: string) => ['RECOVERED', 'NOT_RECOVERED', 'NEEDS_CHECK'].includes(status);

export function headline(incident: IncidentDetail): { title: string; body: string } {
  const name = incident.title ?? incident.alertName;
  const { rollback } = incident;
  const target = rollback?.targetVersion ?? '이전 버전';
  const fallback = `${incident.service}, ${incident.environment} 환경`;
  switch (incident.status) {
    case 'EXECUTING':
      return {
        title: `${target}로 되돌리고 있어요`,
        body: '되돌리기 직전에 상황을 다시 확인해요. 창을 닫아도 계속돼요.',
      };
    case 'VERIFYING':
      return {
        title: '실패했던 주문을 다시 보내고 있어요',
        body: '되돌리기는 끝났어요. 주문이 통과해야 복구로 표시해요.',
      };
    case 'RECOVERED':
      return rollback && rollback.currentVersion !== target
        ? { title: `${name}이 저절로 정상화됐어요`, body: '실행 직전에 주문이 통과해서 되돌리지 않았어요.' }
        : { title: `${name}이 다시 돼요`, body: incident.metrics ? '주문과 오류율을 확인했어요.' : fallback };
    case 'NOT_RECOVERED':
      return {
        title: '되돌렸지만 주문은 아직 실패해요',
        body: '자동 조치를 멈췄어요. 아래 실패한 요청을 확인해 주세요.',
      };
    case 'NEEDS_CHECK':
      return {
        title: '복구됐는지 판정할 수 없어요',
        body: '지표가 끊겼어요. 복구로 표시하지 않았으니 직접 확인해 주세요.',
      };
  }
  if (rollback?.decision === 'HOLD') {
    return { title: `${name}, 되돌리기를 보류했어요`, body: `${rollback.reason}. 계속 지켜보고 있어요.` };
  }
  if (rollback?.decision === 'REJECT') {
    return { title: `${name}, 되돌리기를 거절했어요`, body: '자동 복구를 멈췄어요. 담당자가 직접 확인해야 해요.' };
  }
  if (incident.checks?.[0]?.state === 'failed') {
    return {
      title: '승인한 뒤에 새 버전이 배포됐어요',
      body: `이전 승인을 취소했고 아무것도 되돌리지 않았어요. ${rollback?.currentVersion} 기준으로 다시 결정해 주세요.`,
    };
  }
  return { title: incident.title ? `${name}이 실패하고 있어요` : name, body: incident.summary ?? fallback };
}
