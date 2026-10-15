# U4: runner-reporting rewrite + deletions + run.js + package.json (runner-tests, D6, D7)

Worktree: `/home/ivan/.akrogon/worktrees/framework/runner-tests-u4` (detached at leaf HEAD 01873484a). Install deps first: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`. Also read `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 1. Goal

Remove test-of-test-runner reruns and self-test spawns from the owned surfaces, keep one case per reporting rule in `dev-build-astro/test/runner-reporting/`, and drop `mpa-navigation`'s `astro check` step. Plan decisions D1, D6, D7.

## 2. Acceptance criteria

1. `.claude/skills/dev-build-astro/test/runner-reporting/runner-reporting.test.js` is rewritten to keep exactly: (a) one D4 case — copy `.claude/skills/dev-build-astro/test/route-source-fixtures` to a `mkdtemp` scratch, swap `pass-canonical-route-prop` and `fail-replace-sibling-slug`, spawn `node scripts/verify-route-source-fixtures.js` with `ROUTE_SOURCE_FIXTURE_ROOT=<scratch>` from `import.meta.dir/../..` (`scriptsDir = join(import.meta.dir, '..', '..', 'scripts')`), assert exit != 0 and `[FAIL]`/`expected exit` lines name both case dirs (the file's existing `swapDirs`, `copyRoot`, `expectBothReported`, `run` helpers already do this — keep them); (b) one D5 case — a scratch `package.json` under `mkdtemp` with scripts `{alpha: 'exit 3', beta: 'exit 7', chain: 'bun run --sequential --no-exit-on-error alpha beta'}`; spawn `bun run chain` in it and assert exit != 0 and each leg's failure is named (`alpha |` … `Exited with code 3`, `beta |` … `Exited with code 7`); assert also that the repo `package.json` `test:redirect-continuity` script equals `'bun run --sequential --no-exit-on-error test:redirect-continuity:tsc test:redirect-continuity:fixtures'` (composition check stays, its clean lane run does NOT — drop the `runBunScript('test:redirect-continuity')` call). All other D4/D5 cases are deleted.
2. `.claude/skills/dev-build-astro/test/runner-reporting/pitch-motion-mount.test.js` and `diagnostic-retention.test.ts` are deleted.
3. `.claude/skills/dev-build-astro/test/mpa-navigation/run.js`: delete the `astro check` block (the `bunx astro check` spawn and its failure handling, ~lines 164-169) and the `nonindexable-archetypes` and `mockup-prefix` gate entries from the `gates` array (~lines 213, 219 — both carry `'--self-test'`). Everything else, including the `.astro` dir removal comment, the playwright step and the three negative phases, stays.
4. Deleted test files: `.claude/skills/arch-create-analytics-config/test/selftest-aggregation.test.ts`, `.claude/skills/test-audit-design-impeccable/test/variant-review-shared-browser.test.ts`, `.claude/skills/write-satellite-content/test/runner-aggregation.test.ts`, `.claude/skills/test-verify/test/runner-aggregation.test.ts`, `.claude/skills/test-audit-satellite-network/test/fixture-reporting.test.ts`.
5. `package.json`: remove `test:analytics-selftest-aggregation` (line ~75) and `test:content-prep-live-plan` (line ~197) entries, and remove ` test:analytics-selftest-aggregation` from the `framework:verify:rest-b` string (~line 172). `test:sb-runner-reporting` stays (it now runs the rewritten file). No other package.json edits.
6. Guard green: `bun test ./.claude/skills/write-satellite-content/test/no-test-respawn.test.ts` passes in your worktree.

## 3. Read-first

- `.claude/skills/dev-build-astro/test/runner-reporting/runner-reporting.test.js` (whole file)
- `.claude/skills/dev-build-astro/test/mpa-navigation/run.js` lines 140-245 (the steps you touch)
- `.claude/skills/write-satellite-content/test/no-test-respawn.test.ts` (the guard you must satisfy)
- `package.json` lines 20-200
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths:
- `.claude/skills/dev-build-astro/test/runner-reporting/` (whole directory)
- `.claude/skills/dev-build-astro/test/mpa-navigation/run.js`
- `package.json`
- the five deleted test files listed in criterion 4

Deletions of test files need a `Test-Change:` trailer on the commit for each deleted `*.test.*` path: `Test-Change: <path> deleted under runner-tests plan D7 (banned spawn target)` — one trailer line per deleted test file.

## 5. Do-not

- Do not keep or add any `--self-test`, `test:*`-lane or `.test.*`-path spawn. `run-meta.test.mjs` is untouched.
- Do not edit `verify-route-source-fixtures.js` or any product script.
- Do not edit any satellite-content test file other than deleting `runner-aggregation.test.ts`.
- Do not touch `verification-gates.json`, `post-build-gate.md` or `SKILL.md` files — no doc changes.
- Return a mismatch with evidence instead of widening scope; exception: revised brief from me.

## 6. Ordered steps

1. `bun install` under the flock.
2. Rewrite `runner-reporting.test.js` per criterion 1; delete its two sibling files.
3. Edit `run.js` per criterion 3.
4. Delete the five test files; edit `package.json` per criterion 5.
5. Run the targeted commands below.
6. Commit (conventional message + the `Test-Change:` trailers from section 4).

Advisory size: ~8 files, ~20 turns.

## 7. Commands

- `bun test ./.claude/skills/write-satellite-content/test/no-test-respawn.test.ts` — must go GREEN after your edits.
- `bun test ./.claude/skills/dev-build-astro/test/runner-reporting/` — your two kept cases must pass.
- `bun run test:sb-runner-reporting` — same thing through the lane.
- Do NOT run `test:mpa-navigation` (browser lane; A runs it as criterion proof).
- `node .claude/skills/dev-build-astro/test/mpa-navigation/run.js --help`-style probes are out of scope; leave lane proof to A.

## 8. Done-when

Criteria green at your targeted commands, single commit on the detached head, report filled:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
