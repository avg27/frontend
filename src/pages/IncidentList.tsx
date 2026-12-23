import React, { useCallback, useEffect, useState } from 'react';
import { dateTimeFormat } from '@grafana/data';
import { PluginPage } from '@grafana/runtime';
import { Banner, Button, Column, InteractiveTable, LoadingPlaceholder } from '@grafana/ui';
import { fetchIncidents, Incident } from '../api/incidents';

// 조회 주기는 명세서 미정 값(NFR-PER-04)이라 샘플용으로 정했어요.
const POLL_MS = 10_000;

const columns: Array<Column<Incident>> = [
  { id: 'id', header: 'ID', cell: ({ row }) => `#${row.original.id}` },
  { id: 'service', header: '서비스' },
  { id: 'environment', header: '환경' },
  { id: 'alertName', header: '경보' },
  { id: 'status', header: '서비스 상태' },
  {
    id: 'alertResolvedAt',
    header: '경보 상태',
    cell: ({ row }) => (row.original.alertResolvedAt ? '해제' : '발생 중'),
  },
  { id: 'alertCount', header: '받은 경보' },
  { id: 'startedAt', header: '시작 시각', cell: ({ row }) => dateTimeFormat(row.original.startedAt) },
];

function IncidentList() {
  const [incidents, setIncidents] = useState<Incident[]>();
  const [failed, setFailed] = useState(false);

  const load = useCallback(
    () =>
      fetchIncidents().then(
        (loaded) => {
          setIncidents(loaded);
          setFailed(false);
        },
        () => setFailed(true)
      ),
    []
  );

  useEffect(() => {
    load();
  }, [load]);

  // 진행 중인 장애가 있을 때만 주기적으로 조회해요. (NFR-PER-04)
  const ongoing = incidents?.some((incident) => !incident.alertResolvedAt) ?? false;
  useEffect(() => {
    if (!ongoing) {
      return;
    }
    const timer = setInterval(load, POLL_MS);
    return () => clearInterval(timer);
  }, [ongoing, load]);

  return (
    <PluginPage
      actions={
        <Button icon="sync" variant="secondary" onClick={load}>
          새로고침
        </Button>
      }
    >
      {failed && (
        <Banner variant="error" title="장애 목록을 불러오지 못했어요">
          백엔드가 켜져 있는지, 플러그인 설정의 API Url이 맞는지 확인해 주세요.
        </Banner>
      )}
      {!incidents && !failed && <LoadingPlaceholder text="불러오는 중" />}
      {incidents?.length === 0 && <p>기록된 장애가 없어요.</p>}
      {incidents && incidents.length > 0 && (
        <InteractiveTable columns={columns} data={incidents} getRowId={(incident) => String(incident.id)} />
      )}
    </PluginPage>
  );
}

export default IncidentList;
