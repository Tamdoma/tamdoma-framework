# Unit 1: --business flag and phone-set check in check-candidate-bindings.js

Worktree: `/home/ivan/.akrogon/worktrees/framework/office-phone-set-u1` (created at commit `128d37b39586a9663b2212870f544a621e7f6471`, the leaf branch head `office-phone-set`).

## 1. Goal

Implement plan decisions D2, D3, D4: `check-candidate-bindings.js` gains a `--business` flag naming the business data folder; when `facts/gbp-profiles.yaml` exists under it, nonblank `offices[].phone` values plus `--phone` become the allowed phone set for the `contact-mismatch` rule. Leaf: office-phone-set.

## 2. Numbered acceptance criteria

1. `bun .claude/skills/design-create-compositions/test/verify-action-check-fixtures.js` prints `[PASS]` for every case and exits 0. In particular:
   - `office-phone-union` (record phones +1-555-0101/+1-555-0102, `--phone +1-555-0103`, page shows all three) exits 0 with no findings.
   - `office-phone-mismatch` (same record + D `tel:+15550104` link) exits 1 with exactly `page1 contact contact-mismatch prop=contact#link-4 expected=15550101,15550102,15550103 found=15550104 design-create-compositions`.
   - `office-phone-no-flag` (record only, no `--phone`, literal phone +1-555-0103 bound) exits 1 with exactly `page1 contact contact-mismatch prop=phone expected=15550101,15550102 found=15550103 design-create-compositions`.
   - `office-phone-null-skip` (all offices `phone: null`, no `--phone`, literal phone bound) exits 0 with no findings.
   - `office-phone-malformed` (`phone: [not, a, phone]`) exits 1 with stderr containing `facts/gbp-profiles.yaml` and prints no finding lines.
2. `bun test --isolate ./.claude/skills/design-create-compositions/test/` passes including `office-phone-set.test.ts` (spec-root resolution + outsider D discriminator).
3. All pre-existing fixture cases keep their exact expected finding text (a one-member expected set prints identical text to today).

## 3. Read-first

- `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js` — flag loop ~line 328, `businessContact` construction ~line 376, usage header ~line 318.
- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` — contact-mismatch block ~lines 951-995 (`normPhone`, `contactValues`, `emitOnce`).
- `.claude/skills/admin-add-business-records/scripts/business-facts.ts` — exports `GBP_FILE` (`'facts/gbp-profiles.yaml'`), `factsFileExists`, `readGbpProfiles` (returns `{ offices: GbpOffice[] }`, `phone: string | null`), `BusinessFactsError`.
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `resolveDeclaredArtifact(declared)` (~line 138): existing absolute stays absolute, `/.spec/...` resolves through `TAMDOMA_TEST_SPEC_ROOT` or the repo `.spec`, anything else repo-rooted. This file is TS; `bun` runs `.ts` requires directly (the repo does it, e.g. `require('../../_shared/libraries/landing-census.ts')` in the same file).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

**`.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js`:**

- Add `--business` to the value-flag list in the arg loop and to the `--help` usage string.
- After the flag loop (before `businessContact` construction): when `flags['--business']` is set, resolve it through `resolveDeclaredArtifact` (lazy `require` at point of use, same lazy style as `landing-census` in this file). If `factsFileExists(resolvedDir, GBP_FILE)`, call `readGbpProfiles(resolvedDir)`; collect `offices[].phone` values that are nonblank strings. A `BusinessFactsError` propagates through `halt('INVALID_INPUT', error.message)` — the reader's message already names `facts/gbp-profiles.yaml`.
- `businessContact` becomes `{ phones: <nonblank record phones in file order>, phone: flags['--phone'], email: flags['--email'] }` when any of the three is present (record phones OR `--phone` OR `--email`). Zero nonblank record phones with no `--phone` means an empty expected set: the phone rule skips (same as absent record) while `email` still checks. Keep `businessContact` undefined only when nothing is present.
- Read order: resolve flag -> exists check -> reader. Never call `readGbpProfiles` when the file is absent (it would throw `MISSING_BUSINESS_DATA`; an absent record under a passed dir must behave as no record).

**`.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js`:**

In the `businessContact` block:
- `recordPhones` = `Array.isArray(businessContact.phones) ? businessContact.phones.filter(v => typeof v === 'string' && v.trim().length > 0).map(normPhone) : []`.
- `expectedPhones` = `recordPhones` plus `normPhone(businessContact.phone)` when `businessContact.phone` is a nonblank string; dedupe keeping first occurrence (record order, then `--phone` last).
- A phone-side value fails `contact-mismatch` when `found` is not a member of `expectedPhones`. Print `expected=` + `expectedPhones.join(',')` (single member reproduces today's exact `expected=<digits>` string). Empty `expectedPhones` skips all phone checks, same as `expected === null` today.
- Email path unchanged. `normPhone` stays the single copy. Do not touch `check-extracted-entries.js` or any other caller; `businessContact` without `phones` behaves exactly as before.

Owned paths: the two files above only. No test edits (planned tests are committed already; a red or wrong planned test is a mismatch back to A). No other callers change.

## 5. Do-not, reasons and exceptions

- Do not edit any test, fixture, or `case.json` — planned tests are A's and already committed; a red planned test is a mismatch, not a worker repair.
- Do not touch `composition-validator.md`, blueprints, `skill-dependencies.yaml` or test files — unit 2 and A own those; a conflict is a mismatch.
- Do not add `--business` handling beyond the phone set: email, `factsFileExists` semantics and reader contracts are fixed. Malformed record MUST stop via the reader's own error — do not catch or map it into a finding; the exception is only `halt('INVALID_INPUT', error.message)` propagation, which keeps the file name in stderr.
- Do not run `git stash` — all worktrees share one stash; set work aside as a WIP commit, `git reset --soft <creation commit>` and recommit once before returning if needed.
- Return a mismatch naming the conflicting requirement and the smallest brief correction instead of changing scope or interfaces; the exception is a revised brief from A.

## 6. Ordered steps

1. Read the three source files and `ponytail.md`; run the fixture verifier to see the 5 new cases red on `unknown flag --business`.
2. Add `--business` to the arg loop + usage; wire the record read and `businessContact.phones`.
3. Change the contact-mismatch block to the set membership check in `candidate-binding.js`.
4. Run the fixture verifier; all cases pass (criteria 1, 3 text identical for one-member sets).
5. Run `bun test --isolate ./.claude/skills/design-create-compositions/test/`; green.
6. Commit the unit on the detached head as ONE commit (message e.g. `feat(office-phone-set): --business office-phone set in candidate bindings`), return the commit id.

Advisory size: 2 files, under ~20 turns.

## 7. Commands

- `bun .claude/skills/design-create-compositions/test/verify-action-check-fixtures.js`
- `bun test --isolate ./.claude/skills/design-create-compositions/test/`
- `bun install --frozen-lockfile --backend=copyfile` first if `node_modules` is absent or stale in the worktree.

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line; read cited logs with `akrogon log <path>`.

## 8. Done-when, evidence and report

Both commands green on the committed head, plus the five new fixture cases each verified. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
