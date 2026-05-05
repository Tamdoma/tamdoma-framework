# Implementation - Foundation Workspace And Config

## Inherited Intent Snapshot

- **Requested change**: Implement the foundation contracts for the satellite-network blueprint as six artifacts under a sibling umbrella folder at `.claude/workspaces/seo/satellite-network/`. Direct-author the two JSON Schemas, the two reference examples, the per-site template tree, and one README that documents conventions, slug rule, runtime roots, ledger state vocabulary, folder ownership, and operator-intent vocabulary as prose.
- **Execution outcome sought**: After this issue lands, downstream leaves can bind to stable schema, path, slug, ledger-state, folder-ownership, and operator-intent contracts. Schemas validate their reference examples cleanly. The per-site template ships intact under git. No bootstrap skill is generated, no JSON contract files are committed, no Ajv dependency is added, no validator wrapper is committed, no stub manifest is shipped, and no `framework:verify` composition change is made.
- **Why this implementation matters now**: Leaves 02-16 will open in parallel worktrees and bind to these schemas, paths, and conventions. Any drift in field names, state enums, path layouts, or folder ownership after parallel work begins multiplies into cross-leaf rework. Leaf 17 generates the runnable blueprint manifest (one markdown file at `.claude/workspaces/seo/blueprints/satellite-network.md`) via `meta-create-blueprint` and absorbs per-network init as its phase 1, matching the existing `backlink-preflight` precedent.
- **Constraints and exclusions**: No bootstrap skill (`admin-init-seo-network`). No JSON contract files (`operator-intents.json`, `site-folder-ownership.json`). No Ajv dependency. No `.claude/workflow/scripts/validate-json-schema.ts` wrapper. No blueprint-local verifier or smoke-test script. No optional resolver stub at `.claude/workspaces/seo/blueprints/satellite-network.md`. No `.claude/commands/pbn/` files. No runtime write-boundary validator. No global framework schema migration. No `framework:verify` composition change. No new lockfile.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. The audit confirmed the dropped artifacts (bootstrap skill, JSON contracts, Ajv, validator wrapper, verifier, smoke test, stub) had zero downstream consumers across leaves 02-17. Ship only the load-bearing artifacts. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger**: The synthesized planning decisions (revised to Option A) are closed and on disk. Implementation may begin once this synthesized brief is approved.

## Implementation Scope

In scope:

- Foundation umbrella folder at `.claude/workspaces/seo/satellite-network/` (sibling to `.claude/workspaces/seo/blueprints/`) containing `schemas/`, `examples/`, `per-site-template/`, and `README.md`.
- Two JSON Schema draft 2020-12 documents (`pbn-network-config.schema.json`, `ledger.schema.json`) with strict object closure at every nested level.
- Two reference examples (`pbn-network-config.example.json`, `ledger.example.json`) that validate against their schemas and represent a 5-site Chicago HVAC 2026-Q2 network.
- Per-site template directory tree with eight `.gitkeep` markers (including the nested `04-content/pages/.gitkeep` and `06-images/pages/.gitkeep`).
- One README documenting: every artifact, the slug rule's four predicates with examples, the `_schema_version` migration policy, the two runtime roots, the ledger state vocabulary, the per-site folder ownership table, the operator-intent vocabulary with stable `intent_id` strings and ledger reads/writes/transitions/preconditions, the rule that downstream leaves reference these conventions and `intent_id` strings rather than slash-command filenames, the rule that the per-site template under `.claude/` is read-only source material, and the pointer that Leaf 17 generates the runnable blueprint manifest via `meta-create-blueprint` and absorbs per-network init as its phase 1.

Out of scope:

- The final runnable blueprint manifest at `.claude/workspaces/seo/blueprints/satellite-network.md`. Leaf 17 generates the only blueprint file via `meta-create-blueprint`.
- A bootstrap skill `admin-init-seo-network`. Per-network initialization (validate config, create runtime roots, copy template, write ledger) is absorbed into Leaf 17 phase 1, matching the framework precedent.
- A `meta-create-skill` handoff JSON or invocation. None happens in this issue.
- JSON contract files for folder ownership or operator intents. Their semantics are README prose plus stable identifiers downstream leaves reference.
- An Ajv dependency in `package.json`. Schema/example validation in this issue is a one-off check (manual review or a transient `bun -e` script using a temporary import); no validator is committed.
- A `.claude/workflow/scripts/validate-json-schema.ts` wrapper.
- A blueprint-local `scripts/verify-foundation.ts` verifier or `scripts/smoke-init.ts` smoke test.
- An optional resolver stub at `.claude/workspaces/seo/blueprints/satellite-network.md`.
- `.claude/commands/pbn/` slash-command files (Leaf 17 owns the operator command surface).
- Runtime write-boundary validator (deferred to a downstream/integration leaf).
- Any downstream content/build/deploy/audit/status/drip/teardown skill behavior.
- Global framework verification composition changes. `framework:verify` runs unchanged.

## Non-Goals

- Build the satellite-network workflow.
- Provide reusable global validators.
- Standardize handoff path conventions.
- Switch the repo lockfile.

## Deliverables

The foundation ships exactly six artifacts under `.claude/workspaces/seo/satellite-network/`:

1. `.claude/workspaces/seo/satellite-network/schemas/pbn-network-config.schema.json`
2. `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json`
3. `.claude/workspaces/seo/satellite-network/examples/pbn-network-config.example.json`
4. `.claude/workspaces/seo/satellite-network/examples/ledger.example.json`
5. `.claude/workspaces/seo/satellite-network/per-site-template/` with eight `.gitkeep` markers (including the nested `04-content/pages/.gitkeep` and `06-images/pages/.gitkeep`).
6. `.claude/workspaces/seo/satellite-network/README.md`

No other files are created or modified by this issue.

## Risks

1. **Wrong umbrella path.** Putting any artifact under `.claude/workspaces/seo/blueprints/satellite-network/` would collide with the eventual one-file manifest at `.claude/workspaces/seo/blueprints/satellite-network.md` that Leaf 17 generates. Mitigation: the umbrella folder is `.claude/workspaces/seo/satellite-network/` (sibling to `blueprints/`, not nested inside it). Phase 1 explicitly verifies no files land under `.claude/workspaces/seo/blueprints/satellite-network/`.
2. **Wrong artifact root regression.** Any code path that uses `.spec/workspaces/seo/deliverables/seo/satellite-network/`, `.spec/workspaces/seo/deliverables/satellite-network/`, `.spec/workspaces/seo/orchestrator/<network_id>/`, or `.claude/blueprints/satellite-network/` contradicts an approved decision. Mitigation: this issue authors no skill code, no helper modules, and no commands; the only place these strings could appear is the README. The README is reviewed at Phase 2 against the approved path discipline.
3. **`additionalProperties: false` missed at one nested level.** Each schema has roughly ten nested object types. A single missed level silently widens the contract. Mitigation: author the schemas with `additionalProperties: false` set on every object level (top-level, `properties.<key>` objects, `items` objects, `$defs` entries). Manual line-by-line review at Phase 2 catches misses; no committed walker is required for this leaf because foundation does not need the AST audit infrastructure.
4. **Slug rule drift between schema and README.** The slug rule is four predicates (anchored kebab pattern, at-least-one hyphen, no `--`, terminal time token). Implementing it as one combined regex is harder to review and produces opaque operator errors. Mitigation: implement four named anchored predicates in the schema (via `allOf` with separate `pattern` checks). Document the same four predicates in the README. Leaf 17's phase 1 init enforces the same rule when validating an operator-supplied config.
5. **Ledger breadth misread as already-implemented behavior.** Foundation ships the full state vocabulary (13 network states, 14 per-site states), but no transitions are produced by foundation tooling. Mitigation: the README labels every state value with its expected producing leaf or notes "registered for downstream leaves; not produced by foundation tooling".
6. **Schema example validation drift.** The reference examples must validate against the schemas, but no validator is committed. Mitigation: at Phase 3, run a one-off check (a transient `bun -e` snippet that imports Ajv via `bun add --save-dev ajv ajv-formats` in a throwaway environment, OR an equivalent in-tree node script that gets removed before commit, OR a manual eyeball review against the schema rules). The check produces a transient log that is not committed. If a downstream leaf later needs a committed validator, that leaf brings its own.

## Ordered Execution Structure

Execute in three phases. Phases are sequential.

### Phase 1 - Foundation umbrella skeleton

Must complete before Phase 2.

- [x] Create the directory `.claude/workspaces/seo/satellite-network/` (sibling to `.claude/workspaces/seo/blueprints/`). Confirm by file listing that the path resolves.
- [x] Create `schemas/`, `examples/`, and `per-site-template/` underneath.
- [x] Author the eight per-site-template phase folders with `.gitkeep` markers in each, including the nested `04-content/pages/.gitkeep` and `06-images/pages/.gitkeep`. Confirm via `git status` that all eight `.gitkeep` files are tracked.
- [x] Confirm by file listing that no files were placed under:
   - `.claude/blueprints/satellite-network/` (the seed-wrong path)
   - `.claude/workspaces/seo/blueprints/satellite-network/` (reserved for the eventual one-file manifest)
   - `.claude/workspaces/seo/blueprints/satellite-network.md` (no stub manifest)
- [x] Confirm `package.json` and `package-lock.json` are unchanged (no Ajv added).
- [x] Confirm no new files exist under `.claude/workflow/scripts/`.

### Phase 2 - Schemas, examples, README

Phase-internal parallelism: items 1, 2, and 5 can be authored in any order. Items 3 and 4 depend on items 1 and 2 (examples must validate against schemas).

- [x] **`schemas/pbn-network-config.schema.json`** - draft 2020-12. `additionalProperties: false` at every nested level. `_schema_version: "0.1.0"` (const). Top-level required keys per planning brief. `network_id` validated via `allOf` with four anchored `pattern` predicates:
   - kebab lexical pattern: `^[a-z0-9](?:[a-z0-9-]{1,62}[a-z0-9])$`
   - at-least-one-hyphen: `^.*-.*$`
   - no-double-hyphen: `^(?:[^-]|-(?!-))*$`
   - terminal time token: `^.*-(?:\d{4}-q[1-4]|\d{4}-(?:0[1-9]|1[0-2]))$`

   `package.size` enum `[5, 10, 15]`. `sites` array of objects with strict closure. `sites[].site_id` matches `^site-[1-9][0-9]*$`. `site_type` enum `["fake_business", "info_or_blog", "review_or_comparison"]`. Closed-set fields elsewhere (`client.source`, infra rotation strategy, registrar, image strategy, indexing provider, deployment/hosting strategy fields) use enums per the parent seed. Defaults inlined where the parent seed defines them.

   Cross-field invariants NOT cleanly expressible in JSON Schema (sites length equals package.size, site_id values exactly `site-1..N`, per_site_overrides references valid) are documented in the README so Leaf 17 phase 1 inherits them as init-time checks.

- [x] **`schemas/ledger.schema.json`** - draft 2020-12. Strict closure. `_schema_version: "0.1.0"` (const). Network state enum: `pending | planning | building | audited | awaiting_approval | approved | deploying | live | halted | tearing_down | cooldown | archived | aborted`. Per-site state enum covers planned, building, built, audited, awaiting_approval, approved, domain_ready, deploying, live, handed_off, halted, tearing_down, archived, aborted. `phase_log[]` items require `phase`, `site_id` (nullable), `started_at`, `completed_at`, `status`, `input_hash`, `output_hash`, `deliverables`, `error` (nullable). Late-lifecycle fields (`drip_history`, `teardown`, `indexing`, `operator_intents`) ship as `null`-allowed empty objects/arrays so downstream leaves populate them without changing the top-level shape.

- [x] **`examples/pbn-network-config.example.json`** - 5-site Chicago HVAC 2026-Q2 network. `network_id: "chicago-hvac-2026-q2"`. Every required field populated with placeholder-but-realistic values.

- [x] **`examples/ledger.example.json`** - initial post-init ledger for the config example. `current_state: "pending"`, all five sites in `planned`, `phase_log: []`, all late-lifecycle fields as their schema-allowed empty/null shape.

- [x] **`README.md`** at `.claude/workspaces/seo/satellite-network/README.md`. Covers:
   - the six foundation artifacts
   - the slug rule's four predicates with examples (valid: `chicago-hvac-2026-q2`, `denver-plumbing-2026-03`; invalid: `Chicago-HVAC-2026-Q2`, `chicago-hvac`, `chicago--hvac-2026-q2`, `chicago-hvac-2026q2`)
   - the `_schema_version: "0.1.0"` migration policy
   - the two runtime roots: `.spec/workspaces/seo/satellite-network/<network_id>/` for control state; `seo/satellite-network/<network_id>/<site_id>/` for SEO artifacts
   - the ledger network and per-site state vocabulary, with each value labeled by expected producing leaf or noted "registered for downstream leaves; not produced by foundation tooling"
   - the per-site folder ownership table mapping each numbered phase folder (`01-persona/`, `02-schema/`, `03-ia/`, `04-content/pages/`, `05-design-system/`, `06-images/pages/`, `07-build/`, `08-audit/`) to its owning leaf and primary artifacts (final owner-leaf numbers track SERIES.md)
   - the operator-intent vocabulary: stable `intent_id` strings (`init`, `status`, `resume`, `approve`, `reject_or_halt`, `mark_handoff`, `drip`, `teardown`), each with description, `ledger_reads`, `ledger_writes`, `state_transitions` (`{from, to, scope: "network"|"site"}` shape), `preconditions` (declarative ledger predicates)
   - the rule that downstream leaves reference these conventions and `intent_id` strings; they never embed slash-command filenames
   - the rule that the per-site template under `.claude/` is read-only source material; runtime writes go to `seo/satellite-network/<network_id>/<site_id>/`
   - the init-time cross-field invariants (sites length equals package.size, site_id values exactly `site-1..N`, per_site_overrides references valid) that Leaf 17 phase 1 enforces
   - the pointer that Leaf 17 generates the runnable blueprint manifest at `.claude/workspaces/seo/blueprints/satellite-network.md` via `meta-create-blueprint` and absorbs per-network init as its phase 1, matching the existing `backlink-preflight` precedent

### Phase 3 - Verification

- [x] One-off validation: `examples/pbn-network-config.example.json` validates against `schemas/pbn-network-config.schema.json`. Use a transient `bun -e` snippet that pulls Ajv via `bun add --save-dev ajv ajv-formats` in a throwaway environment, OR an equivalent in-tree node script that gets removed before commit. Document the validation command in the issue notes (not committed). If the operator prefers, manual eyeball review against the schema rules is acceptable since both schema and example are reviewable JSON.
- [x] One-off validation: `examples/ledger.example.json` validates against `schemas/ledger.schema.json`. Same approach as above.
- [x] Run `bun run hooks:typecheck`. Passes (this issue adds no new TS modules; this is a regression check, not a new gate).
- [x] Run `bun run framework:verify`. Passes end-to-end. (This issue does not extend the pipeline; it must continue to pass as-is.)
- [x] Confirm `package.json` and `package-lock.json` are unchanged.
- [x] Confirm no new files under `.claude/workflow/scripts/`.
- [x] Confirm no files under `.claude/workspaces/seo/blueprints/satellite-network/` and no `.claude/workspaces/seo/blueprints/satellite-network.md`.
- [x] Confirm no skills under `.claude/skills/` matching `admin-init-seo-network` or pbn/satellite-network domain prefixes.
- [x] Confirm by `git status` that the foundation artifact changes are present and that companion diffs outside `.claude/workspaces/seo/satellite-network/` are authorized by the Option A synthesis revision rather than unresolved implementation defects. Authorized companion diffs include `.claude/skills/meta-create-blueprint/SKILL.md`, downstream satellite planning files, and `SERIES.md`.

## Review Addendum

- Last review date: 2026-05-05
- Checked by agent: Claude
- Checker LLM: Claude Opus 4.7 (1M context)
- Addendum authored by: Claude
- Issue state: D-merge-foundation-workspace-and-config
- Summary: Independent re-check confirms merge readiness. The ledger schema null-allowed repair is correctly applied (`drip_history`, `indexing`, `operator_intents` now use `anyOf: [{type: "null"}, {type: "array", items: ...}]`, matching the existing `teardown` shape). Transient Ajv 2020-12 validation in a throwaway temp environment (not committed) confirms: both reference examples validate; the ledger example also validates with the three repaired fields mutated to `null`; an extra top-level key is correctly rejected (proves `additionalProperties: false` is in force at the top level). `bun run hooks:typecheck` and `bun run framework:verify` both pass (29 compliant skills, 0 failures, 0 shape findings, 0 regressions). All Fix Checklist items from the prior C-fix pass are now complete. State drift reconciled: both worktree and main checkout are at `D-merge-foundation-workspace-and-config`.

### Fix Checklist
- [x] Foundation artifacts live under `.claude/workspaces/seo/satellite-network/`, with no forbidden blueprint/stub/command/bootstrap paths created.
- [x] Both schemas use draft 2020-12, include the four anchored slug predicates, and close every object schema with `additionalProperties: false` (line-by-line verified across `pbn-network-config.schema.json` top-level + `package` + `client` + `geography` + `strategy` + `strategy.site_type_distribution` + `infrastructure` + `content` + `images` + `indexing` + `deployment` + `$defs.site` + `$defs.site.domain` + `$defs.site_override` + `$defs.site_override.overrides` + `$defs.site_override.overrides.domain`; and across `ledger.schema.json` top-level + `$defs.site_ledger` + `$defs.domain_state` + `$defs.phase_log_item` + `$defs.drip_history_item` + `$defs.teardown_state` + `$defs.indexing_item` + `$defs.operator_intent_record`).
- [x] Both examples parse against their schemas; example values populate every required field; example late-lifecycle fields use empty arrays/null and validate against the current schema. The repaired ledger schema also validates when `drip_history`, `indexing`, and `operator_intents` are set to `null`.
- [x] README documents the two runtime roots, slug rule with valid/invalid examples, `_schema_version` migration policy, ledger state vocabulary with per-state producer attribution, per-site folder ownership table, operator-intent vocabulary with `intent_id` / reads / writes / transitions / preconditions, read-only template rule, init-time invariants (sites length, site_id sequence, per_site_overrides references, site_type_distribution sum), and Leaf 17 blueprint-generation ownership pointer.
- [x] Out-of-scope `.claude/skills/meta-create-blueprint/SKILL.md` diff classified: AUTHORIZED by the Option A synthesis revision (codifies the umbrella-folder convention so future blueprints follow the same pattern). Recorded in the Addendum Log entry dated synthesis revision (line 197). The unchecked Regression Checklist line for admin/meta skills already documents this exception.
- [x] Out-of-scope issue/planning diffs classified: AUTHORIZED by the Option A synthesis revision. `06-integration/.../planning/plan.md` absorbs per-network init into Leaf 17 phase 1 (per the `backlink-preflight` precedent). `SERIES.md` reflects the new umbrella path and conventions. `05-skills-status-and-maintenance/P-draft-network-tear-down/planning/plan.md` carries a pre-existing path correction (`deliverables/...` → `seo/satellite-network/...`) that aligns with foundation path discipline rather than violating it. None of these are regressions.
- [x] **Make `drip_history`, `indexing`, and `operator_intents` in `schemas/ledger.schema.json` honor the plan's null-allowed late-lifecycle field contract.** The implementation plan (Phase 2 deliverable for `ledger.schema.json`) specifies "Late-lifecycle fields (`drip_history`, `teardown`, `indexing`, `operator_intents`) ship as `null`-allowed empty objects/arrays." The repaired schema now uses `anyOf` for all three fields, matching the existing `teardown` null branch while preserving the original array item shapes.
  - [x] Concrete fix for `drip_history`: changed the bare array schema to `anyOf` with `null` plus the original array shape.
  - [x] Concrete fix for `indexing`: changed the bare array schema to `anyOf` with `null` plus the original array shape.
  - [x] Concrete fix for `operator_intents`: changed the bare array schema to `anyOf` with `null` plus the original array shape.
  - [x] Re-run transient Ajv validation: `examples/ledger.example.json` with `[]` values validates, and a throwaway null lifecycle ledger with these fields set to `null` validates. The throwaway file was removed.
  - [x] Re-run `bun run hooks:typecheck` and `bun run framework:verify`. Both pass; `framework:verify` still emits only the existing `test-audit-backlink-portfolio` contract warnings and exits 0.
  - [x] No example file change needed; the existing `[]` values remain valid under the wider `anyOf`.
- [x] No open findings remain for this check pass.

## Regression Checklist

- [x] Existing `seo` blueprints (`backlink-portfolio-audit.md`, `technical-seo-audit.md`) untouched.
- [x] No unauthorized admin/meta skill changes. `admin-activate-workspace` and `admin-select-blueprint` are untouched; `.claude/skills/meta-create-blueprint/SKILL.md` is modified as an authorized Option A companion diff to codify the sibling umbrella-folder convention.
- [x] No files under the seed-wrong path `.claude/blueprints/satellite-network/`.
- [x] No files under `.claude/workspaces/seo/blueprints/satellite-network/` (reserved for Leaf 17's one-file manifest).
- [x] No `.claude/workspaces/seo/blueprints/satellite-network.md` (no stub manifest).
- [x] No state under `.spec/workspaces/seo/orchestrator/<network_id>/` or `.spec/workspaces/seo/deliverables/`.
- [x] No new skill under `.claude/skills/admin-init-seo-network/`.
- [x] No new files under `.claude/workflow/scripts/`.
- [x] No new file under `.claude/skills/admin-init-seo-network/lib/` or any blueprint-local `scripts/` directory.
- [x] No slash-command filenames embedded in any foundation artifact.
- [x] No `.claude/commands/pbn/` files.
- [x] No new lockfile (`bun.lock`); `package.json` and `package-lock.json` unchanged.
- [x] No Ajv dependency added.
- [x] `framework:verify` composition unchanged.

## Rollout Notes

- **Worktree discipline**: All implementation happens in `.claude/worktrees/foundation-workspace-and-config`. The issue-folder rename to `I-synth` is already applied in both checkouts.
- **Init responsibility relocation**: Per-network initialization moves to Leaf 17 phase 1. Leaf 17's planning brief at `06-integration/P-draft-satellite-network-blueprint-orchestrator/planning/plan.md` is updated in this revision pass to absorb the responsibility (validate config, create both runtime roots, copy per-site template into each site folder, write the initial ledger), matching the existing `backlink-preflight` precedent. No coordination ask remains for this issue.
- **Operator-intent vocabulary**: The README is the canonical source for stable `intent_id` strings during the parallel-leaves window. Leaf 17 will embed the same vocabulary in the generated blueprint manifest body alongside the final command files at `.claude/commands/pbn/`.
- **Folder ownership convention**: The README ownership table cites SERIES.md for final owner-leaf numbers. Implementation reads SERIES.md at the time of authoring and writes the table to match. Future SERIES.md changes that renumber leaves require a doc-only README touch.

## Done Means

Implementation of this issue is done when:

- The six foundation artifacts are on disk and committed in the worktree under `.claude/workspaces/seo/satellite-network/`.
- The schema examples validate against the schemas (one-off check; no committed validator required).
- `bun run hooks:typecheck` and `bun run framework:verify` pass.
- `package.json`, `package-lock.json`, and `.claude/workflow/scripts/` are unchanged.
- No bootstrap skill, no JSON contract files, no validator wrapper, no verifier, no smoke test, and no stub manifest exist.
- A downstream leaf can open a worktree against this branch and bind to the schemas, README conventions, and per-site template without inventing local variants.
- Leaf 17 can later run `meta-create-blueprint` against the foundation umbrella package and produce the final runnable manifest at `.claude/workspaces/seo/blueprints/satellite-network.md`, absorbing per-network init as its phase 1, without renaming foundation paths or reshaping schema fundamentals.

## Addendum Log

- Initial planning brief framed foundation as workspace/config/schema/path setup.
- Planning consultants independently agreed that the seed's workspace, blueprint path, and instance-state path assumptions needed correction.
- First planning rebuttal round resolved init ownership, ledger breadth, and folder ownership in favor of a generated foundation bootstrap skill, wider ledger state machine, and machine-readable ownership map.
- Second planning rebuttal round resolved the operator command surface in favor of machine-readable operator intents rather than normative slash-command filenames.
- Planning synthesis rewrote the planning brief as the planning decision contract and found no remaining user-choice fork.
- User clarified that actual generated sites and files are hard project-root artifacts. The artifact root was corrected to `seo/satellite-network/<network_id>/<site_id>/` while control state remains under `.spec/workspaces/seo/satellite-network/<network_id>/`.
- Implementation phase opened with Claude's independent position proposing a five-phase execution sequence, Ajv 2020 specificity, a combined slug regex, schema-walker `additionalProperties: false` audit, normalized config comparison for divergent re-init, and negative-test assertions. Codex's independent position emphasized two-root path discipline, smoke-test cleanup, the procedural rewrite of `implementation/plan.md`, and a grep audit for stale paths.
- Implementation rebuttals exchanged. Claude yielded to Codex on smoke-test cleanup, procedural rewrite of `plan.md`, and grep audit for stale paths. Codex yielded to Claude implicitly (no rebuttal pushback) on Ajv 2020 specificity, schema-walker audit, normalized config comparison, and negative-test assertions. Codex's rebuttal corrected four execution details: handoff path must be `.spec/workspaces/seo/orchestrator/handoffs/...` (not `.spec/workspaces/seo/handoffs/...`) per the spec-path validator; lockfile is `package-lock.json` not `bun.lock`; slug rule is cleaner as four named anchored predicates than as one combined regex; blueprint-local verification should not be wired into global `framework:verify`.
- Synthesis rewrote `implementation/plan.md` as the canonical execution contract producing 14 deliverables across five phases. No remaining user-choice fork. Issue root advanced from `I-draft` to `I-synth` in both main checkout and worktree.
- **Synthesis revision (Option A)**: After the synthesis closed, the user surfaced the framework-pattern mismatch (existing seo blueprints are each one markdown file; `meta-create-blueprint` produces 50-200 lines of frontmatter + prose only). A series-wide audit confirmed that the bootstrap skill, two JSON contract files, Ajv dependency, validator wrapper, blueprint-local verifier, and smoke test had **zero downstream consumers** across leaves 02-17, while schemas and the per-site template are load-bearing in 6+ leaves. The user chose Option A: blueprint manifest stays a single markdown file (Leaf 17's output), and foundation contract artifacts move to a sibling umbrella folder at `.claude/workspaces/seo/satellite-network/`. The implementation plan was rewritten in place from a five-phase / fourteen-deliverable shape to a three-phase / six-deliverable shape: skeleton (Phase 1), schemas + examples + README (Phase 2), verification (Phase 3). Phases 1 (Ajv tooling) and 4 (bootstrap-skill generation via meta-create-skill) were dropped entirely. Risks for handoff path validation, Ajv constructor drift, smoke-test cleanup, grep audit for stale paths in the generated skill, schema-walker AST audit, normalized config comparison, and negative-test assertions in a committed verifier were dropped because no skill, validator, or verifier is committed. Verification reduces to: examples validate against schemas (one-off check, no committed validator), `bun run hooks:typecheck` passes (no new TS modules), `bun run framework:verify` passes unchanged. The phase state stays at `I-synth`; the consultant addendum logs record this revision as forward-only history without rewriting earlier independent positions or rebuttals.
- 2026-05-05 Codex review addendum: Mandatory implement-issue QA checked the listed foundation artifacts against the active contract. No artifact-level defects were found; transient Ajv validation, object-closure audit, `bun run hooks:typecheck`, and `bun run framework:verify` passed. Worktree-wide cleanliness remains partly unchecked because out-of-scope issue/planning edits and `.claude/skills/meta-create-blueprint/SKILL.md` are modified outside the listed implementation files. Checked by agent: Codex. Checker LLM: GPT-5 Codex session. Addendum authored by: Codex.
- 2026-05-05 Codex check-issue review: Contract review kept the issue in checking as `C-fix`. Finding 1: `schemas/ledger.schema.json` does not currently allow `null` for `drip_history`, `indexing`, and `operator_intents` despite the plan's null-allowed late-lifecycle field language. Finding 2: worktree-wide status still includes out-of-scope diffs, including `.claude/skills/meta-create-blueprint/SKILL.md` and downstream satellite planning files, so the "only foundation artifacts" and admin/meta-skills regression items remain unverified. Transient Ajv validation and object-closure audit passed. Checked by agent: Codex. Checker LLM: Codex session. Addendum authored by: Codex.
- 2026-05-05 Claude check-issue re-review: Re-checked the implementation against the active contract after the user requested a fresh review of Codex's implementation. Confirmed Finding 1 from the prior Codex pass stands: `ledger.schema.json` lines 70-75 (`drip_history`), 86-91 (`indexing`), and 92-97 (`operator_intents`) use `{"type": "array", "items": ...}` with no null branch, contradicting Phase 2 plan language requiring null-allowed late-lifecycle fields. Provided a concrete `anyOf` fix in the Fix Checklist with line-precise targets. Reclassified Finding 2 from the prior pass: the worktree-wide diffs that were called "out-of-scope" are AUTHORIZED by the Option A synthesis revision (`.claude/skills/meta-create-blueprint/SKILL.md` codifies the umbrella convention; `06-integration/.../planning/plan.md` absorbs init into Leaf 17 phase 1 per the `backlink-preflight` precedent; `SERIES.md` reflects the new umbrella path; the `05-skills-status-and-maintenance/P-draft-network-tear-down/planning/plan.md` pre-existing edit corrects a stale `deliverables/` path to align with foundation path discipline). None are regressions. State drift was reconciled in this pass: the worktree git index now matches main checkout at `C-fix-foundation-workspace-and-config`. Issue stays at `C-fix` until the ledger schema fix is applied and re-checked. Checked by agent: Claude. Checker LLM: Claude Opus 4.7 (1M context). Addendum authored by: Claude.
- 2026-05-05 Codex repair QA re-check: Verified the C-fix repair against the active contract. `ledger.schema.json` now accepts either `null` or the existing array shape for `drip_history`, `indexing`, and `operator_intents`; the reference examples validate; a null lifecycle spot-check validates; every object schema remains closed with `additionalProperties: false`; `bun run hooks:typecheck` and `bun run framework:verify` pass, with only the existing `test-audit-backlink-portfolio` contract warnings. The Option A companion diffs remain authorized and are not unresolved defects. Checked by agent: Codex. Checker LLM: GPT-5 Codex session. Addendum authored by: Codex.
- 2026-05-05 Codex check-issue re-review: Re-checked the repaired C-fix contract and found no open findings. Confirmed `ledger.schema.json` has null branches for `drip_history`, `indexing`, and `operator_intents`; transient Ajv validation passes for both reference examples; a null lifecycle ledger spot-check validates and its throwaway file was removed; object-closure audit passes; forbidden path checks are clean; package files, workflow scripts, blueprint stubs, bootstrap skills, and pbn commands remain absent/unchanged. Promoted issue state to `D-merge` in the active review addendum. Checked by agent: Codex. Checker LLM: Codex session. Addendum authored by: Codex.
- 2026-05-05 Claude check-issue verification re-review: Independently confirmed Codex's D-merge promotion against the active contract. Re-read `schemas/ledger.schema.json` and verified the three repaired fields now use `{anyOf: [{type: "null"}, {type: "array", items: {$ref: ...}}]}` shape (lines 70-82, 93-105, 106-118). Ran transient Ajv 2020-12 validation in `/tmp/ajv-validate-foundation/` (throwaway directory outside the worktree, not committed): both reference examples validated; ledger with `drip_history`/`indexing`/`operator_intents` mutated to `null` validated; ledger with an extra top-level key was correctly rejected. Ran `bun run hooks:typecheck` (passes) and `bun run framework:verify` (29 compliant skills, 0 failures, 0 shape findings, 0 regressions). Confirmed both worktree and main checkout are in sync at `D-merge-foundation-workspace-and-config`. No open findings. Issue is merge-ready. Checked by agent: Claude. Checker LLM: Claude Opus 4.7 (1M context). Addendum authored by: Claude.
