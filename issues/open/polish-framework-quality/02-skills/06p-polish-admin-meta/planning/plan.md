# Planning Brief

Parent seed: `issues/open/polish-framework-quality.md`
Series: `issues/open/polish-framework-quality/`
Phase: `02-skills`
Issue root: `issues/open/polish-framework-quality/02-skills/06p-polish-admin-meta/`

## User Intent Snapshot

Polish admin-* and meta-* skills (~11.9k lines).

- Requested change: bring all `admin-*` and `meta-*` skill folders (live glob: currently 25 admin including the 11 thin pbn operator wrappers, plus 4 meta = 29 folders) up to quality-standards Part II (prose) and Part I (scripts) with behavior preserved. The path glob `.claude/skills/admin-*/**` and `.claude/skills/meta-*/**` is the scope authority; numeric counts are derived inventory, re-enumerated live at execution time.
- Outcome sought: identical skill behavior and halt semantics with clearer instructions.
- Why this matters now: these skills run the project lifecycle and author the framework itself; instruction clarity here compounds.
- Constraints and exclusions: seed Operator-Locked Decisions bind; frontmatter frozen except `description` — no value edits and no new frontmatter keys.
- Decision trigger: operator grill rounds locked all forks; description exemption settled in the Phase-02 round (2026-07-01); planning forks resolved in synthesis (2026-07-02).

## Observed Symptom

Lifecycle and self-authoring skills with prose sprawl and mixed script idioms.

Concretely: `admin-apply-framework-update` (set-aware reconciliation with `scripts/run-reconcile.ts`), `admin-factory-update` (+ `run-delta-scan.ts`), `admin-pbn-network-teardown` (two-stage teardown with multiple run-*.ts connectors), the 11 thin pbn operator wrappers, workspace/blueprint/lifecycle admin skills (`admin-activate-workspace`, `admin-fetchmerge`, `admin-pre-update-check`, `admin-project-init`, `admin-project-status`, `admin-review-handoff`, `admin-schema-sync`, `admin-select-blueprint`, `admin-select-extensions`, `admin-create-resume-state`, `admin-design-mini-blueprint`, `admin-bootstrap-operator-ds`), and the meta family (`meta-create-skill`, `meta-create-blueprint`, `meta-create-extension`, `meta-update-skill-subroutines`).

## Expected Behavior

Identical skill behavior and halt semantics with clearer instructions.

Observable end state: every SKILL.md drives the same process steps, halts (`MISSING_INPUT`, `INVALID_HANDOFF`, `MISSING_CONFIRM`, etc.), and outputs; scripts produce identical reports; `skills:scan` passes unchanged.

## Scope Of The Leaf

.claude/skills/admin-*/** and .claude/skills/meta-*/** excluding fixtures.

Named surfaces: all folders matching the path glob — currently 29 (25 admin + 4 meta) — covering SKILL.md, subroutines/, libraries/, kit/, scripts/, verification-gates.json read-only-structurally. Fixture corpora under any `test/` or `fixtures/` are excluded. Workstream A re-derives the folder list from the live tree before any edit so no folder silently escapes audit.

## Non-Goals

- No process-step reordering that changes behavior; no halt-code or gate-name changes; no schema-field changes in handoff or teardown JSON contracts.
- No frontmatter edits except meaning-preserving `description` rewrites within the 40–80-word schema bound. Adding new frontmatter keys (e.g. `version:` to the 10 skills lacking it) is out of this leaf — record as a deferred finding, not execution work.
- No edits outside admin-*/meta-* folders. Leaf 05 owns `_shared/common-boilerplate.md` and `_template`; this leaf only consumes their anchors.

## Deliverables

- Polished SKILL.md and subroutine prose (Part II); polished scripts (Part I, every script measured, with recorded justifications where conformance is declined); parity notes per changed file; deferred-findings record; index-row updates only where a purpose statement actually changed.

## Inputs Reviewed

Parent seed, quality-standards Parts I–III, reference-index Skills rows for admin/meta, llm-context skill inventory, skill-shape contract references, both consultant positions plus both rebuttal addendums and Claude's operator-requested second-round rebuttal.

## Findings

- Live inventory (2026-07-02): 25 `admin-*` + 4 `meta-*` folders. The materialized brief's "21" was stale; the path glob is authoritative and the count is derived.
- Code weight concentrates in five skills: `admin-pbn-network-teardown` (`teardown-core.ts` 934, `run-fixtures.ts` 474, `run-delete-worker.ts`), `admin-bootstrap-operator-ds` (core 724 + test 648), `admin-apply-framework-update` (`run-reconcile.ts` 432), `admin-factory-update` (`run-delta-scan.ts` 109), and the small pbn gate scripts (`resolve-gate.ts`, `force-reset.ts`). Meta prose weight peaks in `meta-create-blueprint` (SKILL.md 463) and `meta-update-skill-subroutines` (459).
- Frozen-surface map (confirmed live, lands in the implementation plan verbatim): the 12-member bootstrap halt-code tuple matched byte-for-byte by `pre-gate-core.test.ts`; the teardown `HaltCode` union in `contracts.ts` used with `satisfies` at emission sites; `intent_id` frontmatter in 9 pbn skills matched by `test-satellite-network-blueprint.ts:373` (three skills share the `teardown` intent on one test branch — cross-file coupled); `context_loading.mode` enum `legacy_full|conditional` schema-bound in `skill-registry.ts:351`; `context: fork` and `disable-model-invocation` matched by `test-library-injection.ts:91`. `_schema_version: "3.0.0"` in admin handoff examples is NOT hook-enforced — known-unenforced surface, log-only.
- Highest-risk files are where prose describes executable safety boundaries: teardown's stable destructive-operation halt codes and 23-subroutine dispatch catalog, apply-framework-update's set-aware reconciliation with protected frontmatter rules, factory-update's exact two-tree merge range, and the meta skills' generator/template behavior that shapes future framework output.
- Evidence-backed dedup candidates: the Step-0 "Load Handoff (BLOCKING)" block near-verbatim in ≥5 SKILL.mds; the "Return ONLY this format: DONE\nLog:" block verbatim ×3; `meta-create-blueprint`'s Pure-Manifest Convention stated three times within one file. Replacement is pointer-to-existing-anchor only where the live ecosystem already uses that pointer form; literal `DONE`/`Log:` return tokens stay visible in place (Part III byte-frozen matched strings); anything not anchor-backed stays and gets logged.
- Structural prose fixes: `meta-update-skill-subroutines` has `### 5b.` out of sequence and two blocking-handoff sections with restarting step numbers — renumber only after grepping for step-number references; ALL-CAPS overuse peaks there (29 HALT / 6 BLOCKING / 2 CRITICAL in 459 lines) — token-economy pass keeping every literal halt token intact.
- Thin-content findings: `admin-review-handoff` lists 4 checks with no commands; `admin-schema-sync` is 20 lines with no diff-tool path — Part II §1 actionability argues for adding the missing command lines, recorded per-file as clarity-not-behavior. `admin-pbn-teardown-abort` lacks the `## Input` section its siblings carry — conditional work item: classify as prose-shape clarification, trial on that one skill, prove `skills:scan` plus sibling-wrapper parity, never batch with any frontmatter change.
- Script findings: all scripts are already TypeScript (no JS→TS fork in practice); no bare `as any` in the three largest scripts. Real Part I item is CLI-idiom drift (`require.main === module` in older pbn scripts vs `import.meta.main` in newer) — per-file parity edit with invocation-path verification, skipped wholesale if any script is consumed via `require()`. `run-delete-worker.ts` imports `_shared/libraries/{secret-env,cf-workers-deploy}` — the only runtime `_shared` code dependency in the set, undocumented in its SKILL.md; documenting it is a one-line clarity fix, and its imported call signatures pin into the frozen map because leaf 05 polishes `_shared`.
- Drift hazards to log (cross-reference lines, not restructuring): `LIVE_WORKFLOW_STATES` defined in `run-reconcile.ts:78` and restated as prose in the SKILL.md; `admin-select-blueprint`/`-extensions` prose embeds `specPath()`/`isWorkspaceScoped()` semantics without pointing at `paths.ts`.
- Verification topology: `framework:verify` chains `test:factory-update-delta-scan`, `test:apply-framework-update-reconcile`, and `test:satellite-network-blueprint`, but `test:pbn-network-teardown` and the bootstrap `pre-gate-core.test.ts` sit outside every umbrella script — both are explicit-run gates for this leaf.
- The pbn wrapper skills are deliberately thin aliases carrying distinct aliases, `intent_id` values, state preconditions, and checkpoint side effects — polish is Part II §4 token economy; no structural merging.
- `meta-create-skill` and `_template` (leaf 05) must stay consistent: on wording divergence this leaf follows the template's structure rather than editing it.

## Judge Synthesis

Both consultants converged on the load-bearing calls: glob-authoritative 29-folder scope (Codex caught the stale count; Claude conceded and self-corrected), the frozen-token map expanded with Claude's five confirmed surfaces (Codex's rebuttal adopted them as checklist targets), wrappers kept structurally separate, meta skills treated as generator-contract surfaces, anchor-verified-or-keep-and-log boilerplate dedup (independently identical guards), the teardown/bootstrap explicit-run verification gap (Codex named it; Claude extended it to the bootstrap test), `version:` frontmatter excluded (Codex's scope argument prevailed over Claude's hedged consistency item), and the conditional `## Input` lane with Codex's gating.

One real fork remained — Part I depth. Codex's independent lane 4 applied Part I only to touched scripts with a scripts-deferred fallback; Claude required a per-script Part I pass with fixture/test acceptance. The brief's Deliverables and Done Means require every script measured against Part I with justifications where conformance is declined, and seed Decision 20 requires uniform depth across leaves; Codex's own rebuttal formula ("all script-idiom changes treated as per-file parity edits, not broad modernization") governs edit discipline, not measurement coverage, and does not retract the gap. Decided for Claude's coverage with Codex's discipline: every script is measured; edits land per-file as parity-noted changes; declining conformance is legitimate but must be recorded. Codex's prose-only fallback survives only as an explicitly recorded deferral path if execution is cut short.

Codex's risk-banded sequencing (wrappers → ordinary admin → script-bearing lanes → meta) and Claude's family-batched order are compatible; the merged order below front-loads cheap wins and isolates safety-critical files.

## Decision

Execute the four workstreams with: live-glob scope (29 folders currently), verbatim frozen-token map before any edit, family/risk-banded sequencing, per-script Part I measurement with per-file parity-edit discipline, anchor-verified boilerplate dedup only, no new frontmatter keys, and explicit-run gates for the teardown fixtures and bootstrap test alongside the umbrella gates. All planning forks are resolved; awaiting operator approval to advance to implementation planning.

## Detailed Checklist

Workstream A — inventory and baseline:
- [ ] Re-enumerate `admin-*`/`meta-*` folders from the live tree (glob authoritative); record per-skill line counts, scripts, gates, aliases, and fixture runners.
- [ ] Build the frozen-token map per skill: bootstrap 12-member halt tuple, teardown `HaltCode` union, all 9 pbn `intent_id` values (noting the shared `teardown` intent branch), `context_loading.mode` enum, scanner-matched shape strings (`context: fork`, `disable-model-invocation`), dispatch tables, alias names, checkpoint strings, `run-delete-worker.ts`'s `_shared` import signatures.
- [ ] Baseline green: `skills:scan`, `test:pbn-network-teardown`, bootstrap `pre-gate-core.test.ts`, `test:satellite-network-blueprint`.

Workstream B — prose polish (family/risk-banded order):
- [ ] Batch 1 — 11 pbn wrappers: Part II §4 token economy; grep-prove whether shared boilerplate is verbatim (answers the former Decision-Framing question with evidence); aliases, `intent_id`, command intent, checkpoint effects untouched. Conditional item: `admin-pbn-teardown-abort` `## Input` section as prose-shape clarification with `skills:scan` + sibling parity proof, never batched with frontmatter work.
- [ ] Batch 2 — ordinary admin lifecycle skills: Part II body pass (imperative, front-loaded, one term per concept); Step-0 and DONE-format dedup only where provably anchor-backed in `common-boilerplate.md`, literal `DONE`/`Log:` tokens kept byte-identical in place, otherwise keep-inline-and-log; add missing command lines to `admin-review-handoff` and `admin-schema-sync` as parity-noted clarity fixes.
- [ ] Batch 3 — script-bearing admin skills' prose: teardown safety prose polished around frozen halt codes, confirm gates, cooldown semantics, archive/report artifact names, stage ordering; update skills' merge-range and reconciliation prose preserved exactly.
- [ ] Batch 4 — meta family last: Pure-Manifest Convention reduced to one canonical statement plus references in `meta-create-blueprint`; `### 5b.` renumbering in `meta-update-skill-subroutines` only after grepping for step-number references; ALL-CAPS token-economy pass keeping literal halt tokens; template paths, selected-target plural semantics, local-planning behavior, routed-owner boundaries preserved; `meta-create-skill` checked against `_template` after every edit.
- [ ] `description` rewrites where discovery clarity improves: third person, 40–80 words, meaning-preserving; pbn wrapper descriptions checked against `test-satellite-network-blueprint.ts` for substring matches before editing.

Workstream C — script polish (per-script Part I, code-weight order):
- [ ] Part I measurement of every script: `teardown-core.ts`, bootstrap core, `run-reconcile.ts`, `run-delta-scan.ts`, teardown connectors, pbn gate scripts (`resolve-gate.ts`, `force-reset.ts`); fixture/test runner as the acceptance instrument per script; conformance declined = justification recorded.
- [ ] CLI-idiom unification (`require.main` → `import.meta.main`) proposed per-file with invocation-path verification; skipped wholesale if any script is consumed via `require()`.
- [ ] Document `run-delete-worker.ts`'s `_shared` dependency in the teardown SKILL.md (one line).
- [ ] Cross-skill helper dedup (`writeAtomic`/`readJson`/`writeJson`) considered-and-rejected: bounded per skill, new shared home fails the reuse bar — record as Decision 4 evidence.
- [ ] No benchmarks: everything is operator-invoked cold path (Decision 6 scopes benchmarks to hot paths) — stated so implementers don't burn time on it.
- [ ] Parity note per changed script.

Workstream D — verification and preservation:
- [ ] Umbrella gates green: `skills:scan`, `hooks:typecheck`, `hooks:verify`, `framework:verify`.
- [ ] Explicit-run gates green (outside every umbrella chain): `test:pbn-network-teardown` whenever any teardown owner, wrapper, connector, or teardown-adjacent contract changes; bootstrap `pre-gate-core.test.ts` whenever `admin-bootstrap-operator-ds` changes.
- [ ] Targeted runners green on touch: `test:factory-update-delta-scan`, `test:apply-framework-update-reconcile`, `test:satellite-network-blueprint`.
- [ ] Diff audit: frontmatter (except `description`), halt codes, aliases, `intent_id` values, gate names, schema keys, dispatch tables, JSON contract fields, fixture expectations byte-identical; frozen-token grep-diff empty.
- [ ] Parity note per changed file; deferred findings recorded: `version:` frontmatter gaps, `LIVE_WORKFLOW_STATES` prose/code drift, `_schema_version` unenforced note, rejected cross-skill helper dedup.

## Acceptance Criteria

All gates green including skills:scan; parity note per changed file.

Checkable: umbrella gates plus the two explicit-run gates exit 0; frozen-token grep-diff empty; every `description` change stays within 40–80 words and preserves meaning; every script has a Part I measurement outcome (conformed or justified); the live-glob inventory in the implementation record matches the tree at execution time.

## Constraints And Exclusions

Frontmatter frozen except `description` — no value edits, no new keys; dispatch tables and halt codes frozen; leaf 05 owns `_shared` and `_template` (consume-only here).

Binding operator-locked decisions: 1, 2 (with the description exemption), 4, 5, 6 (cold paths), 7, 8, 9, 10, 16, 19, 20 (see seed).

## Done Means

All live admin-*/meta-* skills (29 at synthesis time) conform to Parts I–II or carry recorded justifications, umbrella and explicit-run gates are green, and skill behavior including halts is unchanged.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/quality-standards.md`
- `.claude/docs/llm-context.md`
- `.claude/workflow/orchestrator.md`
- `.claude/workflow/skill-shape-contract.md`
- `.claude/skills/` (live folder enumeration)
- `.claude/skills/admin-pbn-network-teardown/scripts/teardown-core.ts`
- `.claude/skills/admin-pbn-network-teardown/scripts/contracts.ts`
- `.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts`
- `.claude/skills/admin-bootstrap-operator-ds/scripts/pre-gate-core.test.ts`
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts`
- `.claude/hooks/infrastructure/skill-registry.ts`
- `.claude/skills/_shared/common-boilerplate.md`
- `package.json`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- Brief claimed "21 skill folders"; live tree resolves the scope glob to 29 (25 admin + 4 meta). Resolved in synthesis: glob authoritative, counts derived. (`.claude/skills/`, confirmed 2026-07-02)
- Brief's Workstream D implied umbrella gates cover the leaf; `framework:verify` omits `test:pbn-network-teardown` and no umbrella runs `pre-gate-core.test.ts`. Resolved: both named as explicit-run gates. (`package.json`, confirmed 2026-07-02)
- `_schema_version: "3.0.0"` appears in admin handoff examples but is not hook-enforced (assertions cover 1.0.0/1.1.0 only). Logged as known-unenforced; no edit.

## Addendum Log

- Materialized from `issues/open/polish-framework-quality.md`; grill rounds 1–4 plus the Phase-02 round bound this brief (2026-07-01).
- Planning synthesis: merged both independent positions, both rebuttal addendums, and Claude's operator-requested second-round rebuttal; scope corrected to live glob (29), Part I depth fork resolved to per-script measurement with per-file parity-edit discipline, teardown/bootstrap explicit-run gates added (2026-07-02).
