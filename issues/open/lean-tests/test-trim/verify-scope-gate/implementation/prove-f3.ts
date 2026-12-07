import assert from 'node:assert/strict';
import { commit, computeGateDecision, inFixture, write } from './scope-proof-fixture';

inFixture((root: string): void => {
  write(root, '.claude/skills/beta/test/b.test.ts', 'import {test} from "bun:test"; test("dynamic",async()=>{const name="node:fs";await import(name)});');
  write(root, '.claude/skills/external/data.json', '1');
  process.env.AKROGON_BASE = commit(root);
  write(root, '.claude/skills/external/data.json', '2');
  commit(root);
  const decision: ReturnType<typeof computeGateDecision> = computeGateDecision(root);
  console.log(JSON.stringify(decision));
  assert.equal(decision.runAllReason, 'unresolved');
  assert.deepEqual(decision.wouldSkip, []);
});
