import React from 'react';
import { groupLogs, LogResult } from '../api/telemetry';
import { clock } from './RateChart';
import { Styles } from './styles';

const NEAR_MS = 5_000;
const SHOWN = 5;

const REASON = {
  expired: '보관 기간이 지나서 볼 수 없어요. 그래프와 기록은 계속 볼 수 있어요.',
  none: '이 시간에는 오류 로그가 없어요.',
  missing: '이 시간에 쌓인 로그가 없어요. 로그 수집이 켜져 있는지 확인해 주세요.',
  failed: '로그를 불러오지 못했어요. 플러그인 설정의 Loki 연결을 확인해 주세요.',
};

interface Props {
  logs?: LogResult;
  /** 고른 시점(ms). 있으면 앞뒤 5초의 로그만 보여줘요. */
  selected?: number;
  styles: Styles;
}

export function ErrorLogs({ logs, selected, styles }: Props) {
  const note = (text: string) => <p className={`${styles.row} ${styles.sub}`}>{text}</p>;
  if (!logs) {
    return note('불러오는 중이에요.');
  }
  if (logs.state !== 'found') {
    return note(REASON[logs.state]);
  }
  const lines = selected === undefined ? logs.lines : logs.lines.filter(({ at }) => Math.abs(at - selected) <= NEAR_MS);
  const groups = groupLogs(lines);
  return (
    <>
      {selected !== undefined && note(`${clock(selected)} 앞뒤 5초예요.`)}
      {groups.length === 0 && note('이 시점에는 오류 로그가 없어요.')}
      <ul>
        {groups.slice(0, SHOWN).map(({ title, count, first }) => (
          <li key={title} className={styles.evidence}>
            <p>{title}</p>
            <span className={styles.sub}>
              {count}번, {clock(first.at)}에 처음
            </span>
            <details>
              <summary>로그 보기</summary>
              <pre className={styles.log}>{first.text}</pre>
            </details>
          </li>
        ))}
      </ul>
      {groups.length > SHOWN &&
        note(`다른 오류가 ${groups.length - SHOWN}가지 더 있어요. 대시보드에서 모두 볼 수 있어요.`)}
      {logs.limited && note('로그가 많아서 처음 500개만 셌어요.')}
    </>
  );
}
