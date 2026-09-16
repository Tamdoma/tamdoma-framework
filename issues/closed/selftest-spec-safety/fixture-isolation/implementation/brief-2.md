# Brief 2 (repair round 1): fixture-isolation — make negative-test decoy planting fail-safe

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/fixture-isolation`

## 1. Goal

Repair review-B finding F1 on the test `destructive sites leave live-root decoys byte-identical` (`.claude/hooks/tests/validate-handoff-schema.test.ts`, ~:4785). The decoy writes are unconditional `fs.writeFileSync` calls outside the `try`: a real consumer file already at `park-blueprint-omitted-none-armed_gate.json` would be overwritten and then deleted by `finally` — the live-state destruction class this leaf exists to remove.

## 2. Acceptance criteria

1. Each of the three decoy `writeFileSync` calls uses `{ flag: 'wx' }` (fails `EEXIST` on a pre-existing file instead of overwriting).
2. All decoy planting (the two `mkdirSync` calls and the three `writeFileSync` calls) sits inside the `try` whose `finally` does cleanup. The `createdDirs` recording loop stays before the `try` (it only inspects).
3. `finally` removes only files recorded in a `plantedFiles: string[]` list — push each path immediately after its successful `writeFileSync`. A file that was never planted (including a real file that tripped `wx`) is never removed. Keep `fs.rmSync(f, { force: true })` per planted file.
4. The `createdDirs` `rmdirSync` cleanup is unchanged (deepest-first, catch only `ENOENT`/`ENOTEMPTY`).
5. The test still passes green at head and still fails red when the :3180 fix is reverted (red evidence: `path.join(repoRoot(), candidatePath)` → decoy overwritten or deleted → byte-identity assertion or `wx` fails).
6. No other test, assertion, or helper changes. F2 (the `handoffWebsiteDir` name) is a Nit — do not rename.

## 3. Read-first list

- `.claude/hooks/tests/validate-handoff-schema.test.ts` — the negative test at ~:4785-4835; `runParkDispatchCell` at :3158; `cleanupParkedHandoffArtifacts` at :3201.
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/selftest-spec-safety/fixture-isolation/review-B.md` — the finding being repaired.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

One file: `.claude/hooks/tests/validate-handoff-schema.test.ts`, inside the negative test only.

Target shape (adapt to the existing code, do not restructure beyond this):

```ts
const createdDirs: string[] = [];
for (const dir of [...]) { if (!fs.existsSync(dir)) { createdDirs.push(dir); } }
const plantedFiles: string[] = [];
try {
  fs.mkdirSync(liveHandoffsDir, { recursive: true });
  fs.mkdirSync(liveWebsiteDir, { recursive: true });
  fs.writeFileSync(decoyParkPath, decoyParkContent, { encoding: 'utf8', flag: 'wx' });
  plantedFiles.push(decoyParkPath);
  fs.writeFileSync(decoySiblingPath, decoySiblingContent, { encoding: 'utf8', flag: 'wx' });
  plantedFiles.push(decoySiblingPath);
  fs.writeFileSync(decoyWebsitePath, decoyWebsiteContent, { encoding: 'utf8', flag: 'wx' });
  plantedFiles.push(decoyWebsitePath);
  runParkDispatchCell(...);
  withExistingProjectDir(() => {});
  try { expect(true).toBe(false); } catch { /* deliberate */ }
  cleanupParkedHandoffArtifacts();
  // byte-identity asserts unchanged
} finally {
  for (const f of plantedFiles) { fs.rmSync(f, { force: true }); }
  for (const dir of [...createdDirs].reverse()) { /* unchanged rmdirSync loop */ }
}
```

## 5. Do-not, reasons and exceptions

- Do not change the byte-identity assertions, the deliberate `expect(true).toBe(false)`, or the order of cell → helper → failure → cleanup — they are the criterion-2 contract. No exception.
- Do not rename `handoffWebsiteDir` (F2 is a Nit, out of repair scope). No exception.
- Do not touch any other test or file. No exception.
- If `flag: 'wx'` behaves unexpectedly under Bun, return a mismatch with the observed output rather than substituting another mechanism.
- Restated: the repair is confined to decoy planting/removal inside the one test; the only exception path is a mismatch return to B with evidence.

## 6. Ordered steps

1. Apply the section-4 shape to the negative test (criteria 1-4).
2. Green: `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts` — 281 pass expected.
3. Red: temporarily revert :3180 to `path.join(repoRoot(), candidatePath)`, rerun the file, confirm the negative test fails; restore the fix, rerun, confirm green. Paste both outputs.
4. `git status --porcelain` — confirm no `.spec/` or `website/` residue.

Advisory size: 1 file, under 10 turns.

## 7. Commands

Changed-test command (required): `AKROGON_BASE=d6e72a03015913ca91dd87ffcc5e7f7af1b064ac bun run hooks:parity && bun run contracts:verify`

Targeted check: `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts`

## 8. Done-when, evidence and report

Criteria 1-6 met; red/green outputs pasted; worktree clean of `.spec/`/`website/` residue.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
