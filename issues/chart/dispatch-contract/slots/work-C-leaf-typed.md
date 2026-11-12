# work-C leaf review: mini-blueprint-entry (typed-planner-entry)

Reviewer: leaf-review worker, slot C (dispatch-contract). Repo HEAD aeb0b7f825, read-only.
Method: read brief.md + design.md, verified every named surface against live code; ran the real
decideSpecPath, decideSkillOutputPath and handoff-resolver.ts draft on probes below.

## Verdict per check

### 1. Named surfaces

- `.claude/workflow/skill-shape-contract.md` exists. Section shape: anchors + prose sections
  (`### The lane frontmatter field`, `### Step 0 Library Discovery` states positional skills carry
  no `!` lines). No enumerated "shapes" list; adding a named shape is a free-form insert.
- `.claude/skills/admin-select-extensions/SKILL.md`: `/admin-design-mini-blueprint` appears
  exactly 3x as typeable text — description frontmatter line 5, attach-point stop line 69,
  acceptance checklist line 129. Design's line numbers and surface list are exact. No defect.
- `.claude/hooks/tests/extension-selection-flow.test.ts:52`: assertContains content
  '/admin-design-mini-blueprint' — matches design. No defect.
- `.claude/workflow/orchestrator/mini-blueprint-plan.md`: line 119 is the only path statement;
  `## Session-Crash Resume` step 1 states the workspace form inline. There is NO separate
  "log-location" step today — see defect D1.
- `package.json`: `contracts:verify` = `bun .claude/workflow/scripts/contracts-verify.ts`;
  `hooks:verify` -> `hooks:verify:core` -> sequential typecheck, hooks:selftest (bun test
  ./.claude/hooks/tests), hooks:parity, contracts:verify, hooks:verify-libraries
  (scan-context-loading.ts --check), hooks:verify-mojibake, test:image-prop-wiring.
  Both scripts exist and scan .claude/skills. No defect on names.

### 2. Criterion 2 probes (ran real code)

- Slug conversion: no slugify utility is named by brief or runbook; test invents it. Ran
  `'Add Pricing_Page'.toLowerCase().replace(/[^a-z0-9]+/g,'-')` = `add-pricing-page`.
  Judges only check `[a-z0-9-]+` filename class, so any conversion inside that class passes —
  not a correctness defect, but the conversion rule is left to the implementer (minor, see D3).
- Ran real judges (probe file /tmp/judge-check.ts):
  - ws form `.spec/workspaces/website/logs/administration/admin-design-mini-blueprint/2026-11-12-add-pricing-page.md`:
    decideSpecPath(…, 'website', registryCategories) -> allowed:true "Valid workspace skill execution log path";
    decideSkillOutputPath(…, 'website') -> blocked:false.
  - root form `.spec/administration/logs/admin-design-mini-blueprint/2026-11-12-add-pricing-page.md`:
    decideSpecPath(…, null, cats) -> allowed:true "Valid skill execution log path";
    decideSkillOutputPath(…, null) -> blocked:false (rootMatch + owner category administration + outputType log).
- Resolver: `handoff-resolver.ts draft admin-design-mini-blueprint --mode direct --existing-handoff <file>`
  where file holds inputs.operator_prompt = `"add a page"\n../../.spec/config.md` and
  outputs.log_path root form -> status RESOLVED, missing_fields [], operator_prompt preserved
  byte-for-byte (quotes, newline, ../ kept). Same run under `--mode blueprint` (no active
  workspace) -> RESOLVED, missing_fields [] (draft_handoff.blueprint undefined, no missing field).
- --existing-handoff exists: parseCliArgs reads a JSON FILE path (never a shell arg). Draft output
  = ResolverReport JSON on stdout only; the drafted handoff lives at `report.draft_handoff`
  (contracts.ts:223). Assertion target for criterion 3 exists and is well-defined.
- "both modes" wording: brief criterion 2 says "resolves in both modes"; standing design says
  "with and without an active workspace". Draft --mode blueprint is legal even with no active
  blueprint (verified RESOLVED above), so literal reading is testable but different coverage —
  ambiguity, see D2.
- Note (not a defect): handoff-drafting.md User Overlay lists `libraries` as allowed top-level
  key but OVERLAY_KEYS (handoff-resolver.ts:79) rejects it. Pre-existing doc drift outside leaf scope.

### 3. New-folder consumers

- D4 BLOCKING: contracts-verify.ts collectEffortOracleFindings emits `missing-model` for EVERY
  skill dir lacking `model:` frontmatter (lines ~676-684: skills iterated from readdir, no oracle
  exemption; expectedModel defaults claude-opus-5-5). Brief's frontmatter spec
  (user-invocable, argument-kind, "no context/effort/output-type/lane") says nothing about `model:`.
  A SKILL.md written to brief spec fails `bun run contracts:verify` -> criterion 5 cannot pass
  without the implementer discovering and adding `model: claude-opus-5-5`.
- D5 BLOCKING: hooks:verify-libraries runs scan-context-loading.ts --check, which regenerates the
  coverage table over all skill dirs and fails with coverage-drift unless
  .claude/hooks/tests/context-loading-coverage.md gains an `admin-mini-blueprint | no_libraries`
  row. That file is not in the leaf's owned surfaces. Criterion 5 cannot pass as scoped.
- contracts-verify collectSkillFrontmatterFindings: new shape passes (no effort, no lane, no
  libraries.required, no disable-model-invocation; context absent so no model/effort pairing rules).
- SCRIPT_LANE_SKILLS audited set (contracts-verify.ts ~line 330): omits the new skill — correct
  since it has no lane key (default fork semantics).
- scan-skill-shape.ts: catalog_presence/id_shape/surjection only fire on subroutines/ dirs;
  local-planning block requirement is prose-only for unpartitioned skills. No break.
- EFFORT_ORACLE: entry not needed (skill has no effort).
- No hard skill-count assertions found (only >=120 lower bound in admission-scratch-479).
- Registry parses argument-kind only; user-invocable is unparsed by skill-registry (host reads
  frontmatter). argument-kind: positional is a valid kind (registry line 159).
- Handoff-side contract for the dispatched planner unchanged: getRequiredOutputKeys returns only
  outputs.log_path for output-type: log (validate-handoff-schema.ts:1128).

### 4. Criterion 1 harness

- typed-entry.test.ts builds the registry from the REAL .claude/skills via getSkillRegistry()
  (line ~20, comment "read from this repo's real skill registry, never copied into the test").
  New folder is picked up automatically; no fixture needed. No defect.
- Refusal text: test asserts toContain(skillName) + toContain('Skill tool'), not the exact string.
  Real refusal: "Typed /<cmd> resolves to skill <name>, whose argument kind is handoff. Have the
  agent dispatch it through the Skill tool instead of typing it as a command." A case can use
  admin-design-mini-blueprint by name. No defect.
- Positional pass case: pickSkill('positional') returns first registry hit (admin-activate-partner);
  the new skill needs its own named case — design already names it. No defect.

### 5. Criterion 4 structure

- mini-blueprint-plan.md order at HEAD: `## Plan Approval` (~line 33) precedes `## Plan Walking`
  (which writes handoffs, step 3) and `## Handoff Construction`. Approval-before-handoff holds
  by section order and by "wait for explicit approval before writing any phase handoff". No defect.

### 6. Missed consumers/docs

- All `/admin-design-mini-blueprint` typeable references: admin-select-extensions SKILL.md x3
  (covered), mini-blueprint-plan.md:107 (re-dispatch via Skill lane — not operator typing; keep),
  resume-round-trip-example.md (phase skill field — not typing).
- No menu/catalogue file enumerating user-invocable skills found (host reads frontmatter).
- context-loading-coverage.md row — covered under D5.
- contracts-verify.ts:528/558 EFFORT_ORACLE + OPERATOR_2026_09_23 entries for the planner: no change
  needed (planner unchanged).

## Defects

- D1 (criterion n/a — owned-surface ambiguity, medium): design/brief describe a "log-location step"
  that crash-resume "reads". At HEAD (line 119) the only path statement lives inline inside
  Session-Crash Resume step 1; no log-location step exists. Implementer must guess whether to
  create a new section and point resume step 1 at it, or edit line 119 in place (then "the
  crash-resume step ... reads the same step" is false). Also leaves open where the new step's
  heading sits so the entry can point at it.
- D2 (criterion 2, low-medium): "in both modes" conflicts with standing design's "with and without
  an active workspace". Verified blueprint-mode draft resolves with no workspace, so both readings
  are runnable but assert different things. Implementer must guess scope.
- D3 (criterion 2, low): "New  FAQ section" — no slug conversion rule named (no repo slugify for
  log names exists; closest is batch-size-fit.ts's [^a-z0-9]+ -> -). Any [a-z0-9-]+ result passes
  both judges, so pass/fail is safe, but the test's expected slug string is invented.
- D4 (criterion 5, HIGH): contracts-verify collectEffortOracleFindings refuses skills without
  `model:` frontmatter (missing-model). Brief's frontmatter spec omits model; a literal
  implementation fails contracts:verify. Implementer must guess to add model: claude-opus-5-5.
- D5 (criterion 5, HIGH): hooks:verify-libraries (inside hooks:verify) fails coverage-drift unless
  .claude/hooks/tests/context-loading-coverage.md gains a row for admin-mini-blueprint — the file
  is absent from owned surfaces. Criterion 5 cannot pass within owned surfaces.
