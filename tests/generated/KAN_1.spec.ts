import { test, expect } from '@playwright/test';

test('KAN-1: Navigate to Master QA Course via QA Courses dropdown', async ({ page }) => {
  await test.step('Navigate to codemify.com', async () => {
    await page.goto('/');
    await expect(page).toHaveURL(/codemify\.com/);
  });

  await test.step('Locate the QA Courses link in the navigation bar', async () => {
    await expect(page.getByRole('link', { name: 'QA Courses' }).first()).toBeVisible();
  });

  await test.step('Hover to open dropdown and verify all menu items are visible', async () => {
    await page.getByRole('link', { name: 'QA Courses' }).first().hover();
    await expect(page.getByRole('menuitem', { name: 'Schedule' }).first()).toBeVisible({ timeout: 5000 });
    await expect(page.getByRole('menuitem', { name: 'Manual QA Course' }).first()).toBeVisible();
    await expect(page.getByRole('menuitem', { name: 'Automation QA Course' }).first()).toBeVisible();
    await expect(page.getByRole('menuitem', { name: 'Master QA (Both)' }).first()).toBeVisible();
  });

  await test.step('Click Master QA (Both) from the dropdown', async () => {
    await page.getByRole('menuitem', { name: 'Master QA (Both)' }).first().click();
  });

  await test.step('URL changes to the Master QA course page', async () => {
    await expect(page).toHaveURL('https://codemify.com/complete-qa-course');
  });

  await test.step('Page loads without errors', async () => {
    await expect(page.locator('body')).toBeVisible();
    await expect(page.getByRole('heading').first()).toBeVisible();
  });
});
