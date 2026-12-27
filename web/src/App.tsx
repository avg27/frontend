import { useCallback, useEffect, useState } from 'react';
import { IncidentDetail, Snapshot } from './api/incidents';
import { createSampleSource, Outcome, OUTCOMES } from './api/sample';
import { clock } from './date';
import { MenuIcon } from './incidents/Icons';
import { IncidentList } from './incidents/IncidentList';
import { IncidentView } from './incidents/IncidentView';
import { isClosed, isRunning } from './incidents/status';
import { Deploys } from './pages/Deploys';
import { Jobs } from './pages/Jobs';
import { Settings } from './pages/Settings';
import { useMode } from './useMode';

// 조회 주기는 명세서 미정 값(NFR-PER-04)이라 임시로 정했어요.
const POLL_MS = 10_000;
const RUNNING_POLL_MS = 1_000;

const MENU = [
  { id: 'incidents', label: '장애' },
  { id: 'deploys', label: '배포' },
  { id: 'jobs', label: '실패한 일' },
  { id: 'preferences', label: '설정' },
] as const;
type MenuId = (typeof MENU)[number]['id'];

/** 주소 끝의 #incident-1043, #deploys 같은 값으로 화면을 골라요. */
const readRoute = (): { menu: MenuId; id?: number } => {
  const hash = location.hash.slice(1);
  const incident = /^incident-(\d+)$/.exec(hash);
  return incident
    ? { menu: 'incidents', id: Number(incident[1]) }
    : { menu: MENU.find(({ id }) => id === hash)?.id ?? 'incidents' };
};

interface Loaded extends Snapshot {
  detail?: IncidentDetail;
  at: number;
}

export function App() {
  const { mode, choose, isDark, styles } = useMode();
  const [route, setRoute] = useState(readRoute);
  const [source] = useState(() => createSampleSource());
  const [outcome, setOutcome] = useState<Outcome>('recovered');
  const [loaded, setLoaded] = useState<Loaded>();
  const [failed, setFailed] = useState(false);
  const [handled, setHandled] = useState<ReadonlySet<string>>(new Set());

  useEffect(() => {
    const update = () => {
      setRoute(readRoute());
      window.scrollTo(0, 0);
    };
    addEventListener('hashchange', update);
    return () => removeEventListener('hashchange', update);
  }, []);

  const { id } = route;
  const load = useCallback(
    async (isCurrent: () => boolean = () => true) => {
      try {
        const snapshot = await source.snapshot();
        const { incidents } = snapshot;
        const target = id ?? (incidents.find(({ status }) => !isClosed(status)) ?? incidents[0])?.id;
        const detail = target === undefined ? undefined : await source.detail(target);
        if (isCurrent()) {
          setLoaded({ ...snapshot, detail, at: Date.now() });
          setFailed(false);
        }
      } catch {
        if (isCurrent()) {
          setFailed(true);
        }
      }
    },
    [source, id]
  );

  // 진행 중인 장애가 있을 때만 다시 조회해요. (NFR-PER-04)
  const running = loaded?.incidents.some(({ status }) => isRunning(status)) ?? false;
  const ongoing = failed || (loaded?.incidents.some(({ status }) => !isClosed(status)) ?? false);
  useEffect(() => {
    let current = true;
    load(() => current);
    const timer = ongoing
      ? setInterval(() => load(() => current), running && !failed ? RUNNING_POLL_MS : POLL_MS)
      : undefined;
    return () => {
      current = false;
      clearInterval(timer);
    };
  }, [load, ongoing, running, failed]);

  const openCount = {
    incidents: loaded?.incidents.filter(({ status }) => !isClosed(status)).length ?? 0,
    jobs: loaded?.jobs.filter(({ name, state }) => state === 'open' && !handled.has(name)).length ?? 0,
  };

  return (
    <div className={styles.root} data-mode={isDark ? 'dark' : 'light'}>
      <div className={styles.app}>
        <aside className={styles.side}>
          <h2>장애 복구</h2>
          <nav className={styles.menu} aria-label="메뉴">
            {MENU.map((item) => {
              const count = item.id === 'incidents' || item.id === 'jobs' ? openCount[item.id] : 0;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className={styles.menuItem}
                  aria-current={route.menu === item.id ? 'page' : undefined}
                >
                  <MenuIcon name={item.id} />
                  <span>{item.label}</span>
                  {count > 0 && <span aria-label={`${count}건 남음`}>{count}</span>}
                </a>
              );
            })}
          </nav>
          {route.menu === 'incidents' && loaded && (
            <div className={styles.incidents}>
              <IncidentList
                incidents={loaded.incidents}
                selectedId={loaded.detail?.id}
                onSelect={(next) => {
                  location.hash = `incident-${next}`;
                }}
                now={loaded.at}
                styles={styles}
              />
            </div>
          )}
        </aside>
        <main>
          <div className={styles.sample}>
            <span>예시 데이터예요.</span>
            {route.menu === 'incidents' && (
              <label>
                결과 바꿔 보기{' '}
                <select
                  className={styles.select}
                  value={outcome}
                  onChange={(event) => {
                    const next = event.target.value as Outcome;
                    setOutcome(next);
                    source.reset(next);
                    load();
                  }}
                >
                  {Object.entries(OUTCOMES).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
          {failed && (
            <p role="alert" className={styles.sample}>
              {loaded
                ? `연결이 끊겼어요. ${clock(loaded.at)}에 받은 내용이에요. 자동으로 다시 시도할게요.`
                : '자료를 불러오지 못했어요. 자동으로 다시 시도할게요.'}
            </p>
          )}
          {loaded && route.menu === 'incidents' && loaded.detail && (
            <IncidentView
              key={loaded.detail.id}
              incident={loaded.detail}
              now={loaded.at}
              onDecide={async (actionId, request) => {
                await source.decide(actionId, request);
                await load();
              }}
              styles={styles}
            />
          )}
          {loaded && route.menu === 'deploys' && (
            <Deploys deploys={loaded.deploys} candidates={loaded.candidates} styles={styles} />
          )}
          {loaded && route.menu === 'jobs' && (
            <Jobs
              jobs={loaded.jobs}
              handled={handled}
              onToggle={(name) => {
                const next = new Set(handled);
                if (!next.delete(name)) {
                  next.add(name);
                }
                setHandled(next);
              }}
              styles={styles}
            />
          )}
          {route.menu === 'preferences' && <Settings mode={mode} onMode={choose} styles={styles} />}
        </main>
      </div>
    </div>
  );
}
