import { test, expect } from './fixtures';
import { ROUTES } from '../src/constants';

test('incident list should render', async ({ gotoPage, page }) => {
  await gotoPage(`/${ROUTES.Incidents}`);
  await expect(page.getByRole('heading', { name: 'Incident Recovery' })).toBeVisible();
});
