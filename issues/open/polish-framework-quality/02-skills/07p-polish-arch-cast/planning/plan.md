# Planning Brief

Parent seed: `issues/open/polish-framework-quality.md`
Series: `issues/open/polish-framework-quality/`
Phase: `02-skills`
Issue root: `issues/open/polish-framework-quality/02-skills/07p-polish-arch-cast/`

## User Intent Snapshot

Polish arch-* and cast-* skills (~18k lines).

- Requested change: bring all `arch-*` (7 skills) and `cast-*` (1 skill) folders up to quality-standards Parts I–II with behavior preserved.
- Outcome sought: identical outputs, gates, and HALT behavior with tighter prose and code.
- Why this matters now: architecture skills define every project's structure; cast-pbn-status-report renders the operator's network dashboard — both predate the standard.
- Constraints and exclusions: seed Operator-Locked Decisions bind; verification-gate registrations frozen.
- Decision trigger: operator grill rounds locked all forks (2026-07-01); planning synthesis resolved all consultant forks with no user call needed (2026-07-02).

## Observed Symptom

Architecture and reporting skills with verbose subroutine prose and untyped gate scripts.

Concretely: `arch-create-analytics-config` (GTM/GA4 pipeline with `verify-analytics-apply.js` gate and api/ subroutines), `arch-create-ia`, `arch-create-wireframe` (section-traceability gate + fixtures runner), `arch-design-landing-wireframe`, `arch-define-entity`, `arch-discover-page-schema`, `arch-randomize-pbn-anatomy`, and `cast-pbn-status-report` (12 partitioned subroutines, parse5 post-render verification, `test:cast-pbn-status-report` runner).

## Expected Behavior

Identical outputs, gates, and HALT behavior with tighter prose and code.

Observable end state: same IA/wireframe/analytics/status-report deliverable contracts; `test:cast-pbn-status-report` and wireframe/analytics fixture runners green; every HALT fires under identical conditions with identical codes.

## Scope Of The Leaf

.claude/skills/arch-*/** and .claude/skills/cast-*/** excluding fixtures.

Named surfaces: the 8 skill folders including their scripts and verification-gates.json (structure frozen, read for context). Fixture corpora under scripts/fixtures/ and test/ are excluded. Prose weight is sharply uneven: `arch-create-analytics-config` ~5.7k markdown lines against 149 code lines (the sole `.js` gate); `arch-create-ia` ~4.4k markdown, zero code; `arch-design-landing-wireframe` ~2.4k markdown with two large libraries; `arch-create-wireframe` ~2.2k markdown plus a 237-line fixtures runner; `arch-define-entity` and `arch-randomize-pbn-anatomy` are code-heavier (834 / 632 TS lines); `arch-discover-page-schema` has no executable script lane (`scripts/` holds only `.gitkeep`); `cast-pbn-status-report` is ~590 markdown but 1,583 TS lines across 24 files with `test/run-fixtures.ts` (441 lines) as the acceptance harness.

## Non-Goals

- No gate-registration edits, no HALT-code changes, no deliverable-schema changes.
- No frontmatter value edits except `description` (meaning-preserving, 40–80 words).
- No edits to shared libraries (leaf 05) even where these skills consume them.
- No behavior fixes: the LOG-ONLY defect inventory in Findings is deferred, not in scope (Decision 16).
- No mandatory performance optimizations; performance claims require measurement (quality-standards Part III).

## Deliverables

- Polished prose and scripts with parity notes; JS→TS conversions only where a script is substantially restructured; deferred findings; index-row updates where purposes changed.
- A Workstream A frozen-token map with prose-is-contract spans marked as first-class entries, delivered before any edit.

## Inputs Reviewed

Parent seed, quality-standards, reference-index Skills rows for arch/cast, package.json runners, both consultant independent positions, both rebuttal addendums, and one operator-requested rebuttal-of-rebuttal round from each side.

## Findings

Both consultants converged after two rebuttal rounds; the findings below are the merged, live-verified evidence base.

- **Prose is contract in two skills.** The wireframe traceability fixtures assert halt codes (`SOURCE_MAP_MISSING`, `UNBACKED_SECTION`, `INVALID_SOURCE_TIER`, `UNADDRESSED_CONSENSUS_SECTION`) that the skill's *prose* instructs the agent to emit — a Part II rewording pass can break the fixture runner with zero script edits (`.claude/skills/arch-create-wireframe/scripts/verify-section-traceability-fixtures.ts`, `.claude/skills/arch-create-wireframe/subroutines/finalize/section-traceability.md`). The cast harness likewise asserts 12 halt codes, five section IDs, `networkStates`/`siteStates` vocab arrays, partial-render markers, template fragments, and version constants directly against rendered output (`.claude/skills/cast-pbn-status-report/test/run-fixtures.ts`).
- **Partial rendering in cast is deliberate behavior, not a quality smell.** The harness preserves recognized malformed-artifact partial rendering while proving unrecognized exceptions propagate; the branch in `gather-network-state.ts` must not be "cleaned up" into different error behavior.
- **Verification is five families, with two naming traps.** `package.json` exposes `test:cast-pbn-status-report`, `test:section-traceability`, and `skills:scan`; the analytics gate self-test is a direct invocation (`node .claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js --self-test`) with no package alias — the similarly named `test:analytics-id-gate` runs a *different* skill's script; the randomize acceptance test also has no alias and runs as `bun .claude/skills/arch-randomize-pbn-anatomy/test/acceptance.test.ts` (it asserts `SLUG_POOL_MISSING`, `SCHEMA_VALIDATION_FAILED`, `JACCARD_THRESHOLD_UNAVAILABLE`).
- **Scanner-heading trap.** `scan-skill-shape.ts` matches the exact `## Subroutines` heading; `arch-create-wireframe/SKILL.md` carries a duplicate table under `### Subroutines` (line 120) and `## Subroutines` (line 147) — the fix must preserve the H2 catalog and prove it with `bun run skills:scan` (`.claude/hooks/scripts/scan-skill-shape.ts`).
- **Cross-leaf coupling.** `generate-persona.ts` and `generate-sitemap.ts` import `resolveRepoPathField` from hooks infrastructure polished in parallel by leaf 01; pin the imported signatures in the frozen map and re-run both acceptance tests if leaf 01 lands first (`.claude/hooks/infrastructure/paths.ts`).
- **Prose targets (evidence-backed).** `arch-design-landing-wireframe/SKILL.md:219–296` restates content owned by `section-library.md`/`conversion-patterns.md` (largest trim); ~13 `BLOCKING PREREQUISITE` blockquotes across the set (within-file dedup safe; cross-skill canonical form belongs to leaf 05); analytics subroutines carry 129 standalone `---` separators; `arch-create-ia` ambiguous-case detection lacks pass/fail criteria; emphasis markers `**CRITICAL:**`/`**BLOCKING:**`/`**REQUIRED:**` are used without semantic distinction.
- **LOG-ONLY defect inventory (deferred, Decision 16).** `verify-analytics-apply.js` `isRealString` brace heuristic can false-fail real values containing `{`; `cast .../scripts/preflight.ts` converts only `Error` instances to `StatusHalt`, silently swallowing non-Error throws; renderer/test string duplication (shared-constants gap); `readJson<T>` hand-duplicated ×4 across three skill folders — dedup rejected (new cross-skill home fails the reuse bar for a 6-line helper).

## Recommended Direction

Part II for prose, Part I for scripts; JS→TS only where restructuring anyway.

Judge synthesis: adopt Codex's four-lane skeleton (inventory/freeze map, agent-Markdown lane, deterministic-script lane, verification lane) with Claude's risk ordering as the execution order inside the lanes — low-risk prose first (`arch-discover-page-schema`, `arch-define-entity`), then large free-prose skills (`arch-create-ia`, `arch-create-analytics-config`), then the landing-wireframe restatement trim, and the two prose-contract skills (`arch-create-wireframe`, `cast-pbn-status-report`) last. In the script lane, work cast scripts first under the strongest harness, then the two generator scripts against their acceptance tests, then fixture-runner files comment/format-only (test assertions byte-frozen, Decision 3). `verify-analytics-apply.js` stays JavaScript: nothing forces restructuring, so polish is comments/format only, preserving the CJS + exit-code interface its gate registration expects. Isolated Part I candidates in cast (e.g. hoisting the per-call `Ajv2020` construction in `scripts/preflight.ts`, narrowing broad catches) are authorized only when the implementer proves unchanged halt/pass behavior with the cast harness, and no performance claim is recorded without measurement.

## Decision Framing

All forks are resolved; none require an operator call.

- JS→TS conversion: settled per-file by evidence — no scoped script currently meets the restructuring bar; `verify-analytics-apply.js` explicitly stays `.js`.
- Analytics api/ resolver-prose dedup: evaluate with grep evidence during implementation; dedup only within files or via existing anchors, never via a new shared subroutine that changes injection composition.
- Cast shared-constants extraction: demoted from approval fork to a mechanical local rule — a renderer-side constants module is admissible only with the test file byte-untouched and emitted output byte-identical under `test:cast-pbn-status-report`; anything failing that rule defers automatically as a structural finding.
- Rerun policy: three tiers — full baseline before edits; targeted rerun after any edit touching a marked prose-contract span or frozen string (classification comes from the Workstream A map, not implementer judgment); full five-family set at the end.
- Inherited operator-locked decisions settled; not re-opened.

## Detailed Checklist

Workstream A — inventory and freeze map:
- [ ] Enumerate the 8 skills with scripts, gates, runners, and a frozen-token map: gate ids (`analytics-apply-output`), HALT codes, return blocks, subroutine ids, schema versions, section ids, state vocabularies, output path patterns, template fragments, and the `resolveRepoPathField` import signatures (leaf-01 coupling pin).
- [ ] Mark prose-is-contract spans as first-class map entries: wireframe traceability halt-code prose; cast section-ID/state-vocab/partial-render/version strings.
- [ ] Baseline all five verification families: `bun run test:cast-pbn-status-report`; `bun run test:section-traceability`; `node .claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js --self-test`; `bun .claude/skills/arch-randomize-pbn-anatomy/test/acceptance.test.ts`; `bun run skills:scan`. Do not substitute `test:analytics-id-gate` (different skill).

Workstream B — prose polish (risk-ordered per skill):
- [ ] Descriptions 40–80 words, meaning-preserving; SKILL.md bodies and subroutines to Part II; dispatch tables, subroutine ids, and return formats frozen.
- [ ] Order: discover-page-schema and define-entity → create-ia and create-analytics-config (`---` noise removal; IA decision-criteria sharpening; resolver-prose dedup per grep evidence) → design-landing-wireframe restatement trim with pointer replacements → create-wireframe and cast last.
- [ ] `arch-discover-page-schema`: schema-template contract preservation — site-type purity language and `$ref` markers intact.
- [ ] Duplicate Subroutines table fix in `arch-create-wireframe`: preserve the `## Subroutines` H2 catalog, remove the `### Subroutines` duplicate, prove with `bun run skills:scan`.
- [ ] Emphasis-marker one-term pass, keeping literal tokens matched by fixtures or scanners.
- [ ] Targeted rerun of the affected runner after any edit inside a marked prose-contract span.

Workstream C — script polish:
- [ ] Cast scripts first under the harness: isolated Part I candidates (Ajv singleton hoist in `scripts/preflight.ts`, catch narrowing) only with proven unchanged halt/pass behavior; each in its own commit for bisection; no unmeasured performance claims.
- [ ] Preserve the recognized-malformed-artifact partial-render branch in `gather-network-state.ts` verbatim in behavior.
- [ ] Generator scripts (`generate-persona.ts`, `generate-sitemap.ts`) polished against their acceptance tests; re-run both if leaf 01 lands first.
- [ ] `verify-analytics-apply.js`: comments/format only; record the no-conversion justification.
- [ ] Fixture-runner and test files: comment/format edits only (Decision 3 freezes assertions).
- [ ] Shared-constants rule: renderer-side constants module only with tests byte-untouched and byte-identical output; otherwise record as deferred structural finding.
- [ ] Parity note per changed file.

Workstream D — verification and preservation:
- [ ] Re-run all five baseline families; all green.
- [ ] Frozen-token grep-diff empty.
- [ ] Deferred findings recorded: `isRealString` brace heuristic, non-Error swallow in `preflight.ts`, shared-constants gap (if deferred), rejected `readJson` dedup with reason.
- [ ] Index rows updated only where purposes changed.

## Acceptance Criteria

All gates green including affected fixture runners; parity note per changed file.

Checkable: the five verification families exit 0 after edits; frozen-token diffs empty; parity notes complete; no-conversion justification present for `verify-analytics-apply.js`; deferred-findings list present; prose-contract spans in the Workstream A map demonstrably unedited or rerun-proven.

## Constraints And Exclusions

Verification-gate registrations and gate names frozen; fixture corpora untouched.

Binding operator-locked decisions: 1, 2 (description exemption), 4, 5, 6 (gate scripts are warm; measure only visible wins), 7, 8, 9, 10, 16, 19, 20 (see seed). Test assertions byte-frozen (Decision 3). Behavior defects LOG-ONLY (Decision 16). JS→TS only with substantial restructuring (Decision 10).

## Done Means

All 8 skills conform or carry justifications, every relevant runner is green, and deliverable/HALT behavior is unchanged.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/quality-standards.md`
- `package.json`
- `.claude/skills/arch-create-wireframe/scripts/verify-section-traceability-fixtures.ts`
- `.claude/skills/cast-pbn-status-report/test/run-fixtures.ts`
- `.claude/skills/cast-pbn-status-report/scripts/preflight.ts`
- `.claude/skills/cast-pbn-status-report/scripts/gather-network-state.ts`
- `.claude/skills/arch-create-analytics-config/scripts/verify-analytics-apply.js`
- `.claude/skills/arch-randomize-pbn-anatomy/test/acceptance.test.ts`
- `.claude/hooks/scripts/scan-skill-shape.ts`
- `.claude/hooks/infrastructure/paths.ts`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- Consultant-cited paths corrected against live surfaces during the rebuttal rounds: the cast harness lives at `test/run-fixtures.ts` (not `scripts/`), the randomize acceptance test at `test/acceptance.test.ts` (not `scripts/`), and cast `preflight.ts` directly under `scripts/` (not `scripts/lib/`). The brief above uses the live paths.
- `package.json` exposes no runner for the analytics self-test or the randomize acceptance test; the near-miss alias `test:analytics-id-gate` belongs to `dev-build-astro`. Direct commands are named in Workstream A.

## Addendum Log

- Materialized from `issues/open/polish-framework-quality.md`; grill rounds 1–4 plus the Phase-02 round bound this brief (2026-07-01).
- Planning synthesis: merged Codex's four-lane skeleton with Claude's risk ordering, five-family baseline, prose-contract span marking, three-tier rerun policy, conditional shared-constants rule, and LOG-ONLY defect inventory; all forks resolved without operator escalation (2026-07-02).
- Operator approved the planning synthesis; leaf transitioned P-synth → I-draft (2026-07-02).
