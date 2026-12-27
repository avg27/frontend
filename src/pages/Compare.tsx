import React, { useMemo, useState } from 'react';
import { cx } from '@emotion/css';
import { PluginPage } from '@grafana/runtime';
import { getFeatures, Row, Scenario, SCENARIOS } from '../compare/data';
import { GrafanaPanel } from '../compare/GrafanaPanel';
import { useMode } from '../incidents/useMode';
import { Styles } from '../incidents/styles';

function Rows({ rows, styles }: { rows: Row[]; styles: Styles }) {
  return rows.map(([name, value, tone = 'plain']) => (
    <div key={name} className={styles.row}>
      <dt>{name}</dt>
      <dd className={{ good: styles.good, bad: styles.bad, plain: '' }[tone]}>{value}</dd>
    </div>
  ));
}

/** 처리한 기록을 눌러서 남은 건수를 줄여 볼 수 있어요. */
function Records({ scenario, styles }: { scenario: Scenario; styles: Styles }) {
  const [done, setDone] = useState<string[]>([]);
  const left = scenario.records.length - done.length;
  return (
    <>
      <ul>
        {scenario.records.map((record) => {
          const checked = done.includes(record);
          return (
            <li key={record} className={styles.row}>
              <span>{record}</span>
              <button
                type="button"
                className={styles.secondary}
                aria-pressed={checked}
                aria-label={`${record} 처리함`}
                onClick={() => setDone(checked ? done.filter((item) => item !== record) : [...done, record])}
              >
                {checked ? '처리함' : '처리했어요'}
              </button>
            </li>
          );
        })}
      </ul>
      <p className={cx(styles.result, left ? styles.bad : styles.good)} role="status">
        {left ? `아직 ${left}건이 남았어요.` : '실패한 일을 모두 처리했어요.'}
      </p>
    </>
  );
}

function Compare() {
  const { theme, isDark, styles, picker } = useMode();
  const [scenario, setScenario] = useState(SCENARIOS[0]);
  const [id, setId] = useState('lost');
  const [ours, setOurs] = useState(false);
  const [start] = useState(() => Date.now() - 180_000);
  const features = useMemo(() => getFeatures(scenario), [scenario]);
  const feature = features.find((item) => item.id === id)!;

  return (
    <PluginPage actions={picker}>
      <div className={styles.root} data-mode={isDark ? 'dark' : 'light'}>
        <div className={styles.notice} style={{ color: theme.colors.text.primary }}>
          <span>같은 예시 데이터를 두 화면에 넣었어요.</span>
          <label>
            예시 서비스{' '}
            <select
              value={scenario.id}
              style={{ color: 'var(--ink)' }}
              onChange={(event) => setScenario(SCENARIOS.find((item) => item.id === event.target.value)!)}
            >
              {SCENARIOS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className={styles.frame}>
          <nav className={styles.side} aria-label="차별점">
            <div className={styles.list}>
              {features.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={cx(styles.item, styles.plainItem)}
                  aria-current={item.id === id || undefined}
                  onClick={() => setId(item.id)}
                >
                  <b>{item.name}</b>
                  <small>{item.planned ? '계획에 있음' : '새로 제안'}</small>
                </button>
              ))}
            </div>
          </nav>
          <div className={cx(styles.body, styles.compare)}>
            <div className={styles.wide}>
              <h1>{feature.question}</h1>
              <p className={styles.situation}>{feature.situation}</p>
            </div>
            <div className={cx(styles.segment, styles.wide)} role="group" aria-label="비교할 화면">
              <button type="button" aria-pressed={!ours} onClick={() => setOurs(false)}>
                Grafana 기본
              </button>
              <button type="button" aria-pressed={ours} onClick={() => setOurs(true)}>
                우리 플러그인
              </button>
            </div>
            {ours ? (
              <section className={cx(styles.card, styles.wide)} aria-label="우리 플러그인 화면">
                <p className={cx(styles.says, styles.strong)}>{feature.ours.says}</p>
                <dl className={styles.lined}>
                  <Rows rows={feature.ours.rows} styles={styles} />
                </dl>
                {feature.id === 'record' ? (
                  <Records key={scenario.id} scenario={scenario} styles={styles} />
                ) : (
                  <p className={styles.result}>{feature.ours.result}</p>
                )}
              </section>
            ) : (
              <section className={styles.wide} aria-label="Grafana 기본 화면">
                <div className={cx(styles.card, styles.before)}>
                  <p className={styles.says}>{feature.grafana.says}</p>
                  <p className={cx(styles.says, styles.bad)}>{feature.grafana.missing}</p>
                </div>
                <GrafanaPanel sample={feature.grafana.panel} start={start} />
              </section>
            )}
            <p className={cx(styles.easy, styles.wide)}>
              <b>쉽게 말하면</b> {feature.easy}
            </p>
            <p className={cx(styles.sub, styles.wide)}>
              {ours
                ? `만들려면 필요한 것: ${feature.needs}.`
                : 'Grafana에 원래 있는 패널로 그렸어요. 유료 기능과 다른 플러그인은 넣지 않았어요.'}
            </p>
          </div>
        </div>
      </div>
    </PluginPage>
  );
}

export default Compare;
