import React from 'react';
import { Route, Routes } from 'react-router-dom';
import { AppRootProps } from '@grafana/data';
const IncidentList = React.lazy(() => import('../../pages/IncidentList'));

function App(props: AppRootProps) {
  return (
    <Routes>
      <Route path="*" element={<IncidentList />} />
    </Routes>
  );
}

export default App;
