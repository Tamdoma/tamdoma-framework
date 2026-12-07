import * as fs from 'node:fs';
import assert from 'node:assert/strict';
import { git, scanClosures } from './scope-proof-fixture';

const files: Set<string> = new Set(git(process.cwd(), ['ls-files', '-z']).split('\0'));
const lane: string = 'test:lane-emdash';
const result: ReturnType<typeof scanClosures> = scanClosures({
  laneSeeds: new Map([[lane, [
    '.claude/skills/dev-build-emdash/test/gates/sitemap-emdash.test.ts',
    '.claude/skills/dev-build-emdash/test/gates/conversion-dist-root.test.ts',
  ]]]),
  exists: (file: string): boolean => files.has(file),
  contentOf: (file: string): string => fs.readFileSync(file, 'utf8'),
});
for (const target of [
  '.claude/skills/dev-build-astro/scripts/verify-sitemap.js',
  '.claude/skills/dev-build-astro/scripts/verify-404.js',
]) {
  const reached: boolean = result.laneSets.get(lane)!.has(target);
  console.log(JSON.stringify({ target, exists: files.has(target), reached, notes: result.notes }));
  assert(reached, `Real EmDash spawn target missing from closure: ${target}`);
}
