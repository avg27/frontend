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
