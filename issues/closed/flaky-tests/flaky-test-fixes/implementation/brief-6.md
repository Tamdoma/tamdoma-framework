# Brief 6 — W2-U3 emdash roots + playwright/e2e outputs (plan D4c-d)

Worktree: `/home/ivan/.akrogon/worktrees/framework/flaky-test-fixes-u6`

## 1. Goal

Move the remaining named scratch/output roots out of the checkout: the two `dev-build-emdash` test-file `.temp` mkdtemps, three `test:e2e:*` `--output` dirs, two playwright `--output=test-results/...` targets in e2e runners, and triage `lens-closure-proof`'s `process.cwd()/.temp` root. Plan decision **D4c-d**.

## 2. Acceptance criteria

1. `route-cli.test.ts` (~:132-133): the repo-`.temp` `mkdir`+`mkdtemp` becomes `mkdtemp` under `os.tmpdir()` (`route-cli-launch-` prefix kept); fixture still works (test green).
2. `launch-sequence.test.ts` (~:63): same move (`launch-seq-` prefix kept); `toRepoRelativePath` assertions that legitimately compute repo-relative strings (e.g. :477 `.temp/x.json`) stay — they compute a string, they do not write.
3. `package.json`: `test:e2e:emdash-kit`, `test:e2e:declared-surfaces`, `test:e2e:emdash-conversion` `--output` values no longer point under `.claude/...`. Use the `test:e2e:satellite-*` shape as precedent: either an env-pinned required dir or a shell `mktemp -d` inside the script line. Pick the simplest form that keeps a printed/kept evidence path; state the choice in the report.
4. `dev-build-astro/test/hero-small-h1/run.js` and `action-activation/run.js`: playwright `--output=test-results/<name>` targets (written relative to the committed test dir `cwd`) move to a per-run dir under `os.tmpdir()`; `findTraces`/`reportDir` readers are re-pointed at the same moved root so trace discovery still works.
5. `lead-trigger/run.js` and `mpa-navigation/run.js`: same class — any `test-results` under the committed test dir gets the same moved-root treatment (the audit flags whichever sites exist; verify by running them if cheap, otherwise grep-verify and report).
6. `integrations/tests/lens-closure-proof.test.ts:55`: triage `path.join(process.cwd(), '.temp')` — if `cwd` is the repo checkout during `bun test`, move to `mkdtempSync(join(tmpdir(), ...))`; if it is a fixture repo, point at that fixture root explicitly. State which in the report.
7. `bun test ./.claude/hooks/tests/scratch-root-inventory.test.ts` loses every violation these sites owned (paste the remaining list — the audit test itself stays red until all units land; do not edit it).
8. `bun test ./.claude/hooks/tests/scratch-writer-isolation.test.ts -t 'route-cli|launch-sequence|lens-closure'` goes green.

## 3. Read-first

- `.claude/skills/dev-build-emdash/test/route-cli.test.ts` (`setupLaunchFixture` ~:129-145)
- `.claude/skills/dev-build-emdash/test/launch-sequence.test.ts` (`setupFixture` ~:55-70)
- `package.json` `test:e2e:*` script lines (precedent: `test:e2e:satellite-live-replay` env-pinned form)
- `.claude/skills/dev-build-astro/test/{hero-small-h1,action-activation,lead-trigger,mpa-navigation}/run.js` (`--output=` args, `findTraces`, `test-results` readers)
- `integrations/tests/lens-closure-proof.test.ts` (:50-60)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Files this unit owns:
- `.claude/skills/dev-build-emdash/test/route-cli.test.ts`
- `.claude/skills/dev-build-emdash/test/launch-sequence.test.ts`
- `package.json` (the three `--output` script args only)
- `.claude/skills/dev-build-astro/test/hero-small-h1/run.js`
- `.claude/skills/dev-build-astro/test/action-activation/run.js`
- `.claude/skills/dev-build-astro/test/lead-trigger/run.js`
- `.claude/skills/dev-build-astro/test/mpa-navigation/run.js` (only if it writes `test-results` — its `playwright.config.ts` may set `outputDir` implicitly via cwd; move that too if present)
- `integrations/tests/lens-closure-proof.test.ts` (the one temp-root line)

Interfaces kept: CLI flags, `-t` selectors, fixture shapes, `findTraces(dir)` contract (give it the moved dir). Test files here are plan-mandated edits (D4c-d moves); assertions unchanged.

Prerequisite that must land first: none.

## 5. Do-not

- Do not edit `scratch-root-inventory.test.ts` or `scratch-writer-isolation.test.ts`.
- Do not weaken `expectNoNewEntries`-style behavior; outputs must still be produced, just outside the checkout.
- Do not change playwright config `testDir`, retries, workers, or the `chromium` channel.
- Do not commit changes to `package.json` beyond the three `--output` args.
- Return a mismatch with evidence instead of widening scope; exception is a revised brief from A.

## 6. Ordered steps

1. `route-cli.test.ts` + `launch-sequence.test.ts`: swap repo-`.temp` mkdtemp for `os.tmpdir()`; run the two `-t` selectors green.
2. `package.json`: re-point the three `--output` args.
3. e2e `run.js` files: move `--output` roots to a per-run tmpdir path (compute once per run, pass to playwright, read traces from it).
4. `lens-closure-proof.test.ts`: triage and fix per criterion 6.
5. Re-run the audit test; paste the violation list showing your sites gone.
6. Run the isolation `-t` selector; paste result.

Advisory size: ~8 files, under ~60 turns.

## 7. Commands

Resolved changed-test command (from the worktree root, `AKROGON_BASE=92b9f313162b73f26b369313bebe09d8449ab2c9`):

```bash
AKROGON_BASE=92b9f313162b73f26b369313bebe09d8449ab2c9 akrogon run-check --name 'test_changed' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run test:changed'"'"''
```

## 8. Done-when / report

All named roots moved, audit sites cleared, isolation cases green; commits carry `Test-Change:` trailers for `route-cli.test.ts`, `launch-sequence.test.ts`, `lens-closure-proof.test.ts` (citing: plan D4, scratch roots moved to os.tmpdir; no expectation changed). Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
