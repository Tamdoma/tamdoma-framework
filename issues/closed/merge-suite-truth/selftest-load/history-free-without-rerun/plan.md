# Plan: history-free-without-rerun

## Read-first

- `.claude/hooks/tests/verify-history-free.test.ts` — file to slim to its gate test.
- `.claude/skills/admin-factory-update/scripts/schema-producer-gate.ts` — the gate (`GATE`); its `skipped`/`reason`/`unbumped_paths` output is criterion 2's surface.
- `.claude/skills/write-satellite-content/test/chrome-label-context.test.ts` — history-reader test at its base-build case.
- `.claude/skills/write-satellite-content/test/writer-contract-context.test.ts` — second history reader.
- `package.json` line 143 `test:satellite-content`, line 198 `framework:verify:rest-b`, line 8 `hooks:selftest` — the wiring the grep proofs inspect. `hooks:selftest` runs `./.claude/hooks/tests`, so this leaf's file runs inside the merge verify.
- `issues/chart/merge-suite-truth/forks/verify-load.md` `## Charting proofs` — P-gate, P-gate-marker and the door's pre-cut read of every deleted body.
- `learnings/LESSONS.md` — relevant line: 2026-10-24 `Test-Change` trailers must be one line each in the final trailer block, one line per touched test path (added included).

## Interfaces

- Gate: `bun <abs path to schema-producer-gate.ts>` run with the scratch repo as cwd; prints one JSON object on stdout; `skipped: true`, `reason` contains `.claude/installed-release`, `unbumped_paths: []`.
- Suite: `test:satellite-content` runs `bun test` over `.claude/skills/write-satellite-content/test/`, `_shared/libraries/ranked-window.test.ts`, `provider-ranking.test.ts`, `network-text/network-text.test.ts`.
- Harness: `createLinkedRepo` in `.claude/hooks/tests/harness/linked-repo` — import dropped from both satellite files once their base-build tests go.

## Decisions

- D1: `verify-history-free.test.ts` keeps exactly one test, the schema-gate test, which builds its scratch inside the test body: `git init -b main`, one site commit, `update-ref refs/remotes/origin/main`, `symbolic-ref refs/remotes/origin/HEAD`, `.claude/` plus the marker (40 zeros). Inline, no helper — one call site.
- D2: Deletions in that file: tests `test:satellite-content exits 0` and `scratch marker writes preserve the installed source marker`; helpers `materializeFramework`, `buildConsumerScratch`, `gitFails`; constants `SUITE_TIMEOUT_MS`, `TEST_TIMEOUT`; imports `cpSync`, `lstatSync`, `readFileSync`, `readdirSync`, `symlinkSync`. Kept: `WORKTREE`, `GATE`, `MARKER_REL`, `git`, `spawn`, `consumerEnv`, `expectSkip`, `SkipReport`; imports `execFileSync`, `spawnSync`, `existsSync`, `mkdirSync`, `mkdtempSync`, `rmSync`, `writeFileSync`, `tmpdir`, `join`, `resolve`. `spawn` drops its `timeout:` option; the test drops its `TEST_TIMEOUT` arg so bun's default applies.
- D3: Header rewritten to state the file proves the schema producer gate skips in a consumer repo holding only a site commit and the installed-release marker, in all three env cases. The respawn-guard rationale goes; it only explained the deleted nested `bun test`.
- D4: `chrome-label-context.test.ts`: delete the test `contexts without chrome-copy writers carry only the display-rule delta over the base build`; drop imports `execFileSync`, `createLinkedRepo`; drop constants `REPO_ROOT`, `CONTEXT_BUILD_REL`, `PROCEDURE_FILE`; drop `noChromeBatchHandoff`, `routedHandoff`, type `BuildArgs`. Kept: `join`, `resolve` (SKILL, INSTRUCTION), `writeFileSync`/`readFileSync`, `buildContext`, `buildSlotRender`. Header item (b) goes; its (a)/(b) collapse to one description of the instruction reaching the two chrome-copy writers plus the satellite-spread-copy note.
- D5: `writer-contract-context.test.ts`: delete the test `routes and a prose-less batch are byte-for-byte the base build` and its now-empty `describe contexts without page-prose writers are untouched`; drop imports `execFileSync`, `createLinkedRepo`; drop constants `REPO_ROOT`, `CONTEXT_BUILD_REL`. Kept: `dilutorBatchHandoff`, `routedHandoff`, `BuildArgs` (used by `build` and the article/route-rule tests), everything else. Header (c) drops `, while the untouched routes and a prose-less batch stay byte-for-byte the base build's output`.
- D6: `package.json` untouched. `chromeRepairBatchHandoff` in writer-contract-context.test.ts is already unreferenced by any test, deleted or kept; it is pre-existing dead code outside this leaf's reason and stays.
- D7: Open-for-the-plan answer (imports' remaining users): after the deletions, `createLinkedRepo` has no remaining user in either file, `execFileSync` none, `BuildArgs` keeps users only in writer-contract-context.test.ts, `writeFileSync`/`readFileSync`/`join`/`resolve` keep users in both.
- D8: No new kept test is written. Criterion 2 is proven by the edited gate test (an existing test proving the criterion, per P-gate/P-gate-marker). Criteria 1 and 4 are grep proofs; criterion 3 is once-only report evidence. Both greps and the scratch run are one-shot commands, not new machinery.

## Checklist

Wave 1 (three units, disjoint owned paths, no shared test resource, no interdependency):

- U1: `.claude/hooks/tests/verify-history-free.test.ts` — D1, D2, D3.
- U2: `.claude/skills/write-satellite-content/test/chrome-label-context.test.ts` — D4.
- U3: `.claude/skills/write-satellite-content/test/writer-contract-context.test.ts` — D5.

Docs affected: none — each file's own header comment is part of its unit; no agent or human doc names these tests.

Commit note: every touched test path is cited on its own single-line `Test-Change:` trailer (LESSONS 2026-10-24).

## Verification

### Criterion 1 — a merge verify runs `test:satellite-content` once

- Observation: grep shows no spawn of `test:satellite-content` under `.claude/`, and `package.json` names it only in `framework:verify:rest-b` and its own script line. Boundary: source text. Product failure caught: a kept nested rerun in the leaf's file or a second lane.
- Proof command: `grep -rn "test:satellite-content" .claude --include='*.ts'` lists no spawn, and `grep -n "test:satellite-content" package.json` shows only lines 143 and 198. Size: seconds. Rerun trigger: any edit to the three owned files or package.json.

### Criterion 2 — the gate skips in a minimal consumer repo, three env cases

- Observation: `expectSkip` sees `skipped: true`, reason naming `.claude/installed-release`, `unbumped_paths: []` with `origin/HEAD`, without it, and with blank `AKROGON_BASE`. Boundary: the real gate process against a real `git init` repo. Failure caught: the gate regressing to requiring framework history or a valid base in a marker consumer.
- Proof command: `bun test ./.claude/hooks/tests/verify-history-free.test.ts` (existing runner, test content edited by U1). Size: seconds.
- Condition checks on D1/D2 (conditions the done-criterion states: marker present before first gate run; `origin/HEAD` deleted before case 2 and re-added before case 4; blank `AKROGON_BASE` reaches the child env; `expectSkip` fails when the marker is absent):
  - Marker present before first spawn: the test writes the marker before any `spawn([GATE])`; `spawnSync` is synchronous so ordering is sequential code. Cannot break.
  - `origin/HEAD` deleted before case 2: synchronous `git` call between spawns. Cannot break.
  - Blank `AKROGON_BASE` reaches the child: the env object is the `spawn` argument; a leak would show as a non-skip (gate resolves the base and emits no `skipped`), so the test itself is the case.
  - `expectSkip` fails without the marker (non-vacuity): shown red at planning — `akrogon run-check --name gate-no-marker-red` ran the gate in this scratch shape with the marker removed and stdout carried no `skipped` key (`check gate-no-marker-red: 0`, log under `implementation/`; exit 0 but `expectSkip` asserts on the JSON, so the test goes red). Confirms P-gate-marker on this tree. Discarded state: scratch was a throwaway tmpdir, no tree edit.
  - Green-shape confirmation at planning: `gate-skip-head`, `gate-skip-no-head`, `gate-skip-blank-base` all printed `skipped: true` with the marker reason (three kept `run-check` logs).
- No kept red test: criterion 2's proof is the edited existing test, green after U1.

### Criterion 3 — the satellite suite reads no git history a consumer lacks

- Observation: a grep over the suite's paths for history reads lists only scratch `git init` roots, and one `bun run test:satellite-content` in a scratch consumer (site commit as `origin/main`, framework tree as a snapshot commit, marker present) exits 0. Once-only report evidence, not kept — recorded in `implementation/report.md` at implement.
- Proof command (report): `grep -rn "'show'\|merge-base\|AKROGON_BASE\|origin/"` over `.claude/skills/write-satellite-content/test/`, `ranked-window.test.ts`, `provider-ranking.test.ts`, `network-text.test.ts`, and the scratch-consumer run. Pre-check at planning: the only history reads today are the two deleted tests (chrome-label :144-145, writer-contract :282-283) — after U2/U3 the grep is clean. Size: minutes (one suite run, 28-55 s recorded). Rerun trigger: any new test file landing in the suite's paths.

### Criterion 4 — structural cost removed

- Observation: one checkout copy (`materializeFramework`/`cpSync` gone) and one nested suite run gone per merge verify. Boundary: source text. Proof: criterion 1's grep plus `grep -n 'materializeFramework\|cpSync\|git archive' .claude/hooks/tests/verify-history-free.test.ts` listing nothing. Size: seconds.

## Implementation notes

- Brief vs design: no conflicts. The design's "Open for the plan" is answered in D7.
