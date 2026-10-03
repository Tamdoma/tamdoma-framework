import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

test('merge verification reaches retained content and audit suites', (): void => {
  const packagePath: string = resolve(import.meta.dir, '../../../../..', 'package.json');
  const scripts: Record<string, string> = (JSON.parse(readFileSync(packagePath, 'utf8')) as {
    scripts: Record<string, string>;
  }).scripts;
  const pending: string[] = ['framework:verify'];
  const reached: Set<string> = new Set<string>();
  while (pending.length > 0) {
    const name: string = pending.pop() as string;
    if (reached.has(name)) continue;
    reached.add(name);
    for (const command of scripts[name].matchAll(/\bbun run\s+([^&|;\n]+)/g)) {
      const aliases: string[] = command[1].trim().split(/\s+/).filter((token: string): boolean => Object.hasOwn(scripts, token));
      pending.push(...aliases);
    }
  }
  for (const name of [
    'test:offer-tracking',
    'test:backlink-kit-smoke',
    'test:variant-review',
    'test:cast-draft-changelog',
    'test:proper-noun-consistency',
    'test:journey-diffusion',
  ]) {
    expect(reached.has(name)).toBe(true);
  }
});
