import { test, expect } from '@playwright/test';
import tls from 'node:tls';
import { promises as dns } from 'node:dns';
import { BASE_URL } from '../playwright.config';

// These check the real hosting, DNS and mail setup, so they only make sense against the live site.
test.skip(!BASE_URL.startsWith('https://kornut.be'), 'only runs against the live site');

test.describe('hosting', () => {
  test('http:// redirects to https://', async ({ request }) => {
    const res = await request.get('http://kornut.be/', { maxRedirects: 0 });
    expect(res.status()).toBe(301);
    expect(res.headers()['location']).toBe('https://kornut.be/');
  });

  test('www.kornut.be redirects to kornut.be', async ({ request }) => {
    const res = await request.get('https://www.kornut.be/', { maxRedirects: 0 });
    expect(res.status()).toBe(301);
    expect(res.headers()['location']).toBe('https://kornut.be/');
  });

  test('browsers are told to always use HTTPS (HSTS)', async ({ request }) => {
    const res = await request.get('/');
    expect(res.headers()['strict-transport-security']).toMatch(/max-age=\d{7,}/);
  });

  test('the HTTPS certificate is valid for at least 14 more days', async () => {
    const validTo = await new Promise<Date>((resolve, reject) => {
      const socket = tls.connect({ host: 'kornut.be', port: 443, servername: 'kornut.be' }, () => {
        resolve(new Date(socket.getPeerCertificate().valid_to));
        socket.end();
      });
      socket.on('error', reject);
    });
    const daysLeft = (validTo.getTime() - Date.now()) / 86_400_000;
    expect(daysLeft).toBeGreaterThan(14);
  });

  test('unknown pages get the 404 page with a real 404 status', async ({ page }) => {
    const res = await page.goto('/this-page-does-not-exist');
    expect(res?.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('This page didn’t pass the test.');
  });
});

test.describe('email', () => {
  test('mail for kornut.be still goes to the mail provider (MX)', async () => {
    const mx = await dns.resolveMx('kornut.be');
    expect(mx.map((r) => r.exchange)).toContain('mx.mailprotect.be');
  });

  test('SPF and DMARC records protect the domain against spoofing', async () => {
    const txt = (await dns.resolveTxt('kornut.be')).map((r) => r.join(''));
    expect(txt.some((t) => t.startsWith('v=spf1'))).toBe(true);
    const dmarc = (await dns.resolveTxt('_dmarc.kornut.be')).map((r) => r.join(''));
    expect(dmarc.some((t) => t.startsWith('v=DMARC1'))).toBe(true);
  });
});
