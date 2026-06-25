# Planning Brief — extraction-source-slicing

Imported from seed: `issues/open/P-draft-extraction-n1-source-slicing.md`

## User Intent Snapshot

- **Requested change**: When N composition sections bind to one writer `content_source` ID (an N:1 binding), Mode A content extraction must give each section only its matched slice of the source content instead of handing every consumer the full parsed `sections[id]` entry.
- **Outcome sought**: No silent content duplication on rendered CUSTOM pages. Either the source is correctly sliced across the N consumers, or the build HALTs with a diagnostic that names the unmatched consumer and the available source headings.
- **Why this matters now**: A real CUSTOM homepage bound three UI sections to `content_source: "hub-content"` and one to `"hero"`. All three hub consumers received the same concatenated body and `blocks[]`; the rendered page showed the same wall of text in four consecutive sections. No `WARN`, `HALT`, or `INFO` was emitted — a correctness failure that is invisible to every existing gate.
- **Constraints and exclusions**: Fix lives in the framework extraction path, not in consumer-app data. Do not change the writer marker format, do not restrict the `composition-v1` schema to forbid N:1, do not touch template wireframes. The consumer-app repair (commit `61dd61c9`) is out of scope.
- **Decision trigger**: This brief is ready to advance when the matching semantics, the all-or-nothing-vs-partial HALT policy, the distribution-vs-broadcast question, and the placement of the cardinality/dedup safety nets are settled.

## Scope

The three-stage framework pipeline that owns the N:1 mapping:

1. `write-content` emits deliverables with `<!-- section: {id} -->` markers (`_shared/constants/section-markers.json`). The writer cannot know how many composition sections will consume each marker.
2. `design-create-compositions` emits composition JSONs with `content_source` bindings and the `_vocabulary-manifest.json` (via finalize Gate 7 in `subroutines/finalize/composition-validator.md`). N:1 bindings are produced without constraint.
3. `dev-build-astro` content-extraction Mode A (`subroutines/phases/content-extraction.md`, Step 3) resolves each `content_source` binding independently against `sections[id]`. **This is where the gap lives.**

Primary surface to change: the Mode A extraction spec (Step 3 / Step 3b) in `content-extraction.md` — a markdown subroutine the extraction agent follows, not executable code. Secondary surfaces (pending scope decision): `_vocabulary-manifest.json` emission in the design skill, and the `verify-composition-coverage.js` post-extraction gate.

## Non-Goals

- No change to the `write-content` marker format (`<!-- section: {id} -->` is sufficient).
- No change to the `composition-v1` schema; N:1 `content_source` stays allowed.
- No template wireframe changes (templates already use 1:1 mappings).
- No consumer-app code changes; the `section-props.ts` adapter renders faithfully and is not at fault.

## Deliverables

All three changes are in scope for this issue (operator-locked), spanning two skills:

- **Primary — Mode A sub-block distribution** in Step 3 of `content-extraction.md` (`dev-build-astro`), with the `N1_SOURCE_UNRESOLVED` HALT for the unmatched-consumer case and an `N1_SOURCE_SLICED` INFO log on the success path.
- **Safety net — cardinality metadata** added to `_vocabulary-manifest.json` emission in `design-create-compositions` finalize Gate 7 (`composition-validator.md`) — NOT `dev-build-astro` as the seed stated.
- **Safety net — duplicate-body detection** in `verify-composition-coverage.js` (`dev-build-astro`).
- Doc/Code tension resolution recorded for the `content_source` cardinality contract.

## Inputs Reviewed

- Seed report `issues/open/P-draft-extraction-n1-source-slicing.md` (pre-planning source material).
- Live grounding pass over the surfaces listed in `## Grounding Anchors`.

## Findings

- **Confirmed — no partition logic.** `content-extraction.md` Step 3 (lines 266–273) resolves `section ID → sections[id]` independently per composition section. When N sections share one source, each receives the identical full entry. There is no consumer-count awareness and no slicing step. The seed's core claim holds.
- **Confirmed — matching hints are computed but unused.** Step 3b (lines 275–281) applies `props.eyebrow` / `props.heading` overrides *after* the content-derived entry exists, purely as field overwrites. They are never used to select which sub-blocks belong to which consumer. The signal needed for slicing is already present and currently ignored.
- **Confirmed — no dedup, no N:1 HALT.** `verify-composition-coverage.js` checks orphan keys, structured-entry contract, component binding, required fields, and image wiring, but never compares `body`/`blocks[]` across sections. Multiple sections resolving to the same `content_source` collapse into a Set in the orphan/referenced-key logic, so N:1 is silently accepted.
- **Tension — cardinality artifact ownership.** The seed says "two complementary changes within `dev-build-astro`," but `_vocabulary-manifest.json` is emitted by `design-create-compositions` finalize Gate 7 (`composition-validator.md` lines 144–166). Its schema carries `canonicalDataKey`, `pages[]`, and `source` per section — **no cardinality field**. Adding cardinality means editing the design skill, not `dev-build-astro`. The constraint excludes `composition-v1` *schema* changes; the manifest emission is a separate artifact, so this is allowed but must be placed in the correct skill.
- **Nature of the primary fix.** Mode A Step 3 is an LLM-followed markdown spec. The "sub-block distribution logic" is a spec/instruction change (deterministic prose the extraction agent executes), not a code patch. The only executable guardrails are the manifest emission and `verify-composition-coverage.js`.

## Decision Framing

All forks below were resolved in the planning grill pass and are now operator-locked. They are not re-opened in synthesis.

- **Matching semantics (locked).** Match `props.eyebrow` first, falling back to `props.heading`. Comparison is case-insensitive and whitespace-normalized, an *exact* match against the source section's H3 content-unit headings (the strongest content-unit signal per Step 3 Level 2). No fuzzy/substring matching; no matching against list/blockquote/table units.
- **Distribution vs broadcast (locked).** An N:1 binding is *always* a split. If a consumer in the group carries no distinguishing `eyebrow`/`heading` that matches a source heading, that is an error — no silent broadcast is permitted.
- **HALT atomicity (locked).** Matching is atomic per source group: if *any* consumer in the group is unmatched, the whole page HALTs. No partial/half-sliced entry reaches `src/data`.
- **Count-gap behavior (locked).** More source content units than consumers → the surplus units emit an orphan WARN (consistent with the existing orphan-content WARN at Step 3 item 6). Fewer source units than consumers → HALT (a consumer cannot be matched).
- **Safety-net scope (locked).** All three changes ship in this issue. The cardinality-metadata change lives in the design skill (`composition-validator.md` Gate 7), the dedup check in `verify-composition-coverage.js`.
- **HALT code + observability (locked).** Unmatched-consumer HALT is `N1_SOURCE_UNRESOLVED: [page]/[sectionId] — content_source "[id]" consumed by [N] sections but props.eyebrow "[value]" matches no H3 heading in source. Available headings: [list]`. A successful slice emits `INFO N1_SOURCE_SLICED: [page] source [id] sliced across [N] consumers`, mirroring the existing `COMPOSITION_OVERRIDE` success-log convention.
- **Dedup severity (resolved by grounding).** The `verify-composition-coverage.js` duplicate-body check follows the gate's existing `recordMessage` convention: strict mode → violation (fail-closed), non-strict mode → warning.

## Detailed Checklist

### Workstream 1 — Mode A sub-block distribution (primary)
- [ ] In `content-extraction.md` Step 3, add a consumer-count pass: group composition sections by resolved `content_source` ID before projecting entries.
- [ ] For each N>1 group, apply the locked matching rule: `props.eyebrow` then `props.heading`, case-insensitive whitespace-normalized exact match against the source section's H3 content-unit headings.
- [ ] Project only the matched H3 sub-block(s) into each consumer's structured entry; preserve the existing 1:1 path byte-for-byte unchanged for N=1.
- [ ] Atomic HALT: if any consumer in a group is unmatched, emit `N1_SOURCE_UNRESOLVED` (page/sectionId, content_source id, N, offending eyebrow value, available headings) and stop the page.
- [ ] Count-gap handling: surplus source units (units > consumers) → orphan WARN; deficit (units < consumers) → HALT.
- [ ] Success path: emit `INFO N1_SOURCE_SLICED` naming the page, source id, and consumer count.
- [ ] Specify interaction with Step 3b override-merge timing: matching consumes `props.eyebrow`/`props.heading` during per-consumer entry derivation, not as a post-parse overwrite.

### Workstream 2 — Cardinality safety net (in scope; design skill)
- [ ] Add a per-page consumer-count field to each section entry in `_vocabulary-manifest.json` emission, in `composition-validator.md` Gate 7 (NOT `dev-build-astro`).
- [ ] Document the field shape and how downstream validators read it to flag N:1 bindings without a full extraction run.

### Workstream 3 — Dedup guard (in scope; verify gate)
- [ ] In `verify-composition-coverage.js`, compare normalized `body` across sections in each page data file; record via the existing `recordMessage` convention (strict → violation, non-strict → warning).

### Verification & regression
- [ ] N matching content units → each consumer receives only its unit; no duplication.
- [ ] Non-matchable source → documented HALT fires with consumer + headings.
- [ ] N=1 (1:1) extraction behavior is byte-for-byte unchanged.
- [ ] Existing HALTs (`UNRESOLVED_CONTENT_SOURCE`, `SECTION_SHAPE_MISMATCH`, `SECTION_FIELD_EMPTY`, `COMPOSITION_IGNORED`, `BLOCK_DETECTION_GAP`) still fire as before.

## Acceptance Criteria

- N composition sections bind one `content_source`, source has N matching H3 content units → each section receives only its matched unit(s) by eyebrow→heading exact match; no duplication in output JSON; an `N1_SOURCE_SLICED` INFO log is emitted.
- Any consumer in the group fails to match → Mode A HALTs the page with `N1_SOURCE_UNRESOLVED`, naming the unmatched consumer and the available source headings.
- Surplus source units → orphan WARN; deficit of source units → HALT.
- N=1 (1:1) extraction is byte-for-byte unchanged.
- `_vocabulary-manifest.json` reports per-page consumer count per section ID (emitted by the design skill).
- `verify-composition-coverage.js` flags identical normalized body content across sections in one page data file (strict → violation, non-strict → warning).
- No silent content duplication in any output JSON.

## Done Means

Mode A turns an N:1 binding into N correctly-sliced entries, or a loud, named HALT — never a silent wall of duplicated text — and the chosen safety nets make the N:1 pattern visible to validation.

## Grounding Anchors

- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`
- `.claude/skills/design-create-compositions/kit/contracts.md`
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md`
- `.claude/skills/_shared/constants/section-markers.json`
- `issues/open/P-draft-extraction-n1-source-slicing.md`

## Doc/Code Tensions

1. **`content_source` cardinality is unspecified.** `design-create-compositions/kit/contracts.md` line 69 defines `content_source` as "Exactly one content authority" per section but is silent on how many sections may share one source. Live Mode A treats each resolution independently. The N:1 pattern is real and intended (the homepage proves it); the contract and the extraction spec should both name it.
2. **Cardinality-artifact ownership mismatch.** Seed places the cardinality field "within `dev-build-astro`," but `_vocabulary-manifest.json` is emitted by `design-create-compositions` finalize Gate 7 (`composition-validator.md`). Confirmed against live emission schema (`canonicalDataKey`, `pages[]`, `source`) — no cardinality field exists. The safety-net change belongs in the design skill.
3. **Override-merge timing vs. matching (from seed, confirmed).** Step 3b applies `props.eyebrow`/`props.heading` after content parsing as overwrites, so the only available per-consumer distinguishing signal is computed but never used to select sub-blocks. Slicing must consume these values during entry derivation, not after.

## Addendum Log

- Imported from seed `P-draft-extraction-n1-source-slicing.md`; live grounding pass confirmed the three core seed claims and surfaced the cardinality-artifact ownership tension. Planning grill pass requested by operator — running in place of the initial Claude planning position.
- Planning grill round 1: six forks resolved (matching rule, distribution-vs-broadcast, HALT atomicity, count-gap, safety-net scope, HALT code/observability) and written into Scope, Deliverables, Decision Framing, Detailed Checklist, and Acceptance Criteria; dedup severity resolved by the verify-gate's existing strict/non-strict convention.
