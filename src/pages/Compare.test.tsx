import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { getFeatures, SCENARIOS } from '../compare/data';
import Compare from './Compare';

jest.mock('@grafana/runtime', () => ({
  PluginPage: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
jest.mock('../compare/GrafanaPanel', () => ({ GrafanaPanel: () => <div>Grafana 패널</div> }));

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));

test('기능마다 Grafana 기본 화면과 우리 화면을 번갈아 볼 수 있다', () => {
  render(<Compare />);
  for (const feature of getFeatures(SCENARIOS[0])) {
    click(new RegExp(feature.name));
    click('Grafana 기본');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(feature.question);
    expect(screen.getByText('Grafana 패널')).toBeInTheDocument();
    expect(screen.getByText(feature.situation)).toBeInTheDocument();
    expect(screen.getByText(feature.grafana.missing)).toBeInTheDocument();
    click('우리 플러그인');
    expect(screen.queryByText('Grafana 패널')).not.toBeInTheDocument();
    expect(screen.getByText(feature.ours.rows[0][0])).toBeInTheDocument();
  }
});

test('실패한 일을 모두 처리하면 남은 건수가 사라진다', () => {
  render(<Compare />);
  click(/실패한 일 기록하기/);
  click('우리 플러그인');
  expect(screen.getByRole('status')).toHaveTextContent('아직 3건이 남았어요.');
  SCENARIOS[0].records.forEach((record) => click(`${record} 처리함`));
  expect(screen.getByRole('status')).toHaveTextContent('실패한 일을 모두 처리했어요.');
});

test('예시 서비스를 바꾸면 내용도 바뀐다', () => {
  render(<Compare />);
  fireEvent.change(screen.getByLabelText('예시 서비스'), { target: { value: 'clinic' } });
  click('우리 플러그인');
  expect(screen.getByText('예약 알림 문자 추가')).toBeInTheDocument();
});

test('처리할 기록 수가 전체와 맞다', () => {
  SCENARIOS.forEach(({ failed, resolved, records }) => expect(failed - resolved).toBe(records.length));
});
