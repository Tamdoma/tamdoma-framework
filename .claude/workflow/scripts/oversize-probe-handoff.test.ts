import { expect, test } from 'bun:test';
import { oversizeProbeHandoff } from './run-context-acceptance';
import { paginate, pageBody, PAGE_SIZE } from '../../skills/_shared/scripts/context-pages';

test('oversize handoff exposes its real-run answer only on a later page', () => {
  const token: string = 'HANDOFF-TAIL-38af4c478';
  const text: string = JSON.stringify(oversizeProbeHandoff(token), null, 2) + '\n';
  expect(text.split(token).length - 1).toBe(1);
  const pages: ReturnType<typeof paginate> = paginate(text);
  if (pages.status === 'fail') throw new Error(pages.reason);
  expect(pageBody(pages.pages[0]).includes(token)).toBe(false);
  expect(pages.pages.slice(1).some((page: string) => pageBody(page).includes(token))).toBe(true);
  expect(text.length).toBeGreaterThan(PAGE_SIZE);
});
