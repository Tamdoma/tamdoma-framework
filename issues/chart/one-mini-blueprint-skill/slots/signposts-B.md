# Signposts missed angles (B), chart one-mini-blueprint-skill

Checked against `INTAKE.md`, `forks/seed-937.md` (treated as locked), `slots/signposts-draft.md`, and live surfaces under `.claude/skills/`, `.claude/workflow/`, `.claude/hooks/`, and prior charts (`dispatch-records`, `dispatch-contract`, `update-consumer-path`).

## Missed angles

### M1. Priority between typed `/admin-mini-blueprint` entry and the handoff/log/fork planner contract

Seed #937 locks one skill (`admin-mini-blueprint`) with planning folded into it. Today the two skills exist only because the live hooks make their two contracts mutually exclusive on a single skill:

- **Typed slash entry** requires `argument-kind: positional`: `.claude/hooks/userprompt/typed-entry.ts` (`main`) blocks any typed slash command resolving to `argument-kind: handoff`. `.claude/skills/admin-select-extensions/SKILL.md` (attach-point refusal) and `.claude/docs/commands.md` explicitly direct operators to type `/admin-mini-blueprint`.
- **The planner's handoff/log/injection/fork contract** requires `argument-kind: handoff` + `context: fork`:
  - `.claude/hooks/infrastructure/enforcement/normalize.ts` (`normalizeInvocation`, `case 'Skill'`) parses `handoffPath`/`handoff` only when `skill?.argumentKind === 'handoff'`.
  - `.claude/hooks/pretool/pretool-skill.ts` (`runAdmission`) opens a declared-output window (`openDeclaredOutputAuthority`) only when `invocation.handoffPath && invocation.handoff` are present.
  - `.claude/hooks/validation/validate-log-route.ts` (`validateLogRoute`) blocks any write under `.spec/.../logs/...` with `log-facts-context-missing` unless `log_path` is the declared output of a dispatched handoff.
  - `.claude/workflow/skill-shape-contract.md` (`### Step 0 Library Discovery`) and `.claude/hooks/tests/page-line-contract.test.ts` (`SKILL.md paged inject lines`) enforce ten `!` `inject-context.ts` page lines on `handoff` skills and forbid them on `positional` skills.
  - `.claude/workflow/orchestrator/mini-blueprint-plan.md` (`## Planner Log Location`, `## Session-Crash Resume`) assumes a handoff-dispatched planner log in both workspace (`.spec/workspaces/[workspace]/logs/administration/...`) and root (`.spec/administration/logs/...`) locations.

Evidence alone cannot decide which invariant yields when the two skills become one: keeping typed `/admin-mini-blueprint <request>` working (making the merged skill `positional`, which gives up handoff-dispatched planner logs, `inject-context.ts` paging, and log-based crash resume unless hook contracts change) vs. keeping the Skill-lane handoff/log/fork contract (making `admin-mini-blueprint` `handoff`, which means typing `/admin-mini-blueprint` is refused and operators ask the agent in prose unless `typed-entry.ts` changes).

- **Draft question changed or added:** Adds a primary signpost ahead of Q2, and reframes Q2 and Q5 (both currently presuppose a plain merge/rename in which a planner log still exists at a new path; note also that Q5 names only the root log path `.spec/administration/logs/admin-design-mini-blueprint/` and omits the workspace log path `.spec/workspaces/[workspace]/logs/administration/admin-design-mini-blueprint/` from `mini-blueprint-plan.md` `## Planner Log Location`).

### M2. Earlier operator and chart decisions placed in tension by #937 (standing vs. re-opened)

Draft Q1 carries *"re-decide an earlier rejection on new evidence"* in general, but does not name the specific prior decisions that #937 collides with:

- **Operator effort pin `OPERATOR_2026_09_23` (`W3/H-A`)**: `.claude/workflow/scripts/contracts-verify.ts` (`EFFORT_ORACLE`, `OPERATOR_2026_09_23`, `collectEffortOracleFindings`, `collectSkillFrontmatterFindings`) pins `admin-design-mini-blueprint` to `model: claude-opus-5-5`, `effort: high`. `collectSkillFrontmatterFindings` refuses `effort` on any skill without `context: fork`, and `collectEffortOracleFindings` raises `stale-oracle-entry` if `admin-design-mini-blueprint/SKILL.md` is removed without updating `EFFORT_ORACLE` and `unknown-operator-basis` if `EFFORT_ORACLE` names a skill absent from the frozen `OPERATOR_2026_09_23` list. Whether `W3/H-A` (`effort: high`, forcing `context: fork` and migrating the frozen basis key) is a standing lock or may be dropped if the skill runs inline cannot be decided by evidence alone.
- **Universal typed handoff refusal**: `issues/chart/dispatch-records/forks/typed-skill-entry.md` (`## Taken`) locked `typed-entry.ts` to refuse every typed `argument-kind: handoff` skill with no prompt-submit window or per-skill carve-out.
- **Prior `#585` typed-entry pick**: `issues/chart/dispatch-contract/forks/typed-entry.md` (`## Taken`) chose the two-skill split (`option a`) specifically to keep typed `/admin-mini-blueprint` while rejecting both `option b` (positional+forked returning its plan in reply instead of a log) and `option c` (prose-only agent dispatch). Because #937 removes `option a`, at least one of those standing locks or rejections must be re-opened.

- **Draft question changed or added:** Adds a signpost (parallel to `issues/chart/update-consumer-path/forks/signposts.md` Q2) deciding item-by-item which earlier locks stand (`W3/H-A` high effort / fork isolation, `typed-entry.ts` refusal, `#585` typed invocation) and which are re-opened on #937's evidence.

### M3. Scope / hard limit on modifying shared Skill-lane hooks and contracts vs. staying inside existing skill shapes

Draft Q2 (`Reach`) only contrasts live references against recorded `*.jsonl` transcripts, and `Hard limits proposed` only bars live changes, paid launches, and writes outside the framework repo. That leaves an unstated boundary that steers every later design pick:

- **Stay inside existing hook and skill-shape contracts**: leave `.claude/hooks/userprompt/typed-entry.ts`, `.claude/hooks/validation/validate-log-route.ts`, `.claude/hooks/infrastructure/enforcement/normalize.ts`, `.claude/hooks/pretool/pretool-skill.ts`, and `.claude/hooks/tests/page-line-contract.test.ts` unchanged; choose strictly among shapes the runtime already supports (`handoff`+`fork`, `positional`+`fork`, or `positional` inline); and decide whether to delete the now-orphaned *"inline dispatching-entry shape"* from `.claude/workflow/skill-shape-contract.md` (`### The lane frontmatter field`). Command check across all 23 `argument-kind: positional` skills (`for f in $(rg -l 'argument-kind: positional' .claude/skills/*/SKILL.md); ...`): 14 are `context: fork` with `lane:none`, 8 are inline with `lane: script`, and only `.claude/skills/admin-mini-blueprint/SKILL.md` is inline with `lane:none` — it is the sole instance of that contract shape in the repository.
- **Open shared hook/contract boundaries**: permit changes to `typed-entry.ts`, `validate-log-route.ts`, or `normalize.ts` (for example, to admit positional-skill logs or a hybrid typed/handoff path), expanding blast radius across all skills.

- **Draft question changed or added:** Changes Draft Q2 (`Reach`) and `Hard limits proposed`.

### M4. Proof boundary when the chosen shape relies on unproved Claude Code host behavior

Draft Q4 offers only `(a, rec) existing hook tests and contracts checks over fixtures, no paid run` vs. `(b) add a recorded live mini-blueprint walk`, and `Hard limits proposed` sets `no paid launches`.

- Evidence from `issues/chart/dispatch-records/forks/typed-skill-entry.md` (`## Probes` H1) and `issues/chart/dispatch-contract/forks/typed-entry.md` (`## Taken`, `T4` & `Cut`): host probe H1 verified only `UserPromptExpansion` payload and blocking (`num_turns: 0`). Neither H1 nor fixture tests verify how the real Claude Code host handles a typed `positional` + `context: fork` skill (whether a typed command forks, honors `effort: high`, and returns a `## Phase Plan` block cleanly to the main conversation before `Plan Approval`), nor how `user-invocable: false` behaves in interactive autocomplete if `admin-mini-blueprint` becomes `handoff`-only.
- If the merged shape relies on one of those unproved host behaviors, the session must decide between two distinct postures that Q4 does not separate: strictly zero paid calls (accepting the host assumption as a named limit in the leaf, as `dispatch-contract` `T4` did) vs. allowing a bounded single-turn host probe (distinct from a full live mini-blueprint walk) to settle the host mechanic before handoff.

- **Draft question changed or added:** Changes Draft Q4 (`Proof`) and refines `Hard limits proposed` (`no paid launches`).
