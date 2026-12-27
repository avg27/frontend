import { test, expect } from './fixtures';
import { ROUTES } from '../src/constants';

test('incident list should render', async ({ gotoPage, page }) => {
  await gotoPage(`/${ROUTES.Incidents}`);
  await expect(page.getByRole('heading', { name: 'Incident Recovery' })).toBeVisible();
});

test('확인 창을 거쳐 승인하면 주문 확인까지 진행된다', async ({ gotoPage, page }) => {
  await gotoPage(`/${ROUTES.Incidents}`);
  await page.getByRole('button', { name: 'v1.8.1로 되돌리기', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: '되돌리기', exact: true }).click();
  await expect(page.getByRole('heading', { name: '쿠폰 없는 주문이 다시 돼요' })).toBeVisible({ timeout: 25_000 });
});

test('차별점 비교에서 Grafana 패널과 우리 화면을 바꿔 볼 수 있다', async ({ gotoPage, page }) => {
  await gotoPage(`/${ROUTES.Compare}`);
  await page.getByRole('button', { name: /실패했던 일로 복구 확인/ }).click();
  await expect(page.getByRole('region', { name: 'Grafana 기본 화면' }).locator('canvas').first()).toBeVisible();
  await page.getByRole('button', { name: '우리 플러그인', exact: true }).click();
  await expect(page.getByText('하나라도 실패하면 복구로 표시하지 않아요.')).toBeVisible();
});
