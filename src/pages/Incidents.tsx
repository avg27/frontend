import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PluginPage } from '@grafana/runtime';
import { Button, LoadingPlaceholder, RadioButtonGroup, useTheme2 } from '@grafana/ui';
import { backendSource, Incident, IncidentDetail, IncidentSource } from '../api/incidents';
import { createSampleSource, Outcome, OUTCOMES } from '../api/sample';
import { PLUGIN_BASE_URL, ROUTES } from '../constants';
import { IncidentSidebar } from '../incidents/IncidentSidebar';
import { IncidentView } from '../incidents/IncidentView';
import { clock } from '../incidents/RateChart';
import { isClosed, isRunning } from '../incidents/status';
import { getStyles } from '../incidents/styles';

// 조회 주기는 명세서 미정 값(NFR-PER-04)이라 임시로 정했어요.
const POLL_MS = 10_000;
const RUNNING_POLL_MS = 1_000;

type Mode = 'auto' | 'light' | 'dark';
const MODE_KEY = 'avg27-incidentrecovery-mode';
const MODES: Array<{ value: Mode; label: string }> = [
  { value: 'auto', label: '자동' },
  { value: 'light', label: '라이트' },
  { value: 'dark', label: '다크' },
];
const savedMode = (): Mode => MODES.find(({ value }) => value === localStorage.getItem(MODE_KEY))?.value ?? 'auto';

interface Loaded {
  incidents: Incident[];
  incident?: IncidentDetail;
  at: number;
}

/** 주소에 장애 번호가 없으면 진행 중인 장애를 먼저 열어요. */
async function fetchAll(source: IncidentSource, id?: string): Promise<Loaded> {
  const incidents = await source.list();
  const target = id ? Number(id) : (incidents.find(({ status }) => !isClosed(status)) ?? incidents[0])?.id;
  const incident = target === undefined ? undefined : await source.detail(target);
  return { incidents, incident, at: Date.now() };
}

function Incidents({ sampleData = false }: { sampleData?: boolean }) {
  const theme = useTheme2();
  const [mode, setMode] = useState(savedMode);
  const isDark = mode === 'auto' ? theme.isDark : mode === 'dark';
  const styles = useMemo(() => getStyles(isDark), [isDark]);

  const navigate = useNavigate();
  const { id } = useParams();
  const [sample] = useState(() => createSampleSource());
  const [outcome, setOutcome] = useState<Outcome>('recovered');
  const source = sampleData ? sample : backendSource;
  const [loaded, setLoaded] = useState<Loaded>();
  const [failed, setFailed] = useState(false);

  const load = useCallback(
    (isCurrent: () => boolean = () => true) =>
      fetchAll(source, id).then(
        (next) => {
          if (isCurrent()) {
            setLoaded(next);
            setFailed(false);
          }
        },
        () => {
          if (isCurrent()) {
            setFailed(true);
          }
        }
      ),
    [source, id]
  );

  useEffect(() => {
    let current = true;
    load(() => current);
    return () => {
      current = false;
    };
  }, [load]);

  // 진행 중인 장애가 있을 때만 다시 조회해요. (NFR-PER-04)
  const running = loaded?.incidents.some(({ status }) => isRunning(status)) ?? false;
  const ongoing = failed || (loaded?.incidents.some(({ status }) => !isClosed(status)) ?? false);
  useEffect(() => {
    if (!ongoing) {
      return;
    }
    let current = true;
    const timer = setInterval(() => load(() => current), running && !failed ? RUNNING_POLL_MS : POLL_MS);
    return () => {
      current = false;
      clearInterval(timer);
    };
  }, [ongoing, running, failed, load]);

  return (
    <PluginPage
      actions={
        <>
          <RadioButtonGroup
            aria-label="화면 모드"
            options={MODES}
            value={mode}
            onChange={(next) => {
              localStorage.setItem(MODE_KEY, next);
              setMode(next);
            }}
          />
          <Button icon="sync" variant="secondary" onClick={() => load()}>
            새로고침
          </Button>
        </>
      }
    >
      <div className={styles.root} data-mode={isDark ? 'dark' : 'light'}>
        {sampleData && (
          <div className={styles.notice} style={{ color: theme.colors.text.primary }}>
            <span>예시 데이터예요. 실제 서버와 연결되어 있지 않아요.</span>
            <label>
              결과 바꿔 보기{' '}
              <select
                value={outcome}
                style={{ color: 'var(--ink)' }}
                onChange={(event) => {
                  const next = event.target.value as Outcome;
                  setOutcome(next);
                  sample.reset(next);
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
          </div>
        )}
        {failed && (
          <p role="alert" className={styles.notice} style={{ color: theme.colors.error.text }}>
            {loaded
              ? `연결이 끊겼어요. ${clock(loaded.at)}에 받은 내용이에요. 자동으로 다시 시도할게요.`
              : '장애 목록을 불러오지 못했어요. 백엔드가 켜져 있는지, 플러그인 설정의 API Url이 맞는지 확인해 주세요.'}
          </p>
        )}
        {!loaded && !failed && <LoadingPlaceholder text="불러오는 중" />}
        {loaded && (
          <div className={styles.frame}>
            <IncidentSidebar
              incidents={loaded.incidents}
              selectedId={loaded.incident?.id}
              onSelect={(next) => navigate(`${PLUGIN_BASE_URL}/${ROUTES.Incidents}/${next}`)}
              now={loaded.at}
              styles={styles}
            />
            {loaded.incident ? (
              <IncidentView
                key={loaded.incident.id}
                incident={loaded.incident}
                now={loaded.at}
                onDecide={async (actionId, request) => {
                  await source.decide(actionId, request);
                  await load();
                }}
                styles={styles}
              />
            ) : (
              <p className={styles.empty}>기록된 장애가 없어요.</p>
            )}
          </div>
        )}
      </div>
    </PluginPage>
  );
}

export default Incidents;
