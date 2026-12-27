import React, { useMemo } from 'react';
import { Route, Routes } from 'react-router-dom';
import { AppRootProps } from '@grafana/data';
import { TELEMETRY_DEFAULTS } from '../../api/telemetry';
import { ROUTES } from '../../constants';
import type { AppPluginSettings } from '../AppConfig/AppConfig';
const Incidents = React.lazy(() => import('../../pages/Incidents'));

const Compare = React.lazy(() => import('../../pages/Compare'));

function App({ meta }: AppRootProps<AppPluginSettings>) {
  const { sampleData, prometheusUid, lokiUid, dashboardUid, logRetentionDays } = meta.jsonData ?? {};
  const telemetry = useMemo(
    () => ({
      prometheusUid: prometheusUid || TELEMETRY_DEFAULTS.prometheusUid,
      lokiUid: lokiUid || TELEMETRY_DEFAULTS.lokiUid,
      dashboardUid: dashboardUid || TELEMETRY_DEFAULTS.dashboardUid,
      logRetentionDays,
    }),
    [prometheusUid, lokiUid, dashboardUid, logRetentionDays]
  );
  const page = <Incidents sampleData={sampleData} telemetry={telemetry} />;
  return (
    <Routes>
      <Route path={`${ROUTES.Incidents}/:id`} element={page} />
      <Route path={ROUTES.Compare} element={<Compare />} />
      <Route path="*" element={page} />
    </Routes>
  );
}

export default App;
