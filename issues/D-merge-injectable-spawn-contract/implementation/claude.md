# Position

Execute the synthesized implementation plan as written, with four concrete tightenings that matter at execution time and are not yet pinned in `implementation/plan.md`:

1. **Commit the guard's `RULE_PRIORITIES` slot now: `15`.** The engine at `.claude/hooks/infrastructure/enforcement/engine.ts:23–45` assigns critical blocking rules slots `10–14`, schema/contract rules `20–24`, execution `30–32`, advisory `40`. Slot `15` is empty, lives inside the critical-blocking band after `verification-gate-failure` (`14`), and matches the plan's stated ordering intent: fire before any less specific block, do not displace `pending-log-read`, `checkpoint-gate`, `pending-halt`, `user-phase-gate`, or `verification-gate-failure`. Naming the slot in the plan now avoids a late-phase scramble and makes the priority-ordering test trivially expressible.

2. **Treat rule-file creation + `RULE_PRIORITIES` registration as one atomic change.** The engine allowlists rules by ID at `engine.ts:48` (`ALLOWED_RULE_IDS = new Set(Object.keys(RULE_PRIORITIES))`) and silently drops any rule file whose `id` is not in the allowlist (`engine.ts:73`). Shipping the rule file without the priority registration, or vice versa, leaves the guard dead with no block emitted. `test-engine-v2-smoke.ts:55–79` catches it on CI because every `RULE_PRIORITIES` entry must resolve to a loaded rule, but executing in two commits still leaves an interval where the guard is silently inactive on anyone's local branch. Execute as a single commit.

3. **Use the existing `test-enforcement-parity.ts` fixture harness for Step 4 adapter-level tests — do not invent a parallel runner.** The five baseline fixtures (`pretool-task-baseline.json`, `posttool-task-baseline.json`, `pretool-skill-baseline.json`, `posttool-skill-baseline.json`, `write-edit-baseline.json`) already encode the `{ name, hook, cases: [{ name, setup, input, expected }] }` shape. Adding new fixtures under `.claude/hooks/tests/harness/fixtures/` is strictly cheaper than writing a new adapter-level test file, and it keeps adapter assertions in one place where future contributors already look.

4. **Keep both tripwire classes.** `test-engine-v2-smoke.ts` already asserts every `RULE_PRIORITIES` ID loads as a real rule — that is a free registration-integrity tripwire for the new guard. The planning-held `appliesTo.tools === ['Task']` assertions for `library-injection` and `spawn-gate` catch a different regression: a refactor that widens tool scope while behavior tests still pass because their fixtures still use `Task`. These are orthogonal guards; add the `appliesTo.tools` asserts as new Step 2 checks and leave smoke as-is.

Direction is settled. The plan's eight-step execution structure, non-goals, preservation constraints, and verification gates are correct. My position does not reopen any of those.

# Recommended Direction

Execute the plan with this ordering and these commitments:

### Execution order

1. **Docs first.** Edit `.claude/workflow/orchestrator.md` and `.claude/workflow/orchestrator/invoke-contract.md`. This establishes the exact language that the new guard's block message will cite, so the block-message wording is one review loop away from final, not six.
2. **Self-enforcing tripwires (Step 2).** Add the two `appliesTo.tools === ['Task']` asserts. These will pass immediately against current code; they fail loudly if a future refactor widens scope.
3. **New guard rule + `RULE_PRIORITIES` registration (Step 5, atomic).** Create `.claude/hooks/infrastructure/enforcement/rules/skill-invocation-non-canonical.ts` AND add `'skill-invocation-non-canonical': 15,` to `RULE_PRIORITIES` in `engine.ts:23` in the same change. This is where the silent-drop risk lives.
4. **Guard regression coverage + priority-ordering test (Step 6).** Registry-wide loop + non-framework pass-through + priority-ordering test using the `test-rule-pipeline-order.ts` pattern.
5. **Rule-level library-injection + spawn-gate tests (Step 3).** Two new test files: `test-library-injection-rule.ts` and `test-spawn-gate-rule.ts`, patterned after `test-library-default-load-enforcement.ts`. One file per rule; do not stuff both into one.
6. **Adapter-level fixtures (Step 4).** New JSON fixtures under `.claude/hooks/tests/harness/fixtures/` consumed by the existing `test-enforcement-parity.ts`. Each fixture's `expected` block must match `hookSpecificOutput` payload shape including `updatedInput.prompt` marker content — not just `exitCode: 0`.
7. **`posttool-skill.ts` header annotation (Step 7).** Pure top-of-file JSDoc edit. Do not touch any executable code path.
8. **Verification (Step 8).** `bun run hooks:typecheck` then `bun run hooks:verify`. Manual orchestrator smoke is supplementary, not gating.

### Concrete commitments

- **New rule id:** `skill-invocation-non-canonical`. File: `.claude/hooks/infrastructure/enforcement/rules/skill-invocation-non-canonical.ts`.
- **`RULE_PRIORITIES` slot:** `15`.
- **`appliesTo`:** `{ tools: ['Skill'], phase: 'pre' as const }`.
- **Scope key:** `getSkillByName(skillName)` truthy → block. No registry alias carveouts, no slash-command carveout.
- **Block message contract:** must include the attempted skill name, must reference `.claude/workflow/orchestrator/invoke-contract.md`, must state "Framework skills must spawn through the Task tool until Skill-tool injection and authority parity is proven." No `updatedInput` emitted on block.
- **Rule-level test files:** `test-library-injection-rule.ts` (7 cases), `test-spawn-gate-rule.ts` (4 cases). Reference `test-library-default-load-enforcement.ts` for style.
- **Adapter fixture files (5 new):**
  - `pretool-task-contract-canonical.json` — expects `hookSpecificOutput.permissionDecision: 'allow'` AND `updatedInput.prompt` containing `BEGIN INJECTED LIBRARIES`.
  - `pretool-task-contract-block-no-emit.json` — expects block exit, no `updatedInput`.
  - `pretool-task-contract-subagent-bypass.json` — expects `subagent-skill-bypass` block on disallowed `subagent_type` (preserves `pretool-task.ts:30`).
  - `posttool-task-contract-pending-log.json` — expects `pending_log_read` set from `handoff.outputs.log_path`.
  - `posttool-task-contract-halt-rearm.json` — expects `HALT:` in task output → `pending_halt` set, `setSpawnGate(skill, 'halt')` fired.
- **Guard regression file:** `test-skill-invocation-guard.ts`, three cases (registry loop, non-framework pass-through, priority-ordering using `test-rule-pipeline-order.ts` scaffold).
- **Tripwire tests:** can live in a new `test-task-lane-scope-tripwires.ts` or be appended to existing structural tests. Prefer a new tiny file to keep the "self-enforcing scope" concern named.

# Risks

- **Silent drop on forgotten priority registration.** Mitigated by `test-engine-v2-smoke.ts:55–79` (rule count equality + every-ID-loads) if the developer ran `hooks:verify` before committing. Mitigated at the plan level by writing the priority slot and the rule file in one commit.
- **Adapter-level framing trap.** A fixture whose `expected` only checks `exitCode: 0` would pass while `pretool-task.ts` silently stops emitting `hookSpecificOutput`. The adapter fixture's `expected` must assert on stdout payload shape including `updatedInput.prompt` marker content. Inspect how `pretool-task-baseline.json` currently encodes its expectations before writing new fixtures — if the harness does not currently support stdout-payload matchers, either extend the harness or assert via side-effect state changes that can only happen when `updatedInput` actually lands.
- **Priority-slot collision from a concurrent branch.** Another in-flight change could also claim slot `15`. Low probability. Mitigation: claim `15` in `implementation/plan.md` during synthesis so branch-sync catches conflicts early. If `15` is taken at merge time, `16–19` remain open and have equivalent ordering semantics; do not re-open the priority-band discussion.
- **Registry iteration couples tests to on-disk skill count.** `getSkillRegistry()` reads the framework skill directory at test time. If a PR adds or removes framework skills, this test's assertion count changes — that is a feature, not a bug, but it means the test should iterate the registry dynamically rather than hard-code a count. The plan already specifies a loop; keep it that way.
- **Block-message churn across review rounds.** The message is cited from `invoke-contract.md` in the docs step. If reviewers rewrite the doc phrasing, the message must be re-synced. Write the block message to reference the filename + rule id, not a verbatim doc sentence, so docs prose edits do not cascade into rule edits.
- **`posttool-skill.ts` header edit triggering re-exports.** If `posttool-skill.ts` has a leading `/** */` block containing `@module`, `@packageDocumentation`, or TypeDoc directives consumed downstream, wording changes might surface in generated docs. Confirm the file has no doc-tooling dependencies before rewriting the top comment. If it does, constrain the edit to an inline annotation below the existing JSDoc rather than replacing it.
- **Admin-* preservation regression via refactor of `library-injection.ts:146`.** The ENOENT-tolerant branch for missing principles must stay reachable. The named admin-`*` no-principles test (Step 3.4) is the guard. If a reviewer proposes consolidating the principles-read flow with a generic error path, reject it unless the consolidation still routes ENOENT specifically to the tolerant branch.
- **Fixture `setup` state leakage.** The harness backs up and restores hook-state (per `test-enforcement-parity.ts:24–30`), but if a fixture's `setup` writes to `.spec/orchestrator/` without the harness tracking it, state leaks into the next case. Before writing new fixtures, scan `harness/run-hook.ts` for which paths are snapshotted and stay inside that set.

# Simpler Alternative

**Ship only the docs, the self-enforcing tripwires, and the new guard rule + registry regression. Defer the 11 rule-level behavior tests (Step 3) and the 5 adapter fixtures (Step 4) to a follow-up issue.**

This covers the root cause — a future contributor cannot mistake `Skill` for canonical, and a runtime `Skill` invocation of a framework skill fails closed with a pointed message — while deferring the detailed pinning of `library-injection` / `spawn-gate` / `pretool-task.ts` / `posttool-task.ts` internals.

Why this is lower-value than the full plan:

- It does not catch the failure mode where `library-injection` returns `updatedInput` correctly but `pretool-task.ts` drops it silently on the floor. That is the core risk the seed report identifies; the two-level tests are the only direct proof.
- It does not catch `appliesTo.tools` widening in combination with a rule-internals refactor. Tripwires catch scope widening; behavior tests catch internals drift. Skipping behavior tests leaves internals drift to luck.
- The rule-level + adapter-level test work is bounded (11 + 5 cases using two existing patterns, not new infrastructure) and roughly a day of implementation time.

**I recommend against this alternative.** It is listed here only to preserve an informed fallback if the execution phase runs out of time. Synthesis already decided the full scope is proportionate; the tripwire-only variant would ship a weaker regression suite than the approved acceptance criteria demand.

# Checklist

### Docs (Step 1)

- [ ] Edit `.claude/workflow/orchestrator.md`: add a paragraph naming `Task` as the canonical injectable worker envelope; cite `library-injection.ts`, `pretool-task.ts:49`, and PreToolUse `updatedInput.prompt` as the mechanism; clarify `context: fork` refers to the Task subagent's forked context; add a short "Why Task, not Skill" note cross-referencing `invoke-contract.md`.
- [ ] Edit `.claude/workflow/orchestrator/invoke-contract.md`: rewrite Step 6 so framework skill invocation means Task tool + handoff path; native `Skill` of a registered framework skill is non-canonical until parity is proven; name the `skill-invocation-non-canonical` rule id.

### Self-enforcing tripwires (Step 2)

- [ ] New test file (e.g. `test-task-lane-scope-tripwires.ts`) — assert `require('.claude/hooks/infrastructure/enforcement/rules/library-injection').default.appliesTo.tools` deep-equals `['Task']`.
- [ ] Same file — assert `require('.claude/hooks/infrastructure/enforcement/rules/spawn-gate').default.appliesTo.tools` deep-equals `['Task']`.

### New guard rule + priority registration (Step 5, atomic)

- [ ] Create `.claude/hooks/infrastructure/enforcement/rules/skill-invocation-non-canonical.ts` with `id: 'skill-invocation-non-canonical'`, `appliesTo: { tools: ['Skill'], phase: 'pre' as const }`, block-on-truthy `getSkillByName(skillName)`.
- [ ] Block message: cites `.claude/workflow/orchestrator/invoke-contract.md` + rule id + attempted skill name + "must spawn through Task until parity is proven."
- [ ] Do not emit `updatedInput` on block.
- [ ] In the same commit: add `'skill-invocation-non-canonical': 15,` to `RULE_PRIORITIES` in `.claude/hooks/infrastructure/enforcement/engine.ts:23`.

### Guard regression coverage (Step 6)

- [ ] New test file `test-skill-invocation-guard.ts`:
  - Loop over `getSkillRegistry().skills`; assert the guard blocks each registered framework-skill `Skill` invocation.
  - Synthetic non-framework skill name (e.g. `'not-a-framework-skill'`) passes the guard (no block).
  - Priority-ordering test using `test-rule-pipeline-order.ts` pattern: the guard fires for a registered framework-skill `Skill` invocation; does NOT displace `pending-log-read` or `pending-halt` when those are set for the same state.

### Rule-level regression tests (Step 3)

- [ ] New file `test-library-injection-rule.ts` — 7 cases:
  - default-load emits `BEGIN INJECTED LIBRARIES` marker + each declared library's content in `result.updatedInput.prompt`.
  - `handoff.libraries.force_load[]` merged, deduped against default-load, tagged `(force_load)`.
  - principles injection for a design-prefix or dev-prefix skill: `## Domain Principles` section + `principles-<prefix>.md` content.
  - admin-`*` no-principles: ENOENT tolerated at `library-injection.ts:146`; no block.
  - missing required library: `pushBlock('library-injection-missing', …)`, no `updatedInput`.
  - missing `default_load: true` on `libraries.required`: `pushBlock('library-default-load-required', …)`.
  - idempotence: prompt already containing `BEGIN INJECTED LIBRARIES` not re-injected; `library-already-injected` notice.
- [ ] New file `test-spawn-gate-rule.ts` — 4 cases:
  - no intent gate consumed: blocks with `spawn-confirmation-required`.
  - handoff `user_confirmation.proceed: true` without `consumeIntentGate` success: still blocks.
  - consumed gate via `consumeIntentGate`: passes.
  - `spawnOverride` one-shot: preset override consumed once via `clearSpawnOverride()`; second spawn without a new override blocks.

### Adapter-level fixtures (Step 4, 5 new fixtures under `harness/fixtures/`, consumed by `test-enforcement-parity.ts`)

- [ ] `pretool-task-contract-canonical.json` — expects `hookSpecificOutput.permissionDecision: 'allow'` AND `updatedInput.prompt` containing `BEGIN INJECTED LIBRARIES` marker for a real framework skill (e.g. a `design-*` skill with libraries).
- [ ] `pretool-task-contract-block-no-emit.json` — handoff missing required field → block exit, no `updatedInput` emitted.
- [ ] `pretool-task-contract-subagent-bypass.json` — `subagent_type` set to a disallowed value → `subagent-skill-bypass` block (preserves `pretool-task.ts:30`).
- [ ] `posttool-task-contract-pending-log.json` — task output with `handoff.outputs.log_path` → `pending_log_read` state set; verification-gate evaluation for the claimed phase.
- [ ] `posttool-task-contract-halt-rearm.json` — task output containing `HALT:` → `pending_halt` set, `setSpawnGate(skill, 'halt')` fired.

### `posttool-skill.ts` header annotation (Step 7)

- [ ] Edit only the top-of-file JSDoc block in `.claude/hooks/posttool/posttool-skill.ts`. Insert the sentence: "Observational infrastructure only. Does not establish a canonical Skill spawn lane. See `.claude/workflow/orchestrator/invoke-contract.md` and the `skill-invocation-non-canonical` guard rule."
- [ ] Do not modify any executable line in this file.

### Verification (Step 8)

- [ ] `bun run hooks:typecheck` passes.
- [ ] `bun run hooks:verify` passes — includes `test-engine-v2-smoke.ts` (rule count equality), the two new rule-level tests, the five new adapter fixtures via `test-enforcement-parity.ts`, the guard regression file, the priority-ordering test, and the tripwire tests.
- [ ] Baseline fixtures unchanged and still passing.
- [ ] Supplementary (not gating): orchestrator-driven manual smoke on a real framework skill; inspect the captured Task prompt for `BEGIN INJECTED LIBRARIES`.

### Preservation audit (must not regress — see plan Section G)

- [ ] `library-injection` idempotence via `BEGIN INJECTED LIBRARIES` marker still holds.
- [ ] `spawn-override` one-shot escape hatch still works.
- [ ] `admin-*` skills (no principles file) still spawn without injection noise; `principles-admin*.md` ENOENT tolerated.
- [ ] `pretool-task.ts` `subagent-skill-bypass` still fires for disallowed `subagent_type`.
- [ ] Verification-gate evaluation in `posttool-task.ts` / `posttool-skill.ts` not duplicated or skipped.
- [ ] Non-framework `Skill` calls are not blocked by the new guard.

## Rebuttal Addendum

Codex's independent implementation position arrives at the same top-level execution shape I did: `Task` stays canonical, the new guard is a normal enforcement rule (not an inline check in `pretool-skill.ts`), the Task lane is pinned at both rule level and adapter level, and `posttool-skill.ts` gets a comment-only edit. No direction fork.

The productive disagreement is in execution detail. Codex sharpened six items my position missed or handled less precisely, and I hold two. Working through them in severity order.

**Concede — priority slot `19`, not `15`.** My position committed slot `15` (empty cell after `verification-gate-failure: 14`, inside the critical-blocking band). Codex's slot `19` is the better choice. The behavioral constraint that actually matters is "fire before `handoff-schema: 20`" — because a registered framework Skill invocation with no handoff would otherwise fail as `handoff-missing` from slot `20` and hide the newly approved contract violation (wrong tool lane entirely). Slot `19` is self-documenting in the `RULE_PRIORITIES` table: adjacent to `handoff-schema` advertises the ordering intent, while `15` advertises only "somewhere in the critical-blocking band." Both slots satisfy the `< 20` constraint, but `19` is the one a future contributor reads and immediately understands. Synthesis should pin `19`.

**Concede — update `pretool-skill-baseline.json` registered-framework cases, not just add new `pretool-task-*` fixtures.** This is the most important thing Codex found that I missed. The existing baseline currently expects `handoff-missing` / `handoff-invalid` outcomes for `test-review-code` (a registered framework skill). After the new guard lands at priority `19` (before `handoff-schema: 20`), every such registered-framework case now hits `skill-invocation-non-canonical` first. If the baseline fixture is not updated in the same change that registers the guard, `bun run hooks:verify` fails on the existing fixture — not as a real regression, but as a stale expectation. My checklist added five new `pretool-task-contract-*.json` fixtures and said nothing about mutating the existing Skill baseline. Synthesis must add: update registered-framework cases in `pretool-skill-baseline.json` to expect `skill-invocation-non-canonical`; keep the non-framework pass-through case unchanged.

**Concede — stdout vs stderr stream discrimination in adapter fixtures.** `writeHookSpecificOutput()` writes JSON to stdout; block diagnostics write to stderr. A fixture whose `expected` block matches against the wrong stream silently passes when it should fail. My position named the "adapter-level framing trap" risk generically but did not specify which stream carries which payload. Codex's note is concretely actionable: the `updatedInput.prompt` assertion targets stdout, block-path assertions target stderr. Synthesis should encode the stream expectation directly in each new fixture's `expected` shape.

**Concede — `subagent-skill-bypass` fixture needs a real handoff to reach the `subagent_type` check.** `pretool-task.ts` runs `handoff-required` detection before the `subagent-skill-bypass` check. A fixture built with text-only input would block on `handoff-required` first, producing a test that passes because of the wrong rule. Codex flagged this ordering trap; I did not. Synthesis should specify the `pretool-task-contract-subagent-bypass.json` fixture uses a real, valid handoff and only the `subagent_type` is set to a disallowed value.

**Concede — `invalidateCache()` + cleanup for any temp-skill tests.** My position flagged generic fixture state leakage but did not name the specific skill-registry cache invalidation step. Existing tests that create temporary `test-*` skills must call `invalidateCache()` after setup (so `getSkillByName()` resolves against the new state) and remove temp folders on exit. Synthesis should mandate this for any new rule test or fixture that writes temporary skill content.

**Concede — inspect `posttool-task-baseline.json` current coverage before adding new `posttool-task-contract-*.json` fixtures.** Codex qualifies new `pending_log_read` / `HALT:` re-arm fixtures with "if existing fixture coverage does not already assert those exact state effects." I added the two fixtures unconditionally. If the baseline already exercises those state transitions, the new fixtures would duplicate coverage. Synthesis should encode: inspect `posttool-task-baseline.json` first; add only the fixtures whose assertions are not already covered.

**Concede — split library-injection tests into two files.** Codex's split — minimal extension of `test-library-default-load-enforcement.ts` for the tightly-related fail-closed cases, plus a dedicated `test-library-injection-regressions.ts` for force-load, principles, admin no-principles, and idempotence — preserves the existing test's focused scope rather than mutating it into a catch-all. My consolidation into one `test-library-injection-rule.ts` would have forced either a rewrite of the existing file or an awkward parallel file with overlapping coverage. Synthesis should adopt Codex's split.

**Refine — alias coverage in the registry-wide loop.** `getSkillByName()` resolves aliases, so the guard inherits alias handling from the registry helper. If the live registry has aliases today, the loop over `getSkillRegistry().skills` should include at least one alias case. If not, synthesis should record that alias coverage is inherited from `getSkillByName()` and the loop covers canonical names. This is a note, not a new test.

**Hold — docs-first ordering stands.** Codex argues docs should land after rule/tests "so wording can cite the actual rule id and priority behavior." I disagree with the implied cost model. Both the rule id (`skill-invocation-non-canonical`) and the priority slot (now `19`, per concede above) are decided at synthesis time — they are committed in the execution brief before any code is written. Docs can cite them without waiting on execution. Furthermore, the new guard's block message cites `.claude/workflow/orchestrator/invoke-contract.md`; writing docs first anchors the vocabulary and avoids retroactive message rewrites. The churn model favors docs-first when rule id and priority are pre-committed. Execution-order point 1 (docs) then point 3 (rule + registration atomic) stays.

**Hold — rule-file creation + `RULE_PRIORITIES` registration is one atomic commit.** Codex's Step 2 (create rule) and Step 3 (register priority) ordering implies this but does not state it as an execution principle. The engine allowlist at `engine.ts:48` silently drops rules whose `id` is not in `RULE_PRIORITIES`. Splitting across commits leaves the guard dead on anyone's local branch between the two commits — `test-engine-v2-smoke.ts` would catch it in CI, but not during local development. Claude's explicit naming of this as an execution-time principle is worth keeping in the merged plan.

**Net effect on the merged implementation plan.** Direction is settled. Checklist refinements for synthesis:

1. Pin `RULE_PRIORITIES` slot at `19` (Codex).
2. Add: update `pretool-skill-baseline.json` registered-framework cases (e.g. `test-review-code`) to expect `skill-invocation-non-canonical`; keep non-framework pass-through unchanged (Codex).
3. Encode stdout vs stderr stream expectations directly in each new adapter fixture's `expected` shape (Codex).
4. Specify `pretool-task-contract-subagent-bypass.json` uses a real valid handoff with only `subagent_type` set to a disallowed value (Codex).
5. Mandate `invalidateCache()` + temp-folder cleanup for any new test that writes temporary skill content (Codex).
6. Inspect `posttool-task-baseline.json` before adding new `posttool-task-contract-*.json` fixtures; add only what is not already covered (Codex).
7. Split library-injection coverage: minimally extend `test-library-default-load-enforcement.ts` for closely-related fail-closed cases; add dedicated `test-library-injection-regressions.ts` for force-load, principles, admin no-principles, idempotence (Codex).
8. Add alias-coverage note to the registry-wide guard loop (Codex, refined).
9. Keep docs-first ordering with rule id and priority pre-committed at synthesis (Claude).
10. Keep "rule file + `RULE_PRIORITIES` registration are one atomic commit" as an explicit execution principle (Claude).

## Addendum Log

- 2026-04-24 — Placeholder scaffold created during `consult-issue` Portable Seed Report Import Flow. Implementation phase had not started; waiting for planning synthesis.
- 2026-04-24 — Initial independent implementation position written from `implementation/plan.md` + sibling `planning/plan.md` + live repo context (`engine.ts:23–48`, `test-engine-v2-smoke.ts:55–79`, `test-rule-pipeline-order.ts`, `test-enforcement-parity.ts`, baseline fixtures under `harness/fixtures/`). Codex's peer file not consulted. Four execution-time tightenings proposed: name `RULE_PRIORITIES` slot `15` in the plan; treat guard-file + registration as one atomic commit to avoid engine allowlist silent-drop; reuse `test-enforcement-parity.ts` fixture harness for adapter-level tests rather than invent a parallel runner; keep both tripwire classes (`RULE_PRIORITIES` smoke-count + `appliesTo.tools === ['Task']` asserts). Simpler alternative documented but not recommended.
- 2026-04-24 — Rebuttal addendum written from `implementation/plan.md`, inherited `planning/plan.md`, and Codex's independent implementation position only. Codex's rebuttal addendum not consulted. Six execution-detail concedes (priority slot `19` over `15`; update `pretool-skill-baseline.json` registered-framework cases; stdout vs stderr stream discrimination; `subagent-skill-bypass` fixture needs real handoff; `invalidateCache()` + cleanup for temp-skill tests; inspect `posttool-task-baseline.json` before adding new fixtures; split library-injection coverage into two files). One refinement (alias-coverage note on registry loop). Two Claude-held points (docs-first ordering with rule id and priority pre-committed at synthesis; explicit naming of rule-file + priority-registration as one atomic commit). No real direction fork remains for synthesis.
