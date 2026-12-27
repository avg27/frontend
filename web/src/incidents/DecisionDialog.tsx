import { SubmitEvent, useEffect, useRef, useState } from 'react';
import { Decision, DecisionRequest, IncidentDetail, Rollback } from '../api/incidents';
import { Styles } from './styles';

interface Props {
  decision: Decision;
  incident: IncidentDetail;
  rollback: Rollback;
  onSubmit: (request: DecisionRequest) => Promise<void>;
  onClose: () => void;
  styles: Styles;
}

export function DecisionDialog({ decision, incident, rollback, onSubmit, onClose, styles }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  // 창을 여는 순간에 본 버전으로 결정해요. 그 뒤 배포가 바뀌면 백엔드가 알아챌 수 있어요.
  const [seen] = useState(rollback);

  useEffect(() => ref.current?.showModal(), []);

  const text = {
    APPROVE: { title: `${seen.targetVersion}로 되돌릴까요?`, action: '되돌리기' },
    HOLD: { title: '되돌리기를 보류할까요?', action: '보류하기' },
    REJECT: { title: '되돌리기를 거절할까요?', action: '거절하기' },
  }[decision];

  const submit = async (event: SubmitEvent) => {
    event.preventDefault();
    if (sending) {
      return;
    }
    if (decision === 'HOLD' && !reason.trim()) {
      setError('보류하는 이유를 적어 주세요. 다음 담당자가 보고 판단해요.');
      return;
    }
    setSending(true);
    setError('');
    try {
      await onSubmit({
        decision,
        currentVersion: seen.currentVersion,
        targetVersion: seen.targetVersion,
        reason: reason.trim() || undefined,
      });
      onClose();
    } catch {
      setSending(false);
      setError('결정을 보내지 못했어요. 권한과 승인 기한을 확인하고 다시 눌러 주세요.');
    }
  };

  return (
    <dialog ref={ref} className={styles.dialog} onClose={onClose} aria-labelledby="decision-title">
      <form onSubmit={submit} noValidate>
        <h2 id="decision-title">{text.title}</h2>
        {decision === 'APPROVE' ? (
          <>
            <p>직전에 상황을 다시 확인하고, 달라졌으면 멈춰요.</p>
            <dl>
              <dt>환경</dt>
              <dd>{incident.environment}</dd>
              <dt>지금 버전</dt>
              <dd>{seen.currentVersion}</dd>
              <dt>되돌릴 버전</dt>
              <dd>{seen.targetVersion}</dd>
              <dt>영향</dt>
              <dd>{seen.impact}</dd>
              {seen.lost.length > 0 && (
                <>
                  <dt>함께 사라짐</dt>
                  <dd className={styles.bad}>{seen.lost.join(', ')}</dd>
                </>
              )}
            </dl>
          </>
        ) : (
          <label>
            {decision === 'HOLD' ? '이유' : '이유 (선택)'}
            <textarea
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              aria-invalid={Boolean(error)}
              aria-describedby="decision-error"
            />
          </label>
        )}
        <p id="decision-error" role="alert" className={styles.bad}>
          {error}
        </p>
        <button type="submit" className={styles.primary} disabled={sending}>
          {sending ? '보내는 중' : text.action}
        </button>
        <button type="button" className={styles.secondary} onClick={() => ref.current?.close()}>
          취소
        </button>
      </form>
    </dialog>
  );
}
