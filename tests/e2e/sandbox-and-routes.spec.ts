import { expect, test } from '@playwright/test';

test.describe('Briefli SaaS routes, Judge Sandbox, Auth, Privacy, Back/Forward & 404 E2E', () => {
  test('Judge Sandbox runs deterministic evaluation and interactive Freelancer/Client sidebar workflow', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/sandbox');
    await expect(page.getByText('SIMULATION', { exact: true })).toBeVisible();
    await expect(
      page.getByRole('heading', { name: /Configure & Run Sandbox Evaluation/i })
    ).toBeVisible();

    await page.getByRole('button', { name: /Run evaluation & workflow/i }).click();

    await expect(page.getByRole('heading', { name: /Evaluation Report/i })).toBeVisible();
    await expect(page.getByText('ALL CHECKS PASSED')).toBeVisible();

    // Embedded simulated workspace should load as Freelancer with grouped sidebar
    await expect(page.getByText('FREELANCER WORKSPACE', { exact: true })).toBeVisible();

    // Switch to Brief via sidebar
    await page.getByRole('button', { name: 'Brief', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Project brief' })).toBeVisible();

    // Collapse and expand sidebar
    await page.getByRole('button', { name: 'Collapse sidebar' }).click();
    await expect(page.getByRole('button', { name: 'Expand sidebar' })).toBeVisible();
    await page.getByRole('button', { name: 'Expand sidebar' }).click();

    // Switch perspective to Client
    await page.getByRole('button', { name: 'Client', exact: true }).click();
    await expect(page.getByText('CLIENT WORKSPACE', { exact: true })).toBeVisible();

    // Check Activity via sidebar
    await page.getByRole('button', { name: 'Activity', exact: true }).click();
    await expect(
      page.getByRole('heading', { name: /Project Activity Timeline/i })
    ).toBeVisible();

    // Mobile drawer check in SaaS workspace at 390px
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('button', { name: 'Menu', exact: true }).click();
    await expect(page.locator('.saas-sidebar--mobile-open')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('.saas-sidebar--mobile-open')).toBeHidden();
  });

  test('Auth validation, Privacy, Not-Found, and browser Back/Forward navigation work cleanly', async ({
    page,
  }) => {
    await page.goto('/auth');
    await expect(page.getByRole('heading', { name: /Sign in to Briefli/i })).toBeVisible();

    // Tab switching & inline validation
    await page.getByRole('tab', { name: 'Register' }).click();
    await expect(page.getByRole('heading', { name: /Create your Briefli account/i })).toBeVisible();

    // Navigate to Privacy
    await page.goto('/privacy');
    await expect(
      page.getByRole('heading', { name: /Privacy, Data Deletion & AI Disclosure/i })
    ).toBeVisible();

    // Browser Back & Forward
    await page.goBack();
    await expect(page).toHaveURL(/\/auth$/);
    await page.goForward();
    await expect(page).toHaveURL(/\/privacy$/);

    // Not-Found route
    await page.goto('/does-not-exist-route');
    await expect(
      page.getByRole('heading', { name: /This Briefli page does not exist\./i })
    ).toBeVisible();
    await page.getByRole('button', { name: 'Back to landing page' }).click();
    await expect(page).toHaveURL(/\/$/);
  });
});
