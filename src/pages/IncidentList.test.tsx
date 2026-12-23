import React from 'react';
import { render, screen } from '@testing-library/react';
import { fetchIncidents } from '../api/incidents';
import IncidentList from './IncidentList';

jest.mock('../api/incidents');
jest.mock('@grafana/runtime', () => ({
  PluginPage: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

const fetchMock = jest.mocked(fetchIncidents);

describe('IncidentList', () => {
  test('장애와 경보 상태를 보여준다', async () => {
    const base = { environment: 'demo', alertName: 'OrderErrorRate', status: 'DETECTED', alertCount: 1 };
    fetchMock.mockResolvedValue([
      { ...base, id: 2, service: 'order-api', startedAt: '2026-12-23T06:00:00Z', alertResolvedAt: null },
      {
        ...base,
        id: 1,
        service: 'pay-api',
        startedAt: '2026-12-23T05:00:00Z',
        alertResolvedAt: '2026-12-23T05:10:00Z',
      },
    ]);
    render(<IncidentList />);

    expect(await screen.findByText('#2')).toBeInTheDocument();
    expect(screen.getByText('발생 중')).toBeInTheDocument();
    expect(screen.getByText('해제')).toBeInTheDocument();
  });

  test('백엔드에 연결하지 못하면 확인할 것을 알려준다', async () => {
    fetchMock.mockRejectedValue(new Error('down'));
    render(<IncidentList />);

    expect(await screen.findByText('장애 목록을 불러오지 못했어요')).toBeInTheDocument();
  });
});
