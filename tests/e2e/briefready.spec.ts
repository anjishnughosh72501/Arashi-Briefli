import { expect, test } from '@playwright/test';

test('end-to-end Briefli flow: example, highlight, edit brief, copy questions, reply loop', async ({
  page,
}) => {
  await page.goto('/demo/freelancer');

  // 1. Click Try an example
  await page.getByRole('button', { name: 'Try an example' }).click();

  // 2. See Confirmed, Unclear, and Missing items
  await expect(page.getByText('Deliverable: website')).toBeVisible();
  await expect(page.getByText('Unclear term: "modern"')).toBeVisible();
  await expect(page.getByText('Pages or screens')).toBeVisible();

  // 3. Click an item and see highlight in original pane
  await page.getByRole('button', { name: /Deliverable: website/i }).click();
  const activeMark = page.locator('mark.evidence-mark--active');
  await expect(activeMark).toHaveText('website');

  // 4. Switch to Brief tab and edit a field
  await page.getByRole('tab', { name: 'Brief' }).click();
  const overviewInput = page.getByLabel('Overview');
  await overviewInput.fill('Confirmed scope: 5-page marketing website.');
  await expect(overviewInput).toHaveValue('Confirmed scope: 5-page marketing website.');

  // 5. Switch to Questions tab and copy all questions
  await page.getByRole('tab', { name: /Questions/i }).click();
  const copyAllBtn = page.getByRole('button', { name: 'Copy all questions' });
  await copyAllBtn.click();
  await expect(page.getByRole('button', { name: /Copied/i })).toBeVisible();

  // 6. Open Client reply loop, paste reply, find resolutions, and accept one
  await page.getByRole('button', { name: 'Paste client reply' }).click();
  await page
    .getByLabel('Client reply text')
    .fill('We need 5 pages with a contact form. Launch by 15 March, budget is $2,500.');
  await page.getByRole('button', { name: 'Find resolutions' }).click();

  const acceptButtons = page.getByRole('button', { name: 'Accept' });
  await expect(acceptButtons.first()).toBeVisible();
  await acceptButtons.first().click();

  // Version history appears after accepting
  await expect(page.getByText(/Version history/i)).toBeVisible();
});
