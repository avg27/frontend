import { useEffect, useState } from 'react';
import { Candidate, Deploy, StepState } from '../api/incidents';
import { dayTime } from '../date';
import { StepIcon } from '../incidents/Icons';
import { Styles } from '../incidents/styles';
import { Group, Page } from './Page';

const STEP_MS = 700;

function PreCheck({ candidate, styles }: { candidate: Candidate; styles: Styles }) {
  const { orders, causedIncident, version } = candidate;
  const [done, setDone] = useState<number>();
  useEffect(() => {
    if (done === undefined || done >= orders.length) {
      return;
    }
    const timer = setTimeout(() => setDone(done + 1), STEP_MS);
    return () => clearTimeout(timer);
  }, [done, orders.length]);

  if (causedIncident) {
    return (
      <p className={styles.row}>
        <span>
          <a className={styles.link} href={`#incident-${causedIncident}`}>
            #{causedIncident}
          </a>{' '}
          장애를 낸 버전이에요. 다시 올라오면 담당자에게 바로 알려요.
        </span>
        <span className={styles.bad}>올리지 마세요</span>
      </p>
    );
  }
  const finished = done !== undefined && done >= orders.length;
  const failed = orders.filter(({ passes }) => !passes).length;
  const stateOf = (index: number, passes: boolean): [StepState, string] =>
    done === undefined || index > done
      ? ['waiting', '아직 안 보냄']
      : index === done
        ? ['running', '보내는 중']
        : passes
          ? ['passed', '통과']
          : ['failed', '또 실패'];
  return (
    <>
      <ul>
        {orders.map(({ name, passes }, index) => {
          const [state, result] = stateOf(index, passes);
          return (
            <li key={name} className={styles.step}>
              <StepIcon state={state} />
              <span>{name} 주문</span>
              <span className={{ passed: styles.good, failed: styles.bad, running: '', waiting: styles.sub }[state]}>
                {result}
              </span>
            </li>
          );
        })}
      </ul>
      <p className={styles.row} role="status">
        <span>
          {finished
            ? failed
              ? `${failed}건이 또 실패했어요. ${version}은 올리지 마세요.`
              : `지난번 실패한 주문이 모두 통과했어요. ${version}은 올려도 돼요.`
            : '지난번 실패한 주문을 시험 서버에서 다시 보내 봐요. 실제 손님에게는 영향이 없어요.'}
        </span>
        <button
          type="button"
          className={done === undefined ? styles.primary : styles.secondary}
          disabled={done !== undefined && !finished}
          onClick={() => setDone(0)}
        >
          {done === undefined ? '검사하기' : finished ? '다시 검사' : '검사 중'}
        </button>
      </p>
    </>
  );
}

interface Props {
  deploys: Deploy[];
  candidates: Candidate[];
  styles: Styles;
}

export function Deploys({ deploys, candidates, styles }: Props) {
  const [version, setVersion] = useState(candidates[0]?.version);
  const candidate = candidates.find((item) => item.version === version);
  return (
    <Page title="배포" styles={styles}>
      {candidate && (
        <Group title="새 버전 올리기 전에 검사" styles={styles}>
          <label className={styles.row}>
            <span>올리려는 버전</span>
            <select className={styles.select} value={version} onChange={(event) => setVersion(event.target.value)}>
              {candidates.map((item) => (
                <option key={item.version} value={item.version}>
                  {item.version}
                </option>
              ))}
            </select>
          </label>
          <p className={styles.row}>
            <span>바뀐 내용</span>
            <span className={styles.sub}>{candidate.note}</span>
          </p>
          <PreCheck key={version} candidate={candidate} styles={styles} />
        </Group>
      )}
      <Group title="배포 기록" styles={styles}>
        <ul>
          {deploys.map(({ at, version: name, rolledBack, incidentId }, index) => (
            <li key={at + name} className={styles.row}>
              <span>
                <b>{name}</b>
                {index === 0 && ' 지금 사용 중'}
                <br />
                <span className={styles.sub}>{dayTime(at)}</span>
              </span>
              {incidentId ? (
                <a className={styles.link} href={`#incident-${incidentId}`}>
                  장애 #{incidentId}
                </a>
              ) : (
                <span className={styles.sub}>{rolledBack ? '되돌림' : '문제없음'}</span>
              )}
            </li>
          ))}
        </ul>
      </Group>
    </Page>
  );
}
