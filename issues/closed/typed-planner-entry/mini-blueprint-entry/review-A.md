# Review A: mini-blueprint-entry (check.review, initial)

Base reviewed: `aeb0b7f825` (AKROGON_BASE). Head reviewed: `7ec8aee5c` (two commits: `71189af22b` planned tests, `7ec8aee5c` implementation; the implementation commit was amended twice, messages only — trailers — tree identical to `927b66e62`).

Verdict: **nits**.

## Diff read (11 files)

`git diff aeb0b7f825..HEAD`: new `.claude/skills/admin-mini-blueprint/SKILL.md`; `mini-blueprint-plan.md` gains `## Planner Log Location` between Route Resolution and Malformed Plan Recovery, Session-Crash Resume step 1 repoints; `admin-select-extensions/SKILL.md` three references renamed to `/admin-mini-blueprint`; `skill-shape-contract.md` `lane` paragraph re-scoped to dispatched skills plus one paragraph on the inline dispatching-entry shape; `commands.md`, `llm-context.md`, `context-loading-coverage.md` (regenerated), `skill-effort-pins.test.ts`, `extension-selection-flow.test.ts`, `typed-entry.test.ts`, `mini-blueprint-entry.test.ts`. No `AREA.md` in the diff. `typed-entry.ts`, the planner skill, `invoke-contract.md`, `handoff-drafting.md`, `contracts-verify.ts` untouched, as the design requires.

## Judgments against criteria

- **Criterion 1**: new `typed-entry.test.ts` case asserts registry `argumentKind: positional` for the entry, `expectPass` for `/admin-mini-blueprint <text>`, `expectBlock` naming "Skill tool" for `/admin-design-mini-blueprint`. Green at `check-u1u2-targeted-tests-r3`. The deliberate-break record `check-break-c1-handoff-kind` stands from planning.
- **Criterion 2**: `mini-blueprint-entry.test.ts` parses `## Planner Log Location` off the live runbook, builds both locations from two slugs, and requires `decideSpecPath.allowed === true` plus `decideSkillOutputPath` unblocked — no path literal of its own is asserted into the judges; resolver drafts with `--existing-handoff` run green in workspace and no-workspace roots.
- **Criterion 3**: the hostile text `"add a page"\n../../.spec/config.md` reaches `draft_handoff.inputs.operator_prompt` byte-for-byte via JSON parse; `log_path`, `objective`, `mode`, `id` unchanged; no extra input keys. Break mechanism `check-break-c3-overlay-interpolation` recorded at planning.
- **Criterion 4**: SKILL.md names `mini-blueprint-plan.md` and the `Skill` tool; runbook `## Plan Approval` (line 33) precedes `## Handoff Construction` (line 54); green.
- **Criterion 5**: `contracts: ok` (`check-c5-contracts-verify`), coverage `--check` clean (101 skills), `hooks:verify` exit 0 — the 10 known-red base failures did not reproduce in this clean worktree, better than the plan's floor; `cheap` green via `akrogon verify`.
- **Doc surfaces**: commands.md, llm-context.md rows match the skill; `admin-select-extensions` refusal now names a typeable command, other claims unchanged; every pointer in SKILL.md and the runbook section resolves against live files (invoke-contract Step 5, handoff-drafting.md, `--existing-handoff` at handoff-resolver.ts:1251/1279).
- **Red-check judgment**: `check-u1u2-targeted-tests` and `-r2` were red; cause was inside the leaf's own diff (two test-side bugs: section-slice truncation on the inline `## ` token; inverted `blocked` assertion). Both corrected in-test with a `Test-Change` trailer citing the real failing output — A's cited-expectation exception, satisfied. r3 is green on the same head's test content.
- **Count/lane**: `implementation/` holds every recorded run (`check-*` logs match report claims); no covered operation launched; no paid calls; `env_names: []`. The two red runs are explained by the trailer, not inconsistency.

## Findings

### Fixes

None.

### Nits

**N1 — `report.md` cites the pre-amend SHA.** The report's "Commands run" line records `akrogon verify` green on `927b66e62`; the branch head after the two trailer amends is `7ec8aee5c` (identical tree). Deferred: the receipt is traceable (`git log` shows the amend chain), the verified content is byte-identical, and merge's `akrogon verify --attempt` re-proves whatever head lands. Promote if merge is ever performed without a head verify.

**N2 — Shape-contract assertions in the docs test are trivially true.** `assertContains(SHAPE_CONTRACT, 'positional')` and `('dispatch')` match pre-existing text (lines 79, 5, 73 …), so deleting the new paragraph would leave them green. Deferred: criterion 5's contract aspect is still exercised by `contracts:verify` and the pins test; the docs assertions exist only to catch a forgotten doc row, which the commands.md/llm-context.md assertions do genuinely cover. Promote evidence: asserting on a phrase unique to the new paragraph, e.g. `inline dispatching-entry`.

**N3 — Frozen-test sha1 staleness question.** `state.yaml` recorded sha1s for the two planned test files at the plan→implement move; `mini-blueprint-entry.test.ts` was then corrected under the trailer exception, so its recorded hash no longer matches HEAD. No guard flagged it at `check.review`, so either nothing re-reads those hashes or the check tolerates the exception. Deferred: no observable consequence today; worth confirming with lifecycle maintainers whether the pin is meant to be re-checked later or amended with the correction. Promote if a later phase gate fails on hash mismatch.

## Verification evidence kept

- `check u1u2-targeted-tests-r3: 0` — 28 pass/0 fail across the four touched test files.
- `check c5-contracts-verify: 0` (`contracts: ok`), `check c5-coverage-check: 0`, `check hooks-verify: 0`.
- `akrogon verify` → `verify leaf 927b66e62b: green` (tree-identical head `7ec8aee5c`); `check-cheap` + `check-setup` logs under `implementation/`.
- Break records from planning (`break-c1`, `break-c3`, `break-c4`, `break-c5`) and base captures retained in `implementation/`.
