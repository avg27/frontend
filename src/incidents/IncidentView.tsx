import React, { ReactNode, useState } from 'react';
import { cx } from '@emotion/css';
import { Decision, DecisionRequest, IncidentDetail, Step, TimelineEntry } from '../api/incidents';
import { dashboardUrl, TelemetrySettings } from '../api/telemetry';
import { DecisionDialog } from './DecisionDialog';
import { ErrorLogs } from './ErrorLogs';
import { StepIcon } from './Icons';
import { clock, RateChart } from './RateChart';
import { headline, isClosed, isRunning, statusOf } from './status';
import { Styles } from './styles';
import { Span, useTelemetry } from './useTelemetry';

interface Props {
  incident: IncidentDetail;
  /** 마지막으로 받은 시각(ms) */
  now: number;
  onDecide: (actionId: string, request: DecisionRequest) => Promise<void>;
  /** 없으면 데이터 소스를 조회하지 않아요. 예시 데이터일 때 그래요. */
  telemetry?: TelemetrySettings;
  styles: Styles;
}

const SPANS: Record<Span, string> = { around: '감지 전후 1분', whole: '전체' };
// 지표는 5초마다 쌓여요. 전체 보기에서는 간격이 넓어져서 함께 늘려요.
const gapOf = ({ from, to }: { from: number; to: number }) => Math.max(20_000, ((to - from) / 300) * 4);

export function IncidentView({ incident, now, onDecide, telemetry, styles }: Props) {
  const [asking, setAsking] = useState<Decision>();
  const [selected, setSelected] = useState<number>();
  const live = useTelemetry(incident, now, telemetry);
  const { rollback, evidence, checks, verification, similar } = incident;
  const metrics = incident.metrics ?? (live.metrics?.state === 'found' ? live.metrics.points : undefined);
  const firstError = live.logs?.state === 'found' ? live.logs.lines[0] : undefined;
  // 백엔드가 기록을 주기 전에는 Grafana에서 확인한 시각만 적어요.
  const timeline: TimelineEntry[] | undefined =
    incident.timeline ??
    (telemetry && [
      ...(firstError ? [{ at: new Date(firstError.at).toISOString(), text: '첫 오류', actor: incident.service }] : []),
      { at: incident.startedAt, text: '감지', actor: 'Grafana' },
      ...(incident.alertResolvedAt ? [{ at: incident.alertResolvedAt, text: '경보 해제', actor: 'Grafana' }] : []),
    ]);
  const markers = incident.markers ?? (timeline ?? []).map(({ at, text }) => ({ at, label: text }));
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

  // 끝난 장애에는 더 올 자료가 없어서 빈 항목을 알리지 않아요.
  const missing = closed
    ? []
    : Object.entries({
        '되돌리기 내용': rollback,
        '원인 근거': evidence,
        '되돌리기 직전 확인': checks,
        '실패했던 주문 다시 보내기': verification,
        '시간순 기록': timeline,
      }).flatMap(([name, content]) => (content ? [] : [name]));

  const group = (name: string, content: ReactNode, wide = false) => (
    <section className={cx(styles.group, wide && styles.wide)} aria-label={name}>
      <h2>{name}</h2>
      <div className={styles.card}>{content}</div>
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
        <section className={cx(styles.group, styles.wide)} aria-label="주문 실패율">
          <div className={styles.tools}>
            <h2>주문 실패율</h2>
            {telemetry && (
              <span>
                {(Object.keys(SPANS) as Span[]).map((span) => (
                  <button
                    key={span}
                    type="button"
                    aria-pressed={live.span === span}
                    onClick={() => {
                      live.setSpan(span);
                      setSelected(undefined);
                    }}
                  >
                    {SPANS[span]}
                  </button>
                ))}
                <a href={dashboardUrl(telemetry.dashboardUid, incident, live.range)}>대시보드에서 보기</a>
              </span>
            )}
          </div>
          <div className={styles.card}>
            {metrics && metrics.length > 1 ? (
              <RateChart
                metrics={metrics}
                markers={markers}
                good={tone === 'good'}
                gap={incident.metrics ? undefined : gapOf(live.range)}
                selected={selected}
                onSelect={setSelected}
                styles={styles}
              />
            ) : (
              <p className={cx(styles.row, styles.sub)}>
                {!telemetry
                  ? '아직 받은 자료가 없어요.'
                  : !live.metrics
                    ? '불러오는 중이에요.'
                    : live.metrics.state === 'failed'
                      ? '지표를 불러오지 못했어요. 플러그인 설정의 Prometheus 연결을 확인해 주세요.'
                      : '이 시간의 지표가 없어요. 주문이 없었거나 보관 기간이 지났을 수 있어요.'}
              </p>
            )}
          </div>
        </section>
        {telemetry && group('오류 로그', <ErrorLogs logs={live.logs} selected={selected} styles={styles} />, true)}
        {rollback &&
          group(
            '되돌리기 내용',
            <dl>
              {row('환경', incident.environment)}
              {row('지금 버전', rollback.currentVersion)}
              {row('되돌릴 버전', rollback.targetVersion)}
              {row('호환성', rollback.compatibility)}
              {row('예상 영향', rollback.impact)}
              {row('승인 기한', `${clock(rollback.expiresAt)}까지`)}
            </dl>
          )}
        {evidence &&
          group(
            '원인 근거',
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
          )}
        {checks && group('되돌리기 직전에 다시 확인', steps(checks))}
        {verification && group('실패했던 주문 다시 보내기', steps(verification))}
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
        {timeline &&
          group(
            '시간순 기록',
            <ul>
              {timeline.map((entry) => (
                <li key={entry.at + entry.text}>
                  <button
                    type="button"
                    className={styles.time}
                    aria-pressed={entry === active}
                    onClick={() => {
                      const at = Date.parse(entry.at);
                      if (telemetry && (at < live.range.from || at > live.range.to)) {
                        live.setSpan('whole');
                      }
                      setSelected(entry === active ? undefined : at);
                    }}
                  >
                    <span className={styles.sub}>{clock(entry.at)}</span>
                    <span>{entry.text}</span>
                    <span className={styles.sub}>{entry.actor}</span>
                  </button>
                </li>
              ))}
            </ul>,
            true
          )}
        {missing.length > 0 &&
          group('아직 받은 자료가 없어요', <p className={cx(styles.row, styles.sub)}>{missing.join(', ')}</p>, true)}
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
