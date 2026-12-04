# kornut.be tests itself

This is the [Playwright](https://playwright.dev) test suite behind [kornut.be](https://kornut.be), the site of Kornut, freelance test automation.

Every morning a GitHub Actions run opens the live site in a real browser and checks that it works the way visitors expect:

- **Homepage**: it loads, has no JavaScript errors, and every menu link leads somewhere real.
- **Interactive parts**: the logo flips, the release health check ends in a pre-filled email, and the bug hunt can be won with the keyboard alone.
- **Contact**: email, LinkedIn and the CV download work, and the CV is a real PDF.
- **Quality**: the company details Belgian law requires are in the footer, no serious accessibility problems (axe, WCAG 2.2 AA), a skip link for keyboard users, a phone layout without sideways scrolling, dark mode, no third-party fonts or trackers, and a page under 1 MB.
- **Hosting**: HTTP and www redirect to `https://kornut.be`, HSTS is on, the certificate has at least 14 days left, and unknown pages return a real 404.
- **Email**: the MX, SPF and DMARC records are still in place.

The result of the latest run is published as [`status.json`](../../blob/status/status.json) on the `status` branch, and kornut.be shows it on request.

## Run it yourself

```bash
npm ci
npx playwright install chromium
npx playwright test                 # against https://kornut.be
BASE_URL=http://localhost:8080 npx playwright test   # against a local copy
```

`npx playwright show-report` opens the HTML report afterwards.

---

Need a suite like this for your own product? → [kornut.be](https://kornut.be) · info@kornut.be
