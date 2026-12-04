// Turns Playwright's results.json into the small status.json that kornut.be shows.
import { readFileSync, writeFileSync } from 'node:fs';

const report = JSON.parse(readFileSync('results.json', 'utf8'));
const tests = [];
function walk(suite, path) {
  const here = suite.title && !suite.title.endsWith('.ts') ? [...path, suite.title] : path;
  for (const spec of suite.specs ?? []) {
    for (const t of spec.tests) {
      const last = t.results.at(-1) ?? {};
      const status = t.status === 'expected' || t.status === 'flaky' ? 'passed' : t.status === 'skipped' ? 'skipped' : 'failed';
      tests.push({ title: [...here, spec.title].join(' › '), status, durationMs: last.duration ?? 0 });
    }
  }
  for (const child of suite.suites ?? []) walk(child, here);
}
for (const s of report.suites) walk(s, []);

const count = (st) => tests.filter((t) => t.status === st).length;
const status = {
  passed: count('passed'),
  failed: count('failed'),
  skipped: count('skipped'),
  total: tests.length,
  durationMs: Math.round(report.stats.duration),
  finishedAt: new Date(new Date(report.stats.startTime).getTime() + report.stats.duration).toISOString(),
  runUrl: process.env.GITHUB_RUN_ID
    ? `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}`
    : null,
  tests,
};
writeFileSync('status.json', JSON.stringify(status, null, 2));
console.log(`status.json: ${status.passed} passed, ${status.failed} failed, ${status.skipped} skipped`);
