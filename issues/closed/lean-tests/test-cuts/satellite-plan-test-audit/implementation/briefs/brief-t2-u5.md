# Unit brief T2-U5: audit — satellite lifecycle: discard + decommission + replay specs/fixtures

Read first: `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-plan-test-audit/implementation/audit-common.md` — it is part of this brief and holds the verdict rules, exact table format, plant procedure, lessons, do-not list, working environment and report shape. Then `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-plan-test-audit/plan.md` for the wave context.

## 1. Goal

Produce the verdict table `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-plan-test-audit/implementation/verdicts/t2-u5.md` for the files below — one verdict per test case, exact format per audit-common.md, evidence-backed. Plan decisions D4, D5, D6, D13, D17, D19.

## 2. Acceptance criteria

1. The table exists at the path above, parser-clean per audit-common.md's format section, covering every test case of every file.
2. Every verdict row: valid code, one-line reason; DUP/CAUGHT rows carry `| catcher:` + `| plant:`; risk-area deletes carry `| risk:` + `| plant:`; file headers carry `resources:` and `scriptline:`.
3. Baseline: each file run once green (or its current failure recorded and diagnosed) before your verdicts, cited by run-check log. A file that cannot run standalone gets a source-derived inventory with the reason recorded in the table header line as a comment row below it.
4. No test written or edited, nothing committed, only the table written.

## 3. Read-first list

- audit-common.md and plan.md (above)
- `.claude/skills/admin-satellite-network-decommission/test/run-fixtures.ts` and `shutdown-proof.ts` — the two custom runners (D13).
- `.claude/workflow/scripts/run-satellite-live-replay.ts` — the trial runner the specs need (read-only context; you never verdict it, it is outside the leaf).
- `.claude/workflow/AREA.md` lines about the live replay.
- `.claude/skills/admin-satellite-discard/SKILL.md`.

## 4. Files, ownership, ordering

Owned files (repo-relative):

1. `.claude/skills/admin-satellite-discard/test/body-binding-gate.test.ts`
2. `.claude/skills/admin-satellite-discard/test/discard-update.test.ts`
3. `.claude/skills/admin-satellite-discard/test/edge-cases.test.ts`
4. `.claude/skills/admin-satellite-discard/test/intent-approve.test.ts`
5. `.claude/skills/admin-satellite-discard/test/late-case.test.ts`
6. `.claude/skills/admin-satellite-discard/test/refusals.test.ts`
7. `.claude/skills/admin-satellite-discard/test/restart.test.ts`
8. `.claude/skills/admin-satellite-network-decommission/test/delete-worker-hosting.test.ts`
9. `.claude/skills/admin-satellite-network-decommission/test/link-resolution.test.ts`
10. `.claude/skills/admin-satellite-network-decommission/test/shutdown-proof.test.ts`
11. `.claude/workflow/scripts/e2e/satellite-live-replay.spec.mjs`
12. `.claude/workflow/scripts/e2e/satellite-update-replay.spec.mjs`
13. `.claude/workflow/scripts/fixtures/satellite-update-replay/fixtures-verify.test.ts`

You own no other path. Units running beside you own the other files — never read verdicts into their files and never cite their files as catchers. Nothing must land before you; you are in wave 4. The commit A created your worktree at: e6e6ec18ec0797941731736245c6675730b4d8dc

## 5. Do-not, reasons and exceptions

Exactly as audit-common.md's do-not list: audit-only, no edits, no deletes, no commits, no stash, unattended commands only, no process kills by pattern, no subagents. Exceptions: a revised brief from A only.

## 6. Ordered steps

1. Read audit-common.md, plan.md, your files whole, plus the product source they exercise.
2. Verify node_modules in your worktree (per audit-common.md) — install under the flock if missing.
3. Baseline runs (commands in section 7). Record wall time for anything minutes-sized.
4. Inventory exact case titles per file; write the table skeleton.
5. `git log --follow --oneline` per file for regression-guard evidence.
6. Verdict pass, then plants per the plant procedure.
7. Complete and self-check the table; report; delete your scratch root.

Advisory size: 13 files, 1,623 lines, ~61 cases.. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

- `cd <worktree> && akrogon run-check --name {unit}-base-body-binding-gate -- bun test --isolate ./.claude/skills/admin-satellite-discard/test/body-binding-gate.test.ts`
- `cd <worktree> && akrogon run-check --name {unit}-base-discard-update -- bun test --isolate ./.claude/skills/admin-satellite-discard/test/discard-update.test.ts`
- `cd <worktree> && akrogon run-check --name {unit}-base-edge-cases -- bun test --isolate ./.claude/skills/admin-satellite-discard/test/edge-cases.test.ts`
- `cd <worktree> && akrogon run-check --name {unit}-base-intent-approve -- bun test --isolate ./.claude/skills/admin-satellite-discard/test/intent-approve.test.ts`
- `cd <worktree> && akrogon run-check --name {unit}-base-late-case -- bun test --isolate ./.claude/skills/admin-satellite-discard/test/late-case.test.ts`
- `cd <worktree> && akrogon run-check --name {unit}-base-refusals -- bun test --isolate ./.claude/skills/admin-satellite-discard/test/refusals.test.ts`
- `cd <worktree> && akrogon run-check --name {unit}-base-restart -- bun test --isolate ./.claude/skills/admin-satellite-discard/test/restart.test.ts`
- `cd <worktree> && akrogon run-check --name {unit}-base-delete-worker-hosting -- bun test --isolate ./.claude/skills/admin-satellite-network-decommission/test/delete-worker-hosting.test.ts`
- `cd <worktree> && akrogon run-check --name {unit}-base-link-resolution -- bun test --isolate ./.claude/skills/admin-satellite-network-decommission/test/link-resolution.test.ts`
- `cd <worktree> && akrogon run-check --name {unit}-base-shutdown-proof -- bun test --isolate ./.claude/skills/admin-satellite-network-decommission/test/shutdown-proof.test.ts`
- `.claude/workflow/scripts/e2e/satellite-live-replay.spec.mjs` is a Playwright spec needing writer-provided evidence env (see unit notes) — baseline by source read unless the note says otherwise.
- `.claude/workflow/scripts/e2e/satellite-update-replay.spec.mjs` is a Playwright spec needing writer-provided evidence env (see unit notes) — baseline by source read unless the note says otherwise.
- `cd <worktree> && akrogon run-check --name {unit}-base-fixtures-verify -- bun test --isolate ./.claude/workflow/scripts/fixtures/satellite-update-replay/fixtures-verify.test.ts`

Plants: exactly per audit-common.md, scratch root `/home/ivan/.akrogon/scratch-satplan-t2u5`.

## 8. Done-when, evidence and report

Per audit-common.md's report section, plus: verdict counts per code per file, and files verdicted whole-file-delete vs partial vs all-keep.

## 9. Unit-specific notes

- You own the leaf's most wiring-anomalous files: both e2e specs are run by NO script lane (scripts exist but are wired nowhere — not in any verify lane, not in verify-on-demand.txt). Their env contract requires `SATELLITE_REPLAY_EVIDENCE_DIR`/sites JSON written by `run-satellite-live-replay.ts` trials — NOT reproducible from committed inputs. Do not attempt a live baseline; inventory from source, record the unrunnable reason, and verdict on evidence: what do they uniquely guard (status codes/links/404/console of replayed dists) vs what the chain spine covers. Your verdicts drive F1's wiring decisions.
- `shutdown-proof.test.ts` is a 23-line single-case file asserting the shutdown-proof runner passes; `shutdown-proof.ts` itself is a custom runner — the pair's redundancy or value is exactly the kind of judgment this leaf exists for.
- Decommission tests exercise teardown of worker hosting — data-loss risk area; delete verdicts there need plants.
- `fixtures-verify.test.ts` verifies the satellite-update-replay fixture tree — judge whether it guards the fixtures' usability or just re-asserts their bytes.
- For the discard files: refusal cases (refusals.test.ts, reject-branch is in another unit) guard destructive-update safety — usually strong KEEPs; happy-path scaffolding less so.
