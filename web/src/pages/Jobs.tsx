import { cx } from '@emotion/css';
import { useState } from 'react';
import { FailedJob } from '../api/incidents';
import { dayTime } from '../date';
import { Styles } from '../incidents/styles';
import { Group, Page } from './Page';

interface Props {
  jobs: FailedJob[];
  /** 담당자가 직접 처리했다고 표시한 기록 */
  handled: ReadonlySet<string>;
  onToggle: (name: string) => void;
  styles: Styles;
}

export function Jobs({ jobs, handled, onToggle, styles }: Props) {
  const [showDone, setShowDone] = useState(false);
  const isDone = (job: FailedJob) => job.state === 'retried' || handled.has(job.name);
  const checked = jobs.filter(({ state }) => state !== 'waiting');
  const shown = checked.filter((job) => isDone(job) === showDone);
  const waiting = jobs.filter(({ state }) => state === 'waiting');
  const doneCount = checked.filter(isDone).length;
  return (
    <Page title="실패한 일" styles={styles}>
      <p className={cx(styles.wide, styles.sub)}>
        장애 동안 실패한 주문이에요. 손님이 다시 주문했으면 해결된 것으로 바꿔요. 이름과 연락처는 저장하지 않아요.
      </p>
      <div className={cx(styles.segment, styles.wide)}>
        <button type="button" aria-pressed={!showDone} onClick={() => setShowDone(false)}>
          처리 필요 {checked.length - doneCount}
        </button>
        <button type="button" aria-pressed={showDone} onClick={() => setShowDone(true)}>
          해결됨 {doneCount}
        </button>
      </div>
      {!showDone && waiting.length > 0 && (
        <Group title={`장애 #${waiting[0].incidentId}`} styles={styles}>
          <p className={styles.row}>
            <span>{waiting.length}건 실패</span>
            <span className={styles.sub}>복구가 끝나면 다시 주문했는지 확인해요</span>
          </p>
        </Group>
      )}
      {[...new Set(shown.map(({ incidentId }) => incidentId))].map((id) => (
        <Group key={id} title={`장애 #${id}`} styles={styles}>
          <ul>
            {shown
              .filter(({ incidentId }) => incidentId === id)
              .map((job) => (
                <li key={job.name} className={styles.row}>
                  <span>
                    {job.name}
                    <br />
                    <span className={styles.sub}>{dayTime(job.at)}에 실패</span>
                  </span>
                  {job.state === 'retried' ? (
                    <span className={styles.good}>다시 주문함</span>
                  ) : (
                    <button type="button" className={styles.secondary} onClick={() => onToggle(job.name)}>
                      {showDone ? '되돌려 놓기' : '처리했어요'}
                    </button>
                  )}
                </li>
              ))}
          </ul>
        </Group>
      ))}
      {!shown.length && (showDone || !waiting.length) && (
        <p className={cx(styles.wide, styles.empty)}>{showDone ? '아직 해결된 일이 없어요.' : '모두 처리했어요.'}</p>
      )}
    </Page>
  );
}
