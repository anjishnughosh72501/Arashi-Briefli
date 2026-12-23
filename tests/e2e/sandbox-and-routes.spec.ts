import { expect, test } from '@playwright/test';

test.describe('Briefli SaaS routes & Judge Sandbox E2E', () => {
  test('Judge Sandbox runs deterministic evaluation and interactive Freelancer/Client workflow', async ({
    page,
  }) => {
    await page.goto('/sandbox');
    await expect(page.getByText('SIMULATION')).toBeVisible();
    await expect(page.getByRole('heading', { name: /Configure & Run Sandbox Evaluation/i })).toBeVisible();

    await page.getByRole('button', { name: /Run evaluation & workflow/i }).click();

    await expect(page.getByRole('heading', { name: /Evaluation Report/i })).toBeVisible();
    await expect(page.getByText('ALL CHECKS PASSED')).toBeVisible();

    // Embedded simulated workspace should load as Freelancer
    await expect(page.getByText('FREELANCER WORKSPACE')).toBeVisible();

    // Switch to Brief Editor tab
    await page.getByRole('button', { name: 'Brief Editor' }).click();
    await expect(page.getByText(/Project Overview/i)).toBeVisible();

    // Switch perspective to Client
    await page.getByRole('button', { name: 'Client', exact: true }).click();
    await expect(page.getByText('CLIENT WORKSPACE')).toBeVisible();

    // Check Activity tab
    await page.getByRole('button', { name: 'Activity' }).click();
    await expect(page.getByRole('heading', { name: /Project Activity Timeline/i })).toBeVisible();
  });

  test('Auth and Privacy routes render cleanly', async ({ page }) => {
    await page.goto('/auth');
    await expect(page.getByRole('heading', { name: /Sign in to Briefli/i })).toBeVisible();

    await page.goto('/privacy');
    await expect(
      page.getByRole('heading', { name: /Privacy, Data Deletion & AI Disclosure/i })
    ).toBeVisible();
  });
});
