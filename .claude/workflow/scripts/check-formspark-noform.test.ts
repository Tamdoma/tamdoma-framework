import { expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { classifyCallLog, noFormOutcome } from './run-formspark-build-wiring-proof';

test('a no-form prep gate halt cannot replace a completed build', () => {
  const root: string = fs.mkdtempSync(path.join(os.tmpdir(), 'formspark-noform-'));
  const page: string = path.join(root, 'offer-z.html');
  try {
    expect(noFormOutcome('pre-page-gate: DIST_ROOT_MISSING', false, page, classifyCallLog('')).built).toBe(false);
    fs.writeFileSync(page, '<html>Phone conversion</html>');
    expect(noFormOutcome('pre-page-gate: DONE', true, page, classifyCallLog('')).built).toBe(true);
    expect(noFormOutcome('pre-page-gate: DONE', false, page, classifyCallLog('')).built).toBe(false);
  } finally { fs.rmSync(root, { recursive: true }); }
});

test('a no-form build must make zero provider requests including GET', () => {
  expect(noFormOutcome('pre-page-gate: DONE', true, 'unused', classifyCallLog('{"method":"GET","path":"api.formspark.io/me"}')).zeroRequests).toBe(false);
  expect(noFormOutcome('pre-page-gate: DONE', true, 'unused', classifyCallLog('')).zeroRequests).toBe(true);
});
