# Planning Brief

Parent seed: `issues/open/polish-framework-quality.md`
Series: `issues/open/polish-framework-quality/`
Phase: `02-skills`
Issue root: `issues/open/polish-framework-quality/02-skills/12p-polish-write-skills/`

## User Intent Snapshot

Polish write-* skills (~15.3k lines).

- Requested change: bring all `write-*` (6 skills) folders up to quality-standards Parts I–II with content contracts preserved.
- Outcome sought: identical content contracts and validators with deduplicated prose.
- Why this matters now: content methodology prose is long-form and duplication-prone; clarity here shapes every written deliverable.
- Constraints and exclusions: seed Operator-Locked Decisions bind; humanizer-contract rules and validator-matched strings frozen.
- Decision trigger: operator grill rounds locked all forks (2026-07-01); planning synthesis resolved the remaining consultant forks (2026-07-02).

## Observed Symptom

Content skills with long methodology prose and duplicated humanizer guidance.

Concretely: `write-content`, `write-draft-landing-copy`, `write-draft-pitch-copy`, `write-network-link-plan`, `write-pbn-content`, `write-pbn-drip-cadence` — long methodology bodies that partially restate `_shared/libraries/humanizer-validator` rules and each other's section guidance. Measured inventory: `write-content` dominates at 10,158 markdown lines plus one 158-line CJS script; then `write-draft-landing-copy` (1,460 md), `write-pbn-content` (759 md + 1,463 TS), `write-network-link-plan` (441 md), `write-pbn-drip-cadence` (265 md + 932 TS, plus 20 four-line subroutine stubs), `write-draft-pitch-copy` (73 md). The dominant duplication: two humanizer blocks repeated verbatim across all 16 unit-spec subroutine files (32 instances) plus a Spec-First Execution Contract block repeated ×15 (~300 lines) in `write-content/subroutines/units/`.

## Expected Behavior

Identical content contracts and validators with deduplicated prose.

Observable end state: `test:content-quality` and related runners green; humanizer pass-1 rule statements and any validator-matched phrasing byte-identical; writer-facing section contracts unchanged.

## Scope Of The Leaf

.claude/skills/write-*/** excluding fixtures.

Named surfaces: the 6 skill folders (SKILL.md, subroutines, libraries, scripts). Fixture corpora excluded.

## Non-Goals

- No content-rule changes (humanizer thresholds, paragraph-structure rules, link-plan constraints are behavior).
- No frontmatter edits except `description`.
- Dedup against `_shared` (leaf 05) is cross-leaf: where write-* prose restates shared-library rules, this leaf may only replace restatement with a reference to the shared source if the restated text is verbatim-duplicated, the shared source is untouched, and the mechanism gate below is passed — otherwise defer.
- No JS-to-TS conversion. The only in-scope `.js` (`competitor-content-metrics.js`) stays `.js`, format/comment-only.
- No resolution of the `write-content` SKILL.md vs library-injection contract collision inside this leaf (recorded under Doc/Code Tensions; routed to deferred findings).
- No enrichment of the 20 drip-cadence subroutine stubs (new authoring, not polish).

## Deliverables

- Polished methodology prose with parity notes per changed file.
- Evidence-backed dedup ledger (instance enumeration + byte-diff proof for every dedup).
- Frozen-surface map (see Findings) verified before and after edits.
- Deferred-findings slate with the enumerated escalations.
- Index-row updates only where purposes changed.

## Inputs Reviewed

Parent seed, quality-standards, reference-index write-* rows, package.json content runners, both planning consultant files with rebuttal addendums plus the operator-requested round-2 exchange, live scans of all six skill folders, `library-injection.ts` enforcement rule and its tests.

## Findings

- **Duplication clusters (the leaf's core):** two humanizer blocks verbatim ×16 unit-spec files (32 instances) and the Spec-First Execution Contract block verbatim ×15, all in `write-content/subroutines/units/` — grep-provably byte-identical, the series' largest verbatim-duplication finding.
- **Mechanism reality (live-verified):** `write-content` declares `context_loading.mode: legacy_full` (`SKILL.md:151–152`) with `libraries.required` including the humanizer-contract INDEX (`SKILL.md:143–149`), while `library-injection.ts:149–156` hard-blocks library injection when `legacy_full` combines with selected subroutines — yet the skill advertises dispatch as `subroutines: [units/...]`. On that advertised route the humanizer library is not injected, so the duplicated inline blocks are plausibly the only humanizer delivery to unit executions. Consequence: reference-replacement is presumptively unsafe; see Recommended Direction.
- **Frozen map:** humanizer-validator kit/rules YAML thresholds (em-dash 12/1000w and 2/paragraph, 34 banned words at 18/1000w and 3/paragraph, 24 hard-fail phrases, 5 knowledge-cutoff patterns) — every threshold number appearing in write-* prose is a frozen token; `content-weaver-contract.ts` exports (`BODY_LINK_SENTINEL "[[BODY_LINK_HOST]]"`, `DILUTOR_TOKEN_PATTERN`, 14-member `CANONICAL_PAGE_KINDS`, `RefusalReason`, `DRIFT_HALT_CODES`); `run-drip-cadence.ts` `DripCadenceError` codes and prompt-template version regex `^# version: (\d+\.\d+\.\d+)$`; the `DONE\nLog: [path]` return format; registry-consumed frontmatter fields; template spans inside `kit/templates.md` and unit files (emitted content — untouchable).
- **Cross-leaf couplings:** humanizer-validator sources are leaf-05-owned; `write-pbn-drip-cadence` backs the admin-pbn-drip wrapper (leaf 06) — halt/alias tokens dual-frozen in both directions.
- **Escalation/deferred slate (behavior if fixed; must not enter the repair checklist):** (1) pass-1/pass-2 checklist gap — `write-content/SKILL.md:371–383` lists 11 rules, validation checklist at `:472–473` lists only pass-1; escalate with both readings. (2) `humanizer-contract@2.5.1` / `seo-conversion-blueprint@6.0` version pins in `humanizer-seo-reconciliation.md:3` and `batch-writer.md:191` with no sync enforcement. (3) `write-network-link-plan/SKILL.md:4` `_schema_version "0.1.0"` outlier vs sibling `"3.0.0"` (hook-unenforced). (4) `anthropic.ts:23` hardcoded fallback model `"claude-opus-4-7"` vs frontmatter `model: opus`. (5) `run-drip-cadence.ts` `main()` has no catch (raw stacks instead of HALT payload). (6) `competitor-content-metrics.js:134` broad catch normalizing errors to `ok:false, wordCount:0`. (7) the SKILL.md-vs-library-injection collision itself.
- `extract-unit-specs.md` (856 lines) is an in-skill split candidate only if multi-file subroutine dispatch is confirmed for this skill; otherwise in-place structure pass with a deferred split note.
- `write-draft-pitch-copy` step 4 names "PAS, Rule of One, Seven Sweeps" with no pointer — additive pointer is in-scope Part II §1 clarity.

## Recommended Direction

Part II for methodology prose; evidence-backed dedup against _shared libraries.

Synthesized execution shape (both consultants converged after one rebuttal round plus an operator-requested deeper round):

1. **Inventory + duplicate-proof gate first.** Classify every file (editable prose / frozen contract / script / schema / test-fixture / generated example), build the frozen-surface ledger, enumerate the duplication clusters with byte-diff evidence, and run the mechanism proof for `write-content` selected-unit dispatch. Baseline all runners.
2. **Three-outcome dedup gate (a planning decision tree, not a runtime fallback):** for the repeated unit blocks, exactly one of — (a) prove the selected-unit execution path receives the referenced contract text, then reference-replace; (b) canonicalize the duplicated text byte-identically in place with a drift-check note; (c) defer with evidence. Given the live `legacy_full` injection block, **(b) canonicalization is the default presumption** unless (a) is proven during implementation.
3. **Per-skill Part II passes small-to-large** after the gate: write-draft-pitch-copy → write-network-link-plan → write-pbn-drip-cadence → write-pbn-content → write-draft-landing-copy → write-content last. Template spans marked frozen before any heading-hygiene edit; descriptions meaning-preserving and schema-bounded at 40–80 words.
4. **Part I on touched scripts only** (weaver contract TS, drip runner TS, test helpers) with assertions byte-frozen; the `.js` metrics script format/comment-only; all slate items land as deferred findings, never repairs.

## Decision Framing

All forks are resolved; inherited operator-locked decisions were never re-opened.

- Verbatim evidence bar: settled — byte-diff proof per dedup instance, recorded in the ledger.
- Reference vs canonicalization: settled — three-outcome gate with canonicalization as the evidence-backed default (the `legacy_full` injection block flips the presumption against reference-replacement).
- Deferred findings vs repairs: settled — the seven-item slate is deferred/escalated, never silently fixed.
- JS-to-TS: settled — flat no-conversion rule for this leaf.

## Detailed Checklist

Workstream A — inventory and gates (front-loaded):
- [ ] Enumerate the 6 skills; classify every file (editable prose / frozen contract / script / schema / fixture / generated example); exclude fixture corpora.
- [ ] Build the frozen-surface ledger: validator-matched strings, all numeric thresholds restated in prose, weaver exports and sentinels, drip halt codes and version regex, dual-frozen leaf-06 halt/alias tokens, frontmatter keys and non-description values, CLI flags, package-script names, fixture expectations, `DONE\nLog:` format, template spans.
- [ ] Dedup ledger: enumerate the 16×2 humanizer instances, the ×15 Spec-First instances, and every threshold restatement, each with byte-diff evidence.
- [ ] Mechanism proof: verify the exact spawn/load behavior for a `write-content` selected unit target against `library-injection.ts` and `.claude/hooks/tests/test-library-injection.ts`; record the three-outcome verdict (reference-replace / canonicalize / defer).
- [ ] Baseline runners: `bun run test:content-quality`, `bun run validators:rule-consistency`, `bun run validators:verify-fixtures`, `bun .claude/skills/write-network-link-plan/test/fixture.ts`, `bun .claude/skills/write-pbn-content/test/content-weaver-contract.test.ts`, `bun .claude/skills/write-pbn-drip-cadence/test/run-fixture.ts`, `bun run skills:scan`, plus series-required repo gates.

Workstream B — dedup execution and prose polish:
- [ ] Execute the two dedup clusters per the mechanism verdict (canonicalization default); drift-check note recorded when canonicalizing.
- [ ] Per-skill Part II pass in small-to-large order with write-content last; front-loading, one term per concept, quantified guidance with frozen thresholds; hedging trimmed only where meaning is provably identical.
- [ ] Template spans marked frozen before editing; heading-hygiene fixes confined to framing prose.
- [ ] Descriptions tuned meaning-preserving, schema-bounded, 40–80 words.
- [ ] `write-draft-pitch-copy`: add pointer for PAS / Rule of One / Seven Sweeps.
- [ ] `extract-unit-specs.md`: split only if multi-file subroutine dispatch confirmed for this skill; otherwise in-place structure pass with deferred split note.
- [ ] File the escalations: pass-1/pass-2 checklist gap (both readings), version-pin desync.

Workstream C — script polish:
- [ ] Part I on `content-weaver-contract.ts` and `run-drip-cadence.ts` with tests as instruments; test-helper types polishable, assertions byte-frozen.
- [ ] `competitor-content-metrics.js` format/comment-only; stays `.js`.
- [ ] Parity note per changed file.

Workstream D — verification and preservation:
- [ ] All Workstream-A runners plus repo gates green post-edit.
- [ ] Frozen-token grep-diff empty, including a numeral check on every threshold value.
- [ ] Preservation checks: write-content render-ready/paragraph-validation/section-pattern/metadata-delimiter/SEO-evidence contracts; write-network-link-plan body-link/dilutor/anchor-allocation and fixture/live-test boundaries; write-pbn-content sentinel/refusal/drift/dry-run/reroll/render contracts; write-pbn-drip-cadence cap/stale-inventory/sibling-domain/provenance/audit-log/dry-run/`--apply` ledger boundaries.
- [ ] Deferred-findings slate recorded in full (seven items in Findings).
- [ ] Dedup ledger complete with evidence citations; any skipped command recorded with its concrete blocker.
- [ ] Index rows updated only where purposes changed.

## Acceptance Criteria

All gates green including content-quality runners; parity note per changed file.

Checkable: the named runners exit 0; validator-matched-string diff empty; every threshold numeral unchanged; every dedup carries byte-diff evidence and a mechanism verdict; the seven deferred findings are recorded with the reason each is behavior; no frontmatter change outside `description`; no `.js`-to-`.ts` conversion.

## Constraints And Exclusions

Humanizer-contract rules and validator-matched strings frozen.

Binding operator-locked decisions: 1, 2 (description exemption), 4, 5, 6, 7, 8, 9, 16, 19, 20 (see seed). Uniform depth (Decision 20) binds; write-content is budgeted as roughly half the leaf's effort. Drip-cadence halt/alias tokens are dual-frozen with leaf 06. Leaf-05 shared sources are untouchable from this leaf.

## Done Means

All 6 write skills conform or carry justifications, runners are green, content contracts are unchanged, the dedup ledger proves every deletion, and the deferred-findings slate is on record.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/quality-standards.md`
- `package.json`
- `.claude/skills/_shared/libraries/humanizer-validator/INDEX.md`
- `.claude/skills/_shared/libraries/humanizer-validator/SKILL.md`
- `.claude/skills/write-content/SKILL.md`
- `.claude/skills/write-content/kit/contracts.md`
- `.claude/skills/write-content/subroutines/units/` (unit-spec duplication clusters)
- `.claude/skills/write-pbn-content/SKILL.md`
- `.claude/skills/write-pbn-content/scripts/content-weaver-contract.ts`
- `.claude/skills/write-pbn-content/scripts/llm/anthropic.ts`
- `.claude/skills/write-pbn-drip-cadence/SKILL.md`
- `.claude/skills/write-pbn-drip-cadence/scripts/run-drip-cadence.ts`
- `.claude/workflow/skill-shape-contract.md`
- `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts`
- `.claude/hooks/tests/test-library-injection.ts`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- The brief's shorthand "humanizer-validator rules" resolves to humanizer-contract pass-1 rules plus paragraph-structure rules enforced by `.claude/skills/_shared/libraries/humanizer-validator/`; implementation freezes the source contracts and the validator-matched strings, not the validator as prose source of truth.
- `write-content/SKILL.md` advertises orchestrator dispatch via selected subroutines (`subroutines: [units/...]`, SKILL.md:55–127,225) while its `context_loading.mode: legacy_full` (SKILL.md:151–152) causes `library-injection.ts:149–156` to block library injection under exactly that dispatch (`library-mode-mismatch-plural`). On the advertised route the humanizer library is not injected, making the duplicated inline unit blocks the plausible sole humanizer delivery. This collision is an execution gate for the dedup lane and a deferred finding; resolving the collision itself is out of scope for this leaf.
- `write-content/SKILL.md:371–383` documents 11 humanizer rules (pass-1 and pass-2) while the validation checklist at `:472–473` lists only pass-1 rules — escalated with both readings, not silently picked.
- Version pins `humanizer-contract@2.5.1` / `seo-conversion-blueprint@6.0` (`humanizer-seo-reconciliation.md:3`, `batch-writer.md:191`) have no sync enforcement against the leaf-05 sources — recorded, deferred.

## Addendum Log

- Materialized from `issues/open/polish-framework-quality.md`; grill rounds 1–4 plus the Phase-02 round bound this brief (2026-07-01).
- Planning synthesis merged both independent positions, both rebuttal addendums, and the operator-requested round-2 exchange into this brief; all forks resolved, canonicalization set as the default dedup outcome behind a three-outcome mechanism gate (2026-07-02).
