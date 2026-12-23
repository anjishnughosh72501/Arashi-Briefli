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

  // 4. Switch to Brief tab, edit a field, and test Reset
  await page.getByRole('tab', { name: 'Brief' }).click();
  const overviewInput = page.getByLabel('Overview');
  await overviewInput.fill('Confirmed scope: 5-page marketing website.');
  await expect(overviewInput).toHaveValue('Confirmed scope: 5-page marketing website.');
  await expect(page.getByRole('button', { name: 'Reset' }).first()).toBeVisible();

  // 5. Switch to Questions tab, resolve/reopen, and copy all questions
  await page.getByRole('tab', { name: /Questions/i }).click();
  await page.getByRole('button', { name: 'Mark resolved' }).first().click();
  await expect(page.getByRole('button', { name: 'Reopen' }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Reopen' }).first().click();
  const copyAllBtn = page.getByRole('button', { name: 'Copy all questions' });
  await copyAllBtn.click();
  await expect(page.getByRole('button', { name: /Copied/i })).toBeVisible();

  // 6. Open Client reply loop, paste reply, find resolutions, and accept/reject
  await page.getByRole('button', { name: 'Paste client reply' }).click();
  await page
    .getByLabel('Client reply text')
    .fill('We need 5 pages with a contact form. Launch by 15 March, budget is $2,500.');
  await page.getByRole('button', { name: 'Find resolutions' }).click();

  const acceptButtons = page.getByRole('button', { name: 'Accept' });
  await expect(acceptButtons.first()).toBeVisible();
  await acceptButtons.first().click();
  await expect(page.getByText(/Version history/i)).toBeVisible();

  const rejectButtons = page.getByRole('button', { name: 'Reject' });
  if ((await rejectButtons.count()) > 0) {
    await rejectButtons.first().click();
  }
});

test('complete Briefli demo workflow: landing, role switch, client simulator, QA, feedback, send-ready pack, reset', async ({
  page,
}) => {
  // 1. Open the landing page
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: /Clear scope\.\s*Better projects\./i })
  ).toBeVisible();

  // 2. Navigate to demo role selector
  await page.locator('.hero-actions').getByRole('button', { name: 'Try Briefli' }).click();
  await expect(page.getByText('Choose a perspective')).toBeVisible();
  await expect(
    page.getByText(/Demo environment — no account required/i)
  ).toBeVisible();

  // 3. Enter as Freelancer
  await page.getByRole('button', { name: 'Open Freelancer workspace' }).click();
  await expect(page.getByRole('button', { name: 'Freelancer', exact: true })).toBeVisible();

  // 4. Select the website scenario
  await page.getByLabel('Demo scenario').selectOption('website-redesign');

  // 5. Analyse the request
  await page.getByRole('button', { name: 'Analyse request' }).click();

  // 6. Verify Confirmed, Unclear, and Missing groups
  await expect(page.getByText('Deliverable: website')).toBeVisible();
  await expect(page.getByText('Unclear term: "modern"')).toBeVisible();
  await expect(page.getByText('Pages or screens')).toBeVisible();

  // 7-8. Click an evidence item and verify original quote highlights
  await page.getByRole('button', { name: /Deliverable: website/i }).click();
  await expect(page.locator('mark.evidence-mark--active')).toHaveText('website');

  // 9. Edit a brief field via workflow stage nav
  await page.getByRole('button', { name: 'Brief', exact: true }).click();
  await page.getByLabel('Overview').fill('Confirmed scope: website redesign.');

  // 10. Prepare and publish the client questions
  await page.getByRole('button', { name: 'Questions', exact: true }).click();
  await page.getByRole('button', { name: 'Publish to Client Portal' }).first().click();

  // 11. Switch to Client
  await page.getByRole('button', { name: 'Switch role' }).click();
  await page.getByRole('button', { name: 'Open Client portal' }).click();
  await expect(page.getByRole('button', { name: 'Client', exact: true })).toBeVisible();

  // 12. Verify published project is visible
  await expect(page.getByText('Published for review')).toBeVisible();

  // 13-14. Use predefined complete response and submit it
  await page.getByText('Demo tools — simulate a client reply').click();
  await page.getByRole('button', { name: 'Complete response' }).click();
  await page.locator('.simulator-box').getByRole('button', { name: 'Send response' }).click();
  await expect(
    page.getByText('Response received and queued as pending freelancer review.')
  ).toBeVisible();

  // 15. Switch back to Freelancer
  await page.getByRole('button', { name: 'Open Freelancer view' }).click();
  await expect(page.getByText('1 pending review')).toBeVisible();

  // 16-18. Review incoming reply, accept one valid proposal, verify update
  await page.getByRole('button', { name: 'Inspect & match resolutions' }).first().click();
  await page.getByRole('button', { name: 'Accept' }).first().click();
  await expect(page.getByText(/Version history/i)).toBeVisible();

  // 19-20. Expand More tools, run automated QA and inspect a remaining blocker
  await page.getByText('More tools — Quality review, feedback check, and tickets').click();
  await page.getByRole('button', { name: 'Run review' }).click();
  await expect(page.getByText(/QA Checks Passed:/i)).toBeVisible();
  await page.getByRole('button', { name: 'Expand finding' }).first().click();
  await expect(page.getByText(/Recommended action:/i)).toBeVisible();

  // 21-22. Open Client again, expand Approve or request changes dropdown, and submit feedback
  await page.getByRole('button', { name: 'Switch role' }).click();
  await page.getByRole('button', { name: 'Open Client portal' }).click();
  await page.getByRole('button', { name: /Approve or request changes/i }).click();
  await page.getByRole('button', { name: 'Looks good' }).click();
  await expect(page.getByText(/Feedback recorded\. Your freelancer/i)).toBeVisible();
  await page.getByRole('button', { name: 'Request changes', exact: true }).click();
  await expect(page.getByText(/Feedback recorded\. Your freelancer/i)).toBeVisible();

  // 23-24. Return to Freelancer and confirm feedback appears
  await page.getByRole('button', { name: 'Open Freelancer view' }).click();
  await page.getByText('More tools — Quality review, feedback check, and tickets').click();
  await expect(page.getByText('Client feedback (2)')).toBeVisible();

  // 25-26. Open send-ready project pack and test copy functionality
  await page.getByRole('button', { name: 'Send-ready pack' }).click();
  const packDialog = page.getByRole('dialog');
  await expect(packDialog).toBeVisible();
  await packDialog.getByRole('button', { name: 'Copy Markdown' }).click();
  await expect(packDialog.getByRole('button', { name: /Copied/i })).toBeVisible();
  await packDialog.getByRole('button', { name: 'Close' }).click();

  // 27. Reset demo via More menu and verify original state is restored
  await page.getByRole('button', { name: 'More' }).click();
  await page.getByRole('menuitem', { name: 'Reset demo' }).click();
  await page.getByRole('button', { name: 'Confirm reset' }).click();
  await expect(page.getByText('Client feedback (0)')).toBeVisible();
});

test('live hero demo, showcase tabs, theme toggle, mobile menu, dialog focus/Escape, keyboard tabs, and responsive breakpoints', async ({
  page,
}) => {
  // 1. Landing navigation, showcase tabs, live hero demo & theme toggle at 1440px
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');

  // Product showcase tabs
  await page.getByRole('tab', { name: 'Brief editor' }).click();
  await expect(page.getByText(/Send-ready export/i)).toBeVisible();

  // Open live hero input
  await page.getByRole('button', { name: 'Try live input' }).click();
  const heroInput = page.getByLabel('Try typing a client request');
  await heroInput.fill('Need an ecommerce shop with Stripe checkout soon.');
  await expect(page.locator('mark.hero-mark').first()).toBeVisible();

  const themeBtn = page.getByRole('button', { name: /Switch to dark mode/i });
  await themeBtn.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: /Switch to light mode/i }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

  // 2. Mobile menu at 390px and zero horizontal overflow across all key widths
  await page.setViewportSize({ width: 390, height: 844 });
  const menuBtn = page.getByRole('button', { name: /navigation menu/i });
  await expect(menuBtn).toHaveAttribute('aria-expanded', 'false');
  await menuBtn.click();
  await expect(menuBtn).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#mobile-nav-drawer')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#mobile-nav-drawer')).toBeHidden();

  for (const width of [360, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 844 });
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(hasOverflow).toBe(false);
  }

  // 3. Reduced motion + keyboard tabs + native Dialog Escape/focus + OriginalPane collapse
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('/demo/freelancer');
  await page.getByRole('button', { name: 'Try an example' }).click();

  await page.getByRole('button', { name: 'Collapse' }).click();
  await expect(page.getByRole('button', { name: 'Expand' })).toBeVisible();
  await page.getByRole('button', { name: 'Expand' }).click();

  const reviewTab = page.getByRole('tab', { name: 'Review' });
  await reviewTab.focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'Brief' })).toHaveAttribute(
    'aria-selected',
    'true'
  );
  await page.keyboard.press('End');
  await expect(page.getByRole('tab', { name: /Questions/i })).toHaveAttribute(
    'aria-selected',
    'true'
  );
  await page.keyboard.press('Home');
  await expect(reviewTab).toHaveAttribute('aria-selected', 'true');

  const packTrigger = page.getByRole('button', { name: 'Send-ready pack' });
  await packTrigger.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('judge live feedback pointer tester marks and stores verbatim pointers', async ({
  page,
}) => {
  await page.goto('/demo/freelancer');
  await page.getByText('More tools — Quality review, feedback check, and tickets').click();

  const liveInput = page.getByLabel(/Test live feedback or prompt/i);
  await liveInput.fill(
    'Need 6 pages with Stripe checkout by 15 March, budget $3,500, and unlimited revisions.'
  );

  await expect(page.getByText(/Rule check:/i)).toBeVisible();
  await expect(page.getByText(/Live detected pointers/i)).toBeVisible();
  await page.getByRole('button', { name: /Mark & store pointers/i }).click();

  await expect(page.getByText(/Stored important pointers/i)).toBeVisible();
  await expect(page.getByText('“$3,500”')).toBeVisible();
  await expect(page.getByText('“unlimited”')).toBeVisible();
});

test('ticket system tracks client complaints/reviews across Client Portal and Freelancer workspace', async ({
  page,
}) => {
  await page.goto('/demo/client');

  await page.getByRole('button', { name: /Complaint & review tickets/i }).click();
  await page.getByText('Demo options — raise a sample ticket').click();
  await page.getByRole('button', { name: 'Timeline complaint' }).click();

  await expect(page.getByText('BRL-101', { exact: true })).toBeVisible();
  await expect(page.getByText('Launch milestone still unconfirmed', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Open Freelancer view' }).click();
  await page.getByText('More tools — Quality review, feedback check, and tickets').click();
  await expect(page.getByText('BRL-101', { exact: true })).toBeVisible();

  await page
    .getByLabel('Resolution note for BRL-101')
    .fill('Confirmed 15 March target in brief.');
  await page.getByRole('button', { name: 'Resolve ticket' }).click();
  await expect(page.getByText('Resolved', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Switch role' }).click();
  await page.getByRole('button', { name: 'Open Client portal' }).click();
  await page.getByRole('button', { name: /Complaint & review tickets/i }).click();
  await expect(page.getByText('Resolved', { exact: true })).toBeVisible();
  await expect(page.getByText('Confirmed 15 March target in brief.')).toBeVisible();
});
