# Fork notes (Slot B): fold-shape

Blind position for `forks/fold-shape.md` (`## Question` Q1–Q4 and `### Carries`), checked 2026-11-27.

---

## Q1: Runtime shape, plan-on-disk home, and post-planning walk entry

### 1. Pick, reason, and cost

**Pick: `b` — `argument-kind: positional` + `context: fork` (`claude-opus-5-5`, `effort: high`, read-only `tools`/`allowed-tools: [Read, Glob, Grep]`); the fork replies with the `## Phase Plan` block, and the main session parses it, persists the approved/parsed plan to `.spec/[workspaces/<ws>/]user/mini-blueprint/<YYYY-MM-DD>-<slug>.md` before writing any phase handoff, and walks per `.claude/workflow/orchestrator/mini-blueprint-plan.md`.**

*Contingency (low confidence until probed):* This pick is contingent on one cheap charting host probe (Signpost 6a) confirming that typing `/admin-mini-blueprint <request>` on Claude Code actually spawns a forked subagent honoring `effort: high` and returns its full `## Phase Plan` reply to the main session so `mini-blueprint-plan.md` `## Plan Approval` runs.

**Reason:**
- Holds every standing lock simultaneously with **zero shared-hook changes** (Signpost 3a):
  - One skill `admin-mini-blueprint` (`seed-937`).
  - Typed `/admin-mini-blueprint <request>` expands (`.claude/hooks/userprompt/typed-entry.ts` `main` allows `positional`, keeps universal refusal of `handoff` skills intact — Signpost 2b).
  - Preserves `W3/H-A` (`claude-opus-5-5`, `effort: high`) on a `context: fork` skill (`.claude/workflow/scripts/contracts-verify.ts` `collectSkillFrontmatterFindings` and `collectEffortOracleFindings` — Signpost 2b).
  - Preserves plan-on-disk crash resume (Signpost 2b) inside a clean, already-valid `.spec/` lane: live Bun probe 2026-11-27 confirmed `.spec/workspaces/website/user/mini-blueprint/2026-11-27-add-pricing-page.md` and `.spec/user/mini-blueprint/2026-11-27-add-pricing-page.md` pass `decideSpecPath` (`allowed: true`, `advisory: false`), `validateOrchestratorWork` (main and fork callers), and `validateLogRoute` (`allowed: true`).
- Beats `a` on **least privilege and single-writer ownership** (Signpost 1a):
  - Making the fork read-only (`Read, Glob, Grep`) removes all write authority from the planner so hostile `$ARGUMENTS` text (e.g., quotes, newlines, `../../.spec/config.md`) cannot cause a stray write, and enforces `mini-blueprint-plan.md` `## Non-Goals` ("No planner-written handoff JSON") by tool restriction.
  - The main session already knows the active workspace (`.spec/orchestrator/state.md`), parses `## Phase Plan`, handles `## Malformed Plan Recovery` (so broken YAML never lands on disk), and owns `## Plan Edit Then Approval` (so operator-edited inline YAML is what gets persisted for `## Session-Crash Resume`, rather than leaving a stale pre-edit file written by the fork).

**Cost:**
- Relies on the host returning the fork's full `## Phase Plan` YAML reply to the main session verbatim (no truncation/lossy summary) — **low confidence** until the charting probe runs.
- On typed `/admin-mini-blueprint <request>`, Claude Code skips `PreToolUse` (`dispatch-records` probe H1), so `pretool-skill.ts` `effort-guard` and `skill-completion.ts` `effort-evidence` do not police the pin on typed entry (they still run if the agent dispatches `admin-mini-blueprint` via the `Skill` tool).
- Moves the plan-on-disk home from `.spec/.../logs/administration/...` to `.spec/[workspaces/<ws>/]user/mini-blueprint/...`, changing `mini-blueprint-plan.md` `## Planner Log Location` / `## Session-Crash Resume` and removing `handoff-resolver.ts` drafting for the planner itself (walk phases still use `handoff-resolver.ts` unchanged).
- If the session crashes *after* the fork replies but *before* the main session writes the plan file prior to approval, that unapproved reply is not yet on disk (acceptable: no walk or phase handoff has started yet).

### 2. Rejected options

- **`a` (positional + fork, fork writes `.spec/[workspaces/<ws>/]user/mini-blueprint/`):** Viable second choice (also passes all three write validators with zero hook changes), rejected behind `b` because it grants `Write` to the planner unnecessarily, forces the fork to read `.spec/orchestrator/state.md` to pick workspace vs. root path and sanitize slugs from raw `$ARGUMENTS`, strands malformed plan files on disk when `## Plan Parsing` fails, and creates a stale-file split when the operator edits inline YAML under `## Plan Edit Then Approval` (requiring the main session to overwrite the fork's file anyway). *Reconsider `a` only if the charting host probe shows the host summarizes/truncates fork replies so full YAML cannot ride back in text.*
- **`c` (`argument-kind: handoff` + fork, planner renamed):** Rejected because `.claude/hooks/userprompt/typed-entry.ts` (`main`) blocks typed `/admin-mini-blueprint <request>` — breaking the operator workflow reported in `INTAKE.md` (`## Observation`: operator typed `/admin-mini-blueprint`), `.claude/skills/admin-select-extensions/SKILL.md` (attach-point refusal), and `.claude/docs/commands.md`. *Retain `c` as the clean fallback inside Signpost 3a if the charting host probe disproves `b` and `a`.*
- **`d` (positional inline, main session plans):** Ruled out by lock 2b (`W3/H-A` `effort: high`). `.claude/workflow/scripts/contracts-verify.ts` (`collectSkillFrontmatterFindings`) refuses `effort pinned without context: fork` (tested by `T45` in `.claude/hooks/tests/contracts-verify.test.ts`), `.claude/hooks/infrastructure/skill-registry.ts` (`getSkillEffortPin`) returns `null` for inline skills, and inline execution drops tool isolation (`Read, Glob, Grep`).
- **`e` (change `validate-log-route.ts` or `typed-entry.ts`):** Ruled out by Signpost 3a (shared hooks unchanged while a supported shape holds the locked outcome) and Signpost 2b (universal typed-handoff refusal stands). Specifically: relaxing `typed-entry.ts` still breaks because `inject-context.ts` exits 1 on raw prose `$ARGUMENTS` (`issues/chart/skill-lane-argument-kind/INTAKE.md`); exempting positional `output-type: log` skills in `validate-log-route.ts` (`validateLogRoute`) weakens `log-facts-context-missing` protection across all positional log skills (14 existing `positional+fork` skills) with no handoff context to validate log facts.

### 3. Evidence

- `operator` — `forks/seed-937.md` (`## Taken`, 2026-11-27): `admin-mini-blueprint` is the one skill; `admin-design-mini-blueprint` is removed and its planning folds in.
- `operator` / `better-than-training` — `forks/signposts.md` (`## Taken`, 2026-11-27): 2b locks `W3/H-A` (opus, high), universal typed-handoff refusal, and plan-on-disk crash resume; 3a locks existing runtime shapes with shared hooks unchanged unless none holds the outcome; 6a allows a cheap charting host probe under the standing grant.
- `better-than-training` — `.claude/hooks/userprompt/typed-entry.ts` (`main`, inspected 2026-11-27): blocks any typed slash command resolving to `argumentKind === 'handoff'`; passes `positional`.
- `better-than-training` — Live Bun validator probe (2026-11-27, `bun -e` calling `decideSpecPath`, `validateOrchestratorWork`, `validateLogRoute`):
  - `.spec/workspaces/website/user/mini-blueprint/2026-11-27-add-pricing-page.md` (ws=`website`) and `.spec/user/mini-blueprint/2026-11-27-add-pricing-page.md` (ws=`null`): `decideSpecPath` -> `allowed: true, advisory: false` (`Valid user file path`); `validateOrchestratorWork` (main & `agent-fork-1`) -> `allowed: true`; `validateLogRoute` -> `allowed: true`.
  - `.spec/workspaces/website/logs/administration/admin-mini-blueprint/2026-11-27-add-pricing-page.md` and `.spec/administration/logs/admin-mini-blueprint/2026-11-27-add-pricing-page.md`: `validateLogRoute` -> `allowed: false` (`[tamdoma][BLOCK][log-route][log-facts-context-missing] log_path is not the declared output of a dispatched handoff`).
  - `.spec/workspaces/website/orchestrator/mini-blueprint-plan.md`: `decideSpecPath` -> `allowed: false` (`Malformed framework-owned orchestrator path`; suggests `.spec/workspaces/website/user/[path]`).
- `better-than-training` — `.claude/hooks/infrastructure/enforcement/normalize.ts` (`normalizeInvocation`, `case 'Skill'`) and `.claude/hooks/pretool/pretool-skill.ts` (`runAdmission`, inspected 2026-11-27): handoff parsing and `openDeclaredOutputAuthority` run only when `skill?.argumentKind === 'handoff'`.
- `better-than-training` — `.claude/workflow/scripts/contracts-verify.ts` (`collectSkillFrontmatterFindings`, `collectEffortOracleFindings`) and `bun test ./.claude/hooks/tests/contracts-verify.test.ts` (`T45` pass, 2026-11-27): `effort` without `context: fork` is rejected.
- `better-than-training` — Positional skill inventory command (`for f in $(rg -l 'argument-kind: positional' .claude/skills/*/SKILL.md); ...`, 2026-11-27): 14 skills already run as `context: fork` + `argument-kind: positional`.
- `better-than-training` — `issues/chart/dispatch-records/forks/typed-skill-entry.md` (`## Probes` H1, Claude Code 2.1.302, 2026-10-17): typed slash commands fire `UserPromptExpansion` and skip `PreToolUse`; no hook can rewrite them into a `Skill` call.
- `better-than-training` — `.claude/workflow/skill-shape-contract.md` (`### Step 0 Library Discovery`) and `.claude/hooks/tests/page-line-contract.test.ts` (`SKILL.md paged inject lines`, 5 pass, 2026-11-27): positional skills carry zero `!` `inject-context.ts` lines.
- `model-knowledge` (low confidence, unproved on installed Claude Code 2.1.332) — Whether a typed `positional` + `context: fork` slash command spawns a forked subagent at `effort: high` and returns its full reply into the parent turn for `mini-blueprint-plan.md` `## Plan Approval`.

### 4. Pitfalls and removers

1. **Host ignores `context: fork` / `effort: high`, truncates the returned YAML, or ends the turn without returning to the main session on typed `/admin-mini-blueprint`:**
   - *Remover (charting probe):* Run one minimal typed slash-command probe in a scratch root under Signpost 6a's standing paid grant before handoff, inspecting the child transcript for `isSidechain: true` + `output_config.effort === "high"`, verifying the full fenced `yaml` block reaches the parent turn intact, and verifying the parent turn continues into approval without needing a second operator prompt.
2. **Main session starts dispatching phase handoffs without persisting the plan file (breaking `## Session-Crash Resume`) or persists a pre-edit plan after `## Plan Edit Then Approval`:**
   - *Remover (part of option + done-criterion):* In `.claude/workflow/orchestrator/mini-blueprint-plan.md` (`## Plan Approval`, `## Plan Edit Then Approval`, `## Planner Log Location` / plan-file section, `## Session-Crash Resume`), state explicitly that the orchestrator writes the parsed (and, if edited, replacement) plan file to `.spec/[workspaces/<ws>/]user/mini-blueprint/<YYYY-MM-DD>-<slug>.md` **before** writing the first phase handoff; add a deterministic fixture test in `mini-blueprint-entry.test.ts` proving both workspace and root paths (including normalized hostile slugs) pass `decideSpecPath`, `validateOrchestratorWork`, and `validateLogRoute`, and that `## Plan Approval` precedes `## Handoff Construction`.
3. **Hostile `$ARGUMENTS` (quotes, newlines, `../` traversal) corrupts the derived plan filename:**
   - *Remover (part of option + done-criterion):* Reuse `logBasename`-style normalization (`[a-z0-9-]+`, lowercase, collapsed hyphens) for `<slug>` and test hostile strings (`"add a page"\n../../.spec/config.md`, `Plan_V2 New FAQ`) against `decideSpecPath` in `mini-blueprint-entry.test.ts`.
4. **Fork loses prior conversation context when the operator types `/admin-mini-blueprint` referencing "the geo pages we just discussed":**
   - *Remover (part of option):* Explicitly instruct in `admin-mini-blueprint/SKILL.md` (`## Process`) that the forked planner receives only `$ARGUMENTS` plus repo files, so if `$ARGUMENTS` is missing scope or context it must halt/ask for the concrete request rather than guessing (mirrors existing `NEEDS_CLARIFICATION` rule).
5. **Skill-tool invocation path forgotten when operator asks in prose instead of typing `/admin-mini-blueprint`:**
   - *Remover (part of option + done-criterion):* Document in `mini-blueprint-plan.md` that prose requests invoke `admin-mini-blueprint` via `Skill(admin-mini-blueprint, "<request>")` (no handoff JSON drafted for the planner itself), and test `pretool-skill` / `typed-entry` behavior for `admin-mini-blueprint` as `positional` + `context: fork`.

### 5. Questions the fork should ask and does not

1. **What is the ordered fallback if the charting host probe disproves `b`?** Specifically: if typed `context: fork` summarizes/truncates replies -> fall back to `a`; if typed `context: fork` fails to honor `context: fork` / `effort: high` or fails to hand control back to the main session -> fall back to `c` (prose/agent entry, updating `admin-select-extensions/SKILL.md` and `docs/commands.md`) vs. `e` (shared hook change under Signpost 3a). Settling the fallback tree before running the probe avoids a second fork round.
2. **How should `.claude/workflow/orchestrator/resume-round-trip-example.md` (`## Mini-Blueprint`) be updated under `a`/`b`?** Its first phase is currently `skill: admin-design-mini-blueprint`. Under a `positional` planner, a mini-blueprint walk's `phases:` list contains only handoff-dispatched walk phases — naively changing that line to `skill: admin-mini-blueprint` creates an invalid phase example. It should either show planning before the `phases:` block or substitute a real handoff phase in `prepare-long-run`.
3. **What happens to `handoff-resolver.test.ts` (`a skill without output-type keeps outputs.log_path missing`)?** Under `b` (no `output-type: log`), `admin-mini-blueprint` still satisfies that test; under `c` or `e` (which add `output-type: log`), that test breaks and must switch to another logless skill (e.g., `admin-factory-update`).

---

## Q2: Fate of `kit/quickref.md`

### 1. Pick, reason, and cost

**Pick: Fold the non-redundant scheduling-hint example from `kit/quickref.md` into `.claude/skills/admin-mini-blueprint/SKILL.md` (fixing its stale `outputs.deliverable_path` fields to `outputs.deliverable_dir`) and delete `kit/quickref.md`.**

**Reason:**
- Signpost 1a ("one home per fact; delete what it makes redundant"): `kit/quickref.md` (`## Rules`) repeats rules already in `SKILL.md` (`## Purpose`, `## Phase Plan Shape`, `## Malformed Plan Handling`). Only its `parallel-with` + `work.items`/`parallel_max` example adds anything not already in `SKILL.md`.
- Under Q1 `b` (`argument-kind: positional`), `inject-context.ts` does not run (`.claude/workflow/skill-shape-contract.md` `### Step 0 Library Discovery`), so a separate `kit/quickref.md` would never be auto-injected and would force a runtime `Read` tool call just to fetch ~25 lines of example YAML.
- Folding it keeps `admin-mini-blueprint/SKILL.md` around ~200 lines — well under the 500-line `HARD_THRESHOLD` in `.claude/hooks/scripts/scan-skill-shape.ts`.
- Fixes the known stale `outputs.deliverable_path:` bug in `kit/quickref.md` (recorded in `issues/chart/mini-blueprint-path/CHART.md` `## Off route`) in one place, and avoids shipping a new file at `.claude/skills/admin-mini-blueprint/kit/quickref.md` that would collide with the consumer-only leftover noted in `issues/chart/update-consumer-path/CHART.md` (`## Off route`, `Tamdoma/yale-pest-control`).

**Cost:**
- Removes the `QUICKREF_MD` block check in `.claude/hooks/tests/handoff-inputs-checked.test.ts` (that test's coverage transfers directly to the folded block inside `admin-mini-blueprint/SKILL.md`).

### 2. Rejected option

- **Move `kit/quickref.md` to `.claude/skills/admin-mini-blueprint/kit/quickref.md`:** Rejected because under Q1 `b` nothing auto-injects `kit/quickref.md`, keeping it duplicates rules across two files, and shipping `admin-mini-blueprint/kit/quickref.md` recreates a consumer-path clash on `Tamdoma/yale-pest-control` for zero functional benefit. (Even under fallback Q1 `c`, folding into `SKILL.md` and deleting `kit/quickref.md` is strictly cleaner — one home, no stale `deliverable_path` drift.)

### 3. Evidence

- `better-than-training` — `.claude/skills/admin-design-mini-blueprint/SKILL.md` (181 lines) and `.claude/skills/admin-design-mini-blueprint/kit/quickref.md` (64 lines, `## Phase Plan` contains two `deliverable_path:` lines forbidden by `SKILL.md` `## Output Convention`), inspected 2026-11-27.
- `better-than-training` — `.claude/hooks/scripts/scan-skill-shape.ts` (`size` check, `HARD_THRESHOLD` = 500 lines), inspected 2026-11-27.
- `better-than-training` — `issues/chart/mini-blueprint-path/CHART.md` (`## Off route`, 2026-11-22): documents stale `outputs.deliverable_path` in `kit/quickref.md`.
- `better-than-training` — `issues/chart/update-consumer-path/CHART.md` (`## Off route`, 2026-11-26): documents consumer-only `admin-mini-blueprint/kit/quickref.md` in `Tamdoma/yale-pest-control`.
- `better-than-training` — `.claude/hooks/tests/handoff-inputs-checked.test.ts` (`planner phase-plan YAML blocks hold no angle-bracket template value`) and `.claude/hooks/tests/variant-handoff-examples.test.ts` (`documents`), inspected 2026-11-27.

### 4. Pitfalls and removers

1. **Stale `deliverable_path` accidentally copied into `SKILL.md` during fold, or angle-bracket placeholders introduced:**
   - *Remover (done-criterion):* Repoint `.claude/hooks/tests/variant-handoff-examples.test.ts` (`documents`) and `.claude/hooks/tests/handoff-inputs-checked.test.ts` (`SKILL_MD`) to `.claude/skills/admin-mini-blueprint/SKILL.md` so every fenced YAML block in `SKILL.md` is checked against both forbidden keys (`deliverable_path`, `subroutines`) and angle-bracket placeholders.
2. **Dangling `kit: quickref: kit/quickref.md` frontmatter key left in `SKILL.md`:**
   - *Remover (part of option + done-criterion):* Omit `kit:` from `admin-mini-blueprint/SKILL.md` frontmatter and verify `bun run contracts:verify` and `bun run skills:scan` exit 0.

### 5. Questions the fork should ask and does not

- None.

---

## Q3: Migrating operator effort pin `W3/H-A` in `contracts-verify.ts`

### 1. Pick, reason, and cost

**Pick: Rename `'admin-design-mini-blueprint'` -> `'admin-mini-blueprint'` in both `EFFORT_ORACLE` and `OPERATOR_2026_09_23` in `.claude/workflow/scripts/contracts-verify.ts` (with a brief inline comment citing seed #937 for the rename).**

**Reason:**
- Signpost 4a ("every live reference to the old name goes") + Signpost 1a (fewest moving parts, one home per fact): keeping `'admin-design-mini-blueprint'` in `OPERATOR_2026_09_23` leaves a dead live reference to the deleted skill inside `.claude/workflow/scripts/contracts-verify.ts`.
- Preserves truthful provenance: the `high` effort tier itself was decided on `2026-09-23` (`W3/H-A`), NOT in `#937` (which only folded the skill name). Renaming the key in both maps keeps `basis: { kind: 'operator-2026-09-23', decision: 'W3/H-A' }` accurate with zero schema/code churn in `AssignmentBasis` or `collectEffortOracleFindings`.
- Passes existing `contracts-verify.test.ts` (`T38`, `T39`, `T68`) immediately without inventing a fourth frozen operator map.

**Cost:**
- Edits a key inside `OPERATOR_2026_09_23` (so that constant reflects the skill's current name rather than its pre-#937 name; git history and the inline comment preserve the rename trail).

### 2. Rejected option

- **Keep `OPERATOR_2026_09_23` byte-frozen and add a new basis (e.g., `operator-2026-11-27` / `seed-937`):** Rejected because (1) it leaves `'admin-design-mini-blueprint'` as a dead reference in live code (conflicting with Signpost 4a and failing a zero-hits `rg` sweep for the old name), (2) it adds a new `AssignmentBasis` union branch, a fourth frozen map, and a new `collectEffortOracleFindings` branch for one renamed skill, and (3) misattributes the effort tier to `#937` when `#937` made no effort decision.

### 3. Evidence

- `better-than-training` — `.claude/workflow/scripts/contracts-verify.ts` (`AssignmentBasis`, `EFFORT_ORACLE`, `OPERATOR_2026_09_23`, `collectEffortOracleFindings`, inspected 2026-11-27): `stale-oracle-entry` fails if an `EFFORT_ORACLE` key has no `SKILL.md`; `unknown-operator-basis` fails if an `operator-2026-09-23` key is missing from `OPERATOR_2026_09_23`.
- `better-than-training` — `.claude/hooks/tests/contracts-verify.test.ts` (`T38`, `T39`, `T68`, all pass 2026-11-27): confirms the exact contract enforced on both maps.
- `operator` — `forks/seed-937.md` (`## Taken`, 2026-11-27): folds planning into `admin-mini-blueprint`, makes no change to effort level.

### 4. Pitfalls and removers

1. **Updating `EFFORT_ORACLE` without `OPERATOR_2026_09_23` (or vice versa) breaks `contracts:verify` (`unknown-operator-basis` or `stale-oracle-entry`) or leaves the old name behind:**
   - *Remover (done-criterion):* Run `bun run contracts:verify`, `bun test ./.claude/hooks/tests/contracts-verify.test.ts`, and the zero-hits sweep for `admin-design-mini-blueprint` across `.claude/`.

### 5. Questions the fork should ask and does not

- None.

---

## Q4: Deleting the orphaned inline dispatching-entry shape in `skill-shape-contract.md`

### 1. Pick, reason, and cost

**Pick: Delete the inline dispatching-entry paragraph from `.claude/workflow/skill-shape-contract.md` (`### The lane frontmatter field`).**

**Reason:**
- Verified across all 23 `argument-kind: positional` skills on 2026-11-27: 14 are `context: fork` (`lane:none`), 8 are inline `lane: script`, and **only** `admin-mini-blueprint` is inline `lane:none`. Under every viable Q1 option (`a`, `b`, `c`), zero skills in the repo use this shape.
- That paragraph was added solely to justify the now-superseded two-skill split (`issues/chart/dispatch-contract/forks/typed-entry.md` `## Taken` L2). Deleting it obeys Signpost 1a ("remove the cause and delete what it makes redundant") and prevents future skills from re-introducing two-skill wrapper leftovers.

**Cost:**
- One small test update: remove the obsolete inline-dispatching-entry assertion in `.claude/hooks/tests/mini-blueprint-entry.test.ts` (`the docs and shape contract carry the entry`).

### 2. Rejected option

- **Keep the paragraph in `skill-shape-contract.md`:** Rejected because an unbacked shape with zero live instances creates contract rot and actively documents the two-skill wrapper pattern `#937` retired.

### 3. Evidence

- `better-than-training` — Command `for f in $(rg -l 'argument-kind: positional' .claude/skills/*/SKILL.md); ...` (2026-11-27): confirmed 14 `fork | lane:none`, 8 `inline | lane: script`, and 1 `inline | lane:none` (`.claude/skills/admin-mini-blueprint/SKILL.md`).
- `better-than-training` — `.claude/workflow/skill-shape-contract.md` (`### The lane frontmatter field`, inspected 2026-11-27): defines the inline dispatching-entry shape.
- `better-than-training` — `issues/chart/dispatch-contract/forks/typed-entry.md` (`## Taken`, L2, 2026-11-12): provenance showing that paragraph was added for the two-skill split.
- `better-than-training` — `.claude/hooks/tests/posttool-skill.test.ts` (`INLINE_POSITIONAL_SKILLS`, inspected 2026-11-27): hardcodes `'admin-mini-blueprint'` as one of the inline positional skills.

### 4. Pitfalls and removers

1. **Tests still assuming `admin-mini-blueprint` is an inline positional skill fail once it moves to `context: fork`:**
   - *Remover (part of option + done-criterion):* Remove `'admin-mini-blueprint'` from `INLINE_POSITIONAL_SKILLS` (and update the comment) in `.claude/hooks/tests/posttool-skill.test.ts`, update `.claude/hooks/tests/mini-blueprint-entry.test.ts` (`the docs and shape contract carry the entry`), and run `bun test ./.claude/hooks/tests/posttool-skill.test.ts ./.claude/hooks/tests/mini-blueprint-entry.test.ts`.

### 5. Questions the fork should ask and does not

- Pair Q4 explicitly with removing `'admin-mini-blueprint'` from `INLINE_POSITIONAL_SKILLS` in `.claude/hooks/tests/posttool-skill.test.ts` so the test inventory matches the retired shape.
