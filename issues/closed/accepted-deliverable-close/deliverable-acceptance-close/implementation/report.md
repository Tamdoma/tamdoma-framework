# Implementation report: deliverable-acceptance-close

Slot A implement pass, 2026-11-20. Serial-solo run (plan D11): one unit holds every owned path, `implement: subagents` overridden by the serial rule — no workers, no sub-briefs.

## Branch and base

- Refreshed onto current main before the first unit: fetched origin, rebased `deliverable-acceptance-close` onto `origin/main`. Prior base/head `63828a52f3`/`25e791bdfc`, new base `3695f13851`, replayed test commit to `ceb5b8445c`. `AKROGON_BASE` now `3695f13851`.
- Committed head: `262cf59831` (clean worktree at handoff).

Commits on the leaf branch:
- `ceb5b8445c` test(deliverable-acceptance-close): plan.synthesis criterion tests (from plan.synthesis; `Test-Change:` trailers on the three files)
- `5baf3af30f` test(deliverable-acceptance-close): correct two planned expectations (`Test-Change:` trailers citing the real output)
- `262cf59831` feat(deliverable-verification): excuse accepted deliverable failures through close

## Changed files and reasons

- `.claude/hooks/infrastructure/deliverable-verification.ts` — `ObligationFailure.read` (repo-relative path + sha of the regular file a check read); shared `obligationCandidates` walk and `scannedArtifact` helper; check 1/2/4/5 pushes carry `read` where a regular file was scanned; `recordDeliverableOutcome` gains required `handoff`/`handoffPath`, binds every problem (`artifacts` from `read`, `attempt` from the handoff triple mirroring `problemRecordContext`), and returns the saved problems.
- `.claude/hooks/posttool/posttool-core.ts` — hoists `dispatchKey`; captures the returned problems; the `!passed` block is skipped when every recorded problem is accepted-current under `residueDisposition(state, id, readResidueFreshness())`; the excused run falls through to shared promotion and returns `finalize-ready`/`skip` with no `verification` field.
- `.claude/hooks/userprompt/userprompt-controls.ts` — `deliverableRefusal` passes `handoff` and `handoffPath: latest.windowKey` so Approve records the same binding object the completion path wrote.
- `.claude/hooks/tests/*` — only the two wrong-expectation corrections above; no other test change this pass.

## Proof results (commit each ran on)

- Criterion 1: `check c1-proof: 0` — `check-c1-proof-1795207836634-492233.log`, 3/3 pass on `5baf3af30f`+product (head `262cf59831` code, run pre-commit). Printed recheck closes: phase `finish`, promotion.yaml + promoted-to.txt, exactly one commit carrying `site/output/pack.json` bytes, one recorded acceptance; final-step record `passed` + `verified_units ['unit-a']` at `completed`; checkpoint arms `awaiting_user` + record `passed`.
- Criterion 2: `check c2-proof: 0` — `check-c2-proof-1795207842942-500305.log`, 7/7 pass on `262cf59831`. All seven states still block VERIFICATION_FAILED.
- Criterion 3: `check c3-placeholder-proof: 0` — `check-c3-placeholder-proof-1795207846596-508117.log` on `262cf59831`, binding key `deliverables/batch/rel-todo.md` with the file's sha; the same-handoff/no-second-answer part is proven by the c1 case (corrected command below).
- Criterion 4: `check c4-proof: 0` — `check-c4-proof-1795207899844-575392.log`, 2/2 pass on `262cf59831`. Missing-file Approve approves with no second answer (binding asserted); moved-file Approve refuses naming phase + path, one fresh acceptance on the re-recorded `{}` binding clears.
- Criterion 5: `check c5-proof: 0` — `check-c5-proof-1795207847586-510704.log` on `262cf59831`. Excused run blocks naming `shared-promotion-failed`, foreign shared payload untouched.
- Criterion 6: `check c6-proof: 0` — `check-c6-proof-1795207916356-591271.log` on `262cf59831`. Missing required artifact still blocks.
- Touched-file run: `check touched-files: 0` — `check-touched-files-1795207942585-594655.log`, 90/90 pass (all planned + all existing tests in the three files).
- Adjacent suites: `check adjacent-suites: 0` — `check-adjacent-suites-1795207965322-634396.log`, 131/131 pass across deliverable-notice, posttool-skill, userprompt-controls, shared-promotion, residue-triage, residue-disposition-branches, checkpoint-approval-skill, checkpoint-skip, effort-failures.
- `akrogon verify` on committed head `262cf59831`: **green** (checks.cheap: install + own-modules guard + framework:verify:cheap incl. hooks:typecheck).
- Wall time: all commands seconds; the only minutes-size command was `akrogon verify` (~5 min).

## Proof-command correction (criterion 3)

Recorded in plan.md `## Implementation notes` N1: old pattern named a folded test that was never committed; corrected to `deliverable-verification problems are all accepted|placeholder failure under an output root`. Guard evidence: same cases run (none dropped); deliberate break still fails (c1-c3-c5-red and te1-excuse-no-bindings logs).

## Test corrections (Test-Change rule)

- `promotion-recheck.test.ts`: moved the single-acceptance assertion before the printed recheck — post-close `residue_acceptances` is swept to 0 by `deleteBlueprintPhaseRecords` on the phase advance (real output).
- `userprompt-deliverable-gate.test.ts`: the moved-file seed now runs the real `runDeliverableVerification`/`recordDeliverableOutcome` over a placeholder obligation so `bindings.artifacts` binds the scanned sha; the fabricated `seedFailure` row bound `{}` both times and could never void (real output: first Approve wrongly printed `Checkpoint approved`).

## Known limitations / unverified

- Design's held disagreement preserved: `openDeclaredOutputWindow` can re-admit an identical handoff with a new `opened_at`; `bindings.attempt` cannot tell the admissions apart, so an answer on the first excuses the second over unchanged bytes. Unanswered by design; criterion 3 locks the kept-answer behavior.
- Every deliverable acceptance recorded before this leaf voids once (new `bindings` field; fail-loud by design D8).
- No unverified done-criteria. No credentials: `env_names: []`, no `Missing:` lines, no grants/consumers, no paid or live operations — grant-count lines: none needed.
- `merge_checks` deliberately not run: reserved for the merge turn's `akrogon verify --attempt <id>`.

## check.fix pass (2026-11-20, F1)

B's check.review repaired F2 itself (`c82045ee9f`/`b5581029a6`) and handed F1 to A: Approve treats valid promoted files as missing (D7's local-only scan).

Refresh: rebased onto `origin/main` `5364afd815` before the repair. Prior base/head `3695f13851`/`262cf59831`; handed-off head after replay `a4e712fa7` on base `5364afd815`. `AKROGON_BASE` now `5364afd815`.

Plan correction: `plan.md` `## Implementation notes` N3 corrects D7 — `deliverableRefusal` derives `promotion` from `validatedPromotionRoots(deliverable_dir)` exactly as `evaluateVerificationDisposition` does and passes it to `runDeliverableVerification`; `residue-triage.ts` untouched, criterion-4 outcomes preserved (recorded with the executable check). No locked brief/design text changed — the design's exclusion was "no promoted-path remap in residue-triage.ts".

Repair commits on the leaf branch:
- `aafa489815` test(deliverable-verification): reproduce promoted-sibling Approve refusal (`Test-Change:` trailer citing the operator action source)
- `a4e712fa7` fix(deliverable-verification): resolve promoted roots in checkpoint Approve

Reproduction evidence:
- `check f1-repro-red: 1` — `implementation/check-f1-repro-red-1795208723670-1088823.log`: on the handed-off head, `A` after real promotion refused naming `draft.md` **and the healthy `valid.md`**; gate stayed `awaiting_user`. Exact F1.
- `check f1-repro-fixed: 0` — `implementation/check-f1-repro-fixed-1795208748041-1116108.log`: on `a4e712fa7` the refusal names only `draft.md`, phase `promote`, gate armed; one fresh acceptance via `acceptProblems` clears it (`Checkpoint approved`, gate gone).

Reruns after the repair (all on `a4e712fa7`):
- `check c4-recheck: 0` — `check-c4-recheck-1795208752276-1120149.log`, 10/10 in `userprompt-deliverable-gate.test.ts` (both criterion-4 cases pass: missing-file approve, moved-file refuse→fresh-accept).
- `check touched-rerun: 0` — `check-touched-rerun-1795208776522-1122796.log`, 92/92 across the three files.
- `check adjacent-rerun: 0` — `check-adjacent-rerun-1795208796810-1148885.log`, 63/63 (userprompt-controls, checkpoint-approval-skill, checkpoint-skip, posttool-skill, shared-promotion).
- `akrogon verify` on `a4e712fa7`: first run **red** — `test:satellite-fixture-network` killed by SIGKILL (exit 137), a suite with no plausible cause in this diff (verify log: `~/.akrogon/verify-passes/` receipt for the red run). Retry of the same command on the same head: **green** — marked `inconsistent` per the red-check rule; leaf's own proofs all pass on the head.
- Other criteria: unchanged by this repair (B replayed criteria 1–3, 5–6 green on `0e799d53dc`; the F1 diff touches only `userprompt-controls.ts` beyond that head and the reruns above cover the touched inputs).

## Docs

Plan's docs checklist held: `.claude/hooks/AREA.md`, `residue-triage.md`, `phase-lifecycle.md`, `validation.md` unchanged — the leaf extends which residue the existing printed-recheck path closes; no documented claim went stale.
