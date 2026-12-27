import React, { ReactNode, useState } from 'react';
import { cx } from '@emotion/css';
import { Decision, DecisionRequest, IncidentDetail, Step } from '../api/incidents';
import { DecisionDialog } from './DecisionDialog';
import { StepIcon } from './Icons';
import { clock, RateChart } from './RateChart';
import { headline, isClosed, isRunning, statusOf } from './status';
import { Styles } from './styles';

interface Props {
  incident: IncidentDetail;
  /** 마지막으로 받은 시각(ms) */
  now: number;
  onDecide: (actionId: string, request: DecisionRequest) => Promise<void>;
  styles: Styles;
}

export function IncidentView({ incident, now, onDecide, styles }: Props) {
  const [asking, setAsking] = useState<Decision>();
  const [selected, setSelected] = useState<number>();
  const { rollback, metrics, evidence, checks, verification, similar, timeline } = incident;
  const { label, tone } = statusOf(incident.status);
  const { title, body } = headline(incident);
  const toneClass = { good: styles.good, bad: styles.bad, busy: '' }[tone];
  const closed = isClosed(incident.status);
  const expired = rollback !== undefined && now > Date.parse(rollback.expiresAt);
  const canDecide =
    rollback &&
    !closed &&
    !isRunning(incident.status) &&
    !expired &&
    (!rollback.decision || rollback.decision === 'HOLD');

  const group = (name: string, content: ReactNode, wide = false) => (
    <section className={cx(styles.group, wide && styles.wide)} aria-label={name}>
      <h2>{name}</h2>
      <div className={styles.card}>
        {content ?? <p className={cx(styles.row, styles.sub)}>아직 받은 자료가 없어요.</p>}
      </div>
    </section>
  );
  const steps = (items?: Step[]) =>
    items && (
      <ul>
        {items.map((item) => (
          <li key={item.name} className={styles.step}>
            <StepIcon state={item.state} />
            <span>{item.name}</span>
            <span className={{ passed: styles.good, failed: styles.bad, running: '', waiting: styles.sub }[item.state]}>
              {item.result}
            </span>
          </li>
        ))}
      </ul>
    );
  const row = (name: string, value: ReactNode) => (
    <div className={styles.row}>
      <dt className={styles.sub}>{name}</dt>
      <dd>{value}</dd>
    </div>
  );
  // 고른 시점과 가장 가까운 앞선 기록을 함께 표시해요. (FR-UI-02)
  const active =
    selected === undefined ? undefined : timeline?.filter(({ at }) => Date.parse(at) <= selected + 500).at(-1);

  return (
    <div>
      <div className={styles.bar}>
        <b>
          {incident.service} #{incident.id}
        </b>
        {isRunning(incident.status) && (
          <span className={styles.busy} role="status">
            진행 중
          </span>
        )}
        {expired && !closed && !rollback?.decision && <span className={styles.bad}>승인 기한이 지났어요</span>}
      </div>
      <div className={styles.body}>
        <section className={cx(styles.card, styles.hero, styles.wide)}>
          <div>
            <h1>{title}</h1>
            <p className={styles.sub}>{body}</p>
          </div>
          <span className={toneClass}>{label}</span>
        </section>
        {canDecide && (
          <div className={cx(styles.actions, styles.wide)}>
            <button type="button" className={styles.primary} onClick={() => setAsking('APPROVE')}>
              {rollback.targetVersion}로 되돌리기
            </button>
            <button type="button" className={styles.secondary} onClick={() => setAsking('HOLD')}>
              보류
            </button>
            <button type="button" className={styles.secondary} onClick={() => setAsking('REJECT')}>
              거절
            </button>
          </div>
        )}
        {group(
          '주문 실패율',
          metrics && metrics.length > 1 ? (
            <RateChart
              metrics={metrics}
              markers={incident.markers ?? []}
              good={tone === 'good'}
              selected={selected}
              onSelect={setSelected}
              styles={styles}
            />
          ) : undefined,
          true
        )}
        {!(closed && !rollback) &&
          group(
            '되돌리기 내용',
            rollback && (
              <dl>
                {row('환경', incident.environment)}
                {row('지금 버전', rollback.currentVersion)}
                {row('되돌릴 버전', rollback.targetVersion)}
                {row('호환성', rollback.compatibility)}
                {row('예상 영향', rollback.impact)}
                {row('승인 기한', `${clock(rollback.expiresAt)}까지`)}
              </dl>
            )
          )}
        {!(closed && !evidence) &&
          group(
            '원인 근거',
            evidence && (
              <ul>
                {evidence.map((item) => (
                  <li key={item.text} className={styles.evidence}>
                    <span className={styles.sub}>{item.kind === 'fact' ? '확인된 사실' : '추정, 확인 필요'}</span>
                    <p>{item.text}</p>
                    {item.detail && (
                      <details>
                        <summary>{item.source} 보기</summary>
                        <pre>{item.detail}</pre>
                      </details>
                    )}
                  </li>
                ))}
              </ul>
            )
          )}
        {!(closed && !checks) && group('되돌리기 직전에 다시 확인', steps(checks))}
        {!(closed && !verification) && group('실패했던 주문 다시 보내기', steps(verification))}
        {similar &&
          group(
            '비슷한 장애에 통했던 방법',
            <ul>
              {similar.map((item) => (
                <li key={item.action} className={styles.row}>
                  <span>{item.action}</span>
                  <span className={styles.sub}>
                    {item.tried}번 중 {item.recovered}번 복구{item.usualTime && `, ${item.usualTime}`}
                  </span>
                </li>
              ))}
            </ul>,
            true
          )}
        {group(
          '시간순 기록',
          timeline && (
            <ul>
              {timeline.map((entry) => (
                <li key={entry.at + entry.text}>
                  <button
                    type="button"
                    className={styles.time}
                    aria-pressed={entry === active}
                    onClick={() => setSelected(entry === active ? undefined : Date.parse(entry.at))}
                  >
                    <span className={styles.sub}>{clock(entry.at)}</span>
                    <span>{entry.text}</span>
                    <span className={styles.sub}>{entry.actor}</span>
                  </button>
                </li>
              ))}
            </ul>
          ),
          true
        )}
      </div>
      {asking && rollback && (
        <DecisionDialog
          decision={asking}
          incident={incident}
          rollback={rollback}
          onSubmit={(request) => onDecide(rollback.actionId, request)}
          onClose={() => setAsking(undefined)}
          styles={styles}
        />
      )}
    </div>
  );
}
