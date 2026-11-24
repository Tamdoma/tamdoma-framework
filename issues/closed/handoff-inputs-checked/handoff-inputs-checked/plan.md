# Plan: handoff-inputs-checked

Slot A synthesis, 2026-11-22. Sources: brief.md, design.md (locked), live tree at `handoff-inputs-checked` worktree on base `79ddb36cf2`.

## Decisions

- **D1 — one pattern, whole-value anchoring.** Add `/^\s*<filled-by-orchestrator[^>]*>\s*$/i` to `NO_FILL_VALUE_PATTERNS` in `.claude/hooks/validation/validate-handoff-schema.ts`. `[^>]*` makes the closing `>` required: `<filled-by-orchestrator>` and `<filled-by-orchestrator: free text>` match; `"<pest> exterminator"`, `"defer <filled-by-orchestrator: units> naming to the orchestrator"`, and any string with leading/trailing content do not. Rejects the broad `<...>` trap (design run-time-inputs 2a, rejected 2b).
- **D2 — the no-fill scan runs over every `inputs` value, unconditionally.** One call site in `validateHandoffSchema` (top-level flow, envelope-verified `isRecord(h.inputs)`): `validateNoFillInputValue(value, key)` for each `Object.entries(h.inputs)`; the function's existing array and object recursion covers array items and nested maps. It runs outside `validateManifestInputs`, so manifest-less skills, undeclared keys, and route-fallback manifests are covered equally. `objective`, `outputs`, `work`, `verified_inputs` and every other top-level field stay unscanned (locked exclusion).
- **D3 — remove the per-entry no-fill call from `validateManifestInput`.** The top-level scan produces the same `Invalid placeholder value for input <key>` message first; keeping the inner call would emit duplicates and imply the check is manifest-scoped. Error text is unchanged for every case that previously produced it.
- **D4 — SKILL.md phase-plan YAML: delete every `<filled-by-orchestrator...>` and `"<operator ...>"`-shaped template value.** In "Phase Plan Shape": `verify-change` phase drops `inputs.phase_handoff_path` (empty `inputs:` block removed); `final-audit` drops `inputs.deliverable_paths`, keeps `target_skill`. In "Design Request Walk": `variant-planner` keeps `client_direction` as a literal example string and drops the `variant_count`/`supplied_briefs` template lines; `content-verify` and `rendered-review` drop `inputs.phase_handoff_path`. Walk prose gains one line stating the planner sets `variant_count`/`supplied_briefs` as literals when the operator request names them, omitting them otherwise — matches the manifest (`variant_count` default 3, `supplied_briefs` optional).
- **D5 — kit/quickref.md "Phase Plan" YAML: drop `deliverable_paths` lists in `verify-copy-and-mockup` and `final-audit`; keep `target_skill`.** Existing stale `outputs.deliverable_path` examples stay untouched (design exclusion, off route).
- **D6 — mini-blueprint-plan.md "Verify-Phase Handoffs" gains a `test-audit-design-impeccable` block**: `inputs.phase_handoff_path`: path to the phase handoff being audited (mirroring the `test-verify` rule's shape). No other rule added — variant-planner/finalize inputs are filled by the generic resolver (`input-resolution.md` Step 2) and `variant-batch` by batch-lane expansion; verified below.
- **D7 — criterion-3 replay is a recorded run, not a committed check.** At implement end A runs a small inline bun script that walks the two committed trees (`handoff-inputs-checked` worktree, and a detached worktree at `AKROGON_BASE`/`main`), validates every committed JSON whose parsed `$schema` is `handoff-v1` under `.claude/hooks/tests/fixtures` and `.claude/workflow/scripts/recordings`, and lists refused files per tree. Command and outputs recorded in `implementation/report.md` via `akrogon run-check`; each run carries `CLAUDE_PROJECT_DIR` set to its own tree. No new script file is committed.
- **D8 — criterion-5 grep proves an allowed set, not an exclusion.** The committed test composes the token (`['filled','by','orchestrator'].join('-')`), walks `.claude` recursively, and asserts the only matches are `validate-handoff-schema.ts` and files under `.claude/hooks/tests/fixtures/handoff-inputs-checked/`. Composing keeps the test file itself out of the offender set — no per-file exclusion hack.
- **D9 — six committed fixtures carry every refusal/pass case** under `.claude/hooks/tests/fixtures/handoff-inputs-checked/handoffs/`, all copies/mutations of the real Buffalo `a4534fc4` handoff (client review text cut, per seed decision #820).
- **D10 — no recorder/playback machinery.** The planner doc change is model-facing input of `admin-design-mini-blueprint`, read by the reviewing seat (standing-design line); no paid call, no recording replay. The model-choice reading is not triggered: the token is a fixed literal with one right answer.

## Design-vs-brief note

None. The 2026-11-22 corrections (dropped type check, no Buffalo replay) are already reflected; nothing in the brief contradicts the locked design.

## Read-first paths

- `.claude/hooks/validation/validate-handoff-schema.ts` — `NO_FILL_VALUE_PATTERNS`, `validateNoFillInputValue`, `validateManifestInput`, `validateHandoffSchema` (call sites).
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — owner file; `handoff-inputs-checked` describe appended (live fixtures via `__dirname`, immune to the subroutine-contracts `setRepoRootOverride` mirror).
- `.claude/hooks/tests/handoff-inputs-checked.test.ts` — new leaf doc-grep file.
- `.claude/hooks/tests/fixtures/handoff-inputs-checked/handoffs/*.json` — proof fixtures.
- `.claude/hooks/scripts/validate-handoff.ts` — CLI wrapper used for live verdict probes.
- `.claude/hooks/validation/validate-handoff-fixtures.ts` — existing fixture scanner (untouched; scans `skills/*/fixtures/handoffs` only).
- `.claude/hooks/infrastructure/subroutine-registry.ts` — `resolveReceivingManifest` fallback semantics.
- `.claude/skills/admin-design-mini-blueprint/SKILL.md` — "Phase Plan Shape", "Design Request Walk", walk rules prose.
- `.claude/skills/admin-design-mini-blueprint/kit/quickref.md` — "Phase Plan" YAML.
- `.claude/workflow/orchestrator/mini-blueprint-plan.md` — "Verify-Phase Handoffs".
- `.claude/skills/write-review-copy/SKILL.md` — manifest used by the proof handoffs (`unit_ids` array, `writer_brief_section` optional string).
- `learnings/LESSONS.md` — applied: `bun test` needs `./` prefix; leaf artifacts live in the issues tree, not the worktree; `expect(actual, message)` prints message on failure only; count `Test-Change:` trailer paths carefully.

## Interfaces

- `validateNoFillInputValue(value, key)` — already exported; reused as-is, no signature change.
- `validateHandoffSchema(handoff, invokedSkill?, context?)` — gains the unconditional inputs scan; return shape unchanged.
- `enforcement/rules/handoff-schema.ts` (pretool) and `hooks/scripts/validate-handoff.ts` import the same module — both inherit the refusal with no new call site (design 2a).

## Units and waves

Every wave holds exactly one unit when prerequisites force ordering. Here three units own disjoint paths, share no test resource, and depend on nothing in the same wave → **one wave of 3**.

| Unit | Owns | Lands first? | Shared resource |
|------|------|--------------|-----------------|
| U1 | `.claude/hooks/validation/validate-handoff-schema.ts` (D1–D3) | no | none |
| U2 | `.claude/skills/admin-design-mini-blueprint/SKILL.md`, `.claude/skills/admin-design-mini-blueprint/kit/quickref.md` (D4–D5) | no | none |
| U3 | `.claude/workflow/orchestrator/mini-blueprint-plan.md` "Verify-Phase Handoffs" (D6) | no | none |

Worker-note: `walk-gates-carry-phase` edits other sections of `mini-blueprint-plan.md` — U3 touches only the "Verify-Phase Handoffs" section; merge order handles the overlap (design leaf architecture). Proof fixtures and test files are already committed by plan A — workers edit no test.

## Agent/human docs affected

- `.claude/skills/admin-design-mini-blueprint/SKILL.md` — planner-facing, changes emitted plan shape (D4).
- `.claude/skills/admin-design-mini-blueprint/kit/quickref.md` — planner-facing (D5).
- `.claude/workflow/orchestrator/mini-blueprint-plan.md` — orchestrator-facing runbook (D6).
- No other doc names `filled-by-orchestrator` (grep across `.claude/`): SKILL.md and quickref.md are the only files swept clean.

## Done-criteria proofs

All test commands run under `akrogon run-check`. `bun test` paths carry the `./` prefix (lesson 2026-09-13). Runner `bun test` exists at `AKROGON_BASE` (toolkit `bun:test`); the replay script is a one-line bun invocation of existing exports (D7), not new machinery.

### Criterion 1 — seed decision #820 refusals

- **Mechanical behavior:** the validator refuses a committed handoff carrying the token in `unit_ids`, as an array item, in an optional string input, in an undeclared key, and in a no-manifest skill — each error naming the input.
- **Observation:** `validateHandoffSchema` returns `valid: false` with `Invalid placeholder value for input <key>` naming `unit_ids`, `unit_ids[1]`, `writer_brief_section`, `review_focus`, `note` respectively. Boundary: real validator over committed JSON fixtures (the Buffalo copy byte-for-byte except objective text). Product failure caught: a placeholder reaching skill dispatch (the #820 widening).
- **Command:** `akrogon run-check --name hic-c1 -- bun test --timeout=60000 ./.claude/hooks/tests/validate-handoff-schema.test.ts -t handoff-inputs-checked` (five refusal cases).
- **Size:** seconds. **Rerun trigger:** any edit to `validate-handoff-schema.ts` or the fixture set.
- **Condition checks (pre-test trace):** the refusal must fire even where the manifest guard returns early (`receiving.kind === 'none'`, undeclared keys) — covered by the undeclared-input and no-inputs-manifest fixtures; the check must fire on array items — `unit_ids` array fixture; must not depend on manifest typing — `writer_brief_section` (plain string, no type constraints) and `review_focus` (undeclared). A `path`-typed input carrying the token is also refused today via `validatePathSecurity` — the new check is not the only net for path inputs but fires first as a string; no separate case needed since the criterion names `unit_ids` (string/array) plus the three named positions.
- **Red recorded (run-check `hic-validator-red`, check log `check-hic-validator-red-1795358006582-1458353.log`):** all five refusal cases fail today — `buffalo-a4534fc4-unit-ids.json should be refused` … `(fail)` ×5; the pass case green; `1 pass, 5 fail`.

### Criterion 2 — anchoring and objective exclusion

- **Mechanical behavior:** a string containing `<` that is not the whole placeholder passes; an `objective` holding `<filled-by-orchestrator>` text passes (objective is not scanned).
- **Observation:** `valid: true` for `pass-angle-bracket-objective.json` (`writer_brief_section: "<pest> exterminator"`, `review_note: "defer <filled-by-orchestrator: units> …"` prose-wrapped token, `objective` holding the token). Product failure caught: an unanchored/broad pattern refusing legitimate angle-bracket text, and a scan scope leak into `objective`.
- **Command:** same `hic-c1` run (sixth case in the describe).
- **Size:** seconds. **Rerun trigger:** pattern or scan-scope edits.
- **Condition checks (pre-test trace):** (a) whole-value anchoring — violation = unanchored match; proven red via deliberate break recording `hic-pass-deliberate-break` (`check-hic-pass-deliberate-break-1795358041116-1489761.log`): temporary edit refused every `<`-containing value and scanned `objective`, test failed with `Invalid placeholder value for input writer_brief_section`, `review_note`, and `objective` — one break covering both clauses (string-with-`<` refused ⇒ anchor gone; objective error ⇒ scope leak). Reverted; file restored clean (`git status` shows only the test file modified). (b) `objective`/`outputs` not scanned — the objective clause of the same break plus the design exclusion; `outputs` carries no `<`-shaped values in any fixture and the scan reads `h.inputs` only.
- **Red recorded:** deliberate-break log above (`0 pass, 1 fail`, all three errors naming the violation).

### Criterion 3 — replay, no newly-refused committed handoff

- **Mechanical behavior:** the branch validator refuses no committed handoff JSON that main admits, except the proof fixtures.
- **Observation:** two refused-file lists (branch tree vs base tree, same command shape); required verdict: `refused_branch ⊆ refused_base ∪ proof_fixture_paths`. Product failure caught: a regression refusal on a stored handoff (e.g. token nested in a recorded replay).
- **Command (recorded at implement end, names `hic-replay-branch`/`hic-replay-main`):** detached worktree at `AKROGON_BASE` (`git worktree add --detach`), then in each tree with `CLAUDE_PROJECT_DIR=<that tree>` a one-shot bun scan: walk `.claude/hooks/tests/fixtures` and `.claude/workflow/scripts/recordings`, `JSON.parse` each `*.json`, keep `obj.$schema === 'handoff-v1'`, run `validateHandoffSchema(obj, obj.skill)`, print refused paths. Lists compared; report records both lists and the diff. Worktree removed after.
- **Current-state baseline (recorded here):** 475 committed files mention `handoff-v1` in scope; none contain the token (grep, 0 matches). Today's validator: every proof fixture returns `VALID` (live probe, all six `exit=0`).
- **Size:** minutes (≈270 handoff-v1 parses per tree, local spawn). **Rerun trigger:** validator or fixture-set edits before land; merge-base change.
- **No restart boundaries needed** — not a slow run.

### Criterion 4 — `phase_handoff_path` rule for `test-audit-design-impeccable`

- **Record proof:** `mini-blueprint-plan.md` "Verify-Phase Handoffs" names `test-audit-design-impeccable` and `inputs.phase_handoff_path`.
- **Coverage trace (every required input of the five walk phases, plan or fill rule):** `variant-planner` (prep/variant-planner): `master_handoff_path` + `client_direction` — `client_direction` literal in the plan; `master_handoff_path` filled by invoke-contract Step 2/3 resolver. `variant-batch` (design-variant-batch): batch lane injects `spec_path` per batch handoff (skill `batch.inject.create`), expanded by `parallel.md`. `variant-finalize` (finalize/variant-assembler): `assignments_path`, `output_path`, `master_handoff_path`, `design_system_path` — all resolver-fillable orchestrator paths (prep outputs + input-resolution). `content-verify` (test-verify): existing runbook rule. `rendered-review` (test-audit-design-impeccable): `phase_handoff_path` — the gap this leaf closes (D6).
- **Command:** `akrogon run-check --name hic-docs -- bun test --timeout=60000 ./.claude/hooks/tests/handoff-inputs-checked.test.ts -t "Verify-Phase Handoffs"`.
- **Size:** seconds. **Rerun trigger:** runbook edit.
- **Red recorded (run-check `hic-docs-red`, `check-hic-docs-red-1795358010664-1461866.log`):** section found, `test-audit-design-impeccable` absent → fail. Violation state = missing rule (the only breakable condition of an additive doc decision).

### Criterion 5 — sweep and YAML cleanliness

- **Mechanical behavior:** no `.claude/` file holds the token outside validator + fixtures; the three named YAML blocks hold no `^\s*<.*>\s*$` value.
- **Observation:** recursive read of every `.claude` file filtered to the allowed set is empty; `js-yaml` parses each of the three blocks, `collectStrings` flattens scalars, no value matches the template shape. Product failure caught: a leftover copy of the convention teaching the planner to emit it.
- **Command:** `akrogon run-check --name hic-docs -- bun test --timeout=60000 ./.claude/hooks/tests/handoff-inputs-checked.test.ts` (all three cases).
- **Size:** seconds. **Rerun trigger:** any `.claude` doc edit; new file under `.claude` naming the token.
- **Red recorded (same `hic-docs-red` log):** YAML test fails listing `["<filled-by-orchestrator>","<filled-by-orchestrator>"]` in SKILL.md; token-sweep test fails listing `SKILL.md` + `quickref.md` as offenders. Deliberate-break evidence for the violation states is intrinsic: the failures enumerate the offending files/values, and the test exits non-zero on each (the missing-rule, present-token, present-template-value states are exactly today's tree).
- **Composition note:** the needle is built at runtime so the test file itself is not an offender (D8); the literal appears only in fixtures and (post-change) the validator pattern.

## Commit and gating

- Tests + fixtures commit first, message `test: prove handoff placeholder refusal coverage`, `Test-Change:` trailers for `.claude/hooks/tests/validate-handoff-schema.test.ts`, `.claude/hooks/tests/handoff-inputs-checked.test.ts`, and each fixture JSON under `.claude/hooks/tests/fixtures/handoff-inputs-checked/` (all match `src/test-files.ts` via the `tests`/`fixtures` segments; one trailer line per path per the 2026-10-24 lesson).
- No env values, grants, paid launches, or live targets — `akrogon status` shows empty `grants[]`, `env_names`, and no `Missing:` lines.
- Exclusions honored: no shared placeholder module, no `handoff-resolver.ts draft` call, no broad `<...>` pattern, no `objective`/`outputs` scan, no new type checks, no run-time unit scope, no `deliverable_path` cleanup.

## Implementation notes

- 2026-11-22 — Name the source phase for each Design Request Walk verification binding under Verify-Phase Handoffs. Brief done-criterion 4 requires a fill rule for every required input. Use `variant-planner` for `content-verify` and `variant-finalize` for `rendered-review`, as the existing variant-count handoff writer does.
