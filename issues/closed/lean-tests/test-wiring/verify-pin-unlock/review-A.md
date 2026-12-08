# Review A: verify-pin-unlock

Base reviewed: `4726897681aa0f3478a50fa189bd500543b011eb`. Reviewed head: `a652cd41a6b72d6edc49b2518300e6a4ab5bd196` (one commit). Diff: `.claude/hooks/tests/verify-aliases.test.ts` +137/−69, `.claude/hooks/tests/verify-on-demand.txt` +5.

## Verification evidence (all kept logs under implementation/)

Independently run against a fresh scratch copy of the reviewed head:

- `check review-a-misplace: 0` — misplacement plant: `test:meta-content-coverage` removed from `framework:verify:core` direct membership and appended to `framework:verify:rest-c`. The narrowed pin passed green while the script sits in a rest lane. Probe confirmed the plant took effect: `holders: ["framework:verify:rest-c"]`, core count 0. This is Fix 1 below.
- `check review-a-lane-swap: 1` — `test:e2e:emdash-kit` moved from rest-a to rest-b while `test:emdash-kit` stays in rest-a: the narrowed lane-order pin fails as required (`emdash-kit unit and e2e stay in one lane in order`). Teeth confirmed.
- `check review-a-alias-excuse: 0` — `test:audit-satellite-network:fixtures` out of core direct membership with `run-fixtures.ts` listed on the on-demand list: exit 0, so the composition-alias branch excuse (implementation-notes refinement) works.
- `check review-a-halves-misplace: 1` — the same fixtures script moved into rest-b while wired: the halves pin fails as required. Teeth confirmed.
- Composition-alias analysis: `test:meta-content-coverage`'s body is `bun run --sequential --no-exit-on-error test:meta-content-coverage:unit test:meta-content-coverage:fixtures` — a pure bun-run composition, hence `effectiveSteps` excludes it by construction. The other pinned scripts (`test:schema-version-bumps`, `test:audit-satellite-network:fixtures`/`:unit`, `test:sb-hero-first-paint`) are executable steps, so their gates fire.

Docs check: `.claude/hooks/AREA.md` line 8 documents wiring checks covering blueprint resolution — still true today; staleness begins only when hook-guard-test-audit deletes the file, and that leaf owns its own script-line consequences. `emdash-runtime-guide.md` cites `test:e2e:emdash-kit`, which is unchanged on this tree. No other doc names the changed behavior.

Test-Change trailers on the branch: two, for `verify-aliases.test.ts` and `verify-on-demand.txt`, both citing the leaf and design D1 — consistent with the diff.

## Findings

### Fix 1 — the `test:meta-content-coverage` placement pin is dead by construction

- What: the narrowing gate `if (!effectiveSteps(current, 'framework:verify').has('test:meta-content-coverage')) return;` uses `effectiveSteps`, which by design excludes pure composition aliases, and `test:meta-content-coverage` is one. The gate is false in every tree state where the script is wired, so the pin never asserts anything — not the direct-core-membership count, not the no-rest-lane rule.
- Realistic source: the satellite-renderer and hook-lane audit leaves this leaf unblocks edit exactly these lane memberships; any of them moving `test:meta-content-coverage` into a rest lane (or dropping its core token while keeping it wired) is the real action that hits the defect. Demonstrated live: the misplacement plant above exits 0 (`check review-a-misplace`).
- Consequence today: the misplacement the pin exists to refuse passes green; `test:meta-content-coverage`'s halves can silently run inside a sequential rest lane, changing verify's parallel execution shape with no red anywhere.
- Criterion/gap hit: the narrowing rule in design D4 itself — "assert only for scripts still present in the verify closure" — because presence must be closure reachability, not step-hood; the leaf's own c1/c2 contrast pattern (a deliberate break must still fail) is violated for this pin, so the equivalence the criteria rest on is broken for exactly one of the narrowed cases.
- Repair direction: gate on closure membership (`reachableScriptNames(current.scripts, 'framework:verify')` or `effectiveSteps` plus the root's composition aliases), matching what the pin asserts. One-line-class change; the same gate form should be re-checked in `test:schema-version-bumps` and the halves pin, though both are executable steps today and unaffected.

### Nit 1 — report records the pre-amend commit SHA as the leaf head

`implementation/report.md` names `9e3955f70b` as committed head and as the `akrogon verify` commit; the reviewed head is `a652cd41a6` (message-only amend for the second Test-Change trailer). The verify receipt keys on the tree hash, which is identical across the amend, so verification is unaffected and the receipt validly covers the head. Deferred: evidence materiality is nil since the tree is provably identical (`git rev-parse <each>^{tree}` both `14ee34e4b7…`). Promotion: if any downstream step consumes the SHA rather than the tree.

### Nit 2 — criterion-2 proof covers the runner-script shape only

The c2 plant uses `test:renderer-expectations` (a `bun <file>` runner), so the recorded refusal names the script via `missingNames`. For a `bun test` script dropped unwired, the refusal surfaces through `orphaned` naming its files, not the script. The criterion text says "naming that script"; the runner plant satisfies it literally and matches the design's consumer (custom runners), and no audit leaf is expected to drop bun-test scripts without their files. Deferred: no leaf in the chart performs that deletion shape. Promotion: an audit leaf verdict that drops a bun-test script while its files survive.

## Verdict

fix — one Fix (dead placement pin). Everything else verified: the on-demand excuse in both missingNames branches, the deletion excuse for `sh -c` bodies, criterion-5 validation, all five criterion proofs recorded with kept logs, and the remaining narrowed pins proven toothed by live deliberate breaks.
