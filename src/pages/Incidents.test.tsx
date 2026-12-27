import React from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { backendSource, Incident } from '../api/incidents';
import { fetchErrorLogs, fetchMetrics, TELEMETRY_DEFAULTS } from '../api/telemetry';
import Incidents from './Incidents';

jest.mock('@grafana/runtime', () => ({
  PluginPage: ({ children, actions }: { children: React.ReactNode; actions: React.ReactNode }) => (
    <div>
      {actions}
      {children}
    </div>
  ),
}));

jest.mock('../api/telemetry', () => ({
  ...jest.requireActual('../api/telemetry'),
  fetchMetrics: jest.fn(),
  fetchErrorLogs: jest.fn(),
}));
const metrics = jest.mocked(fetchMetrics);
const logs = jest.mocked(fetchErrorLogs);

const show = (sampleData: boolean, path = '/incidents') =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/incidents/:id" element={<Incidents sampleData={sampleData} telemetry={TELEMETRY_DEFAULTS} />} />
        <Route path="*" element={<Incidents sampleData={sampleData} telemetry={TELEMETRY_DEFAULTS} />} />
      </Routes>
    </MemoryRouter>
  );
const tick = (ms: number) => act(() => jest.advanceTimersByTimeAsync(ms));
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const title = () => screen.getByRole('heading', { level: 1 }).textContent;
const outcome = (value: string) => fireEvent.change(screen.getByLabelText('결과 바꿔 보기'), { target: { value } });
const approve = async () => {
  click('v1.8.1로 되돌리기');
  click('되돌리기');
  await tick(0);
};

beforeAll(() => {
  // jsdom에는 dialog 동작이 없어요.
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
    this.dispatchEvent(new Event('close'));
  };
  window.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});
beforeEach(() => {
  jest.useFakeTimers();
  localStorage.clear();
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('예시 데이터', () => {
  beforeEach(async () => {
    show(true);
    await tick(0);
  });

  test('확인 창에서 취소하면 되돌리지 않는다', async () => {
    click('v1.8.1로 되돌리기');
    expect(within(screen.getByRole('dialog')).getByText('v1.8.2')).toBeInTheDocument();
    click('취소');
    await tick(20_000);
    expect(title()).toBe('쿠폰 없는 주문이 실패하고 있어요');
  });

  test('주문이 통과해야 정상화로 표시한다', async () => {
    await approve();
    await tick(6_000);
    expect(title()).toBe('실패했던 주문을 다시 보내고 있어요');
    await tick(10_000);
    expect(title()).toBe('쿠폰 없는 주문이 다시 돼요');
  });

  test.each([
    ['stillFailing', '되돌렸지만 주문은 아직 실패해요'],
    ['newVersion', '승인한 뒤에 새 버전이 배포됐어요'],
    ['selfRecovered', '쿠폰 없는 주문이 저절로 정상화됐어요'],
    ['noMetrics', '복구됐는지 판정할 수 없어요'],
  ])('%s: %s', async (value, expected) => {
    outcome(value);
    await tick(0);
    await approve();
    await tick(16_000);
    expect(title()).toBe(expected);
  });

  test('보류는 이유를 적어야 하고, 보류한 뒤에도 다시 결정할 수 있다', async () => {
    click('보류');
    click('보류하기');
    expect(screen.getByRole('alert')).toHaveTextContent('보류하는 이유를 적어 주세요');
    fireEvent.change(screen.getByRole('textbox', { name: '이유' }), { target: { value: '결제팀 확인 중' } });
    click('보류하기');
    await tick(0);
    expect(title()).toBe('쿠폰 없는 주문, 되돌리기를 보류했어요');
    expect(screen.getByRole('button', { name: 'v1.8.1로 되돌리기' })).toBeInTheDocument();
  });

  test('거절하면 더 결정할 수 없다', async () => {
    click('거절');
    click('거절하기');
    await tick(0);
    expect(title()).toBe('쿠폰 없는 주문, 되돌리기를 거절했어요');
    expect(screen.queryByRole('button', { name: 'v1.8.1로 되돌리기' })).not.toBeInTheDocument();
  });

  test('승인 기한이 지나면 되돌릴 수 없다', async () => {
    await tick(1_811_000);
    expect(screen.getByText('승인 기한이 지났어요')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'v1.8.1로 되돌리기' })).not.toBeInTheDocument();
  });

  test('기록을 고르면 그 시점의 실패율을 보여준다', () => {
    click(/v1.8.2 배포/);
    expect(screen.getByTestId('chart-value')).toHaveTextContent('실패율 0.2%');
  });

  test('검색과 필터로 장애를 찾는다', () => {
    const nav = screen.getByRole('navigation', { name: '장애 목록' });
    expect(within(nav).getAllByRole('button')).toHaveLength(4);
    fireEvent.change(screen.getByLabelText('상태'), { target: { value: 'RECOVERED' } });
    expect(within(nav).getAllByRole('button')).toHaveLength(3);
    fireEvent.change(screen.getByLabelText('기간'), { target: { value: '7' } });
    expect(screen.getByText('조건에 맞는 장애가 없어요.')).toBeInTheDocument();
  });

  test('고른 화면 모드를 기억한다', () => {
    fireEvent.click(screen.getByRole('radio', { name: '라이트' }));
    expect(document.querySelector('[data-mode]')).toHaveAttribute('data-mode', 'light');
    expect(localStorage.getItem('avg27-incidentrecovery-mode')).toBe('light');
  });
});

describe('백엔드 연결', () => {
  const incident: Incident = {
    id: 2,
    environment: 'demo',
    service: 'order-api',
    alertName: 'OrderErrorRate',
    status: 'DETECTED',
    startedAt: '2026-12-23T06:00:00Z',
    alertResolvedAt: null,
    alertCount: 1,
  };
  const start = Date.parse(incident.startedAt);
  beforeEach(() => {
    metrics.mockReset().mockResolvedValue({ state: 'missing' });
    logs.mockReset().mockResolvedValue({ state: 'missing' });
  });

  test('실제 지표와 로그를 보여주고 대시보드에 같은 시간을 넘긴다', async () => {
    jest.spyOn(backendSource, 'list').mockResolvedValue([incident]);
    jest.spyOn(backendSource, 'detail').mockResolvedValue(incident);
    metrics.mockResolvedValue({
      state: 'found',
      points: [0, 38].map((errorRate, i) => ({ at: new Date(start + i * 5000).toISOString(), errorRate })),
    });
    logs.mockResolvedValue({
      state: 'found',
      limited: false,
      lines: [{ at: start - 20_000, text: 'java.lang.NullPointerException: coupon is null' }],
    });
    show(false);
    await tick(0);
    expect(screen.getByTestId('chart-value')).toHaveTextContent('실패율 38.0%');
    expect(screen.getByTestId('chart-value')).not.toHaveTextContent('p95');
    expect(screen.getByText('NullPointerException: coupon is null')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '대시보드에서 보기' })).toHaveAttribute(
      'href',
      expect.stringContaining(`from=${start - 60_000}&to=${start + 60_000}&var-service=order-api`)
    );
    // 고른 시점과 먼 로그는 숨겨요.
    fireEvent.keyDown(screen.getByRole('slider'), { key: 'ArrowLeft' });
    expect(screen.getByText('이 시점에는 오류 로그가 없어요.')).toBeInTheDocument();
  });

  test('감지 1분 뒤에 풀린 경보는 전체 보기에서만 그래프에 표시한다', async () => {
    const resolved = { ...incident, alertResolvedAt: '2026-12-23T06:04:00Z' };
    jest.spyOn(backendSource, 'list').mockResolvedValue([resolved]);
    jest.spyOn(backendSource, 'detail').mockResolvedValue(resolved);
    metrics.mockImplementation(async (_service, { from, to }) => ({
      state: 'found',
      points: [from, to].map((at) => ({ at: new Date(at).toISOString(), errorRate: 38 })),
    }));
    show(false);
    await tick(0);
    const chart = () => within(screen.getByRole('slider'));
    expect(chart().getByText('감지')).toBeInTheDocument();
    expect(chart().queryByText('경보 해제')).not.toBeInTheDocument();
    click(/경보 해제/);
    await tick(0);
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true');
    expect(chart().getByText('경보 해제')).toBeInTheDocument();
  });

  test('지난 구간의 지표는 되풀이해서 조회하지 않는다', async () => {
    jest.spyOn(backendSource, 'list').mockResolvedValue([incident]);
    jest.spyOn(backendSource, 'detail').mockResolvedValue(incident);
    show(false);
    await tick(60_000);
    expect(metrics).toHaveBeenCalledTimes(1);
  });

  test('로그를 볼 수 없는 이유를 알려준다', async () => {
    jest.spyOn(backendSource, 'list').mockResolvedValue([incident]);
    jest.spyOn(backendSource, 'detail').mockResolvedValue(incident);
    logs.mockResolvedValue({ state: 'expired' });
    show(false);
    await tick(0);
    expect(screen.getByText(/보관 기간이 지나서 볼 수 없어요/)).toBeInTheDocument();
  });

  test('백엔드가 아직 주지 않는 항목은 비어 있다고 알린다', async () => {
    jest.spyOn(backendSource, 'list').mockResolvedValue([incident]);
    jest.spyOn(backendSource, 'detail').mockResolvedValue(incident);
    show(false);
    await tick(0);
    expect(title()).toBe('OrderErrorRate');
    expect(screen.getByRole('region', { name: '아직 받은 자료가 없어요' })).toHaveTextContent(
      '되돌리기 내용, 원인 근거'
    );
    expect(screen.queryByRole('button', { name: /되돌리기/ })).not.toBeInTheDocument();
  });

  test('정상화된 장애는 다시 조회하지 않는다', async () => {
    const closed = { ...incident, status: 'RECOVERED' };
    const list = jest.spyOn(backendSource, 'list').mockResolvedValue([closed]);
    jest.spyOn(backendSource, 'detail').mockResolvedValue(closed);
    show(false);
    await tick(60_000);
    expect(list).toHaveBeenCalledTimes(1);
  });

  test('연결하지 못하면 확인할 것을 알려준다', async () => {
    jest.spyOn(backendSource, 'list').mockRejectedValue(new Error('down'));
    show(false);
    await tick(0);
    expect(screen.getByRole('alert')).toHaveTextContent('백엔드가 켜져 있는지');
  });

  test('주소에 있는 장애를 연다', async () => {
    jest.spyOn(backendSource, 'list').mockResolvedValue([incident]);
    const detail = jest.spyOn(backendSource, 'detail').mockResolvedValue({ ...incident, id: 7 });
    show(false, '/incidents/7');
    await tick(0);
    expect(detail).toHaveBeenCalledWith(7);
  });
});
