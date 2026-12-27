import React from 'react';
import { Route, Routes } from 'react-router-dom';
import { AppRootProps } from '@grafana/data';
import { ROUTES } from '../../constants';
import type { AppPluginSettings } from '../AppConfig/AppConfig';
const Incidents = React.lazy(() => import('../../pages/Incidents'));

const Compare = React.lazy(() => import('../../pages/Compare'));

function App({ meta }: AppRootProps<AppPluginSettings>) {
  const page = <Incidents sampleData={meta.jsonData?.sampleData} />;
  return (
    <Routes>
      <Route path={`${ROUTES.Incidents}/:id`} element={page} />
      <Route path={ROUTES.Compare} element={<Compare />} />
      <Route path="*" element={page} />
    </Routes>
  );
}

export default App;
