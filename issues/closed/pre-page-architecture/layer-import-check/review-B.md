# Review B: layer-import-check

Date: 2026-11-18
Phase: check.review, initial blind review
Base: `def6a2465a33cdb69451fb8209fbc2a269073b07`
Reviewed head: `00e3e8fbaf0cc1f63bd26988c6f4f5267413172b`
Verdict: **ready**

## Findings

No Fixes, Nits, or operator actions.

Reviewed both changed files against the brief, design, plan, implementation report, and live verifier caller. The import traversal preserves layered ancestry through plain nested imports, propagates an unlayered reach to descendants, and keeps entry files unlayered. Repeated visits terminate because each file can enter the layered set once and upgrade to unlayered once. Unreached files retain the previous scanning behavior. The CLI resolves the project root to an absolute path before calling the checker, matching the graph's resolved targets. The scanner and `{file, line, content}` violation records remain compatible with Check 19's report loop.

## Verification evidence

Existing evidence was sufficient on this unchanged head, so no checks were rerun.

- **C1:** Read back `check-css-layer-imports-red2-1794988286729-824872.log` with `akrogon log`: the layered sheet/nested-import case fails before the fix. The report/plan cite this run with an incorrect PID suffix (`824369`); the actual kept log above exists and the timing record identifies its failing run. This citation typo does not leave a proof gap.
- **C2/C3:** Read back `check-css-layer-imports-red-T23-1794988336174-830586.log`: disabling unlayered propagation and skipping entry scanning turn the respective assertions red. The plan records these deliberate breaks and their restoration.
- **C1–C3 green:** Read back `check-css-layer-imports-green-1794988399410-837073.log`: `bun test --isolate ./.claude/skills/dev-build-astro/test/css-layer-imports.test.ts` reports 3 pass, 0 fail. This run followed the final changes to both owned files. It tests the exported checker directly on temporary projects without mocking the checker.

The above logs are under this leaf's `implementation/` folder. The green proof's kept result is `check css-layer-imports-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/pre-page-architecture/layer-import-check/implementation/check-css-layer-imports-green-1794988399410-837073.log`.

`issues/verify-runs.jsonl` records run `7af53736-4273-4f33-a380-b79b2ebdd305` on the exact reviewed head and tree `b589146a94205fded127bc91ec2ab38adf8216f8`: setup exit 0 and configured cheap check exit 0. Read back its setup and cheap logs with `akrogon log`. No runner/configuration changes skip, filter, or disable a planned check. The direct criterion proof is deliberately separate from the existing architecture suite, as plan D5 specifies. No proof-command correction, known-red disposition, or live/paid operation applies. Grant usage is zero, consistent with the logs, timings, and `grants: []`.

## Documentation and scope

No documented behavior changed. Read `docs/reference-index.md`, `.claude/skills/AREA.md`, `libraries/tailwind-integration.md`, its cascade-layer reference section, and `libraries/motion-mount-guide.md`. Layered imports already satisfy the documented layer discipline; the variant mount explicitly prescribes `@import "./variant.css" layer(components);`. The patch makes Check 19 accept that existing contract. Check 23 and its caller remain unchanged. No `AREA.md`, index, lesson, recorded model input, or existing test changes occur in the reviewed diff.

## Test-Change trailers

`def6a2465a33cdb69451fb8209fbc2a269073b07..HEAD` contains no `Test-Change:` trailers. The only test-path change is a new file in commit `77c1e761f4ebfb473745ce582d2b14a7cc6e258d`; no existing test expectation, fixture, or output was changed or deleted. Under `src/test-files.ts` and the existing-file trailer rule, no trailer is required.

## Merge handoff: 2026-11-18

Attempt: `e0f55d6e-bba8-40b0-96e4-8b37f99412e9`.
Rebase target/base: `def6a2465a33cdb69451fb8209fbc2a269073b07`.
Rejected/tested head: `00e3e8fbaf0cc1f63bd26988c6f4f5267413172b`.
The command applied the top without changing the reviewed head. Worktree is clean.

### F1 — New criterion test is absent from merge verification

The command-owned merge run `d2515bc4-eebe-42e8-9b43-976945a23f67` invoked `bun run framework:verify` with no additional arguments and exited 1. Its receipt names one failing test: `verify-aliases > framework:verify closure preserves fast steps, base verify files and base verify names`.

Read the kept output using `akrogon log /home/ivan/Work/infra/tamdoma/framework/issues/open/pre-page-architecture/layer-import-check/implementation/check-verify-1794989235547-868577.log`. Relevant failure:

```text
"missingCheap": [], "missingNames": [], "orphaned": [],
"unwired": [".claude/skills/dev-build-astro/test/css-layer-imports.test.ts"]
(fail) verify-aliases > framework:verify closure preserves fast steps, base verify files and base verify names
```

Source and trace: the configured merge verification runs `hooks:selftest`, whose existing `.claude/hooks/tests/verify-aliases.test.ts:409` compares tracked tests added since `AKROGON_BASE` against the `framework:verify` closure. This leaf adds the named test without wiring it into any reachable package script. Consequence today: the required merge check fails and future full verification would omit these regression cases. The initial review missed this existing runner contract when accepting plan D5.

This is caused by the leaf's diff, not an inconsistent or unrelated base failure. No retry or known-red comparison applies. The three criterion proofs remain green, but they do not replace the required merge result. No code, tests, plan, or check configuration was changed in this merge pass.

### Handed to A

F1: correct plan D5's omission and wire the existing criterion cases into the existing verification runner, preserving the cases and the coverage guard. This is a runner/plan correction rather than an in-place merge repair of generated output, lint, a schema/version, or a recording. If the criterion proof command changes, record its old/new commands and equivalence evidence under the plan.synthesis proof-command rule.

Reproduce on the rejected head through `akrogon run-check` using the narrow failing command `bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts -t 'framework:verify closure preserves fast steps, base verify files and base verify names'` with `AKROGON_BASE=def6a2465a33cdb69451fb8209fbc2a269073b07`. Record red-before/green-after, commands and arguments, base/head, and rerun the criterion proof after changing its runner inputs. Do not rerun the whole merge suite in check.fix.

## Repair recheck: 2026-11-18

Verdict: **ready**. F1 is resolved. No new Fixes, Nits, or operator actions.

Prior reviewed/rejected head: `00e3e8fbaf0cc1f63bd26988c6f4f5267413172b`.
Reviewed repair head: `c50833b2c3147308591fa6b0034c2627b4c815af`.
Prior and handed-off base: `def6a2465a33cdb69451fb8209fbc2a269073b07`.

Computed `git range-diff` for the prior base/head and handed-off base/head through `akrogon run-check`. Read back `check-review-range-diff-1794989469401-1422251.log` with `akrogon log`: both previously reviewed commits are unchanged, and the sole addition is `c50833b2c3`. Kept result: `check review-range-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/pre-page-architecture/layer-import-check/implementation/check-review-range-diff-1794989469401-1422251.log`.

The repair changes only `package.json`: the new alias runs the exact planned `bun test --isolate` invocation and is appended once to the existing architecture suite. Traced coverage through `framework:verify` → `framework:verify:core` → `framework:verify:rest-c` → `test:sb-arch-selftests` → `test:sb-arch-layer-imports`. Existing members and runner flags remain intact. The coverage guard, product implementation, and criterion test file are unchanged.

Read back the following kept logs under this leaf's `implementation/` folder using `akrogon log`:

- **E1 — F1 reproduction:** `check-verify-aliases-red-1794989357312-1291847.log` shows the narrow reproducer red on the rejected head, naming the missing test. `check-verify-aliases-green-1794989368440-1308433.log` shows the identical command green after the package edit. The report records the original merge command/failure, rejected base/head, reproducer arguments, repaired base/head, and results.
- **E2 — Criterion proof:** `check-wired-runner-1794989372877-1316454.log` shows the new alias invoking the unchanged planned command and all three cases passing. This follows the last package edit. Plan implementation notes supersede D5's omission; the criterion proof command itself did not change, so no replacement-command equivalence proof is needed. Earlier deliberate-break evidence still applies to the unchanged tests and checker.
- **E3 — Configured checks:** verification receipt `43279cce-44f0-4e3a-8540-84e4176bfa08` records setup and cheap exits 0 on the exact repair head, tree `dbfb0f2cde64b00caaa13f2d51e426e548630bd6`. Read back `check-cheap-1794989416076-1322515.log`. The full merge suite was not rerun during check.fix and remains the merge turn's check.

No documented behavior changed. Read `.claude/guides/testing.md` and the live coverage guard for the repaired runner contract. No `AREA.md`, lesson, or existing test file is changed in the repair. There are no `Test-Change:` trailers in the repair range, and none is required for `package.json`. No paid/live operation was launched. The worktree is clean. Existing evidence is current, so no test rerun was needed in this recheck.
