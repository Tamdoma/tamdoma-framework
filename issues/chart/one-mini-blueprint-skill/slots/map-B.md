# Opening Map (Slot B): one-mini-blueprint-skill

Independent territory map for `one-mini-blueprint-skill` (Tamdoma/tamdoma-framework#937), checked 2026-11-27 against `forks/seed-937.md`, `forks/signposts.md` (`## Taken`: 1a, 2b, 3a, 4a, 5a, 6a), `INTAKE.md`, and live repo surfaces.

Baseline checks run 2026-11-27:
- `bun .claude/workflow/scripts/contracts-verify.ts` -> `contracts: ok` (exit 0).
- `bun .claude/hooks/tests/scan-context-loading.ts --check` -> `PASS: 107 skills classified` (exit 0).
- `bun .claude/skills/admin-factory-update/test/retirement.fixtures.ts` -> `retired-removed-ok`, `retired-overwritten-ok`, `retired-deleted-ok` (exit 0).
- `bun test ./.claude/hooks/tests/{mini-blueprint-entry,typed-entry,handoff-inputs-checked,variant-handoff-examples,page-line-contract,extension-selection-flow,contracts-verify}.test.ts` -> 79 pass, 0 fail (exit 0).

---

## 1. Forks that change the outcome

### F1 (Central): Runtime shape, plan-on-disk home, and post-planning walk for `admin-mini-blueprint`

**Question:** Inside the locks — one skill `admin-mini-blueprint` (`seed-937`), `W3/H-A` `claude-opus-5-5` / `effort: high` (`signposts` 2b), universal `typed-entry.ts` refusal of `handoff` skills (`2b`), plan-on-disk crash resume (`2b`), and shared hooks unchanged unless no supported shape holds the locked outcome (`3a`) — which runtime shape does `admin-mini-blueprint` take, where does its on-disk plan live, and how does the orchestrator enter `mini-blueprint-plan.md` after planning?

First, **ruled-out shapes under the locks** (kept visible so later turns do not revisit them):
- **`positional` inline (no `context: fork`):** Fails lock 2b (`W3/H-A` `effort: high`). `.claude/workflow/scripts/contracts-verify.ts` (`collectSkillFrontmatterFindings`) refuses `effort pinned without context: fork` (tested by `T45` in `.claude/hooks/tests/contracts-verify.test.ts`), because the host ignores inline `effort` pins; it also loses tool restriction (`Read, Write, Glob, Grep`).
- **`handoff` + `context: fork` with a `typed-entry.ts` carve-out:** Fails lock 2b (universal typed-handoff refusal stands) and 3a (shared hooks unchanged), and is blocked by host mechanics: `issues/chart/dispatch-records/forks/typed-skill-entry.md` (`## Findings`, `## Probes` H1) proved typed slash commands skip `PreToolUse` and no hook can rewrite them into a `Skill` call, while `.claude/skills/_shared/scripts/inject-context.ts` exits 1 when `$ARGUMENTS` is raw prose rather than a handoff JSON path (`issues/chart/skill-lane-argument-kind/INTAKE.md`).

Two viable options remain inside the locks:

- **Option A — `argument-kind: handoff` + `context: fork` (rename/fold the existing planner onto `admin-mini-blueprint`, prose/agent entry only):**
  - *Runtime shape:* `admin-mini-blueprint/SKILL.md` takes the planner's full frontmatter (`argument-kind: handoff`, `context: fork`, `model: claude-opus-5-5`, `effort: high`, `tools: Read, Write, Glob, Grep`, `allowed-tools: [Read, Write, Glob, Grep]`, `output-type: log`, `workspace: admin`, `inputs.required: operator_prompt`, `kit.quickref: kit/quickref.md`, plus `user-invocable: false` if hiding from slash autocomplete is desired) and its ten `!` `inject-context.ts admin-mini-blueprint "$ARGUMENTS" --page 1..10` lines.
  - *Plan log & crash resume:* Identical to today's canonical log lane, under `admin-mini-blueprint/`: `handoff-resolver.ts draft admin-mini-blueprint --mode direct` fills `outputs.log_path` at `.spec/workspaces/[workspace]/logs/administration/admin-mini-blueprint/<YYYY-MM-DD>-<id>.md` (active workspace) or `.spec/administration/logs/admin-mini-blueprint/<YYYY-MM-DD>-<id>.md` (no workspace). `pretool-skill.ts` opens the declared-output window, runs `effort-guard`, `validate-log-route.ts` validates log facts, and `subagentstop-skill.ts` / `skill-completion.ts` verifies effort evidence and context delivery.
  - *Walk after planning:* Unchanged from `.claude/workflow/orchestrator/mini-blueprint-plan.md` (`## Plan Parsing` -> `## Plan Approval` -> `## Plan Walking`).
  - *Tradeoff against operator workflow:* Typing `/admin-mini-blueprint <request>` is **refused** by `.claude/hooks/userprompt/typed-entry.ts` (`main`). Operators cannot invoke it as a slash command — they ask the agent in prose ("plan a mini-blueprint for ...") so the agent drafts the handoff and dispatches `admin-mini-blueprint` through the `Skill` tool. This directly conflicts with the workflow recorded in `INTAKE.md` (`## Observation`: *"The operator typed `/admin-mini-blueprint`..."*) and with `.claude/skills/admin-select-extensions/SKILL.md` (which instructs operators to use `/admin-mini-blueprint`).

- **Option B — `argument-kind: positional` + `context: fork` (re-deciding `#585` option `b`; typed `/admin-mini-blueprint <request>` works directly):**
  - *Runtime shape:* `admin-mini-blueprint/SKILL.md` declares `argument-kind: positional`, `user-invocable: true`, `context: fork`, `model: claude-opus-5-5`, `effort: high`, `workspace: admin`, `tools`/`allowed-tools` (either `[Read, Write, Glob, Grep]` under B1/B3 or `[Read, Glob, Grep]` under B2), and **no** `!` `inject-context.ts` page lines (required by `.claude/workflow/skill-shape-contract.md` `### Step 0 Library Discovery` and `.claude/hooks/tests/page-line-contract.test.ts` `SKILL.md paged inject lines`). Matches the 14 existing `positional` + `context: fork` admin skills (`for f in $(rg -l 'argument-kind: positional' .claude/skills/*/SKILL.md); ...`, 2026-11-27). `$ARGUMENTS` carries the operator's request text directly (removing Step 0 handoff loading and `handoff-resolver.ts` drafting for the planner itself).
  - *Plan-on-disk home (sub-options inside B):* A positional skill never parses a handoff in `.claude/hooks/infrastructure/enforcement/normalize.ts` (`normalizeInvocation`, `case 'Skill'`), so `.claude/hooks/pretool/pretool-skill.ts` (`runAdmission`) opens no declared-output window, and `.claude/hooks/validation/validate-log-route.ts` (`validateLogRoute` -> `logFactsContextForLogPath` returning `null`) **blocks** writes under `.spec/.../logs/...` with `log-facts-context-missing` (even though `decideSpecPath` and `decideSkillOutputPath` allow canonical `output-type: log` paths). Meanwhile `.claude/hooks/validation/validate-spec-path.ts` (`protectedCoreViolation`) blocks new filenames under `.spec/.../orchestrator/` (`FRAMEWORK_OWNED_FAMILIES`), and `mini-blueprint-plan.md` (`## Non-Goals`) bans `.spec/workspaces/<name>/orchestrator/mini-blueprint/`. Three sub-options settle plan-on-disk crash resume:
    - **B1 (fork writes to `.spec/.../user/` — zero hook changes):** Planner writes the plan markdown file to `.spec/workspaces/[workspace]/user/mini-blueprint/<YYYY-MM-DD>-<slug>.md` (active workspace) or `.spec/user/mini-blueprint/<YYYY-MM-DD>-<slug>.md` (no active workspace) and returns its path plus the `## Phase Plan` block. Verified in live code: `.claude/hooks/validation/validate-spec-path.ts` (`buildRuntimePatterns`: `user/(?!deliverables/|qa/|logs/|context/).+`), `.claude/hooks/validation/validate-orchestrator-work.ts` (`validateWritePath` -> `decideSkillOutputPath` returns `{ blocked: false }`), and `.claude/hooks/validation/validate-log-route.ts` (`isSkillLogPath` = `false`) all allow this path for both forked workers and the main session with zero hook edits.
    - **B2 (read-only fork returns `## Phase Plan` in reply; orchestrator writes `.spec/.../user/mini-blueprint/...` — zero hook changes):** Planner has `tools: Read, Glob, Grep` (no write authority at all) and returns the `## Phase Plan` block in its reply; the orchestrator writes the returned plan file to `.spec/[workspaces/<ws>/]user/mini-blueprint/<YYYY-MM-DD>-<slug>.md` before/at `## Plan Approval` so crash resume still reads it from disk.
    - **B3 (shared-hook escape hatch under Signpost 3a):** Keep `output-type: log` and the canonical `.spec/.../logs/administration/admin-mini-blueprint/<YYYY-MM-DD>-<slug>.md` path by exempting `argument-kind: positional` skills with `output-type: log` in `.claude/hooks/validation/validate-log-route.ts` (`validateLogRoute`). Only triggered under Signpost 3a if both Option A and B1/B2 are rejected as failing the locked outcome.
  - *Walk after planning:* Main session receives the fork's reply (plan path + `## Phase Plan`), enters `.claude/workflow/orchestrator/mini-blueprint-plan.md` (`## Plan Parsing` -> `## Plan Approval` -> `## Plan Walking`), and drafts every walk phase handoff through `handoff-resolver.ts` as today.
  - *Tradeoff / host risk:* Keeps `/admin-mini-blueprint <request>` typeable AND keeps `context: fork` + `effort: high` in frontmatter, **but** (1) skips `pretool-skill.ts` `effort-guard` and `skill-completion.ts` `effort-evidence` when typed (unlike Option A or agent `Skill`-tool dispatch), and (2) rests on unproved Claude Code host behavior for typed `context: fork` slash commands (see Section 4).

### F2: Migrating the frozen `OPERATOR_2026_09_23` (`W3/H-A`) effort pin in `contracts-verify.ts`

**Question:** `.claude/workflow/scripts/contracts-verify.ts` (`EFFORT_ORACLE`, `OPERATOR_2026_09_23`, `collectEffortOracleFindings`) pins `'admin-design-mini-blueprint'` to `claude-opus-5-5` / `high` and enforces both `stale-oracle-entry` (fails when `admin-design-mini-blueprint/` is deleted) and `unknown-operator-basis` (fails when `EFFORT_ORACLE` names a skill not in `OPERATOR_2026_09_23`; tested by `T38` and `T39` in `.claude/hooks/tests/contracts-verify.test.ts`). How does `W3/H-A` carry onto `admin-mini-blueprint`?

- **Option 2a:** Rename `'admin-design-mini-blueprint'` -> `'admin-mini-blueprint'` in both `EFFORT_ORACLE` and `OPERATOR_2026_09_23`, keeping `basis: { kind: 'operator-2026-09-23', decision: 'W3/H-A' }` with a one-line comment citing seed #937. Fewest moving parts (Signpost 1a).
- **Option 2b:** Keep `OPERATOR_2026_09_23` untouched as a historical snapshot and add a new basis entry (`operator-2026-11-27` / `seed-937`, plus `collectEffortOracleFindings` branch and unit test pair in `contracts-verify.test.ts`) for `'admin-mini-blueprint'`. Preserves immutability of the 2026-09-23 map at the cost of a new basis variant.

### F3: Deleting the orphaned inline dispatching-entry shape

**Question:** Command check 2026-11-27 across all 23 `argument-kind: positional` skills (`for f in $(rg -l 'argument-kind: positional' .claude/skills/*/SKILL.md); ...`): 14 are `fork | lane:none`, 8 are `inline | lane: script`, and **only** `.claude/skills/admin-mini-blueprint/SKILL.md` is `inline | lane:none`. Under either F1 Option A or F1 Option B, zero skills remain with that shape. What happens to the contract text in `.claude/workflow/skill-shape-contract.md` (`### The lane frontmatter field`)?

- **Option 3a:** Delete the inline dispatching-entry paragraph from `.claude/workflow/skill-shape-contract.md` (`### The lane frontmatter field`) and drop the corresponding assertion from `.claude/hooks/tests/mini-blueprint-entry.test.ts` (Signpost 1a: delete what removal makes redundant).
- **Option 3b:** Retain the paragraph as a documented unused shape.

### F4: `kit/quickref.md` relocation and stale `outputs.deliverable_path` cleanup

**Question:** `.claude/skills/admin-design-mini-blueprint/kit/quickref.md` (`## Phase Plan`) holds two stale `outputs: deliverable_path:` examples that `.claude/skills/admin-design-mini-blueprint/SKILL.md` (`## Output Convention`) forbids and `validate-handoff-schema.ts` refuses (already noted in `issues/chart/mini-blueprint-path/CHART.md` `## Off route`). When folding the planner into `admin-mini-blueprint`:

- **Option 4a:** Under F1 Option A, move `kit/quickref.md` to `.claude/skills/admin-mini-blueprint/kit/quickref.md` and replace the two stale `deliverable_path:` lines with `deliverable_dir:` (and add `kit/quickref.md` to `.claude/hooks/tests/variant-handoff-examples.test.ts` so stale keys cannot return). Under F1 Option B (no `inject-context.ts` auto-load), fold any non-redundant quickref guidance into `SKILL.md` and delete `kit/quickref.md` (updating `handoff-inputs-checked.test.ts` to stop requiring a separate `QUICKREF_MD`), or relocate and fix it with an explicit read instruction in `SKILL.md`.
- **Option 4b:** Relocate `kit/quickref.md` verbatim with the stale `deliverable_path:` examples intact.

---

## 2. Surfaces that must change

Exhaustive hidden-aware grep 2026-11-27 (`rg --hidden -l -g '!.git/**' -g '!issues/**' -g '!*.jsonl' -g '!node_modules/**' 'admin-design-mini-blueprint|admin-mini-blueprint' .`) plus all-skill registry/list checks:

### Skill folders
- **`.claude/skills/admin-design-mini-blueprint/`** (`SKILL.md`, `kit/quickref.md`): **delete entire folder** (`seed-937`).
- **`.claude/skills/admin-mini-blueprint/SKILL.md`** (frontmatter + body): replace thin dispatching-entry procedure with the folded planner (`Option A` handoff+fork with ten `!` `inject-context.ts admin-mini-blueprint "$ARGUMENTS" --page 1..10` lines, OR `Option B` positional+fork reading `$ARGUMENTS` directly with no `!` lines).
- **`.claude/skills/admin-mini-blueprint/kit/quickref.md`**: move here (and clean stale `deliverable_path:` under F4a) if kept, or omit if folded into `SKILL.md` under Option B.
- **`.claude/skills/admin-select-extensions/SKILL.md`** (frontmatter `description`, attach-point refusal prose, checklist): **no change** under Option B; under Option A, change `/admin-mini-blueprint` to instruct asking the agent to run `admin-mini-blueprint` (since typing `/admin-mini-blueprint` is refused).

### Orchestrator runbook, workflow docs, and user/agent docs
- **`.claude/workflow/orchestrator/mini-blueprint-plan.md`**:
  - `## Plan Walking`: repoint `"Walk rules" in /.claude/skills/admin-design-mini-blueprint/SKILL.md` -> `/.claude/skills/admin-mini-blueprint/SKILL.md`.
  - `## Planner Log Location`: repoint skill name `admin-design-mini-blueprint` -> `admin-mini-blueprint` under Option A (keeping both `.spec/workspaces/[workspace]/logs/administration/admin-mini-blueprint/` and `.spec/administration/logs/admin-mini-blueprint/`); under Option B1/B2, replace with the `.spec/[workspaces/[workspace]/]user/mini-blueprint/<YYYY-MM-DD>-<slug>.md` plan-file location (and update `## Scope`, `## Plan Parsing`, `## Session-Crash Resume` accordingly).
  - `## Malformed Plan Recovery`: repoint re-dispatch target `admin-design-mini-blueprint` -> `admin-mini-blueprint`.
- **`.claude/workflow/orchestrator/resume-round-trip-example.md`** (`## Mini-Blueprint`): change `skill: admin-design-mini-blueprint` -> `skill: admin-mini-blueprint`.
- **`.claude/workflow/orchestrator.md`** (trigger table): unchanged under Option A (`Returned log contains ## Phase Plan block`); under Option B1/B2, update trigger wording if the plan arrives as a returned reply / plan file rather than an execution log.
- **`.claude/workflow/skill-shape-contract.md`** (`### The lane frontmatter field`): delete the orphaned inline dispatching-entry paragraph (F3a).
- **`.claude/docs/commands.md`** (`## Command Overview`): under Option B, update `/admin-mini-blueprint` description from "Drafts the planner handoff ... and dispatches the mini-blueprint planner" to reflect the single skill; under Option A, remove `/admin-mini-blueprint` from typed slash commands (or mark it agent-dispatched, not typed).
- **`.claude/docs/llm-context.md`** (`## Skill Inventory`, `admin/`): update `admin-mini-blueprint` summary to describe the single planner skill.

### Contracts and hooks
- **`.claude/workflow/scripts/contracts-verify.ts`** (`EFFORT_ORACLE`, `OPERATOR_2026_09_23`, and `AssignmentBasis`/`collectEffortOracleFindings` if F2b): move `'admin-design-mini-blueprint'` (`claude-opus-5-5`, `high`, `W3/H-A`) to `'admin-mini-blueprint'`.
- **`.claude/workflow/skill-dependencies.yaml`**: verified 2026-11-27 — neither `admin-mini-blueprint` nor `admin-design-mini-blueprint` appears in `input_producers`; no change needed (checked by `bun run contracts:verify`).
- **Shared hooks** (`.claude/hooks/userprompt/typed-entry.ts`, `.claude/hooks/pretool/pretool-skill.ts`, `.claude/hooks/infrastructure/enforcement/normalize.ts`, `.claude/hooks/validation/validate-spec-path.ts`, `.claude/hooks/validation/validate-orchestrator-work.ts`, `.claude/hooks/validation/validate-log-route.ts`): **unchanged** under Option A and Option B1/B2 (Signpost 3a). Only `.claude/hooks/validation/validate-log-route.ts` (`validateLogRoute`) would change if escape hatch B3 is chosen.

### All-skill lists and tests
- **`.claude/hooks/tests/context-loading-coverage.md`**: regenerate with `bun .claude/hooks/tests/scan-context-loading.ts` (drops `admin-design-mini-blueprint` row, keeps `admin-mini-blueprint`; 107 -> 106 skills; checked by `bun run hooks:verify-libraries`).
- **`.claude/hooks/tests/posttool-skill.test.ts`** (`INLINE_POSITIONAL_SKILLS` and header comment): remove `'admin-mini-blueprint'` because it is now `context: fork` (no longer an inline positional skill).
- **`.claude/hooks/tests/handoff-resolver.test.ts`** (`a skill without output-type keeps outputs.log_path missing`): currently calls `draft({ skillName: 'admin-mini-blueprint', ... })`. Under Option A (or B3), `admin-mini-blueprint` declares `output-type: log`, so this test must switch to another skill without `output-type` (e.g., `admin-factory-update` or `admin-project-status`). Under Option B1/B2 (no `output-type: log`), it stays unchanged.
- **`.claude/hooks/tests/typed-entry.test.ts`** (`typed /admin-mini-blueprint expands while typed /admin-design-mini-blueprint still refuses`): remove the assertion expecting `admin-design-mini-blueprint` to refuse (unregistered names pass in `typed-entry.ts`); assert `/admin-mini-blueprint` **refuses** under Option A (`handoff`) or **expands** under Option B (`positional`), and assert `admin-design-mini-blueprint` is absent from `getSkillRegistry()`.
- **`.claude/hooks/tests/mini-blueprint-entry.test.ts`**: update to test the single skill `admin-mini-blueprint` — under Option A: `handoff-resolver.ts draft admin-mini-blueprint --mode direct` (with and without workspace, hostile `operator_prompt` round-trip, `decideSpecPath` + `decideSkillOutputPath` on `admin-mini-blueprint` log paths, runbook approval order); under Option B: `decideSpecPath` + `validateOrchestratorWork` + `validateLogRoute` on the plan-on-disk path (both workspace and root), runbook approval order, and removal of obsolete handoff-drafting/inline-entry assertions.
- **`.claude/hooks/tests/batch-scripts.test.ts`** (`every doc log-path example the write lane would touch is spec-path allowed`, `docFiles`): remove `'.claude/skills/admin-design-mini-blueprint/SKILL.md'`.
- **`.claude/hooks/tests/handoff-inputs-checked.test.ts`** (`SKILL_MD`, `QUICKREF_MD`): repoint `SKILL_MD` to `.claude/skills/admin-mini-blueprint/SKILL.md`, and repoint `QUICKREF_MD` to `.claude/skills/admin-mini-blueprint/kit/quickref.md` (or remove the `QUICKREF_MD` check if folded/deleted under F4a + Option B).
- **`.claude/hooks/tests/variant-handoff-examples.test.ts`** (`documents`): repoint `'../../skills/admin-design-mini-blueprint/SKILL.md'` -> `'../../skills/admin-mini-blueprint/SKILL.md'` (and optionally add `kit/quickref.md` under F4a).
- **`.claude/hooks/tests/extension-selection-flow.test.ts`** (`post-boundary refusal is terminal and names mini-blueprint path`): unchanged under Option B; update under Option A to match `admin-select-extensions/SKILL.md`'s non-slash wording.
- **`.claude/hooks/tests/page-line-contract.test.ts`**, **`.claude/hooks/tests/contracts-verify.test.ts`**, **`.claude/hooks/tests/admission-skill-catalog.test.ts`**: auto-cover the new tree without edits (unless F2b adds a new basis kind, which needs a test pair in `contracts-verify.test.ts`).

### Factory-update retirement path (Signpost 5a check)
- **`.claude/skills/admin-factory-update/scripts/run-factory-update.ts`** (`planUpdate`): **no change needed.** Verified in source (`planUpdate` `n === undefined && i !== undefined` emits `{ kind: "remove", path: p }` and flags `localEdits` if `!entriesEqual(h, i)`; retired-path loop removes exact previously-shipped tuples) and by running `bun .claude/skills/admin-factory-update/test/retirement.fixtures.ts` on 2026-11-27 (all 3 cases pass: untouched retired file removed alongside consumer siblings, consumer-edited retired file stops exit 2 and `--overwrite` removes it, already-deleted retired file is a no-op).
- *Consumer clash note (low risk):* `issues/chart/update-consumer-path/CHART.md` (`## Off route`) records a consumer-only `admin-mini-blueprint/kit/quickref.md` in `Tamdoma/yale-pest-control`. If Option A ships `.claude/skills/admin-mini-blueprint/kit/quickref.md`, `consumer-path-take` (already landed from `update-consumer-path`) handles that clash via `--overwrite`.

### Explicitly untouched (Signpost 4a / 5a)
- Recorded `*.jsonl` transcripts under `.claude/hooks/tests/fixtures/` and `.claude/workflow/scripts/recordings/` (`rg -n 'skill_listing' .claude/hooks/tests/ -g '!*.jsonl'` returned 0 hits on 2026-11-27 — no test reads the old skill name from them).
- `learnings/history/2026-11-26-concatenated-streams-mask-doubled-writes.md` (historical note).
- Old consumer logs under `.spec/.../logs/administration/admin-design-mini-blueprint/` (history only; nothing reads them after `mini-blueprint-plan.md` updates).

---

## 3. Pitfalls over the work's lifetime

1. **Silent loss of `effort: high` (`W3/H-A`) or `context: fork` isolation on typed entry (Option B):**
   - *Risk:* Even if `SKILL.md` declares `context: fork` + `effort: high` (passing `contracts:verify`), a typed `/admin-mini-blueprint` skips `pretool-skill.ts` (`effort-guard` never runs) and may be executed inline by Claude Code or at session effort without any hook noticing.
   - *Remover:* Run the cheap host probe in Section 4 at charting **before** committing to Option B; if the host does not honor `context: fork` + `effort: high` on typed slash commands, Option B fails lock 2b and cannot be picked.
2. **Walk stalls after typed forked planning (Option B):**
   - *Risk:* If a typed `context: fork` skill completes and ends the user turn without invoking the main orchestrator to parse `## Phase Plan` and run `mini-blueprint-plan.md` `## Plan Approval`, the operator sees raw plan output with no approval walk.
   - *Remover:* Same charting host probe in Section 4 (observe whether the main conversation receives the fork output and follows `mini-blueprint-plan.md`, or whether the turn terminates directly after the fork).
3. **Hostile or path-like typed text breaks context or file naming (Option B):**
   - *Risk:* Quotes, newlines, or `../../.spec/config.md` in `$ARGUMENTS` could confuse a positional skill into writing an invalid slug/path under `.spec/.../user/mini-blueprint/` or leaking path traversal (`..`).
   - *Remover:* Part of Option B + done-criterion: keep slug normalization (`[a-z0-9-]+`) explicit in `SKILL.md` / `mini-blueprint-plan.md` and test hostile slug/path inputs against `decideSpecPath` and `validateOrchestratorWork` (the same real-boundary judge test `mini-blueprint-entry.test.ts` runs today).
4. **Silent breakage of typed `/admin-mini-blueprint` and misleading docs/errors (Option A):**
   - *Risk:* Under Option A, `typed-entry.ts` starts refusing `/admin-mini-blueprint` — the exact command operators have been typing (and that `admin-select-extensions` and `commands.md` advertise). Leaving `user-invocable: true` (or omitting `user-invocable: false`) keeps `/admin-mini-blueprint` in slash autocomplete only to bounce the operator with a block.
   - *Remover:* Part of Option A: update `admin-select-extensions/SKILL.md`, `extension-selection-flow.test.ts`, `commands.md`, and `typed-entry.test.ts` in the same leaf; set `user-invocable: false` and verify with the cheap autocomplete/invocation probe if hiding from the slash menu is claimed.
5. **Broken all-skill invariants after removing `admin-design-mini-blueprint` and changing `admin-mini-blueprint`'s shape (both options):**
   - *Risk:* Five independent checks fail if missed: `contracts-verify.ts` (`stale-oracle-entry` / `unknown-operator-basis`), `scan-context-loading.ts --check` (`coverage-drift` on `context-loading-coverage.md`), `posttool-skill.test.ts` (`INLINE_POSITIONAL_SKILLS` copying an obsolete inline assumption), `handoff-resolver.test.ts` (`admin-mini-blueprint` no longer lacking `output-type` under Option A), and `page-line-contract.test.ts` (mismatch between `argument-kind` and `!` `inject-context.ts` lines).
   - *Remover:* Done-criterion running `bun run contracts:verify`, `bun run hooks:verify-libraries`, `bun run skills:scan`, and the targeted hook test suite (`mini-blueprint-entry`, `typed-entry`, `posttool-skill`, `handoff-resolver`, `handoff-inputs-checked`, `variant-handoff-examples`, `batch-scripts`, `page-line-contract`, `extension-selection-flow`, `contracts-verify`, `admission-skill-catalog`).
6. **Weakening log-route integrity if escape hatch B3 is taken (Option B3 only):**
   - *Risk:* Exempting positional `output-type: log` skills in `validate-log-route.ts` allows arbitrary un-dispatched writes into `.spec/.../logs/administration/admin-mini-blueprint/` without handoff context or log-fact verification, setting a precedent for all 14 positional+fork skills.
   - *Remover:* Avoid B3 unless both Option A and B1/B2 are proven unworkable; prefer B1/B2 (`.spec/.../user/mini-blueprint/`) or Option A.
7. **Stale `deliverable_path` surviving inside moved `kit/quickref.md` (Option A / F4b):**
   - *Risk:* `inject-context.ts` injects `kit/quickref.md` into every planner run; keeping forbidden `outputs.deliverable_path` examples teaches the planner to emit handoff shapes `validate-handoff-schema.ts` refuses.
   - *Remover:* F4a + add `kit/quickref.md` to `variant-handoff-examples.test.ts`.
8. **Leftover `admin-design-mini-blueprint` reference re-entering from uninspected files (both options):**
   - *Risk:* A missed reference in `.claude/` causes runtime dispatch failure or doc drift.
   - *Remover:* Done-criterion sweep: `rg --hidden -g '!.git/**' -g '!issues/**' -g '!*.jsonl' -g '!node_modules/**' -g '!learnings/**' 'admin-design-mini-blueprint' .` returns 0 hits.

---

## 4. External / host behaviors and cheapest proving observations

1. **Typed slash command on a `positional` + `context: fork` + `effort: high` skill (critical if F1 picks Option B):**
   - *What rests on it:* Whether typing `/admin-mini-blueprint <request>` in Claude Code (a) actually spawns a forked subagent (`isSidechain: true` child transcript) with `model` and `effort: high` (`output_config.effort === "high"` in child transcript) and `allowed-tools` enforced, and (b) returns the fork's result to the main orchestrator turn so `mini-blueprint-plan.md` `## Plan Approval` runs — rather than running inline or ending the turn.
   - *Confidence without probe:* **Low.** Prior probe H1 (`issues/chart/dispatch-records/forks/typed-skill-entry.md`, Claude Code 2.1.302) tested only `UserPromptExpansion` payload and blocking (`num_turns: 0`), not expansion of a `context: fork` positional skill.
   - *Cheapest observation (under Signpost 6a standing paid grant):* One single-turn `claude -p "/probe-pos-fork hello"` in a temp scratch project holding a minimal `argument-kind: positional`, `context: fork`, `model: claude-haiku-5-5`, `effort: high`, `tools: Read` probe skill (`--setting-sources project --output-format json`, no sub-phases), inspecting the session + child `.jsonl` transcript for: (i) whether a child transcript was spawned (`isSidechain: true`), (ii) `output_config.effort` on the child request, and (iii) whether a parent assistant turn followed the fork's return. Cost: ~2 Haiku turns.
2. **Effect of `user-invocable: false` on a `handoff` skill (minor, only if F1 picks Option A and claims autocomplete hiding):**
   - *What rests on it:* Whether setting `user-invocable: false` hides `/admin-mini-blueprint` from Claude Code's slash-command listing while still allowing the agent to invoke `Skill(admin-mini-blueprint, <handoff>)`.
   - *Confidence without probe:* **Low** (already flagged as unchecked in `issues/chart/dispatch-contract/forks/typed-entry.md` `## Taken`).
   - *Cheapest observation:* One `claude -p` turn in a temp scratch dir checking the recorded `skill_listing` attachment and `Skill` tool availability, OR do not claim autocomplete hiding in done-criteria (record as a named limit per Signpost 6a; `typed-entry.ts` already enforces the refusal regardless of `user-invocable`).
3. **Consumer updater retirement of `.claude/skills/admin-design-mini-blueprint/`:**
   - *What rests on it:* No external host behavior — pure git/bun logic inside `run-factory-update.ts`, already proven locally by `bun .claude/skills/admin-factory-update/test/retirement.fixtures.ts` (passed 2026-11-27).

---

## 5. Proposed leaf split

**One standalone leaf** (e.g., `one-mini-blueprint-skill`), with **no `blocked-by`** dependencies:
- Every affected surface is tightly coupled to the atomic removal of `.claude/skills/admin-design-mini-blueprint/` and update of `.claude/skills/admin-mini-blueprint/SKILL.md`: deleting the old folder immediately fails `contracts-verify.ts` (`stale-oracle-entry`), `scan-context-loading.ts --check` (`coverage-drift`), `handoff-inputs-checked.test.ts`, `variant-handoff-examples.test.ts`, `batch-scripts.test.ts`, `typed-entry.test.ts`, and `mini-blueprint-entry.test.ts` until all of them move together.
- Splitting folder removal from contract/test/doc updates would create a broken intermediate tree; keeping it as one leaf is proportional to the small removal (~14–16 touched files, all in one repo, no prerequisite leaf needed).
- *Note:* If F1 chooses Option B and the charting host probe (Section 4.1) runs during charting, the probe precedes leaf handoff (charting step, not a separate leaf).
