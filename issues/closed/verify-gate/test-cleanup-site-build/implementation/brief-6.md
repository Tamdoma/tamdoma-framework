# Sub-brief U6 (check.fix): astro-scripts + mixed-file scenario audit, F4

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/test-cleanup-site-build-u6` (detached at `7044eeaf6`).
Leaf folder: `/home/ivan/Work/infra/tamdoma/framework/issues/open/verify-gate/test-cleanup-site-build/`.
Context: review-B.md Fix F4 — the wave-1 verdicts were file-level keeps; B requires per-scenario judgment for mixed files and substantiation or `open` where a keep is unsupported.

## 1. Goal

Complete the scenario-level audit of this unit's owned files. For each file, judge the DISTINCT scenarios/assertion groups by the locked question ("would a real guarantee breaking — required behavior, security, money/spend, data — be caught?"). Mixed files must be SPLIT into per-scenario verdicts. A keep verdict names the guarantee + evidence; unsupported keeps become `open` (runs unchanged) or, where you can cleanly separate dead weight, `delete`/`advisory` with a named consumer. Never weaken a check that's kept; never batch-judge unlike scenarios.

## 2. Acceptance criteria

1. Verdict artifact `verdicts-u6.md` in the leaf folder: per file, per-scenario-group rows — `file | scenario/assertion-group | verdict | guarantee-or-reason | evidence`.
2. `.claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js` specifically (B's named example, 252 lines): its mix of real subprocess verifications, test-local helpers (`projectCountyGroupedCities`, `assertNoPropsMismatch`, `detectCanonicalEnumeration`), and prose/regex assertions gets per-scenario verdicts. Test-local copies are acceptable ONLY as named "test-local copy" proofs (design Q1) mirroring a named contract; else open/repair.
3. Sweep every OTHER owned file for the same mixed-content problem — don't stop at the named example. Files to check (U1 surface): all `dev-build-astro/scripts/verify-*.js|ts` self-tests + their fixture dirs under `scripts/fixtures/**` and `test/{canonical-data-source,extract-template-family,image-prop-wiring,layout-head-slot,markdown-field,n1-content-source,route-source,section-content-purity,section-required-fields,sitemap-finalizer,site-url,variant-parity}-fixtures`, `kit/pattern-page-url.test.ts` excluded (U2 handled, whole-file keep fine if evidence names the guarantee — verify).
4. If a scenario needs an actual code change (split file, advisory conversion, delete): make it — smallest diff; removed checks keep the replacement-lands-first rule; changing an existing test-path file needs a `Test-Change:` trailer in the commit. If a runner's aggregation is found broken (still fail-fast), fix it per the aggregation pattern and note for a meta-test (name it; A registers).
5. `AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c bun run hooks:parity && bun run contracts:verify` pass; owned `test:*`/`--self-test` commands still exit 0.
6. Commit; return commit ID.

## 3. Read-first

- `.claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js` — the named mixed file.
- `implementation/verdicts-u1.md` — prior file-level verdicts to refine.
- `review-B.md` F4 (leaf folder).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Owned paths

- `.claude/skills/dev-build-astro/scripts/verify-*.js|ts`, `scripts/fixtures/**`, `scripts/lib/**` (repair-only), the `test/`-dir fixture dirs listed in §2.3.
- Do NOT touch `test/offer-*`, `test/mpa-navigation`, `test/emdash-kit`, `test/{lead-trigger,version-migration}`, `test/runner-reporting/` (U5/U7 adjacency — runner-reporting meta-tests belong to whoever changes a runner; if you change a runner, add its meta-test inside `test/runner-reporting/` is allowed ONLY as a new file), `package.json` (A registers).
- Do NOT touch other skill folders.

## 5. Do-not

- No package.json/issues/ edits. No weakening kept checks. No batch verdicts on unlike scenarios. Unsupported deletions stay `open` (run unchanged). Mismatch → back to A.

## 6. Ordered steps

1. `bun install`.
2. Deep-read `verify-canonical-data-source-fixtures.js`; scenario-verdict it; change only what's substantiated.
3. Sweep other owned verify scripts for mixed scenario groups; verdict each; make substantiated changes.
4. Re-run every owned `--self-test`/script you touched.
5. `hooks:parity && contracts:verify`.
6. Write `verdicts-u6.md`; commit (Test-Change trailers where required); return.

Advisory: ~30 files to audit (most verdict-only), few edits, under ~80 turns.

## 7. Commands

Changed-tests: `AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c bun run hooks:parity && bun run contracts:verify`
Targeted: each touched `node …/verify-*.js --self-test`, `bun run test:<name>`.

## 8. Done-when, evidence and report

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
