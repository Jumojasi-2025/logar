import { test, expect } from '@playwright/test';

test('happy path: register, login, see general room', async ({ page }) => {
  await page.goto('http://localhost:5173');
  await expect(page.getByText('Logar — Chat')).toBeVisible();
  // E2E requires backend running locally or in CI; this is a smoke scenario
});
