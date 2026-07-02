# Implementation Plan

Issue root: `issues/open/polish-framework-quality/02-skills/06p-polish-admin-meta/`
Status: synthesized execution brief; awaiting operator approval to advance to I-ready.

## Inherited Intent Snapshot

Requested change: bring all live `admin-*` and `meta-*` skill folders (glob-authoritative; 29 at synthesis time — 25 admin + 4 meta) up to quality-standards Part II (prose) and Part I (scripts) with behavior preserved.
Execution outcome sought: identical skill behavior and halt semantics with clearer instructions; all umbrella and explicit-run gates green; parity note per changed file.
Why this implementation matters now: these skills run the project lifecycle and author the framework itself; instruction clarity here compounds.
Constraints and exclusions: seed Operator-Locked Decisions 1, 2 (description exemption), 4, 5, 6 (cold paths), 7, 8, 9, 10, 16, 19, 20 bind; frontmatter frozen except meaning-preserving `description` (40–80 words, third person) — no value edits, no new keys; leaf 05 owns `_shared` and `_template` (consume-only here).
Complexity posture: prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
Execution trigger: issue reaches I-ready after operator approval of this brief.

## Implementation Scope

`.claude/skills/admin-*/**` and `.claude/skills/meta-*/**` excluding fixture corpora under `test/` and `fixtures/`. The path glob is the scope authority; the folder count is derived inventory re-enumerated live in Lane 0. Surfaces per folder: SKILL.md, subroutines/, libraries/, kit/, scripts/; verification-gates.json read-only-structurally.

## Non-Goals

- No process-step reordering that changes behavior; no halt-code, gate-name, alias, `intent_id`, dispatch-table, or JSON-contract-field changes.
- No new frontmatter keys (`version:` gaps are a recorded deferred finding); no frontmatter value edits except `description`.
- No edits to `_shared/common-boilerplate.md` or `_template` (leaf 05 owns both); no moving shared code; no new shared helper homes (cross-skill `writeAtomic`/`readJson`/`writeJson` dedup considered-and-rejected per planning Decision 4 evidence).
- No benchmarks — everything in scope is operator-invoked cold path (Decision 6).
- No new canonical files in the issue root; the frozen-token list is an execution scratch artifact, not issue work product.

## Deliverables

- Polished SKILL.md and subroutine prose (Part II) across all in-scope folders.
- Part I measurement outcome for every in-scope script: conformed as-is / edited with parity note / declined-or-deferred with justification.
- Parity note per changed file (commit-message line per file + consolidated parity table in `## Review Addendum` at completion).
- Deferred-findings record: `version:` frontmatter gaps, `LIVE_WORKFLOW_STATES` prose/code drift, `_schema_version` unenforced note, rejected cross-skill helper dedup.
- Reference-index row updates only where a purpose statement actually changed.

## Risks

- Baseline rot: this leaf is `p`-parallel with phase-02 siblings; if a sibling merges mid-execution, re-run Lane 0 (re-enumeration + baseline gates) before continuing.
- Grep-diff false green: a frozen token can keep identical hit locations while surrounding prose inverts meaning; the token diff is necessary, not sufficient — parity notes assert semantic preservation and the final diff audit reads surrounding lines for every moved hit.
- Shared `teardown` intent: three pbn wrappers share one `intent_id` on a single branch of `test-satellite-network-blueprint.ts:373`; treat them as one parity unit in Lane 1.
- Measurement-vs-modernization drift: universal Part I measurement never authorizes broad edits; only parity-provable per-file changes land, and "conformed as-is"/"declined with justification" are first-class outcomes.
- Discovery metadata: skill discovery reads `description` (`skill-registry.ts`); description rewrites carry the same parity discipline as frontmatter-adjacent edits, and pbn wrapper descriptions are grepped against `test-satellite-network-blueprint.ts` for substring matches before editing.
- Entrypoint-idiom coupling: the three `require.main === module` files are dual-consumed — ESM-imported by `test-satellite-network-blueprint.ts:14-16` and `hooks/tests/test-pbn-approve-trust-boundary.ts:7-8` / `test-pbn-resume-force-reset.ts:7`, and `force-reset.ts` is spawned as a CLI by `test-pbn-resume-force-reset.ts:58` — so idiom conversion needs proof across import, require, dynamic-import, and package-script/CLI-spawn references, then the covering tests green.
- Executing from a stale brief: the bootstrap gate lives at `admin-bootstrap-operator-ds/test/pre-gate-core.test.ts` (NOT `scripts/`); every gate command below uses the corrected path.

## Ordered Execution Structure

Each lane exits only when: gates for touched surfaces green → frozen-token grep-diff empty (identical hit locations pre/post) → one checkpoint commit whose message carries a one-line parity note per changed file. Code edits happen in the issue worktree; consult artifacts and lifecycle state stay in the control root.

1. **Lane 0 — inventory, freeze map, baseline.**
   - Re-enumerate `.claude/skills/admin-*` / `meta-*` from the live tree; record per-skill line counts, scripts, subroutines, aliases, gates, fixture runners.
   - Build the frozen-token list as a flat greppable scratch artifact (one token per line): the 12-member bootstrap halt tuple, teardown `HaltCode` union members (`contracts.ts`), all 9 pbn `intent_id` values (shared-`teardown` branch noted), `context_loading.mode` values (`legacy_full|conditional`, `skill-registry.ts:351`), scanner-matched shape strings (`context: fork`, `disable-model-invocation`), dispatch-table keys, alias names, checkpoint strings, literal `DONE`/`Log:` return tokens, `run-delete-worker.ts`'s `_shared` import signatures.
   - Baseline green (halt on any red before edits): `bun run skills:scan`, `bun run test:pbn-network-teardown`, `bun .claude/skills/admin-bootstrap-operator-ds/test/pre-gate-core.test.ts`, `bun run test:satellite-network-blueprint`, `bun run framework:verify`, `bun run hooks:verify`.
2. **Lane 1 — 11 pbn wrappers (prose).** Part II §4 token economy; grep-prove boilerplate verbatim-ness first; aliases, `intent_id`, command intent, checkpoint effects byte-identical; the three shared-`teardown`-intent wrappers handled as one parity unit. The `admin-pbn-teardown-abort` `## Input` trial is its own isolated commit: add the section in the siblings' exact prose shape, run `skills:scan` plus a sibling structural diff, revert on failure; never batched with any other change.
3. **Lane 2 — ordinary admin lifecycle skills (prose).** Part II body pass (imperative, front-loaded, one term per concept); Step-0/DONE-format dedup only where the pointer form already exists in `_shared/common-boilerplate.md`, literal `DONE`/`Log:` tokens kept in place, otherwise keep-inline-and-log; add missing command lines to `admin-review-handoff` and `admin-schema-sync` as parity-noted clarity fixes.
4. **Lane 3 — script audit (every in-scope script, Part I).** Code-weight order: `teardown-core.ts` (934), bootstrap core (724), `run-reconcile.ts` (432), fixture runners, `run-delta-scan.ts` (109), teardown connectors, `resolve-gate.ts` ×2, `force-reset.ts`. Per script record: conformed / edited (parity note, fixture runner green) / declined-or-deferred (justification). Idiom-edit candidate set is exactly three files: `admin-pbn-approve/scripts/resolve-gate.ts`, `admin-pbn-reject/scripts/resolve-gate.ts`, `admin-pbn-resume/scripts/force-reset.ts`; convert `require.main === module` per file only after consumption proof covering ESM imports, `require(`, dynamic import, and package-script/CLI-spawn references, with `test:satellite-network-blueprint` and the covering hooks tests green after each. Document `run-delete-worker.ts`'s `_shared` dependency (one line in the teardown SKILL.md).
5. **Lane 4 — script-bearing skills' prose (after the audit).** Teardown safety prose polished around frozen halt codes, confirm gates, cooldown semantics, archive/report artifact names, stage ordering; update skills' merge-range and reconciliation prose preserved exactly; written against Lane 3's audit findings so each safety-critical folder opens once.
6. **Lane 5 — meta family.** Pure-Manifest Convention reduced to one canonical statement plus references in `meta-create-blueprint`; `### 5b.` renumbering in `meta-update-skill-subroutines` only after a repo-wide grep for step-number references; ALL-CAPS token-economy pass keeping every literal halt token; template paths, selected-target plural semantics, local-planning behavior, routed-owner boundaries preserved; `meta-create-skill` diffed against `_template` structure after every edit (template wins on divergence).
7. **Lane 6 — descriptions, index, closeout.** `description` rewrites (third person, 40–80 words, meaning-preserving) with test-substring grep first; reference-index rows only on purpose change; full gate suite; whole-leaf diff audit; consolidated parity table + deferred findings written into `## Review Addendum`.

Gate cadence: `skills:scan` after every lane touching any SKILL.md — it is a static markdown/filesystem shape scanner, never runtime behavior proof; fixture runners are the behavior instrument for touched runtime surfaces. `test:pbn-network-teardown` after any teardown owner/wrapper/connector touch; the bootstrap test after any `admin-bootstrap-operator-ds` touch; `test:factory-update-delta-scan` / `test:apply-framework-update-reconcile` on update-flow touch; `framework:verify` + `hooks:verify` + `hooks:typecheck` at Lane 3 exit and Lane 6. `framework:verify` does not chain `test:pbn-network-teardown`, and no umbrella runs the bootstrap test — both stay explicit-run.

## Review Addendum

None yet.

## Regression Checklist

- [ ] Frontmatter byte-identical except `description`; no new keys anywhere.
- [ ] Halt codes, gate names, aliases, `intent_id` values, dispatch tables, schema keys, JSON contract fields, fixture expectations byte-identical (frozen-token grep-diff empty per lane and at closeout).
- [ ] Literal `DONE`/`Log:` return tokens present in place wherever a skill or spawned agent must emit them.
- [ ] The three shared-`teardown`-intent wrappers pass `test:satellite-network-blueprint` as a unit.
- [ ] Teardown stage ordering, confirmation requirements, cooldown semantics, archive/report artifact names unchanged; `test:pbn-network-teardown` green.
- [ ] Bootstrap 12-halt tuple untouched; `bun .claude/skills/admin-bootstrap-operator-ds/test/pre-gate-core.test.ts` green on any bootstrap touch.
- [ ] Update skills' merge-range and set-aware reconciliation semantics unchanged; targeted runners green on touch.
- [ ] Meta generator/template behavior unchanged: template paths, selected-target semantics, local-planning behavior, routed-owner boundaries; `meta-create-skill` consistent with `_template`.
- [ ] Every `description` change within 40–80 words, meaning-preserving, no test-substring breakage.
- [ ] Every changed file has a parity note; every script has a recorded Part I outcome.
- [ ] Final: `skills:scan`, `hooks:typecheck`, `hooks:verify`, `framework:verify`, `test:pbn-network-teardown`, bootstrap test all green.

## Rollout Notes

Single issue-worktree branch; no partial merges. Checkpoint commit per lane makes any regression bisectable to one lane. If execution is cut short, the recorded-deferral fallback applies: prose lanes complete, Lane 3 as measurement-only with all script outcomes recorded as deferred-with-justification, fallback explicitly recorded in `## Review Addendum` — it does not satisfy full acceptance silently. If a phase-02 sibling merges mid-execution, re-run Lane 0 before continuing.

## Done Means

All live admin-*/meta-* skills conform to Parts I–II or carry recorded justifications, umbrella and explicit-run gates are green, every changed file has a parity note, and skill behavior including halts is unchanged.

## Grounding Anchors

- `.claude/docs/quality-standards.md`
- `.claude/docs/reference-index.md`
- `.claude/skills/` (live folder enumeration)
- `.claude/skills/admin-bootstrap-operator-ds/test/pre-gate-core.test.ts`
- `.claude/skills/admin-pbn-network-teardown/scripts/contracts.ts`
- `.claude/skills/admin-pbn-approve/scripts/resolve-gate.ts`
- `.claude/skills/admin-pbn-reject/scripts/resolve-gate.ts`
- `.claude/skills/admin-pbn-resume/scripts/force-reset.ts`
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts`
- `.claude/hooks/tests/test-pbn-approve-trust-boundary.ts`
- `.claude/hooks/tests/test-pbn-resume-force-reset.ts`
- `.claude/hooks/scripts/scan-skill-shape.ts`
- `.claude/hooks/infrastructure/skill-registry.ts`
- `.claude/skills/_shared/common-boilerplate.md`
- `package.json`

## Doc/Code Tensions

- The planning brief and both consultants' early citations placed the bootstrap gate at `admin-bootstrap-operator-ds/scripts/pre-gate-core.test.ts`; the live file is `admin-bootstrap-operator-ds/test/pre-gate-core.test.ts`. Corrected throughout this brief. (`.claude/skills/admin-bootstrap-operator-ds/test/pre-gate-core.test.ts`, confirmed 2026-07-02)
- A `require(`-only consumption grep was proposed as the idiom-edit gate; live surfaces show the three candidate files are ESM-imported (`test-satellite-network-blueprint.ts:14-16`, hooks tests) and CLI-spawned (`test-pbn-resume-force-reset.ts:58`). Resolved: proof surface widened to all consumption forms. (confirmed 2026-07-02)
- `skills:scan` was implicitly treated as a behavior gate in earlier drafts; it is a static markdown/filesystem shape scanner. Resolved: fixture runners are the behavior instrument. (`.claude/hooks/scripts/scan-skill-shape.ts`)

## Addendum Log

- Scaffold created at series materialization.
- Implementation synthesis: merged both independent implementation positions and both rebuttal addendums into this execution brief; bootstrap gate path corrected to `test/`, idiom-edit set bounded to three named files with widened consumption proof, script audit ordered before script-bearing prose (Codex adopted Claude's reorder), frozen-token list kept as scratch artifact feeding the `## Review Addendum` parity table (2026-07-02).
