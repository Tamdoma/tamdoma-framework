# Review A — manual-phase-close

Base: `b800b57920d74f10898f0f475bb6433efe9086f9` (origin/main)
Reviewed head: `b5a10c97423a65229a5d37541054a1553aba5b27`

## Verdict: ready

## Evidence reviewed

- Full diff `b800b579..b5a10c974`: 10 files, +730/−41. Ten `skill: manual` phases flipped `checkpoint: false → true` (4× project-init, 3× seo-audit-call, fixture-setup, pr-final-review, consumption-finalize), matching Phase-Index `No→Yes` and `**Checkpoint:** No→Yes` prose flips, and the three website Phase-0 action lists drop the `/admin-project-init`, `/admin-activate-workspace`, `/admin-select-blueprint` steps while keeping business-input setup.
- `git grep 'skill: manual' -A1 | grep 'checkpoint: false'` on head: no manual+false pairs remain; `pr-blepsis-recording` and `fixture-final-check` legitimately keep `checkpoint: false` as non-manual phases.
- `blueprint-call.md`: Drive step 2 and step 8 and Abort Rule all name `CHECKPOINT OVERRIDE: SKIP` as the operator's own answer on the caller's armed gate; step 8 ties approval to after the return — criterion 5's "approval comes only after the return" and criterion 6's "the parent never gives it" both hold.
- `data-led-pr-campaign.md`, `technical-seo-fix.md`, `fixture-extension-proof.md` carry no Phase-Index table or `**Checkpoint:**` prose, so frontmatter-only diffs are correct.
- Live doc surface: `orchestrator.md:85` and `journey-strategy-buildout/extension.md` pointer text for `blueprint-call.md` still describes it accurately; no other doc names a behavior the diff changed. `contracts:verify` ran inside `check cheap: 0`.
- AREA.md files: none in the diff.
- Tests: `manual-phase-close.test.ts` (12 scenario tests) drives entry, arming, approval/skip, excursion and worker-phase completion against the real shipped blueprint files on a temp git root; cadence file's `manualCheckpointViolations` audits every blueprint file live and on a planted blueprint. Coverage maps 1:1 onto done-criteria 1–7.
- Committed proof on the reviewed head: `check leaf-tests-isolate-2: 0` (20/20), `check cheap: 0`, `verify leaf b5a10c97: green`. Report `implementation/report.md` records commands, commits and known limitations accurately.
- Test-Change trailers in range: 4 commits, each cites its source — real machinery output (lease root path, completion-time arming, record purge on auto-advance, canonical shared-deliverable path, `opened_at <= phase_entered_at` refusal) or the audit addition; no existing expectation weakened, only the new file's own fixture corrected.
- Plan conformance: units U1–U4 landed as planned; delegation mode `subagents` honored; worker worktrees removed.

## Findings

### Nits

- **N1 — Plan lacks an Implementation-notes line for the machinery facts.** During implement, `plan.md` gained no `## Implementation notes` entry naming the two constraints the workers surfaced (session lease is root-scoped at `.spec/orchestrator/session-lease.json`; non-manual checkpoints arm at verified completion, not entry). Consequence today: a future reader re-derives them from `implementation/report.md` and test comments instead of the plan. Deferred because the facts are fully recorded in the report and in test comments; promotion evidence would be a second leaf hitting the same discovery.
- **N2 — `2cdebed15`'s Test-Change trailer describes an entry-arms assertion the final file doesn't have** (it asserts no gate at entry; `b5a10c974`'s trailer corrects it). History-only imprecision; trailers document each commit's own change, and the later trailer carries the accurate final statement.

### Fixes

None.

## Operator actions

None.
