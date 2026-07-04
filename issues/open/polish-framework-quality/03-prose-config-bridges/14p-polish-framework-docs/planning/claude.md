# Position

Independent planning position for `polish-framework-docs`, written from `planning/plan.md` plus a live scan of `.claude/docs/`. The peer consultant file was not read.

Measured inventory: 28 docs (~5.6k lines) plus the 487-line `reference-index.md` and the exempt `quality-standards.md`. The size outliers: `analytics-tracking.md` 984, `browser-pack-authoring.md` 597, `framework-overview.md` 535 (teaching — keep), `input-manifests.md` 286, `troubleshooting.md` 255. My Diátaxis pre-classification finds **seven mixed-shape docs** needing the Part II §9 treatment as their primary work item: `analytics-tracking.md` (reference tables interleaved with tutorial walkthroughs), `batched-delivery.md` 170, `browser-packs.md` 138, `extensions.md` 98, `input-manifests.md`, `semantic-routing.md` 53 (carries a "What was retired" history section — storage-as-changelog anti-pattern), and `troubleshooting.md` (FAQ mixing explanation into how-to) (`.claude/docs/`).

The machine-coupling map — this leaf's frozen surfaces, confirmed live:

- `audit-reference-index-drift.ts`'s `parseReferenceIndexRows` (lines 60–71) requires rows to start `| \``, the path in the first backticked cell, three-column format. **Purpose and Related cells are never parsed** — row prose is genuinely free; row *structure* and the path cell are frozen (`issues/.scripts/audit-reference-index-drift.ts:60`).
- `issues/config.yaml` binds `grounding.index` to the reference-index and `indexed_scopes` to 7 prefixes; `grounding.docs` hardcodes the `llm-context.md` and `framework-overview.md` paths — renaming any of these files breaks the issue-lifecycle grounding of every future issue (`issues/config.yaml`).
- One cross-leaf tripwire inherited from leaf 08 (flagged in both directions for synthesis): `design-create-compositions`' coherence verifier reads `.claude/docs/canonical-data-sources.md` and asserts its **row format** (`.claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js:122`) — that doc's table rows are machine-parsed from outside the docs tree; reformatting them breaks a design gate. The frozen map must mark that file's table structure as code-coupled.
- `llm-context.md`'s vocabulary definitions are frozen anchors per the brief; its Issue Lifecycle Vocabulary section (`:111–118`) is content that exists nowhere else.

On the brief's first Decision-Framing question — index-row target density — my proposal from the best existing rows: one to three sentences, first sentence naming what the artifact *is* and who reads it, optional second/third for the load-bearing distinction. The current spread runs from 3 words (`:299`, the patterns.md row) to 500+ words (`:126`, test-audit-backlink-portfolio — two rendered pages in a table cell). The long rows get trimmed to the style with facts preserved into the target doc itself if they carry unique content (trim-with-relocation, not deletion — Decision 4 evidence per row); the 3-word rows get one honest sentence. No dead paths were found in the scanned sections, and the Agents section is a 2-row skeleton — filling it is new content, out of scope; note it.

On the second question — provably dead docs — I found no zero-reference candidates; the closest is content-level: `semantic-routing.md`'s retirement-history section, which fails the storage-as-current-state rule and can be trimmed under Decision 4 with the deletion-test evidence. No doc deletions proposed.

Stale facts (fact-preserving corrections, each shipping with its evidence):

- `analytics-tracking.md` says 23 goal types at `:250` but enumerates 22 at `:405` and `:969` — count against the live goal registry and fix the number that's wrong.
- `framework-overview.md:263` references "SvelteKit apps" — no such skill or surface exists in the repo; correct to the actual build target (Astro).
- `creating-components.md` has a three-way divergence: filename vs H1 "Creating New Skills" vs its index-row label. Renaming the file breaks inbound links (and possibly config-bound paths — verify); aligning H1 and index label to the filename is the safe subset; a rename is an escalation.
- `naming-convention.md:28` omits the `intel` prefix that `llm-context.md:75` documents (`principles-intel`) — one list is wrong; verify against the live skill tree and fix the stale one.
- Unversioned token figures in `batched-delivery.md` (`:6`, `:41–49` — ~32K/~80K) overlap the leaf-13 batching-contradiction cluster (`batching.md`'s 70K/30K) — these are cross-leaf behavioral numbers; this leaf must not "fix" its copies independently. Record and defer to the same escalation leaf 13 files.

Expiring words and duplication: "current Claude Code"/"currently" appear at `troubleshooting.md:180`, `reference-index.md:161`, `batched-delivery.md:6` — Part II §6 pass. The canonical spawn-lane paragraph appears ×4 in docs (`framework-overview.md:241`, `:431`, `batched-delivery.md:7`, `llm-context.md:163`) — cross-leaf reduction is leaf 18's per the brief's Non-Goals; this leaf's move mirrors my leaf-13 position exactly: align any divergent copies to the canonical sentence byte-for-byte, reduce nothing, hand leaf 18 a uniform target.

`llm-context.md` specifics (always-injected, §4 at full strength): 168 lines against a <200 target — within budget, so the polish is quality-not-quantity; the largest redundancy is the Skill Inventory (`:37–84`, 48 lines) which restates what `reference-index.md` and the registry already hold — but as *injected* context it may be deliberately duplicated for zero-lookup access; treat as load-bearing repetition unless the operator says otherwise (escalate the trim as an option, don't take it). Its vocabulary terms are the canonical definitions other leaves' terminology passes align to — coordinate: this file's terms change **never**; everyone else converges on them.

`framework-overview.md`: ASCII diagrams operator-locked to stay; its "Branch N —" heading convention diverges from the noun-phrase heading rule — within-register fix (rename headings, keep diagrams and voice). `troubleshooting.md` gets the §9 split treatment within one file: how-to entries in condition→action form, explanations moved to a distinct section rather than interleaved.

# Recommended Direction

1. Workstream A classifies all 28 docs (table: doc → shape → primary treatment) and builds the frozen map with three entries most plans won't have: the drift-auditor row grammar, the config-bound file paths (rename-frozen), and the externally-parsed `canonical-data-sources.md` table structure. Baseline `docs:audit-drift --self-test`, `framework:verify`, and the prose-matching hook tests.
2. Workstream B works docs in shape batches (reference docs first — austere register is mechanical; then how-to; teaching last since voice-preservation needs the most judgment). The seven mixed-shape docs get explicit before/after shape statements in their parity notes. Stale-fact corrections ship with per-fix evidence; the batched-delivery token numbers are explicitly excluded and routed to the leaf-13 escalation.
3. Workstream C normalizes index rows to the one-to-three-sentence style, trims the 500-word rows with relocation evidence, verifies every path cell resolves (script-assisted), and leaves the table schema untouched.
4. `llm-context.md` last, minimal: §4 polish, vocabulary untouched, Skill Inventory trim filed as an operator option rather than taken.
5. Deferred findings: spawn-lane ×4 alignment done/reduction deferred; Agents-section skeleton; creating-components rename option; semantic-routing history trim (with deletion-test evidence if taken here).

# Risks

- The drift auditor's row grammar means an innocent table reformat (e.g., a formatter normalizing cell padding or unbacktracking a path) silently breaks the audit lane. The index pass must be manual-diff-reviewed, not formatter-driven.
- `canonical-data-sources.md` is the leaf's hidden landmine: it reads as an ordinary reference doc but a design-skill gate parses its rows. Without the frozen-map entry, a well-executed Part II table cleanup would redden leaf 08's verifier. Mark file-level: structure frozen, prose-around-tables polishable.
- Fact corrections carry asymmetric risk: fixing the *wrong* side of a divergence (e.g., aligning the goal-type count to the prose instead of the registry) converts a doc bug into a doc-and-code mismatch. Every correction cites the live surface it was verified against.
- Teaching-voice preservation is operator-locked but unenforceable by gates; the parity notes for teaching docs should quote a before/after sample so the operator can verify voice survived at review.
- `llm-context.md` edits ripple into every future agent context; even word-level changes to term definitions would desynchronize other leaves' terminology passes mid-series. The vocabulary freeze must be absolute during this series.

# Simpler Alternative

Index-plus-staleness only: normalize the reference-index rows and ship the five stale-fact corrections, skipping the 28-doc shape pass. Fast and high-visibility, but it leaves the seven mixed-shape docs — the brief's stated symptom — untreated, and fails Decision 20. Rejected; shape-batch ordering keeps the full pass tractable.

# Checklist

- [ ] Workstream A: 28-doc Diátaxis classification table; frozen map (drift-auditor row grammar, config-bound paths, canonical-data-sources table structure, llm-context vocabulary, contract sentences matched by hooks); baselines green.
- [ ] Workstream B: shape-batched Part II passes with per-doc parity notes (mixed-shape docs get before/after shape statements; teaching docs get voice samples); stale-fact corrections with per-fix live-surface evidence; token-number cluster routed to leaf-13 escalation, not fixed; spawn-lane copies aligned, not reduced; expiring-words pass.
- [ ] Workstream C: index rows to one-to-three-sentence style; long-row trims with relocation evidence; all path cells verified; Related links verified; table schema byte-stable for the parser.
- [ ] Workstream D: `docs:audit-drift --self-test` + `framework:verify` + prose-matching tests green; frozen-token diff empty; parity notes complete; deferred findings recorded (Agents skeleton, rename option, Skill Inventory trim option, spawn-lane reduction → leaf 18).

## Rebuttal Addendum

Written against Codex's independent position only; Codex's rebuttal addendum was not read.

**Where Codex is right and I stand corrected.** Codex's file arithmetic is correct: the live tree holds 29 files, which is the brief's 28 polish targets (reference-index included) plus the exempt `quality-standards.md` (`.claude/docs/`). My position's framing — "28 docs plus the 487-line reference-index plus the exempt standard" — double-counted the index; the brief's 28 already contains it. The classification ledger should carry exactly 28 rows. I also adopt two of Codex's formulations as sharper than mine: "preservation pass first, prose-quality pass second" is the right ordering principle for every workstream, and the asymmetric burden of proof on `llm-context.md` growth (additions need stronger justification than edits) is a crisper rule than my "quality-not-quantity" phrasing (`.claude/docs/llm-context.md`).

**The material gap: Codex's frozen-token ledger is category-complete but instance-blind.** Codex lists ledger categories (paths, commands, schema keys, halt codes, table headers, test-matched examples) but names only one machine coupling — the drift auditor's row parsing (`issues/.scripts/audit-reference-index-drift.ts`). Two live couplings that a category checklist won't surface by itself:

1. `canonical-data-sources.md` is parsed from *outside* the docs tree — `design-create-compositions`' coherence verifier asserts its table row format (`.claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js:122`). Under Codex's plan this file classifies as an ordinary reference doc and its tables become fair polish targets; a well-executed Part II table cleanup would redden a leaf-08 design gate. The ledger must carry this as a named file-level entry, not rely on the category "table headers."
2. `issues/config.yaml` hardcodes `grounding.index` and both `grounding.docs` paths — `reference-index.md`, `llm-context.md`, `framework-overview.md` are rename-frozen, or every future issue's grounding breaks (`issues/config.yaml`).

Synthesis should require the ledger to enumerate named instances (these two plus the llm-context vocabulary section), not just categories.

**Second gap: no staleness inventory.** Codex's position is preservation-heavy but staleness-light — it proposes no concrete corrections, yet the brief's Workstream B explicitly requires stale references fixed as evidence-backed corrections. My position carries five: the goal-type count divergence in `analytics-tracking.md`, the nonexistent "SvelteKit apps" target in `framework-overview.md:263`, the `creating-components.md` filename/H1/index-label three-way divergence, the missing `intel` prefix in `naming-convention.md:28` vs `llm-context.md:75`, and the batched-delivery token figures. A pure preservation pass that ships zero corrections under-delivers the brief's Expected Behavior ("the index is style-consistent and truthful").

**Third gap: the leaf-13 token-number tripwire.** Codex correctly defers the spawn-lane dedup to leaf 18 but doesn't flag that `batched-delivery.md`'s ~32K/~80K figures overlap leaf 13's batching-contradiction cluster. Without that exclusion named, Codex's own "fix stale phrasing" lane could correct those numbers unilaterally and desynchronize the cross-leaf escalation. The exclusion must be explicit in the plan.

**Fourth: the decision question is left unanswered.** The brief's first Decision-Framing item asks consultants to propose the index-row target density from the best existing rows. Codex answers with a direction ("concise factual Purpose cells") but no operational rule, and no treatment for the pathological extremes — the 500-word rows need trim-with-relocation evidence and the 3-word rows need one honest sentence, or "normalize density" is unenforceable at review. My one-to-three-sentence rule stands as the concrete proposal for synthesis to adopt or amend.

**Where we genuinely agree** (synthesis can treat as settled): scope boundary, quality-standards exemption, table-schema freeze, byte-preservation of contract sentences, evidence-gated deletions only, teaching-voice register split, per-file parity notes, cross-leaf dedup deferred to leaf 18, and both verification gates.

## Addendum Log

- Scaffold created at series materialization; no consultant pass has run yet.
- Claude independent planning position written from plan.md plus live scan of .claude/docs (2026-07-01); rebuttal pending Codex's independent position.
- Claude rebuttal addendum written against Codex's independent position; conceded the 29-file count, pressed the instance-blind frozen ledger, missing staleness inventory, leaf-13 token-number exclusion, and unanswered index-row density question (2026-07-04).
