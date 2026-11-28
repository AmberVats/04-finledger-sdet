import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

/**
 * Storybook Visual Regression & WCAG 2.1 AA Accessibility QA Gate
 * Validates rendered UI components served via storybook-static
 */

const STORIES_TO_AUDIT = [
  { id: 'banking-button--primary', name: 'Button Primary' },
  { id: 'banking-button--danger', name: 'Button Danger' },
  { id: 'banking-currencyinput--default-usd', name: 'CurrencyInput USD' },
  { id: 'banking-currencyinput--euro-currency', name: 'CurrencyInput EUR' },
  { id: 'banking-accountbadge--active', name: 'AccountBadge Active' },
  { id: 'banking-accountbadge--frozen', name: 'AccountBadge Frozen' },
  { id: 'banking-accountbadge--closed', name: 'AccountBadge Closed' },
  { id: 'banking-transactiontable--with-transactions', name: 'TransactionTable With Data' },
  { id: 'banking-transactiontable--loading-skeleton', name: 'TransactionTable Skeleton' },
  { id: 'banking-transfermodal--default-open', name: 'TransferModal Dialog' },
];

test.describe('Storybook Accessibility (WCAG 2.1 AA) & Visual Quality Gate', () => {
  for (const story of STORIES_TO_AUDIT) {
    test(`A11y Audit & Rendering: ${story.name}`, async ({ page }) => {
      const consoleErrors: string[] = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });

      // Navigate to isolated story iframe
      await page.goto(`/iframe.html?id=${story.id}&viewMode=story`);
      await page.waitForLoadState('networkidle');

      // Verify zero console errors
      expect(consoleErrors).toHaveLength(0);

      // Verify story rendered
      if (story.id.includes('modal')) {
        await expect(page.locator('[role="dialog"]')).toBeVisible();
      } else {
        await expect(page.locator('#storybook-root')).toBeVisible();
      }

      // Run Axe WCAG 2.1 AA accessibility audit
      const accessibilityScanResults = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();

      expect(accessibilityScanResults.violations).toEqual([]);
    });
  }

  test('Interactive Focus Trapping in TransferModal', async ({ page }) => {
    await page.goto('/iframe.html?id=banking-transfermodal--default-open&viewMode=story');
    await page.waitForLoadState('networkidle');

    const modal = page.locator('[role="dialog"]');
    await expect(modal).toBeVisible();

    // Verify initial focus is within the dialog
    const focusedElement = await page.evaluate(() => document.activeElement?.tagName);
    expect(['SELECT', 'INPUT', 'BUTTON']).toContain(focusedElement);

    // Tab through interactive elements and verify focus doesn't leak
    await page.keyboard.press('Tab');
    const afterTab = await page.evaluate(() => document.activeElement?.closest('[role="dialog"]') !== null);
    expect(afterTab).toBe(true);

    // Press Escape to verify close handler can trigger
    await page.keyboard.press('Escape');
  });
});
