import { Styles } from '../incidents/styles';
import { Mode, MODES } from '../useMode';
import { Group, Page } from './Page';

interface Props {
  mode: Mode;
  onMode: (mode: Mode) => void;
  styles: Styles;
}

export const Settings = ({ mode, onMode, styles }: Props) => (
  <Page title="설정" styles={styles}>
    <Group title="화면 모드" styles={styles}>
      <div className={styles.row}>
        <div className={styles.segment} style={{ flex: 1 }}>
          {(Object.keys(MODES) as Mode[]).map((value) => (
            <button key={value} type="button" aria-pressed={mode === value} onClick={() => onMode(value)}>
              {MODES[value]}
            </button>
          ))}
        </div>
      </div>
    </Group>
    <Group title="Grafana 연결" styles={styles}>
      <dl>
        {['지표', '로그', '경보'].map((name) => (
          <div key={name} className={styles.row}>
            <dt>{name}</dt>
            <dd className={styles.sub}>예시 데이터</dd>
          </div>
        ))}
      </dl>
      <p className={`${styles.row} ${styles.sub}`}>
        아직 연결 전이에요. 백엔드가 Grafana에서 값을 받아 오면 이 화면에 연결 상태가 나와요.
      </p>
    </Group>
  </Page>
);
