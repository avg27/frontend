import { ErrorGroup } from '../api/incidents';
import { clock } from '../date';
import { Styles } from './styles';

export const ErrorLogs = ({ errors, styles }: { errors: ErrorGroup[]; styles: Styles }) => (
  <ul>
    {errors.map(({ title, count, firstAt, text }) => (
      <li key={title} className={styles.evidence}>
        <p>{title}</p>
        <span className={styles.sub}>
          {count}번, {clock(firstAt)}에 처음
        </span>
        <details>
          <summary>로그 보기</summary>
          <pre className={styles.log}>{text}</pre>
        </details>
      </li>
    ))}
  </ul>
);
