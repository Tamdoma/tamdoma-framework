# U4 sub-brief — flip ten manual phases to checkpoint: true

Worktree: `/home/ivan/.akrogon/worktrees/framework/manual-phase-close-u4` (created detached at leaf HEAD `7e82c7b524e03d6377d933ba1818d2908e2674eb` by A).
Leaf: manual-phase-close, unit U4 of plan.md. Plan decisions covered: D1–D7, D9, D11.

## 1. Goal

Every `skill: manual` phase in the shipped blueprints becomes a checkpoint so `armManualCheckpointGate` arms an operator gate on phase entry and advance — the `seo-fix-call` precedent, applied to the ten phases that still carry `checkpoint: false`. Seven blueprint files change; no hook code changes.

## 2. Numbered acceptance criteria

1. The ten phases flip `checkpoint: false` → `checkpoint: true`:
   - `project-init` in `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` (phase-index `No` → `Yes` and Phase-0 prose `**Checkpoint:** No` → `Yes`)
   - `project-init` in `.claude/workspaces/website/blueprints/ecommerce-website.md`, `local-business-website.md`, `national-brand-website.md` (same index + prose flips)
   - `fixture-setup` in `.claude/workspaces/global/blueprints/fixture-extension-proof.md` (index + prose flips)
   - `pr-final-review` in `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` (index + prose flips)
   - `consumption-finalize` in `.claude/workspaces/website/blueprints/technical-seo-fix.md` (index + prose flips)
   - `seo-audit-call` in `.claude/workspaces/website/blueprints/ecommerce-website.md`, `local-business-website.md`, `national-brand-website.md` (index + prose flips)
2. The Phase-0 prose of the three website blueprints drops the step telling the operator to run `/admin-project-init`, `/admin-activate-workspace`, or `/admin-select-blueprint` (the caller already did), while keeping the business-input file-creation actions. Landing's Phase 0 has no such step — verify, don't add one.
3. A git grep finds no remaining `checkpoint: false` under `.claude/workspaces/**/blueprints/`.
4. The planned scenario suite goes green on your commit except the single `C6 runbook` test, which stays red until U3's runbook edit lands — report it expected-red.

## 3. Read-first list

- The seven blueprint files above (each is a markdown blueprint with a Phase Index table plus `### Phase N:` sections carrying `- **Skill:`, `- **Type:`, `- **Checkpoint:**` bullets).
- `.claude/workspaces/website/blueprints/*.md` Phase 0 prose — the pre-entry command step lives there.
- `.claude/workspaces/seo/blueprints/technical-seo-audit.md` `seo-fix-call` — the existing `checkpoint: true` precedent.
- `.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts` — `manualCheckpointViolations()` and `EXPECTED_CHECKPOINTS` show exactly what the gate expects.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths: the seven blueprint files only. U3's worker edits only `blueprint-call.md`; no shared paths. Consumed output: none.

Mechanics:

- In each file's Phase Index table, change the named phases' `**Checkpoint**`/`Checkpoint` column `No` → `Yes`.
- In each `### Phase N` section, flip `- **Checkpoint:** No` → `- **Checkpoint:** Yes` on the named phases only; leave non-manual phases' `No` values untouched.
- Flip each named phase's frontmatter block `- checkpoint: false` → `- checkpoint: true`.
- In `ecommerce-website.md`, `local-business-website.md`, `national-brand-website.md` Phase 0 prose: remove the step instructing the operator to run the three `admin-` commands, keeping every business-input creation action; renumber or re-word only as needed to keep the steps coherent.
- `seo-audit-offer` already carries `checkpoint: true` in the three website blueprints — do not touch it (plan D6).

## 5. Do-not, reasons and exceptions

- Do not edit any test file: planned tests are locked; a red test that your correct edits do not turn green is a mismatch returned to A, never a test edit; the exception is a revised brief from A.
- Do not flip `checkpoint:` on any phase not named in criterion 1: non-manual `checkpoint: false` values are valid and the audit must keep reporting zero violations without collateral flips; the exception is a revised brief from A.
- Do not touch `data-led-pr-campaign.md` or `technical-seo-fix.md` Phase-0 prose: their project init differs; scope is the named flips only; the exception is a revised brief from A.
- Do not reformat untouched table rows or sections: minimal diff keeps review honest; the exception is a revised brief from A.
- Restated: ten mechanical flips plus the three Phase-0 prose drops, nothing else; any surprise returns a mismatch with evidence.

## 6. Ordered steps

1. Run `bun install --frozen-lockfile --backend=copyfile` in your worktree.
2. `git grep -n 'checkpoint: false' -- .claude/workspaces` to enumerate every site; confirm it matches criterion 1's ten phases and no more.
3. Edit the seven files per section 4.
4. Re-grep to confirm zero `checkpoint: false` remains under blueprints.
5. Run the targeted tests (section 7); everything except `C6 runbook` must be green.
6. Commit the seven files in one commit.

Advisory size: 7 files, well under 30 turns.

## 7. Commands

```sh
cd <worktree>
bun install --frozen-lockfile --backend=copyfile
akrogon run-check --name 'u4-scenarios' -- bun test --timeout=60000 .claude/hooks/tests/manual-phase-close.test.ts
akrogon run-check --name 'u4-cadence' -- bun test --timeout=30000 .claude/hooks/tests/blueprint-checkpoint-cadence.test.ts
```

`u4-scenarios` is expected to exit 1 with exactly one failing test (`C6 runbook`); `u4-cadence` must exit 0. Cite both `check` lines.

## 8. Done-when, evidence and report

Done when: all ten flips plus the three prose drops are committed, `u4-cadence` exits 0, and `u4-scenarios` shows only `C6 runbook` red.

These commits change no file matched by `src/test-files.ts` path rules (blueprints are `.md` data), so no `Test-Change:` trailer applies.

Commit: `46176e999` (7 files, 27 insertions, 36 deletions, no co-author trailer).

Changed files and reasons:
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` — `project-init` frontmatter `checkpoint: false` -> `true`; Phase Index row `No` -> `Yes`; Phase 0 `- **Checkpoint:** No` -> `Yes`.
- `.claude/workspaces/website/blueprints/ecommerce-website.md` — `project-init` and `seo-audit-call` frontmatter flips; Phase Index rows `0` and `6d` `No` -> `Yes`; Phase 0 `- **Checkpoint:**` `No` -> `Yes`; Phase 0 actions drop the three `admin-` command steps, remaining steps renumbered 1-2.
- `.claude/workspaces/website/blueprints/local-business-website.md` — same four edits as ecommerce (index rows `project-init`, `seo-audit-call`).
- `.claude/workspaces/website/blueprints/national-brand-website.md` — same four edits as ecommerce.
- `.claude/workspaces/global/blueprints/fixture-extension-proof.md` — `fixture-setup` frontmatter flip only; the file has no Phase Index table and no `**Checkpoint:**` prose.
- `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` — `pr-final-review` frontmatter flip only; no index table, no Checkpoint prose.
- `.claude/workspaces/website/blueprints/technical-seo-fix.md` — `consumption-finalize` frontmatter flip only; no index table, no Checkpoint prose.

Tests run:
- `akrogon run-check --name 'u4-cadence' -- bun test --timeout=30000 ./.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts` -> `check u4-cadence: 0` (8 pass, 0 fail). Log: `implementation/check-u4-cadence-1792264138371-50870.log`.
- `akrogon run-check --name 'u4-scenarios' -- bun test --timeout=60000 ./.claude/hooks/tests/manual-phase-close.test.ts` -> `check u4-scenarios: 1` (9 pass, 3 fail). Log: `implementation/check-u4-scenarios-1792264140513-51444.log`. Pass: C1 x4, C2, C4 x2, C6 abort, C6 decline. Fail: C5, C6 runbook, C7.
- Both commands need the `./` prefix on the test path; the brief's literal paths (`.claude/hooks/tests/...`) make bun report "The following filters did not match any test files".
- Violation count after the flips, using the same walker as `manualCheckpointViolations`: 10 before, 0 after.

Known limitations:
- Mismatch 1 — `C5` and `C7` are red on a correct blueprint tree; the brief predicted only `C6 runbook` red. Both fail inside the U1 fixture, not in checkpoint behaviour:
  - `seedSessionLease(ws)` writes `.spec/workspaces/<ws>/orchestrator/session-lease.json` (test lines 136-139); production reads `.spec/orchestrator/session-lease.json` (`session-lease.ts`:60-62, the path `step-commit-baseline.test.ts`:92-93 seeds). Every worker-phase progression is therefore refused with `session-lease-refused reason=unowned`; C5 fails at `getCheckpointGate()?.phase === 'seo-spider-preflight'`, C7 at `wsPhase('global') === 'fixture-evidence-review'`.
  - With the seed moved to the root path (temporary local probe, reverted, not committed) progression runs and auto-advances (`[phase-auto-advanced] Phase fixture-evidence-capture completed...`); C5/C7 then fail on `completeWorkerPhase`'s `completed_at` credit assertion, because advancing deletes the leaving phase's dispatch records by design (`hook-state-checkpoint.ts`:651-672 `deleteBlueprintPhaseRecords`). That fixture asserts credit, which only holds while progression is refused.
  - The fix belongs to U1's test file; this unit owns no hook or test path.
- Mismatch 2 — criterion 3 as written ("no remaining `checkpoint: false` under `.claude/workspaces/**/blueprints/`") is unreachable: non-manual phases legitimately carry `checkpoint: false` and the cadence test's `EXPECTED_CHECKPOINTS` lists only checkpointed phases. Satisfying it literally needs the collateral flips section 5 forbids. Satisfied the intended form instead: zero `skill: manual` + `checkpoint: false` remain.
- Criterion 1's "(index + prose flips)" applies only to the four files that have those surfaces; `fixture-extension-proof.md`, `data-led-pr-campaign.md` and `technical-seo-fix.md` have neither, so those three get frontmatter flips only.
- Landing Phase 0 verified to contain no `admin-` command step (criterion 2); nothing added.

Unverified criteria:
- Criterion 4 (`u4-scenarios` green except `C6 runbook`) — not met: `C5` and `C7` are also red, cause above. `C6 runbook` stays expected-red until U3's `blueprint-call.md` edit lands.
- Criterion 3 literal wording — see Mismatch 2.
