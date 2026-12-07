import assert from 'node:assert/strict';
import { commit, computeGateDecision, inFixture, write } from './scope-proof-fixture';

inFixture((root: string): void => {
  write(root, '.claude/skills/alpha/scripts/reader.ts', 'import {value} from "../../external/helper"; export {value};');
  write(root, '.claude/skills/external/helper.ts', 'export const value = 1;');
  process.env.AKROGON_BASE = commit(root);
  write(root, '.claude/skills/external/helper.ts', 'export const value = 2;');
  commit(root);
  const decision: ReturnType<typeof computeGateDecision> = computeGateDecision(root);
  console.log(JSON.stringify(decision));
  assert(!decision.wouldSkip.includes('test:lane-alpha'), 'Area-script import failed to retain alpha');
  assert(decision.wouldSkip.includes('test:lane-beta'), 'Independent beta must remain measurable');
});
