# Implementation Brief — extraction-source-slicing

Inherited from `planning/plan.md` (Fork K = Option B, operator-approved). This is the execution contract. Operator-approved and execution-ready (`I-ready`).

## Inherited Intent Snapshot

- **Requested change**: Make Mode A content extraction slice an N:1 `content_source` binding across its N consumers instead of duplicating the full source entry into each.
- **Execution outcome sought**: Each consumer renders only its matched slice, or the build HALTs with a named diagnostic; the N:1 pattern becomes visible to an executable gate.
- **Why this implementation matters now**: A live homepage shipped four identical content blocks with no warning; the gap is invisible to every current gate.
- **Constraints and exclusions**: Framework extraction path only — no writer-marker, `composition-v1` schema, template wireframe, or consumer-app changes.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger**: Operator approved the synthesized execution brief; issue is `I-ready`. Execute via implement-issue.

## Implementation Scope

Option B keying contract across four framework surfaces in two skills. The decisive execution shape — established by both consultants and confirmed against the live verifier — is that **three of the four surfaces are one atomic landing, not an ordered sequence**:

1. **Extraction** emits the per-consumer derived keys (`content-extraction.md` Step 3 / Step 3b, `dev-build-astro`).
2. **Page assembly** looks them up (`page-assembly.md` CUSTOM branch, `data.sections[key]`).
3. **Verifier** re-derives them to validate (`verify-composition-coverage.js` — `resolveCanonicalKey` and its consumers).

These three encode the *same* derived-key algorithm; one in JavaScript, two in agent-followed markdown prose. They must land together: no ordering leaves the build green in between (see Risks). The fourth surface — the design skill's Gate 7 cardinality field (`composition-validator.md`) — is a separate, non-atomic visibility/cross-check step, but it carries a hard coupling constraint (it must **not** emit an overriding `canonicalDataKey` for N>1 sources).

A fifth, prior step is a pure documentation edit: pin the derived-key algorithm as a single written contract in `dev-build-astro/kit/contracts.md` §C **before** any of the three code/prose surfaces is touched, so the JS and the two prose surfaces all cite one spec rather than re-deriving the algorithm independently.

## Non-Goals

Carried from planning: no writer-marker format change, no `composition-v1` schema change, no template wireframe change, no consumer-app change. No fuzzy/substring matching; no matching against list/blockquote/table units (H3 content-unit headings only). No trailing-punctuation stripping in the match normalization. No positional tiebreak for ambiguous matches. The N=1 (1:1) extraction path is not re-implemented — it must stay byte-for-byte unchanged.

## Deliverables

1. **Derived-key spec** pinned in `.claude/skills/dev-build-astro/kit/contracts.md` §C: the `<source>--<slug>` algorithm, the N=1 carve-out, the match-normalization vs slug-character policy split, the eyebrow→heading fallback order, and the collision→ambiguity-HALT rule — the single source both prose and JS cite.
2. **Mode A sub-block distribution** in `content-extraction.md` Step 3 / Step 3b, with `N1_SOURCE_UNRESOLVED` HALT and `N1_SOURCE_SLICED` INFO.
3. **CUSTOM page-assembly key lookup** in `page-assembly.md` so each N:1 consumer resolves its own derived key.
4. **Verifier key-derivation + duplicate-body guard** in `verify-composition-coverage.js`, with every CUSTOM-source consumer of `resolveCanonicalKey` taught the N derived keys.
5. **Gate 7 cardinality metadata** in `composition-validator.md` (design skill), emitting a per-page consumer-count field and **no** overriding `canonicalDataKey` for N>1 sources.
6. **`composition-data-v1` / `contracts.md` doc update** so the derived-key model is the documented N:1 CUSTOM contract.
7. **Focused verifier fixtures** wired through the existing dev-build fixture pattern and **explicitly appended to the `framework:verify` chain** (`package.json` line 48).

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Specifically: extend `resolveCanonicalKey` with an N:1-aware sibling that takes the section's props rather than overloading the single-source resolver; reuse the verifier's existing live-composition iteration for both key derivation and the dedup grouping (do not walk the data file twice); reuse the existing fixture-runner pattern rather than introducing a new harness.

## Risks

- **SEV-1 — three-surface atomic landing.** Extraction, page assembly, and verifier encode the same derived-key algorithm. If extraction emits `hub-content--<slug>` but page assembly still spreads `data.sections["hub-content"]`, every N:1 consumer renders empty. If both change but the verifier still resolves the bare source key, the presence check fails and every derived key orphan-HALTs. **No ordering of these three leaves the build green between landings — they are one change.** (This is why the contract-first Step 0 prevents *slug drift* but does not make an intermediate *commit* buildable.) Mitigation: land Steps 2–4 together with fixtures green.
- **SEV-1 — prose/JS slug drift.** Two markdown subroutines + one JS function must produce identical keys. Drift = verifier orphan-HALTs valid output. Mitigation: the §C spec is the single cited source; a fixture asserts one known heading → one known key on *both* the extraction-output side and the verifier-expected side.
- **SEV-1 — manifest override defeats derived keys.** `resolveCanonicalKey` consults the manifest first and returns `entry.canonicalDataKey` when present (`.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` lines 800–806, confirmed). A Gate 7 emission with `canonicalDataKey: "hub-content"` on an N>1 source would be returned manifest-first at **every** `resolveCanonicalKey` call site and silently force the bare key before any derivation runs. Mitigation: Gate 7 carries the cardinality count only; it must emit no overriding `canonicalDataKey` for N>1 sources (Step 5, not a runtime discovery).
- **SEV-2 — verifier touch-point under-scope.** `resolveCanonicalKey` is consumed at five CUSTOM-source sites: `customSectionExpectsStructuredEntry` (line 845, which itself resolves the source key at line 841), the presence check (line 916), the `referencedKeys` builder (line 1065), and the orphan/coverage pass (line 1113). Every one must agree on the same N keys, or one path expects the bare source key while another expects the derived set. Mitigation: thread the N:1-aware derivation through all five, not just the presence check.
- **SEV-2 — N=1 regression.** The grouping pass must be a literal no-op for single-consumer sources. Mitigation: prove it with the "N=1 byte-for-byte unchanged" fixture before trusting the N>1 path.
- **SEV-2 — verifier fallback-order match.** When a consumer matched via the `props.heading` fallback rather than `props.eyebrow`, the verifier must apply the *same* eyebrow-then-heading order or it derives the wrong key and orphan-HALTs. The fallback order is part of the pinned §C spec, not just the extraction prose.
- **SEV-2 — fixture exists but never runs.** Modeling the new runner on `test:canonical-data-sources` and assuming gate inclusion reproduces a live gap: `test:canonical-data-sources` is a script (`package.json` line 33) but is **not in `framework:verify`** (line 48, confirmed). Mitigation: explicitly append the new runner to line 48; do not rely on sibling-proximity inclusion.
- **SEV-3 — dedup false-positive.** A legitimately repeated short block (an identical callout under two distinct headings) could trip the normalized-body compare. Mitigation: severity follows the `recordMessage` strict/non-strict convention; include one legitimate-repeat fixture confirming it lands as warning, not violation, in non-strict mode.
- **SEV-3 — slug character policy incompleteness.** "Normalize heading, then replace spaces with hyphens" is not a complete policy for a stored `data.sections[...]` key when headings contain punctuation, and the verifier validates metadata-style IDs as kebab-case. Mitigation: §C defines the full deterministic character policy (punctuation handling + collision behavior) for *slugification*, kept distinct from the strict *match* normalization (lowercase → trim → collapse whitespace, no punctuation-insensitive matching).

## Ordered Execution Structure

**Step 0 — Pin the derived-key spec in `contracts.md` §C (documentation, lands first, alone).**
Add to `.claude/skills/dev-build-astro/kit/contracts.md` §C a single deterministic definition for N:1 CUSTOM keys:
- `key = "<content_source>--<slug>"` where `slug = slugify(matched-H3-heading)`.
- **Match normalization** (selection rule): lowercase → trim → collapse internal whitespace runs to one space. No trailing-punctuation stripping; no punctuation-insensitive matching.
- **Slugification** (key-character policy): a complete deterministic character policy producing a kebab-case key — internal spaces → single hyphen, and an explicit, documented rule for punctuation so the stored key is valid wherever the verifier validates metadata-style IDs. Keep this policy distinct from and downstream of the match normalization.
- **N=1 carve-out**: when a `content_source` has exactly one consumer, the key is the bare `content_source` value, unchanged from today (`contracts.md` line 69).
- **Fallback order**: match `props.eyebrow` first, then `props.heading` — part of the spec, honored identically by prose and JS.
- **Collision rule**: two headings slugifying to the same key fold into the `N1_SOURCE_UNRESOLVED` ambiguity HALT — never a silent overwrite (extends the existing duplicate-key HALT rule, `contracts.md` line 81).
- Update `composition-data-v1` text so `entry.sectionId === key` holds for the derived key (no parallel `sourceRawKey` / nullable identity field), and so `content_source` remains the grouping input — not the final data key — only on the N>1 CUSTOM path.

**Steps 1–3 — the atomic landing (extraction + page assembly + verifier land together).**

**Step 1 — Extraction, `content-extraction.md` Step 3 / Step 3b.**
- Add a grouping pass at the top of Mode A: group composition `sections[]` by resolved `content_source` before projecting entries (Step 3, lines 262–273).
- N=1 group: the existing per-section projection runs **byte-for-byte unchanged**, keyed by the bare `content_source` — a literal no-op, not a re-implementation that happens to match.
- N>1 group: match each consumer's `props.eyebrow` (then `props.heading` fallback) against the source section's H3 content-unit headings using the §C match normalization; project only the matched H3 sub-block(s) into that consumer's entry; key by the derived `<source>--<slug>` and set `entry.sectionId` to that same derived key so the `entry.sectionId === key` invariant holds automatically (lines 987–994).
- On the N>1 path, the slice selector consumes `props.eyebrow`/`props.heading` **once during derivation**, replacing — not preceding — the Step 3b override for that path, so an entry's body and heading cannot come from two different consumers (Step 3b, lines 275–281). The N=1 Step 3b path is unchanged.
- HALT/INFO exactly as locked: atomic `N1_SOURCE_UNRESOLVED` enumerating **all** unmatched consumers + the **full** heading set in one emission; ambiguity (same-heading / derived-key collision) folded into that family; surplus units → orphan WARN, deficit → HALT with explicit "N consumers, M<N units" framing; success → `N1_SOURCE_SLICED` INFO.

**Step 2 — Page assembly, `page-assembly.md` CUSTOM branch.**
Change the CUSTOM consumption rule so each N:1 consumer resolves its own derived key instead of the shared source key (line 131, `data.sections[key]`). The render still walks `sections[].order`; only the key each section reads changes. The N=1 lookup is unchanged.

**Step 3 — Verifier key-derivation + dedup, `verify-composition-coverage.js` (one pass).**
- Add `<source>--<slug>` derivation and the match normalization as helpers so expected-key derivation is not split across ad hoc string operations.
- Teach the expected-key computation to produce the N derived keys for an N>1 `content_source` by reading each sharing section's `props.eyebrow`/`props.heading` and applying the *same* §C normalization + slug — expecting **exactly** the N derived keys, not a prefix wildcard.
- Thread this through **every** CUSTOM-source consumer of `resolveCanonicalKey`: `customSectionExpectsStructuredEntry` (line 845, source resolved at 841), the presence check (line 916), the `referencedKeys` builder (line 1065), and the orphan/coverage pass (line 1113). Add an N:1-aware sibling that takes the section props; keep `resolveCanonicalKey` itself the single-source resolver rather than overloading it.
- Dedup: after grouping, compare normalized `body`/`blocks[]` across the render-eligible sibling entries of each N:1 source and `recordMessage` (strict → violation, non-strict → warning). Reuse the grouping the key-derivation just built; do not walk the data file twice.
- Treat a manifest-vs-live-composition cardinality mismatch as its own diagnostic; the live composition is the proof source.

**Step 4 — Gate 7 manifest reconciliation, `composition-validator.md` (separate, non-atomic).**
Add the per-page consumer-count field (Gate 7, lines 144–174), preserving Gate 7 as the single vocabulary emitter. **Hard coupling constraint:** Gate 7 must emit **no** single overriding `canonicalDataKey` for an N>1 source (the manifest-first lookup at lines 800–806 would otherwise force the bare key at all five call sites). The manifest carries the cardinality count; the verifier derives the N keys from the composition props. Document the field as a visibility aid + cross-check, not the proof source (manifest failure is WARN).

**Step 5 — Fixtures + gate wiring, `package.json`.**
Add a focused fixture runner near `verify-section-required-fields-fixtures.js` / `verify-image-prop-wiring-fixtures.js` (existing pattern). **Explicitly append the new runner to the `framework:verify` chain** (line 48) — do not assume sibling-proximity inclusion, because `test:canonical-data-sources` is itself absent from that chain.

## Review Addendum

### Review - Codex

- Last review date: 2026-06-25
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex current session
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Claude's two SEV-3 repair items are verified. The strict duplicate-body fixture fails in strict mode, the ordered-list run remains intact, and the focused plus full verification commands pass.

#### Fix Checklist
- [x] No required fixes from this Codex review pass.
- [x] Verified Claude's ordered-list indentation repair in `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`.
- [x] Verified Claude's strict duplicate-body fixture repair through `test:n1-content-source`.
- [x] Verified `test:section-required-fields`, `test:image-prop-wiring`, `test:canonical-data-sources`, and `framework:verify` in the implementation worktree.

### Review - Claude

- Last review date: 2026-06-25
- Checked by agent: Claude
- Checker LLM: Claude Opus 4.8 (claude-opus-4-8)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Re-check confirms both prior SEV-3 items are repaired. Indentation drift in `content-extraction.md` is reverted (items `4.`/`8.` back to the 3-space baseline, new item `9.` at 3 spaces), and `fail-n1-duplicate-body-strict` now covers the strict→violation half (`test:n1-content-source` green, including that fixture). Contract remains met across all six surfaces. No open items.

#### Fix Checklist
- [x] **SEV-3 — ordered-list indentation drift** in `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`: realigned items `4.` and `8.` to the 3-space indent used by sibling ordered-list items.
- [x] **SEV-3 — strict-mode duplicate-body fixture missing** for the locked Regression Checklist item ("Duplicate normalized `body`/`blocks[]` across N:1 siblings → violation (strict) / warning (non-strict)"). Added `fail-n1-duplicate-body-strict` with strict verifier mode, `expectStatus: fail`, and `expectIncludes` for `N1_SOURCE_DUPLICATE_BODY`.

Residual risk (not a code fix): the still-unchecked Regression Checklist items for extraction-side behavior (per-unit slicing, all-unmatched enumeration with full heading set, surplus/deficit framing) are agent-followed markdown-prose contracts in `content-extraction.md` that the verifier fixtures cannot execute end-to-end; they are verified by prose review here, not by a runner.

## Regression Checklist

- [x] **N=1 byte-for-byte unchanged** — single-consumer sources project exactly as today; the grouping pass is a literal no-op for them.
- [ ] N matching content units → each consumer receives only its unit; no duplication in output JSON; `N1_SOURCE_SLICED` INFO emitted.
- [ ] Non-matchable consumer → `N1_SOURCE_UNRESOLVED` HALT lists **all** unmatched consumers + the full available-heading set in one emission.
- [x] Same-heading collision / derived-key collision → ambiguity HALT (folded into `N1_SOURCE_UNRESOLVED`); no positional tiebreak.
- [ ] Surplus units → orphan WARN; deficit → HALT with "N consumers, M units" framing.
- [x] `props.eyebrow` misses and `props.heading` carries the match → fallback proven on both extraction and verifier sides.
- [x] One known heading → one known key asserted on **both** the extraction-output and verifier-expected sides (slug-drift guard).
- [x] Duplicate normalized `body`/`blocks[]` across N:1 siblings → violation (strict) / warning (non-strict); derived keys are recognized siblings, not orphans.
- [x] One legitimate-repeat block under two distinct headings → warning, not violation, in non-strict mode (dedup false-positive guard).
- [x] Gate 7 emits per-page consumer count and **no** `canonicalDataKey` for N>1 sources; verifier still derives keys correctly.
- [ ] **Existing HALTs still fire**: `UNRESOLVED_CONTENT_SOURCE`, `SECTION_SHAPE_MISMATCH`, `SECTION_FIELD_EMPTY`, `COMPOSITION_IGNORED`, `BLOCK_DETECTION_GAP`.
- [x] New fixture runner present in the `framework:verify` chain (`package.json` line 48); `bun run framework:verify` invokes it.
- [x] Affected existing verifier fixtures still pass: `test:section-required-fields`, `test:image-prop-wiring`, `test:canonical-data-sources`.

## Rollout Notes

The three key surfaces (Steps 1–3) land as one change set with fixtures green; there is no safe partial landing. Step 0 (contract) may land first as a pure doc edit. Step 4 (Gate 7) and Step 5 (fixtures + wiring) may follow, but the fixtures must be green and wired into `framework:verify` before the issue is considered complete. No data migration: existing 1:1 outputs are unaffected; the derived-key model applies only to N>1 CUSTOM sources, which do not correctly exist on disk today.

## Done Means

Mode A turns an N:1 binding into N correctly-sliced entries under deterministic per-consumer derived keys, or a loud named HALT — never a silent wall of duplicated text. Extraction, page assembly, and the verifier agree on the same derived keys (no orphans, `entry.sectionId === key` holds), Gate 7 reports cardinality without overriding the keys, and a fixture wired into `framework:verify` fails if a future change reintroduces the duplication.

## Grounding Anchors

- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`
- `.claude/skills/dev-build-astro/kit/contracts.md`
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md`
- `package.json`

## Doc/Code Tensions

1. **Manifest-first key override (confirmed this synthesis turn).** `resolveCanonicalKey` returns `vocabularyManifest.sections[sectionId].canonicalDataKey` before falling back to the section ID (`.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` lines 800–806). Any N>1 Gate 7 manifest row carrying a single `canonicalDataKey` would defeat per-consumer derivation at every call site. Resolved in the plan: Gate 7 emits cardinality only, no overriding `canonicalDataKey` for N>1.
2. **`framework:verify` does not run `test:canonical-data-sources` (confirmed this synthesis turn).** `test:canonical-data-sources` exists as a script (`package.json` line 33) but is absent from the `framework:verify` chain (line 48); `test:image-prop-wiring` runs only transitively via `hooks:verify` (line 66). Resolved in the plan: the new fixture runner must be explicitly appended to line 48.
3. **Inherited from planning (Doc/Code Tension #4): CUSTOM keying cannot represent N slices for one source.** `contracts.md` keys CUSTOM entries by the `content_source` value (`entry.sectionId === key`, one key per source); the verifier collapses N consumers to one `referencedKeys` entry. Resolved by Option B: per-consumer derived keys (`source--<slug>`) for N>1 CUSTOM consumers, with extraction, page assembly, and verifier deriving the same keys.

## Addendum Log

- Implementation scaffold seeded during import; awaiting approved planning decision.
- Operator approved the synthesized execution brief; transitioned `I-synth` → `I-ready`. Execution is next.
- 2026-06-25 — Review - Claude (Claude Opus 4.8): contract review of the executed worktree. Confirmed all four CUSTOM `resolveCanonicalKey` consumers + dedup thread `expectedCustomSectionKey`, the manifest-override trap is guarded (`N1_SOURCE_MANIFEST_KEY_OVERRIDE`), the template branch correctly stays on the bare resolver, and `test:n1-content-source` is wired into `framework:verify`; ran the N:1 runner + canonical/section-required/image-prop sibling runners (all green). Two SEV-3 fixes opened (prose list-indentation drift; missing strict-mode duplicate-body fixture). Transitioned `C-ready` → `C-fix`.
- Implementation synthesis: merged both independent positions and both rebuttal addendums. The positions converged — no operator fork. Adopted Claude's **atomic-landing** framing (Steps 1–3 are one change, not an ordered sequence) over Codex's ordered-steps reading, while keeping Codex's contract-first Step 0 as a pure documentation edit that lands first. Adopted Codex's correction that slugification needs a complete deterministic character policy distinct from the strict match normalization. Adopted the wider verifier enumeration (five `resolveCanonicalKey` consumers + `customSectionExpectsStructuredEntry`). Confirmed two load-bearing grounding facts on this turn against the live surface: `resolveCanonicalKey` manifest-first lookup (lines 800–806) and the absence of `test:canonical-data-sources` from the `framework:verify` chain (`package.json` line 48). Kept exact verifier re-derivation; prefix-grouping remains a documented fallback only if exact re-derivation proves infeasible. `implementation/plan.md` rewritten from scaffold into this execution contract.
- 2026-06-25 repair by Codex (Checker LLM: GPT-5 Codex current session): fixed Claude's two SEV-3 addendum items by realigning `content-extraction.md` ordered-list indentation and adding strict duplicate-body fixture coverage. Verification rerun: `test:n1-content-source`, `test:section-required-fields`, `test:image-prop-wiring`, `test:canonical-data-sources`, and `framework:verify`.
- 2026-06-25 — Review - Codex (GPT-5 Codex current session): QA reviewer pass verified Claude's two SEV-3 repair items, reran the focused and full regression commands, found no blockers, and marked the issue merge-ready pending operator approval.
- 2026-06-25 — Review - Claude (Claude Opus 4.8): re-check of Codex's repair pass. Independently confirmed both SEV-3 fixes — `content-extraction.md` ordered-list indentation reverted to the 3-space baseline (items `4.`/`8.` no longer diff; new item `9.` at 3 spaces) and `fail-n1-duplicate-body-strict` exercises the strict→violation path; ran `test:n1-content-source` (green, includes the new strict fixture). Refreshed the Claude subsection to C-ready / merge-ready. Both present reviewer subsections are now clean; composed target is merge-ready. Phase already C-ready, so held without a transition (self-loop). Awaiting operator approval to finalize.
