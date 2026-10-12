# Fix brief R7: F5 — same-writer pair proofs + remaining inventory route cases

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/check-scratch-r7

## 1. Goal

Repair review-B re-check F5: the current isolation suite only pairs site-fixture with network-fixture — never the same writer twice — and most moved writers still lack route/absence proofs. Add same-writer overlap proofs and extend route coverage to the remaining reachable inventory.

## 2. Numbered acceptance criteria

1. `.claude/hooks/tests/scratch-writer-isolation.test.ts` gains same-writer overlap cases: **site/site** and **network/network** — two overlapping invocations of the same helper each get disjoint roots, the first run's files survive the second run's completion, and both roots are absent after both exits. Same real-helper boundary as the existing pair case.
2. Route+absent cases are added for every remaining moved writer that is reachable by `bun test` or a script spawn. Enumerate the moved set from `git diff 35bd4ce02db82187c70f687f8e65d9fcc378eecf HEAD` — files whose diff introduces `mkdtemp`/`os.tmpdir()`/scratch-repo usage. Expected additions include at minimum: `context7-connector.test.ts`, `batch-size-fit.test.ts` (absent-after-exit case; route+pair already proven in-file), `record-satellite-write-stage.test.ts`, `run-with-root-state-guard.test.ts` writers, the skill suites the plan lists (`selftest-aggregation`, `declined-import`, `dev-render-satellite/render-frozen-tight-list`, `variant-geometry` route, `test-audit-satellite-network/*`, `write-satellite-content/*`, `arch-*`, `cast-*`, `dev-cf-domain-purchase`), plus workflow drivers runnable without `claude` (`run-slot-scratch`, `check-slot-scratch-run`, `run-gate-receipts-live` modes).
3. For moved writers not spawnable without live sessions (capture scripts, `record-mockup-*`, `run-batch-lane-trace` success path, `run-effort-guard-live` live path): do NOT fake a proof. Report them as "live-boundary — covered by code inspection" in the test file header comment and in your report; the leaf report maps them.
4. No duplicated coverage: cases already in `scratch-writer-cleanup.test.ts` (deploy-core, network-deploy, concurrent-ledger-write, cf-workers deploy-core/setup-core, run-render-sites, gate-build-at-commit, batch-lane refusal, effort-guard export) stay there; your file covers the rest.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `issues/open/worktree-isolation/check-scratch/review-B.md` — re-check F5 paragraph
- `.claude/hooks/tests/scratch-writer-isolation.test.ts` — existing pattern (private TMPDIR child, poll roots, absent-after-exit, cross pair case)
- `.claude/hooks/tests/scratch-writer-cleanup.test.ts` — covered list (do not duplicate)
- `issues/open/worktree-isolation/check-scratch/plan.md` — W1-C writer list and verification map rows 3/4
- `.claude/skills/dev-cf-pages-deploy/test/_helpers/site-fixture.ts`, `network-fixture.ts` — helper APIs for the same-writer pair case
- `git diff 35bd4ce02db82187c70f687f8e65d9fcc378eecf HEAD --name-only` — the moved inventory

## 4. Change list and interfaces

Owned paths (edit only these):

- `.claude/hooks/tests/scratch-writer-isolation.test.ts` — same-writer pair cases + new per-writer route/absent cases.

Prerequisites: none. Shared resource: none. Owned paths: the 1 above.

## 5. Do-not, reasons, exceptions

- Do not edit writers — proof-only unit. A writer failing its route/absent check is a mismatch report, not an inline fix.
- Do not edit `scratch-writer-cleanup.test.ts` — R5 owns it this round.
- Reuse the existing child-spawn/`TMPDIR` harness; new cases follow the same shape.
- Same-writer drivers may need to run under `bun test` (helpers use `afterEach`); generated drivers go in the private TMPDIR, not the checkout.
- `bun test` needs the `./` prefix.
- A needed file outside §4 = return mismatch with evidence.

## 6. Ordered steps

Advisory size: 1 file, ≤35 turns.

1. Enumerate moved writers vs covered set; list the gap in your scratch notes. AC2-3.
2. Same-writer site/site + network/network cases. AC1.
3. Per-writer route/absent cases for reachable writers. AC2.
4. Run green; `hooks:parity`; `hooks:typecheck`.

## 7. Commands

```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'
AKROGON_BASE=35bd4ce02db82187c70f687f8e65d9fcc378eecf bun run hooks:parity && bun run contracts:verify
bun test ./.claude/hooks/tests/scratch-writer-isolation.test.ts
bun run hooks:typecheck
```

## 8. Done-when, evidence and report

Both same-writer pairs proven overlapping+disjoint+cleaned; route/absent coverage extended; live-only writers mapped not faked. Then fill:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none>
Unverified criteria: <criterion and why, or none>
