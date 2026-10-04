# Review A: test-cleanup-hooks

Base `23fe386316be`, reviewed head `c3d60f047`. Diff: 41 files, +338/−650. All workers' commits inspected file-by-file; verdict docs spot-checked against edits.

## Doc/index check

Changed behavior: `hooks:verify:core` → `--sequential --no-exit-on-error`; `test-satellite-network-paths` collects failures; `scan-assertion-inventory.ts` deleted. Opened `.claude/hooks/AREA.md`, `.claude/hooks/README.md`, `docs/reference-index.md` — every claim still accurate (command names and memberships unchanged; checksums regen path live). No AREA.md files in the diff. No documented behavior changed — one line: docs require no update.

## Findings

**Nit N1** — `verification-gates.test.ts` second ordering test (`deliverable verification remains deferred`): the `verifyEvalPos` needle dropped the `const verificationResult =` prefix and the `helperPos` anchor, so a call site without the assignment anywhere in `skill-completion.ts` satisfies it. Deferred because the sibling test (`skill-completion runs verification before core progression dispatch`) keeps the helper-anchored assertion for the same call, so a moved/unassigned call would still trip ordering asserts. Promote to Fix if the sibling test is ever relaxed too.

**Nit N2** — `hook-state.test.ts` comment numbering ("Test 2", "Test 3", "Test 4") is now stale after the foreign-PID-release deletion and renames. Cosmetic; no reproduction. Promote if a reader's triage is ever misdirected by the numbering.

**Nit N3** — `session-lease-held.test.ts` carries a stale "Plan D11" docstring reference and `subagent-stop-completion.test.ts` two `console.log` header lines (U5 noted, unrepaired). Cosmetic; no reproduction. Promote only if doc-string drift is found to mislead a verdict pass.

**Nit N4** — `check-satellite-live-replay.test.ts` `toBeGreaterThanOrEqual(22)`: correct per D5 (additions must not break), but silently accepts removals above the floor. A shrink below 22 still fails; the guarantee (invariants can't silently shrink) holds only at the floor, not against partial removal. Deferred: partial-removal detection would need a manifest of expected files, which is the exact-output rigidity D5 removes. Promote if a real case of accidental fixture removal above the floor is found.

## Verification evidence

- `bun test --isolate ./.claude/hooks/tests`: 2045 pass, 0 fail (132 files) — run by U12 post-change, post-regen.
- `bun run hooks:verify`: exit 0 (log `/tmp/final-hooks-verify2.log`).
- `hooks:parity`, `contracts:verify`: exit 0 after every landed commit including U12.
- Owned scripts solo: all exit 0.
- Criterion 3: `hooks-verify-chain.test.ts` proves `--sequential` names two failures + non-zero, and `test-satellite-network-paths` names two seeded bogus roots + exit 1 — both verified live.
- Seeded-break rows in `verdicts/u*.md` are consistent with the edits (mutations named, reverted).

## Judgment

Every deletion/merge names its surviving proof or no-guarantee evidence; every D5 relaxation keeps a meaning-level assert; group boundaries respected (`test:image-prop-wiring`, `framework:verify:core`, typecheck entries untouched); `Test-Change:` trailer commit `c3d60f047` covers all 39 changed test paths. Report matches the diff.

**Verdict: nits**

## Re-check — 2026-10-03

Rebased head: `d808bdff6` on merge-base `bd0189e1b`. `git diff bd0189e1b..HEAD` is byte-identical to the originally reviewed diff (41 files, +338/−650): the rebase replayed our commits onto new main carrying `test-cleanup-shared`, `verify-aliases` and emdash leaves; `verify-aliases.test.ts`/`contracts-verify.ts` changes are main's, not ours. No repair commit exists — check.fix fixed the worktree, not the code (`bun install`; report.md notes it).

B's F1/F2 repairs confirmed via `implementation/repair-F1-{red,green}.log` and `repair-F2-{red,green}.log`: survivors fail under the seeded break and pass after restore — criterion 2 gap closed. Merge-check rerun green (`/tmp/mergecheck-fw-verify.log`, `framework:verify:core` 895 s, zero failed steps). Re-ran `hooks-verify-chain` (3 pass), `hooks:parity` (17 pass), `contracts:verify` (ok) on the rebased head — all exit 0.

No new blocking findings; the repair touched no code. Earlier Nits stand.

**Verdict: nits**
