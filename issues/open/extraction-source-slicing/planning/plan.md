# Planning Brief — extraction-source-slicing

Imported from seed: `issues/open/P-draft-extraction-n1-source-slicing.md`

## User Intent Snapshot

- **Requested change**: When N composition sections bind to one writer `content_source` ID (an N:1 binding), Mode A content extraction must give each section only its matched slice of the source content instead of handing every consumer the full parsed `sections[id]` entry.
- **Outcome sought**: No silent content duplication on rendered CUSTOM pages. Either the source is correctly sliced across the N consumers, or the build HALTs with a diagnostic that names the unmatched consumer and the available source headings.
- **Why this matters now**: A real CUSTOM homepage bound three UI sections to `content_source: "hub-content"` and one to `"hero"`. All three hub consumers received the same concatenated body and `blocks[]`; the rendered page showed the same wall of text in four consecutive sections. No `WARN`, `HALT`, or `INFO` was emitted — a correctness failure that is invisible to every existing gate.
- **Constraints and exclusions**: Fix lives in the framework extraction path, not in consumer-app data. Do not change the writer marker format, do not restrict the `composition-v1` schema to forbid N:1, do not touch template wireframes. The consumer-app repair (commit `61dd61c9`) is out of scope.
- **Decision trigger**: This brief is ready to advance when the matching semantics, the all-or-nothing-vs-partial HALT policy, the distribution-vs-broadcast question, the cardinality/dedup safety-net placement, **and the N:1 consumer-identity (keying) model** are settled. All five are now resolved — the keying model is locked to **Option B** (per-consumer derived keys at extraction) by operator decision.

## Scope

The three-stage framework pipeline that owns the N:1 mapping:

1. `write-content` emits deliverables with `<!-- section: {id} -->` markers (`_shared/constants/section-markers.json`). The writer cannot know how many composition sections will consume each marker.
2. `design-create-compositions` emits composition JSONs with `content_source` bindings and the `_vocabulary-manifest.json` (via finalize Gate 7 in `subroutines/finalize/composition-validator.md`). N:1 bindings are produced without constraint.
3. `dev-build-astro` content-extraction Mode A (`subroutines/phases/content-extraction.md`, Step 3) resolves each `content_source` binding independently against `sections[id]`. **This is where the gap lives.**

Primary surface to change: the Mode A extraction spec (Step 3 / Step 3b) in `content-extraction.md` — a markdown subroutine the extraction agent follows, not executable code. Executable safety surfaces: `_vocabulary-manifest.json` emission in the design skill, and the `verify-composition-coverage.js` post-extraction gate.

**Fourth surface (locked in by the Option B decision).** Synthesis established that an *executable* gate can only catch a regression under Option B's keying model (see `## Judge Synthesis`). With B locked, a fourth surface is in scope: CUSTOM page assembly's data-key lookup (`subroutines/phases/page-assembly.md`) plus the verifier's key-derivation (`resolveCanonicalKey`/`referencedKeys` in `verify-composition-coverage.js`). The operator accepted this expansion beyond the original three-change scope to gain the executable floor.

## Non-Goals

- No change to the `write-content` marker format (`<!-- section: {id} -->` is sufficient).
- No change to the `composition-v1` schema; N:1 `content_source` stays allowed.
- No template wireframe changes (templates already use 1:1 mappings).
- No consumer-app code changes; the `section-props.ts` adapter renders faithfully and is not at fault.
- No fuzzy/substring matching and no matching against list/blockquote/table units — H3 content-unit headings only.

## Deliverables

Four changes ship in this issue, across two skills. The keying decision (Fork K) is locked to Option B, so the page-assembly + verifier key-derivation surface is in scope.

- **Primary — Mode A sub-block distribution** in Step 3 of `content-extraction.md` (`dev-build-astro`), with the `N1_SOURCE_UNRESOLVED` HALT for the unmatched-consumer case and an `N1_SOURCE_SLICED` INFO log on the success path.
- **Safety net — cardinality metadata** added to `_vocabulary-manifest.json` emission in `design-create-compositions` finalize Gate 7 (`composition-validator.md`) — a design-time *visibility* aid and consistency cross-check, not the proof source.
- **Safety net — duplicate-body / slicing-coverage detection** in `verify-composition-coverage.js` (`dev-build-astro`).
- **Keying contract change (locked — Option B)**: per-consumer derived data keys at extraction, the matching page-assembly key lookup, and the paired verifier key-derivation so the N derived keys are recognized siblings, not orphans.
- Doc/Code tension resolution recorded for the `content_source` cardinality and CUSTOM-keying contracts.

## Inputs Reviewed

- Seed report `issues/open/P-draft-extraction-n1-source-slicing.md` (pre-planning source material).
- Both consultant files (`planning/claude.md`, `planning/codex.md`): independent positions, rebuttal addendums, and operator-requested rebuttal-of-rebuttals.
- Live grounding pass over the surfaces listed in `## Grounding Anchors`, including a synthesis-turn re-read of the `verify-composition-coverage.js` key model (presence check, sibling-entry loop, `referencedKeys` set, orphan-key check, `entry.sectionId === key` invariant).

## Findings

- **Confirmed — no partition logic.** `content-extraction.md` Step 3 (lines 266–273) resolves `section ID → sections[id]` independently per composition section. When N sections share one source, each receives the identical full entry. There is no consumer-count awareness and no slicing step. The seed's core claim holds.
- **Confirmed — the failure mechanism is page-assembly fan-out, not a data-write collision.** Extraction resolves N consumers' shared `content_source` to one `sections[id]` and writes **one** data key; CUSTOM page assembly then spreads that one entry into N components in `sections[].order`, yielding N identical renders. This is why the existing duplicate-key HALT never fired: there is only one key, written once, so nothing collides (`.claude/skills/dev-build-astro/kit/contracts.md` §C; `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`).
- **Confirmed — matching hints are computed but unused.** Step 3b (lines 275–281) applies `props.eyebrow` / `props.heading` overrides *after* the content-derived entry exists, purely as field overwrites. They are never used to select which sub-blocks belong to which consumer. The signal needed for slicing is present and currently ignored.
- **Confirmed — no dedup, no N:1 HALT.** `verify-composition-coverage.js` checks orphan keys, structured-entry contract, component binding, required fields, and image wiring, but never compares `body`/`blocks[]` across sections. Duplicate-body detection is genuinely net-new.
- **Confirmed (synthesis-turn re-read) — the verifier key model makes Option A un-checkable and a naive Option B self-HALTing.** `referencedKeys` is a Set built from `resolveCanonicalKey(source)` per section, so N consumers collapse to one expected key (lines 1059–1066). The presence check keys off `sectionKeys.has(expectedKey)` (line 924); the sibling-entry loop iterates `Object.entries(parsedData.sections)` (line 978); the `entry.sectionId === key` invariant is enforced (lines 987–994); the orphan check flags any `sections.*` sub-key absent from `referencedKeys` (lines 1080–1088). **Therefore:** under Option A the data file holds one entry, the sibling loop sees one entry, and there is structurally nothing for a dedup check to compare; under Option B, derived `hub-content--*` keys orphan-HALT and the literal-key presence check fails unless `resolveCanonicalKey`/`referencedKeys` are changed in lockstep to expect the same N derived keys.
- **Confirmed — cardinality-artifact ownership.** `_vocabulary-manifest.json` is emitted by `design-create-compositions` finalize Gate 7 (`composition-validator.md` lines 144–166); its schema carries `canonicalDataKey`, `pages[]`, `source` per section — no cardinality field. Adding cardinality edits the design skill, not `dev-build-astro`. Manifest emission/load failure is WARN, so the manifest is a visibility + cross-check aid; the **live composition** the verifier already iterates is the proof source for N:1 grouping.

## Judge Synthesis

Both consultants ran two rounds and converged hard. Treated as anonymous positions, here is the merged judgment across the six review lenses and host-codebase fit.

**The brief's locked decisions are sound and stay.** Eyebrow→heading exact match after case-insensitive whitespace normalization against H3 content-unit headings; N:1 is always a split (no silent broadcast); atomic per-page HALT; surplus units → orphan WARN, deficit → HALT; `N1_SOURCE_UNRESOLVED` HALT + `N1_SOURCE_SLICED` INFO; dedup severity follows the gate's `recordMessage` strict/non-strict convention. None of these were reopened by either consultant.

**Resolved by synthesis (no operator call needed):**

1. **The verifier is the executable floor — and it must derive N:1 from the live composition, not the manifest.** The primary fix is LLM-followed prose, which degrades; the only executable backstop is `verify-composition-coverage.js`. Claude framed it as the floor; Codex corrected the placement and Claude conceded: the verifier already resolves each section's `content_source` to an expected key, so it can group N:1 from the composition JSON it iterates. The manifest cardinality field is a design-time visibility aid and a consistency cross-check (a composition that declares 3 consumers but a manifest that says 1 is its own diagnostic), **not** the sole proof. Both sides agree.
2. **HALT message enumerates *all* unmatched consumers and the full available-heading set in one emission.** The atomic page HALT is right; emitting one offending eyebrow at a time forces an iterative-rebuild loop. Both agree.
3. **The N:1 path reads `props.eyebrow`/`props.heading` once during per-consumer derivation as the slice-selector, replacing — not preceding — the Step 3b overwrite for that path.** Leaving the two mechanisms layered risks an entry whose body is consumer A's slice but whose heading was overwritten by consumer B's prop. The N=1 Step 3b path is unchanged. Both agree.
4. **No trailing-punctuation stripping smuggled into "normalization."** The locked rule is exact-after-whitespace equality; trailing-punctuation-insensitivity is a *match-policy change*, not an implementation detail. The locked strict rule stands. Claude's `What we do` vs `What we do:` false-HALT worry is recorded as a residual risk with an author-side mitigation (props must punctuation-match their H3s); revisiting it is a future, separate match-policy decision, not part of this issue. Both agree it must not be buried.
5. **Same-heading collisions HALT as an ambiguity, folded into `N1_SOURCE_UNRESOLVED`.** Claude floated a positional tiebreak and then withdrew it; Codex rejected it. Positional recovery reintroduces the silent-by-order corruption this issue exists to kill. Uniform fail-loud. Both agree.
6. **Fixtures reuse the existing dev-build verifier fixture pattern** (`package.json` runners), including the realistic case where `eyebrow` misses and `heading` carries the match. Both agree.

**The one open fork — Fork K, the N:1 keying model — was escalated and is now resolved to Option B by the operator.** Both consultants recommended Option B (per-consumer derived keys at extraction). The evidence favored B: it is the *only* model under which an executable gate can catch a regression (Finding 5). B expands the operator-locked three-change scope to a fourth surface (page assembly) and changes the CUSTOM data-key contract (`entry.sectionId === key`, one key per source); the operator accepted that trade to gain the executable floor. The fork record below is retained as decision rationale.

### Where both sides landed

#### Fork K: How should N sliced payloads for one source be represented in the data file?

**What this choice means:** Today one `content_source` produces exactly one `data.sections[id]` entry, and page assembly hands that one entry to every consuming section. To give each consumer its own slice, the data model has to either (A) keep the single entry and pick the right slice later at render time, or (B) write N distinct entries, one per consumer, under derived keys. This choice decides which skill owns slice selection and whether any executable gate can catch a future regression.

**Claude:** Option B. The verifier is the executable enforcement floor, and under Option A the data file holds one un-duplicated entry — the duplication only appears at render, where there is no executable gate. A data-file dedup check would have nothing to compare. Grounded in the verifier source: the sibling-entry loop sees one entry under A, so the catch is structurally impossible there. B makes sibling entries comparable and makes manifest cardinality a meaningful cross-check.

**Codex:** Option B, same conclusion, reached independently and confirmed in its rebuttal-of-rebuttal. Adds the contract detail: B is not "emit more keys" — it must define the derived-key algorithm (shared source + matched H3 heading), update `composition-data-v1` expectations for N:1 CUSTOM consumers, update page assembly's key lookup, and teach the verifier to expect N derived keys. Otherwise implementation creates orphan keys or violates `entry.sectionId === key`.

**Merged decision: Option B (operator-confirmed).** Both consultants picked B on the technical evidence, synthesis agreed B is the only model that yields an executable floor, and the operator confirmed B — accepting that it expands the original three-change scope to a fourth surface (CUSTOM page-assembly key lookup) and changes the `entry.sectionId === key` / one-key-per-source data contract. The trade taken: a real executable safety net over the minimal-scope, prose-only guarantee of Option A. The accepted cost is one new exception to a previously-simple key contract, confined to the N:1 path; the N=1 path is unchanged.

## Decision

All planning forks are resolved. The synthesis-resolved items (items 1–6 in `## Judge Synthesis`), all six operator-locked decisions in `## Decision Framing`, and **Fork K = Option B** (per-consumer derived keys at extraction, with the paired page-assembly and verifier key-derivation changes) are final and carried into the checklist. Implementation will ship four changes: (1) Mode A sub-block distribution in `content-extraction.md`, (2) cardinality metadata in the design skill's Gate 7, (3) the duplicate-body / slicing-coverage guard in `verify-composition-coverage.js`, and (4) the Option B keying contract change spanning extraction output keys, CUSTOM page-assembly lookup, the verifier key-derivation, and the `composition-data-v1` contract doc. The brief is ready for the operator to approve advancing to implementation planning.

## Decision Framing

These forks were resolved in the planning grill pass and are operator-locked — not reopened in synthesis:

- **Matching semantics (locked).** Match `props.eyebrow` first, falling back to `props.heading`. Case-insensitive, whitespace-normalized, *exact* match against the source section's H3 content-unit headings. No fuzzy/substring matching; no matching against list/blockquote/table units.
- **Distribution vs broadcast (locked).** An N:1 binding is *always* a split. A consumer with no matching `eyebrow`/`heading` is an error — no silent broadcast.
- **HALT atomicity (locked).** Matching is atomic per source group: any unmatched consumer HALTs the whole page. No partial/half-sliced entry reaches `src/data`.
- **Count-gap behavior (locked).** More source content units than consumers → surplus units emit an orphan WARN. Fewer source units than consumers → HALT.
- **Safety-net scope (locked).** All three originally-scoped changes ship. Cardinality metadata in the design skill (`composition-validator.md` Gate 7); dedup check in `verify-composition-coverage.js`.
- **HALT code + observability (locked).** `N1_SOURCE_UNRESOLVED: [page]/[sectionId] — content_source "[id]" consumed by [N] sections but props.eyebrow "[value]" matches no H3 heading in source. Available headings: [list]`. Success emits `INFO N1_SOURCE_SLICED: [page] source [id] sliced across [N] consumers`.

Synthesis-resolved (see `## Judge Synthesis` items 1–6): manifest = cross-check not proof; verifier derives N:1 from live composition; HALT enumerates all unmatched consumers; per-consumer derivation replaces Step 3b overwrite on the N:1 path; no buried punctuation stripping; same-heading collision HALTs as ambiguity; fixtures reuse the existing verifier pattern.

Resolved (Fork K): the N:1 keying model is locked to **Option B** — per-consumer derived keys at extraction, with the paired page-assembly and verifier key-derivation changes.

## Detailed Checklist

### Workstream 1 — Mode A sub-block distribution (primary, `content-extraction.md`)
- [ ] In Step 3, add a consumer-count pass: group composition sections by resolved `content_source` ID before projecting entries.
- [ ] For each N>1 group, apply the locked matching rule: `props.eyebrow` then `props.heading`, case-insensitive whitespace-normalized exact match against the source section's H3 content-unit headings.
- [ ] Project only the matched H3 sub-block(s) into each consumer's entry; preserve the existing N=1 1:1 path byte-for-byte unchanged.
- [ ] N:1 path reads `props.eyebrow`/`props.heading` **once** during per-consumer derivation as the slice-selector, replacing — not preceding — the Step 3b overwrite for that path; the entry's eyebrow/heading are already those values (no later double-apply).
- [ ] Atomic HALT: any unmatched consumer in a group → `N1_SOURCE_UNRESOLVED`, enumerating **every** unmatched `(sectionId, eyebrow/heading value)` and the **full** available-heading set in one emission; stop the page.
- [ ] Same-heading collision (two consumers match one H3) → HALT as an unresolvable ambiguity, folded into the `N1_SOURCE_UNRESOLVED` family with an ambiguity diagnostic. No positional tiebreak.
- [ ] Count-gap: surplus units → orphan WARN; deficit → HALT with explicit "N consumers, M<N units" framing so it does not read as a matching bug.
- [ ] Success path: emit `INFO N1_SOURCE_SLICED` (page, source id, consumer count).
- [ ] Pin the normalization algorithm as an explicit ordered list so matching is reproducible across runs: lowercase → trim → collapse internal whitespace runs to a single space. **No trailing-punctuation stripping** (would change the locked exact-match contract).

### Workstream 2 — Cardinality safety net (design skill, `composition-validator.md` Gate 7)
- [ ] Add a per-page consumer-count field to each section entry in `_vocabulary-manifest.json` emission, in Gate 7 (NOT `dev-build-astro`), preserving Gate 7 as the single vocabulary emitter.
- [ ] Document the field as a design-time visibility aid and verifier cross-check — explicitly not the sole proof of N:1 correctness (manifest failure is WARN).

### Workstream 3 — Dedup / slicing-coverage guard (`verify-composition-coverage.js`)
- [ ] Derive N:1 groups from the **live composition** the verifier already iterates (count sections resolving to the same key), not from the manifest.
- [ ] Compare normalized `body`/`blocks[]` across the render-eligible sibling entries of each N:1 source; record via `recordMessage` (strict → violation, non-strict → warning).
- [ ] Treat a manifest-vs-live-composition cardinality mismatch as its own diagnostic; do not let a stale/missing manifest count suppress N:1 awareness.

### Workstream 4 — Keying contract change (locked: Fork K = Option B)
- [ ] Define the deterministic derived-key algorithm: shared source ID + matched H3 heading (e.g. `hub-content--<heading-slug>`), tied to the content signal that justifies the slice (not composition order); pin the slug derivation so the same heading always yields the same key.
- [ ] A derived-key collision (two headings slugify to the same key) folds into the same-heading ambiguity HALT — never a silent overwrite.
- [ ] Extraction emits one structured entry per consumer under its derived key, each satisfying `entry.sectionId === key`.
- [ ] Update CUSTOM page assembly (`page-assembly.md`) so each N:1 consumer resolves its own derived key instead of the shared source key.
- [ ] Update the verifier key-derivation (`resolveCanonicalKey`/`referencedKeys`) so it expects the N derived keys per N:1 source — otherwise the literal-key presence check fails (line 924) and every slice orphan-HALTs (lines 1080–1088).
- [ ] Update `composition-data-v1` expectations / `contracts.md` for N:1 CUSTOM consumers so the derived-key model is the documented contract.

### Verification & regression
- [ ] N matching content units → each consumer receives only its unit; no duplication in output JSON; `N1_SOURCE_SLICED` INFO emitted.
- [ ] Non-matchable source → `N1_SOURCE_UNRESOLVED` HALT fires, listing all unmatched consumers + available headings.
- [ ] Same-heading collision → ambiguity HALT fires.
- [ ] Surplus units → orphan WARN; deficit → HALT with "N consumers, M units" framing.
- [ ] Realistic fixture where `props.eyebrow` misses and `props.heading` carries the match (proves the fallback).
- [ ] N=1 (1:1) extraction behavior is byte-for-byte unchanged.
- [ ] Duplicate-body across N:1 siblings → violation (strict) / warning (non-strict); derived keys are recognized siblings, not orphans.
- [ ] Existing HALTs (`UNRESOLVED_CONTENT_SOURCE`, `SECTION_SHAPE_MISMATCH`, `SECTION_FIELD_EMPTY`, `COMPOSITION_IGNORED`, `BLOCK_DETECTION_GAP`) still fire as before.
- [ ] Fixtures added through the existing dev-build verifier fixture pattern (`package.json`), not a new harness.

## Acceptance Criteria

- N composition sections bind one `content_source`, source has N matching H3 content units → each section receives only its matched unit(s) by eyebrow→heading exact match; no duplication in output JSON; `N1_SOURCE_SLICED` INFO emitted.
- Any consumer fails to match → Mode A HALTs the page with `N1_SOURCE_UNRESOLVED`, naming **all** unmatched consumers and the available source headings.
- Two consumers match the same H3 → ambiguity HALT.
- Surplus source units → orphan WARN; deficit → HALT.
- N=1 (1:1) extraction is byte-for-byte unchanged.
- `_vocabulary-manifest.json` reports per-page consumer count per section ID (emitted by the design skill), used as a cross-check.
- `verify-composition-coverage.js` derives N:1 from the live composition and (Option B) flags identical normalized body across N:1 sibling entries (strict → violation, non-strict → warning).
- N:1 output is keyed by deterministic per-consumer derived keys; page assembly and the verifier agree on the same derived keys; no orphan keys, `entry.sectionId === key` holds.
- No silent content duplication in any output JSON or rendered page.

## Done Means

Mode A turns an N:1 binding into N correctly-sliced entries, or a loud, named HALT — never a silent wall of duplicated text — and the Option B keying model gives extraction, page assembly, and the verifier the same concrete per-consumer objects, so an executable gate can catch a regression.

## Grounding Anchors

- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`
- `.claude/skills/dev-build-astro/kit/contracts.md`
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`
- `.claude/skills/design-create-compositions/kit/contracts.md`
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md`
- `.claude/skills/_shared/constants/section-markers.json`
- `package.json`
- `issues/open/P-draft-extraction-n1-source-slicing.md`

## Doc/Code Tensions

1. **`content_source` cardinality is unspecified.** `design-create-compositions/kit/contracts.md` line 69 defines `content_source` as "Exactly one content authority" per section but is silent on how many sections may share one source. Live Mode A treats each resolution independently. The N:1 pattern is real and intended (the homepage proves it); the contract and the extraction spec should both name it.
2. **Cardinality-artifact ownership mismatch.** Seed places the cardinality field "within `dev-build-astro`," but `_vocabulary-manifest.json` is emitted by `design-create-compositions` finalize Gate 7. Confirmed against live emission schema (`canonicalDataKey`, `pages[]`, `source`) — no cardinality field exists. The safety-net change belongs in the design skill.
3. **Override-merge timing vs. matching.** Step 3b applies `props.eyebrow`/`props.heading` after content parsing as overwrites, so the only per-consumer distinguishing signal is computed but never used to select sub-blocks. Slicing must consume these values during entry derivation, not after.
4. **CUSTOM keying cannot represent N slices for one source (synthesis-confirmed).** `contracts.md` keys CUSTOM entries by the `content_source` value (`entry.sectionId === key`, one key per source), and `verify-composition-coverage.js` collapses N consumers to one `referencedKeys` entry (lines 1059–1066), checks presence on that one key (line 924), and orphan-flags any unrecognized `sections.*` sub-key (lines 1080–1088). The data model cannot hold N distinct consumer payloads for one source without the Option B keying change; Option A leaves the executable verifier with one entry and nothing to compare. Resolved: operator locked **Option B**, so the contract is updated to allow per-consumer derived keys (`source--<heading-slug>`) for N:1 CUSTOM consumers, with extraction, page assembly, and the verifier all deriving the same keys.

## Addendum Log

- Imported from seed `P-draft-extraction-n1-source-slicing.md`; live grounding pass confirmed the three core seed claims and surfaced the cardinality-artifact ownership tension. Planning grill pass requested by operator.
- Planning grill round 1: six forks resolved (matching rule, distribution-vs-broadcast, HALT atomicity, count-gap, safety-net scope, HALT code/observability) and written into Scope, Deliverables, Decision Framing, Detailed Checklist, and Acceptance Criteria; dedup severity resolved by the verify-gate's strict/non-strict convention.
- Planning synthesis: merged both independent positions, both rebuttals, and the operator-requested rebuttal-of-rebuttals. Resolved six synthesis items (verifier as executable floor deriving N:1 from live composition; manifest as cross-check not proof; HALT enumerates all unmatched consumers; per-consumer derivation replaces Step 3b overwrite; no buried punctuation stripping; same-heading collision HALTs as ambiguity; fixtures reuse existing pattern). Re-read `verify-composition-coverage.js` key model on the synthesis turn to confirm Option A is structurally un-checkable and a naive Option B orphan-HALTs. One fork (Fork K — N:1 keying model) escalated to the operator: Option B recommended (executable floor) but expands locked scope to page assembly + a derived-key contract; Option A keeps minimal locked scope with a prose-only guarantee. `## Decision` left non-final pending that choice.
- Operator chose **Option B** for Fork K. `## Decision` finalized; Workstream 4 (keying contract change) locked into scope alongside the original three; conditional/Option-A scaffolding removed from the brief. Planning synthesis complete and awaiting operator approval to advance to implementation planning.
