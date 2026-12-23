import { expect, test } from '@playwright/test';

test.describe('React Bits micro-interactions in Briefli', () => {
  test('GhostComplete suggests local starters, supports word accept, full Tab accept, dismiss, undo, and preserves Shift+Tab', async ({
    page,
  }) => {
    await page.goto('/demo/freelancer');
    await page.getByRole('button', { name: 'Try an example' }).click();
    await page.getByRole('button', { name: 'Publish to Client Portal' }).click();

    await page.goto('/demo/client');
    const textarea = page.getByLabel('Your clarification response');

    // Type prefix to trigger local template suggestion
    await textarea.click();
    await textarea.fill('I can con');
    const ghost = page.locator('.ghost-complete__ghost');
    await expect(ghost).toContainText('firm that');

    // Accept next word with ArrowRight
    await page.keyboard.press('ArrowRight');
    await expect(textarea).toHaveValue('I can confirm');

    // Dismiss suggestion with Escape
    await page.keyboard.press('Escape');
    await expect(ghost).toBeEmpty();

    // Edit slightly and accept full suggestion with Tab
    await textarea.fill('The proposed dead');
    await expect(ghost).toContainText('line works for me');
    await page.keyboard.press('Tab');
    const acceptedVal = await textarea.inputValue();
    expect(acceptedVal).toContain('The proposed deadline works for me');

    // Undo completion restores prior prefix
    await page.getByRole('button', { name: 'Undo completion' }).click();
    await expect(textarea).toHaveValue('The proposed dead');

    // Toggle hints off suppresses ghost text
    await page.getByRole('button', { name: 'Toggle local reply hints' }).click();
    await expect(ghost).toBeEmpty();

    // Shift+Tab moves focus normally out of textarea
    await textarea.focus();
    await page.keyboard.press('Shift+Tab');
    const activeId = await page.evaluate(() => document.activeElement?.getAttribute('aria-label'));
    expect(activeId).toBe('Toggle local reply hints');
  });

  test('FoldSend prevents duplicate submission, handles storage failure & retry, and succeeds honestly', async ({
    page,
  }) => {
    await page.goto('/demo/freelancer');
    await page.getByRole('button', { name: 'Try an example' }).click();
    await page.getByRole('button', { name: 'Publish to Client Portal' }).click();

    await page.goto('/demo/client');
    const textarea = page.getByLabel('Your clarification response');
    const foldBtn = page.locator('.client-reply-form .fold-send');

    // Disabled when empty
    await expect(foldBtn).toBeDisabled();

    // Force localStorage.setItem failure on demo project key to test failure & retry
    await page.evaluate(() => {
      const orig = Storage.prototype.setItem;
      (window as unknown as { __origSetItem?: typeof orig }).__origSetItem = orig;
      Storage.prototype.setItem = function (key: string, val: string) {
        if (key === 'briefli_demo_project_v1') {
          throw new DOMException('QuotaExceededError', 'QuotaExceededError');
        }
        return orig.call(this, key, val);
      };
    });

    await textarea.fill('We need 5 pages and launch by 15 March.');
    await foldBtn.click();

    // Draft preserved and Retry state displayed
    await expect(foldBtn).toHaveAttribute('data-state', 'error');
    await expect(foldBtn).toContainText('Retry save');
    await expect(textarea).toHaveValue('We need 5 pages and launch by 15 March.');

    // Restore storage and retry -> succeeds without duplicating
    await page.evaluate(() => {
      const orig = (window as unknown as { __origSetItem?: typeof Storage.prototype.setItem })
        .__origSetItem;
      if (orig) Storage.prototype.setItem = orig;
    });

    await foldBtn.click();
    // Rapid second click during fold/flight/done must be ignored by lock
    await foldBtn.evaluate((el) => (el as HTMLButtonElement).click());

    // Surface and button stay concentric/aligned during animation and done states
    const alignmentDelta = await page.evaluate(() => {
      const btn = document.querySelector('.client-reply-form .fold-send');
      const surf = document.querySelector('.client-reply-form .fold-send__surface');
      if (!btn || !surf) return 999;
      const b = btn.getBoundingClientRect();
      const s = surf.getBoundingClientRect();
      return Math.max(
        Math.abs(b.left - s.left),
        Math.abs(b.right - s.right),
        Math.abs(b.top - s.top),
        Math.abs(b.bottom - s.bottom)
      );
    });
    expect(alignmentDelta).toBeLessThanOrEqual(2);

    await expect(foldBtn).toHaveAttribute('data-state', 'done');
    await expect(foldBtn).toContainText('Response saved');
    await expect(textarea).toHaveValue('');
    await expect(
      page.getByText('Response received and queued as pending freelancer review.')
    ).toBeVisible();

    // Verify only 1 reply record was saved in Freelancer view
    await page.getByRole('button', { name: 'Open Freelancer view' }).click();
    await expect(page.getByText('1 pending review')).toBeVisible();
  });

  test('RewriteDiff compares old vs proposed wording with skip, undo, apply, and preserves Version history', async ({
    page,
  }) => {
    await page.goto('/demo/freelancer');
    await page.getByRole('button', { name: 'Try an example' }).click();
    await page.getByRole('button', { name: 'Paste client reply' }).click();
    await page
      .getByLabel('Client reply text')
      .fill('We need 5 pages with a contact form. Launch deadline is 15 March.');
    await page.getByRole('button', { name: 'Find resolutions' }).click();

    const firstProposal = page.locator('.reply-proposals .item-card').first();
    await expect(firstProposal.locator('.rewrite-diff')).toBeVisible();
    await expect(firstProposal.locator('.rewrite-diff__removed').first()).toBeVisible();
    await expect(firstProposal.locator('.rewrite-diff__inserted').first()).toBeVisible();

    // Skip edit disables Accept until undone
    await firstProposal.getByRole('button', { name: 'Skip edit' }).click();
    await expect(firstProposal.getByText('Diff reviewed')).toBeVisible();
    await expect(firstProposal.getByRole('button', { name: 'Accept', exact: true })).toBeDisabled();

    // Undo diff restores edit and re-enables Accept
    await firstProposal.getByRole('button', { name: 'Undo diff' }).click();
    await expect(firstProposal.getByRole('button', { name: 'Accept', exact: true })).toBeEnabled();

    // Apply edit and commit via Accept
    await firstProposal.getByRole('button', { name: 'Apply edit' }).click();
    await firstProposal.getByRole('button', { name: 'Accept', exact: true }).click();
    await expect(page.getByText(/Version history \(1\)/i)).toBeVisible();
  });

  test('All three interactions render cleanly without horizontal overflow in light/dark at 375px and 1440px', async ({
    page,
  }) => {
    for (const theme of ['light', 'dark'] as const) {
      await page.addInitScript((t) => {
        window.localStorage.setItem('briefli_theme_v1', t);
      }, theme);

      for (const vp of [
        { width: 375, height: 812 },
        { width: 1440, height: 900 },
      ]) {
        await page.setViewportSize(vp);
        await page.goto('/demo/client');
        await page.getByLabel('Your clarification response').fill('I can con');
        const clientOverflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth
        );
        expect(clientOverflow).toBe(false);

        await page.goto('/demo/freelancer');
        await page.getByRole('button', { name: 'Try an example' }).click();
        await page.getByRole('button', { name: 'Paste client reply' }).click();
        await page
          .getByLabel('Client reply text')
          .fill('We need 5 pages with a contact form.');
        await page.getByRole('button', { name: 'Find resolutions' }).click();
        const freelancerOverflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth
        );
        expect(freelancerOverflow).toBe(false);
      }
    }
  });
});
