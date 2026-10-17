# Design: output-dirs-after-admission

## Binding decisions, verbatim
Source chart: issues/chart/agent-latitude (CHART.md, INTAKE.md, no GitHub identity). Each binding that applies to this leaf follows verbatim. Line numbers inside the verbatim text are from 2026-10-16 at main 1f2201dea, and the plan locates each place by function name.

Exclusions for this leaf: check retirement 1 belongs to block-ledger and check-defect-statements, 2 and 3 are operator and akrogon work, 4.1 belongs to outcome-delivery. Admission 1.2 is copied because it keeps output paths, the declared-output window and the slot claim unchanged between the pilot arms; every other admission item belongs to new-rules-pilot.

### Fork: Check retirement (issues/chart/agent-latitude/forks/check-retirement.md), item 4.2 only

#### Taken
2026-10-16, operator: "1a | 2a | 3a |" (after one plain re-explanation).
4. Settled without a question (A,B,C after rebuttals):
   2. Output directories (`.claude/hooks/pretool/pretool-skill.ts:315-339`) are created after admission and after the declared-output window is set (`:369`, `:380-386`), before the worker starts; if setting the window needs the parents, authorization and preparation are separated; a failure releases this attempt's slot claim and window and reports the error; existing directories are never deleted.

### Fork: Admission (issues/chart/agent-latitude/forks/admission.md), item 1.2 only

#### Taken
2026-10-16, operator: "1a | 2a | 3a | 4a" (after one plain re-explanation).
1. 1a: thin admission on the receiving procedure's own contract (A,B,C after rebuttals).
   2. Kept unchanged in both pilot arms: lease, pending reconcile, effort pin, host-version floor, resume and retired dispatch, DONE-log collision, output paths and the declared-output window, slot claim, checkpoint and user-phase gates, phase sequence, browser-path policy, operator invariants, dispatch-time fit (context build and page budget), the skill-side identity, target and approval checks (`deploy-core.ts:2155-2172`, `setup-core.ts:622-625`), and the `deploy_action` pin (enum check `validate-handoff-schema.ts:972-975`, test `validate-handoff-schema.test.ts:4302-4320` stays green; removing the flatten must not widen a route's pin to the skill-wide action set).

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf:
- The product is hook behavior, proven at the hook boundary: the Skill pretool hook run on recorded handoff input in a temporary repository, with the directories, slot claim and window read back from disk and hook state.
- Criteria 1 and 3 are negative cases written at charting. One deliberate break (creating directories before enforcement again) turns criterion 1 red.
- No machinery is added. The existing hook test runner and fixtures are used.

## Leaf architecture
Owned surfaces: `runAdmission` in `.claude/hooks/pretool/pretool-skill.ts`. Today's order (2026-10-16, 4eb9edec6): effort guard (`evaluateDispatch`, block record), host version (`evaluateHostVersion`), resume and retired dispatch checks, log collision (returns a block with an empty message), output directory creation (`fs.mkdirSync`, an outside-repo path warns and skips, a mkdir error warns and continues), slot claim (`claimSlotDispatch`), the effort-guard allow record, `runEnforcement`, release of the slot on an enforcement block, `openDeclaredOutputAuthority` (`.claude/hooks/pretool/declared-output-window.ts`), `storeExpectedPin`, allow. The catch releases the slot but not the window.

Target order: the existing order with directory creation moved, nothing else (B): effort guard, host version, resume and retired dispatch, log collision, slot claim, the effort-guard allow record, `runEnforcement` (a block releases the slot, as today), `openDeclaredOutputAuthority`, the directories, `storeExpectedPin`, allow. Slot arbitration keeps its place (admission 1.2). A failure after the slot claim releases the slot (`releaseSlotDispatch`), closes the window when it was opened (`closeDeclaredOutputWindow` in `.claude/hooks/infrastructure/hook-state-tracking.ts`) and refuses with the error.

Consumers of the changed state:
- The skill worker writes into the directories after the hook allows. The comment above the creation ("so skills can write into them") holds after the move, since the worker starts after the hook returns.
- `openDeclaredOutputAuthority` may resolve or record the output paths. Open for the plan: whether it needs the directories to exist; if so, split authorization (record the window) from preparation (create the directories) as check retirement 4.2 says.
- `closeDeclaredOutputWindow` is called today from `skill-completion.ts`. Open for the plan: that closing the window from the admission failure path leaves no state the completion path then trips on.
- The effort-guard allow record is written before enforcement and says `slot_claimed: true` even when enforcement then blocks. This leaf does not change that record (block-ledger keeps it as is).
- block-ledger, a separate leaf, adds block lines to the same function's refusal paths. The two touch the same function and are independent; whichever merges second rebases.

Exclusions: what admission checks (new-rules-pilot); block lines (block-ledger).

Open for the plan:
- Whether `storeExpectedPin` can fail after the window opens, and that such a failure takes the same release path.
- Whether any enforcement rule reads the output directories, which would need them before `runEnforcement`. (A)
