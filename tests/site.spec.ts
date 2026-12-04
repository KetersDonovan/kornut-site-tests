import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// Reveal animations wait for scrolling; tests should not.
async function openHome(page: Page) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
}

test.describe('homepage', () => {
  test('loads and tells visitors what I do', async ({ page }) => {
    await openHome(page);
    await expect(page).toHaveTitle(/Test Automation/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Releases that hold');
  });

  test('has no JavaScript errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await openHome(page);
    await page.waitForLoadState('networkidle');
    expect(errors).toEqual([]);
  });

  test('every menu and in-page link leads to a section that exists', async ({ page }) => {
    await openHome(page);
    const missing = await page.$$eval('a[href^="#"]', (links) =>
      links.map((a) => a.getAttribute('href')!).filter((h) => h.length > 1 && !document.querySelector(h)));
    expect(missing).toEqual([]);
  });

  test('the logo flips to show the other side', async ({ page }) => {
    await openHome(page);
    const logo = page.getByRole('button', { name: 'Flip the Kornut logo' });
    await logo.click();
    await expect(logo).toHaveClass(/flipped/);
  });

  test('"Let’s work together" takes visitors to the ways to work together', async ({ page }) => {
    await openHome(page);
    await page.getByRole('link', { name: 'Let’s work together' }).click();
    await expect(page).toHaveURL(/#work$/);
    await expect(page.getByRole('heading', { name: 'Work together, your way' })).toBeInViewport();
  });
});

test.describe('interactive parts', () => {
  test('the release health check ends in a report and a pre-filled email', async ({ page }) => {
    await openHome(page);
    const check = page.locator('#check');
    for (const answer of ['Yes', 'No', 'Not sure', 'Yes', 'No']) {
      await check.getByRole('button', { name: answer, exact: true }).click();
    }
    await expect(check.getByText('2 of 5 checks passed')).toBeVisible();
    const mail = check.getByRole('link', { name: 'Send my report' });
    await expect(mail).toHaveAttribute('href', /^mailto:info@kornut\.be\?subject=Release%20health%20check%3A%202%2F5%20passed/);
  });

  test('the bug hunt can be won with the keyboard alone', async ({ page }) => {
    await openHome(page);
    await page.getByRole('button', { name: 'Start test run' }).click();
    for (let i = 0; i < 8; i++) await page.keyboard.press('Enter');
    await expect(page.locator('#result')).toHaveText(/All 8 tests passed in \d+\.\d s/);
  });
});

test.describe('contact', () => {
  test('email, LinkedIn and CV links are correct', async ({ page }) => {
    await openHome(page);
    const contact = page.locator('#contact');
    await expect(contact.getByRole('link', { name: 'info@kornut.be' })).toHaveAttribute('href', /^mailto:info@kornut\.be/);
    await expect(contact.getByRole('link', { name: 'LinkedIn' })).toHaveAttribute('href', 'https://www.linkedin.com/in/donovan-keters-28a69437/');
    await expect(contact.getByRole('link', { name: 'Download CV (PDF)' })).toHaveAttribute('href', '/cv/Donovan-Keters-CV.pdf');
  });

  test('the CV downloads as a real PDF', async ({ request }) => {
    const res = await request.get('/cv/Donovan-Keters-CV.pdf');
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toContain('application/pdf');
    expect((await res.body()).subarray(0, 5).toString()).toBe('%PDF-');
  });
});

test.describe('quality', () => {
  test('has no serious accessibility problems (axe, WCAG 2.2 AA)', async ({ page }) => {
    await openHome(page);
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    const serious = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(serious.map((v) => `${v.id}: ${v.help} (${v.nodes.length}x)`)).toEqual([]);
  });

  test('a keyboard user can skip straight to the content', async ({ page }) => {
    await openHome(page);
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Skip to content' });
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
  });

  test('fits a phone screen without sideways scrolling', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await openHome(page);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test('supports dark mode', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
    await page.goto('/');
    const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    const [r, g, b] = bg.match(/\d+/g)!.map(Number);
    expect(r + g + b).toBeLessThan(150);
  });

  test('loads no fonts or trackers from third parties', async ({ page }) => {
    const external: string[] = [];
    page.on('request', (r) => {
      const host = new URL(r.url()).hostname;
      if (!['kornut.be', 'localhost', '127.0.0.1'].includes(host) && !r.url().startsWith('data:')) external.push(host);
    });
    await openHome(page);
    await page.waitForLoadState('networkidle');
    expect([...new Set(external)]).toEqual([]);
  });

  test('the whole page stays under 1 MB', async ({ page }) => {
    let bytes = 0;
    page.on('response', async (r) => { try { bytes += (await r.body()).length; } catch { /* redirects have no body */ } });
    await openHome(page);
    await page.waitForLoadState('networkidle');
    expect(bytes).toBeLessThan(1_000_000);
  });

  test('footer shows the current year', async ({ page }) => {
    await openHome(page);
    await expect(page.locator('#year')).toHaveText(String(new Date().getFullYear()));
  });

  test('footer shows the company details Belgian law requires', async ({ page }) => {
    await openHome(page);
    const footer = page.locator('footer');
    await expect(footer).toContainText('Kornut CommV');
    await expect(footer).toContainText('VAT BE 1001.489.861');
    await expect(footer).toContainText('RPR Gent');
    await expect(footer.locator('address')).toContainText('8400 Oostende');
  });

  test('link previews and search data are set', async ({ page }) => {
    await openHome(page);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', /Kornut/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://kornut.be/');
    const data = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent() ?? '{}');
    expect(data['@type']).toBe('ProfessionalService');
    expect(data.vatID).toBe('BE1001489861');
  });
});
