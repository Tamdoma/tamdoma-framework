# Implementation report: emitter-crosscheck

**Base:** `852bf22ef1aa098c56bb8cb4c19f2c962e9ff21c`
**Committed head:** `7e450022b` — "Repair dead emitter cross-check in checkMetaContentCoverageSpec" (one unit, delegated worker `emitter-crosscheck-u1`, cherry-picked clean, worktree removed)

## Changed files and reasons

- `.claude/skills/test-verify/scripts/verify-spec-contracts.ts` — added `EMITTER_PUSH_PATTERN` (D1: `/\.push\(\s*([`'"])(META_[A-Z0-9_]+)(?=:|\1)/g`, capture 2) and exported `emittedMetaCodes(source): string[]` (sorted unique, D2). Rewrote the emitter block per D3: `undefined` or zero extracted codes pushes one failure (`emitter source is unreadable or pushes no META_ codes`); extracted codes cross-check declared FAIL codes. `runAll` body and all signatures unchanged.
- `.claude/skills/test-verify/test/spec-contracts.test.ts` — 8 new tests inside the `meta-content-coverage` and `runAll` describes (D5): pushed bogus code, code-free text, `undefined`, non-pushed quoted string, pushed single-quoted code, paired FAIL-line+repairs-row removal, pinned inventory, D6 `runAll(tempRoot)` missing-emitter fixture. Commit carries the `Test-Change:` trailer; no existing expectation changed.

## Commands run and results

**Four-part proof (protected text 4a), all from `bun test ./.claude/skills/test-verify/test/spec-contracts.test.ts`:**

1. Old check accepts counterexamples — red-first run against the unfixed checker (recorded in worker transcript `/home/ivan/.pi/agent/sessions/...-emitter-crosscheck-u1--/2026-10-05T12-33-32-502Z_01a10c0e-1756-7587-a2be-ad58029757f6.jsonl`):
   ```
   (fail) meta-content-coverage spec contract > an emitter-pushed undeclared code breaks the check and names it  [Expected: true / Received: false]
   (fail) meta-content-coverage spec contract > emitter source with no pushed codes breaks the check          [Expected: not []]
   (fail) meta-content-coverage spec contract > unreadable emitter source breaks the check                    [Expected: not []]
   (fail) meta-content-coverage spec contract > a pushed single-quoted undeclared code is seen                [Expected: true / Received: false]
   (fail) meta-content-coverage spec contract > removing an H1 FAIL line and its repairs row still names the emitted code  [Expected: true / Received: false]
    18 pass / 5 fail / 25 expect() calls
   ```
   The old check returned `[]` on the `META_H1_BOGUS` text, code-free text, and `undefined` — the vacuous-pass evidence.
2. Repaired check rejects, naming the code — post-fix: `an emitter-pushed undeclared code breaks the check and names it` passes; failure list contains `META_H1_BOGUS`.
3. Repaired check accepts real pair — `real spec passes against the real emitter` → `[]`; `emittedMetaCodes(emitterSource)` → `['META_H1_DUPLICATE', 'META_H1_EMPTY']` (literal pin).
4. Counts do not shrink — file baseline 17 tests / 19 expects → 25 tests / 27 expects.

**Lane verification (seconds each):**

- `bun test ./.claude/skills/test-verify/test/` → `30 pass / 0 fail / 40 expect() calls` across 4 files.
- `bun run test:verify-spec-contracts` (`runAll` end-to-end) → `Results: all checks passed`.
- `test_changed` (`hooks:parity` then `contracts:verify`) → `contracts: ok`; parity green. Pre-existing `contracts: warn` lines in `test-audit-backlink-portfolio` are unrelated to this diff.
- `bun run hooks:typecheck` — clean (run by worker).

## Done-criteria → evidence

1. Bogus code caught and named — red-first failure + post-fix pass with `META_H1_BOGUS` in the failure (parts 1–2).
2. Real emitter/spec green, exact set pinned — part 3 plus the `emittedMetaCodes` literal-list test.
3. No-code text and missing file fail — `emitter source with no pushed codes`, `unreadable emitter source`, and `a missing emitter file reports an emitter failure` (`runAll` temp-root, hook copied) each shown failing pre-fix and passing post-fix.

## check.fix — merge-check repair (2026-10-05)

B's merge attempt reported `bun run framework:verify` red at the `lint` stage: `biome lint .` hit `No such file or directory` on paths under `.temp/frozen-tight-list/` (`merge-evidence-B` log in review-B.md). No cause in the leaf diff — the finding was the failing output.

**Cause (diagnosed, not repaired in code):** the first interrupted verify run left orphaned stage processes alive (`--no-exit-on-error` kept the `framework:verify:core` sequential chain running after the fast stage's lint exited). Those orphans kept creating and deleting `.temp` files while the rerun's lint traversed the tree — a stat-then-read race. Killed both orphaned process groups (PGIDs `4091009`, `169737` — the latter re-parented to init), confirmed `.temp` writes stopped, removed the stale scratch.

**Base run (required once, same command, same scope):** detached checkout at `AKROGON_BASE 852bf22ef` (`$TMPDIR/tmp.q0zMsNhQgq`, `bun install --frozen-lockfile`, `TMPDIR=$RUN/tmp`), `bun run framework:verify` → `verify:fast Done in 123.02s`, `verify:core Done in 1789.13s`, zero nonzero stage exits. Log: `implementation/merge-repair/base.log`. Base is green — the defect is environmental, not base-broken. Worktree removed after the run.

**Lane rerun (same command, clean `.temp`):** `bun run framework:verify` → `verify:fast Done in 126.94s`, `verify:core Done in 1783.86s`, zero nonzero stage exits. Log: `implementation/merge-repair/lane.log`. Merge check now green.

**Diffs:** none — no code commits were needed; HEAD stays `7e450022b`. Wall times recorded above (both ~30 minutes).

## Known limitations

- The `.push` matcher is lexical: it can match a commented-out push and requires literal first-argument strings. Explicit in the plan; the pinned inventory bounds it for the current emitter.
- No unverified criteria. No docs affected. No secrets or live resources touched.
