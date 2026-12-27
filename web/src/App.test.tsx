import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { App } from './App';

const tick = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const title = () => screen.getByRole('heading', { level: 1 }).textContent;
const go = async (hash: string) => {
  act(() => {
    location.hash = hash;
    dispatchEvent(new HashChangeEvent('hashchange'));
  });
  await tick(0);
};

beforeEach(async () => {
  vi.useFakeTimers();
  localStorage.clear();
  location.hash = '';
  window.scrollTo = () => {};
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia;
  window.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  // jsdom에는 dialog 동작이 없어요.
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
    this.dispatchEvent(new Event('close'));
  };
  render(<App />);
  await tick(0);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const approve = async () => {
  click('v1.8.1로 되돌리기');
  click('되돌리기');
  await tick(0);
};

test('되돌리기 전에 함께 사라지는 기능을 알려준다', () => {
  expect(screen.getByRole('region', { name: '되돌리면 달라지는 것' }).textContent).toContain('배송비 안내함께 사라짐');
  click('v1.8.1로 되돌리기');
  expect(within(screen.getByRole('dialog')).getByText('배송비 안내')).toBeTruthy();
});

test('복구되면 배포 기록과 실패한 일도 함께 바뀐다', async () => {
  await go('#jobs');
  expect(screen.getByText('38건 실패')).toBeTruthy();
  await go('#incidents');
  await approve();
  await tick(16_000);
  expect(title()).toBe('쿠폰 없는 주문이 다시 돼요');
  await go('#deploys');
  expect(screen.getByRole('region', { name: '배포 기록' }).textContent).toMatch(/^배포 기록v1\.8\.1 지금 사용 중/);
  await go('#jobs');
  expect(screen.getByRole('button', { name: '처리 필요 6' })).toBeTruthy();
});

test.each([
  ['stillFailing', '되돌렸지만 주문은 아직 실패해요'],
  ['newVersion', '승인한 뒤에 새 버전이 배포됐어요'],
  ['selfRecovered', '쿠폰 없는 주문이 저절로 정상화됐어요'],
  ['noMetrics', '복구됐는지 판정할 수 없어요'],
])('%s: %s', async (value, expected) => {
  fireEvent.change(screen.getByLabelText('결과 바꿔 보기'), { target: { value } });
  await tick(0);
  await approve();
  await tick(16_000);
  expect(title()).toBe(expected);
});

test('올리기 전 검사는 하나라도 실패하면 막고, 장애를 낸 버전은 바로 알린다', async () => {
  await go('#deploys');
  const choose = (value: string) => fireEvent.change(screen.getByLabelText('올리려는 버전'), { target: { value } });
  const check = async () => {
    click('검사하기');
    for (let step = 0; step < 4; step += 1) {
      await tick(700);
    }
    return screen.getByRole('status').textContent;
  };
  expect(await check()).toContain('v1.8.5은 올려도 돼요');
  choose('v1.8.4');
  expect(await check()).toContain('1건이 또 실패했어요');
  choose('v1.8.2');
  expect(screen.getByText('올리지 마세요')).toBeTruthy();
});

test('처리한 일은 해결됨으로 옮기고 되돌려 놓을 수 있다', async () => {
  await go('#jobs');
  fireEvent.click(screen.getAllByRole('button', { name: '처리했어요' })[0]);
  expect(screen.getByRole('button', { name: '처리 필요 2' })).toBeTruthy();
  click(/^해결됨/);
  click('되돌려 놓기');
  expect(screen.getByRole('button', { name: '처리 필요 3' })).toBeTruthy();
});

test('고른 화면 모드를 기억한다', async () => {
  await go('#preferences');
  click('다크');
  expect(document.querySelector('[data-mode]')?.getAttribute('data-mode')).toBe('dark');
  expect(localStorage.getItem('incident-recovery-mode')).toBe('dark');
});
