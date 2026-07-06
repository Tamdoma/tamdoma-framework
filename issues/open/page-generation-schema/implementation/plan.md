# Implementation Brief

Seed: `issues/open/page-generation-schema.md`
Issue root: `issues/open/page-generation-schema/`
Status: Synthesized — awaiting operator approval to advance to execution.

## Inherited Intent Snapshot

- **Requested change:** Framework-level hardening against two generation defect classes: disclaimer text inside narrative paragraph/card arrays, and eyebrow/category prefixes duplicated into hero H1 values.
- **Execution outcome sought:** Contract text, generation checklist entries, and a blocking `dev-build-astro` gate with fixtures land in this repo per the synthesized planning decision.
- **Why this implementation matters now:** The defect class is live-proven across two independent client generation batches; per-template workarounds do not propagate.
- **Constraints and exclusions:** Framework repo only; no client-repo edits; no `startsWith('(')`-style prefix sniffing as primary predicate; no single-token lexicon entries anywhere in the gate.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger:** Operator approval of this implementation synthesis (`I-synth` gate).

## Implementation Scope

Four workstreams, executed in order, each leaving the repo verifiable:

- **A — Shared vocabulary:** `.claude/skills/_shared/schemas/section-shape-contract.ts` + markdown mirror `.md`.
- **B — Writer contracts:** `.claude/skills/write-content/kit/contracts.md`, `quickref.md`, `templates.md`.
- **C — Gate:** `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js`, `verify-composition-coverage.js`, new fixture runner + corpus, `package.json`.
- **D — Docs/hygiene:** `.claude/docs/reference-index.md`, `.claude/skills/dev-build-astro/verification-gates.json`, `.claude/docs/validation.md`.

## Non-Goals

- No client-repo remediation. *(settled — operator-locked)*
- No `disclaimer` on any role beyond `client-gallery` and `child-listing`. The paragraph-role eligibility verdict is settled at implementation consult: **do not add `disclaimer` to `body-prose` or `section-intro`** — both declare `component_props: ['heading', 'body', 'blocks']`, a whole-section prose lane with no per-entry card/item projection; adding the field would declare a component prop no prose layout consumes, creating dead vocabulary (the "unconsumed prop" failure the `fields`+`component_props` pairing rule prevents). Both consultants reached this verdict independently. *(settled — satisfies the blocking planning requirement in planning Decision 1)*
- No full role-contract loader reshape: `component_props` exposure in the AST loader has no consumer in this issue and is not built. *(settled — synthesis fork 1)*
- No generic deep-walk of entry values: only registered narrative paths are inspected. *(settled)*
- No wiring into the TS-heuristic verifier lane; the limitation is documented instead. *(settled — resolves planning R2)*
- No new gate registration; the existing blocking composition-coverage registration is reused. *(settled)*

## Deliverables

- `disclaimer` in `fields` + `component_props` for `client-gallery` and `child-listing`, both contract mirrors, purity rule stated once beside the vocabulary, eligibility verdict recorded.
- Disclaimer-placement and H1-hygiene rules in `write-content/kit/contracts.md` (beside `:225` / `:233` families); self-audit pointers in `quickref.md` and `templates.md`.
- In `section-contract.js`: exported `DISCLAIMER_PHRASES`, `NARRATIVE_FIELD_PATHS_BY_ROLE`, and `validateSectionContentPurity` (sibling signature), plus a minimal `fields`-capture extension of the existing AST visitor with a load-time consistency assertion.
- Two call-site wires in `verify-composition-coverage.js` (custom `:575`, template `:861` — immediately after `validateRequiredSectionFields`).
- `scripts/verify-section-content-purity-fixtures.js` + fixture corpus under `test/section-content-purity/`; `test:section-content-purity` package script; `framework:verify` wiring.
- Updated reference-index rows; refreshed composition-coverage descriptions in `verification-gates.json` and `validation.md`.
- Passing `bun run hooks:typecheck`, `test:section-content-purity`, `test:section-required-fields`.

## Judge Synthesis

Both independent positions landed on the same execution skeleton — same helper name and signature, same two call sites, same fixture-runner clone, same doc placement, same registration reuse, and independently identical paragraph-role verdicts. Rebuttals resolved the four real deltas:

- **Loader scope (fork 1):** Codex's full role-contract loader reshape was trimmed by Claude's rebuttal — the vocabulary's `fields` arrays contain non-narrative paths (`images[].media_path`, `items[].href`, `blocks[].shape`), so a narrative classification map is required regardless, and `component_props` exposure has no consumer. Codex's rebuttal independently softened to "cover the paths named by the contract and fixtures." Merged: explicit role-local `NARRATIVE_FIELD_PATHS_BY_ROLE` + a minimal `fields`-capture in the existing AST visitor with a load-time assertion that every registered path exists in its role's declared `fields`. Vocabulary owns existence; helper owns classification — the split `required_fields` already uses.
- **H1 exact-equality (fork 2):** Claude's non-empty-remainder rule accepted by Codex's rebuttal. An H1 exactly equal to its label is equality, not prefix-duplication; predicate requires label + separator boundary + non-empty remainder, with an exact-equality pass fixture.
- **Phrase-set ownership (fork 3):** merged between Claude's exported-constant-with-runtime-guard and Codex's module-local-constant-no-runtime-branch: `DISCLAIMER_PHRASES` is exported (its real consumer is the fixture runner's guard assertion) and the no-single-token lock is enforced as a test-time assertion in the runner — every entry must contain whitespace — with no production runtime branch.
- **Fixture corpus gaps (fork 4):** Codex's disclaimer list lacked the template-path case; Claude's corpus lacked nothing but gained Codex's framing that template coverage applies per check. Merged corpus below is the union.

Codex's rebuttal also confirmed Claude's R1 resolution against the same surfaces and added `ts-extraction.js` evidence that the TS lane already emits unverifiable-warnings, making the JSON-only boundary an established verifier pattern rather than a new caveat. No fork required an operator decision.

## Risks

- **Phrase-set false negatives (accepted by design):** a disclaimer avoiding all four seed phrases and not fully parenthesized passes. Layered defense: writer contracts prevent; the gate catches proven patterns; extending the exported constant is a one-line change.
- **Fully-parenthesized legitimate asides HALT (planning R4, accepted):** HALT message names the `disclaimer` remediation; a fixture documents the behavior.
- **Registry drift:** future narrative roles do not automatically join the purity walk; the purity-rule text beside the vocabulary must state that new narrative roles register their paths. The load-time consistency assertion catches stale paths (registry pointing at fields removed from the vocabulary), not missing roles.
- **Three-place rule drift (planning R3):** purity rule text lives in the shared schema doc, the write-content contract, and the gate HALT message; check phase diffs the three statements.
- **Markdown mirror drift:** `section-shape-contract.md` is hand-mirrored; existing docs drift audit in `framework:verify` is the backstop.
- **Composition-prop merge behavior (planning R1 — resolved):** content-extraction step 3b merges composition `props` onto the structured entry before data write (`composition props > parsed content > component fallback`), so the data JSON the gate inspects carries `headingLine1`/`headingLine2`/`eyebrow` overrides as entry keys; a single data-entry inspection point suffices. Confirmed independently by both consultants against `content-extraction.md` and `dev-build-astro/kit/contracts.md`. Implementation still eyeballs the extraction path while editing, per Codex.

## Ordered Execution Structure

### Workstream A — Shared vocabulary

1. Add optional `disclaimer` to `client-gallery` (`section-shape-contract.ts:103`) and `child-listing` (`:93`): both `fields` and `component_props`; `required_fields` untouched (the AST loader reads only `role` + `required_fields`, so existing gate behavior is provably unaffected).
2. Mirror in `section-shape-contract.md`.
3. State the field-type purity rule once beside the vocabulary, including the new-narrative-roles-must-register-paths clause.
4. Record the paragraph-role eligibility verdict (do-not-add + render-lane reason, as in Non-Goals) in the final artifacts.
5. `bun run hooks:typecheck` passes.

### Workstream B — Writer contracts

1. `write-content/kit/contracts.md`: disclaimer-placement rule beside the render-eligible-fields section (`:225`) — legal/privacy copy never in `blocks[].content`, `items[].description`, card summaries, or paragraph arrays; only in `disclaimer` on an eligible role.
2. `write-content/kit/contracts.md`: H1-hygiene rule beside the hero-H1 canonical-sources rule (`:233`) — H1 is the bare canonical entity/title string, never prefixed by category, service-family, eyebrow, breadcrumb, route-family, or section-label text.
3. `quickref.md` + `templates.md`: concise self-audit pointers citing the contract sections (pointers, not rule copies).

### Workstream C — Gate

1. In `section-contract.js`:
   - Extend the existing AST visitor to also capture each role's `fields` array (one extra `objectProperty` read in the same traversal); no `component_props` capture.
   - `DISCLAIMER_PHRASES` (exported): `privacy policy`, `opt out`, `personal information`, `written permission`.
   - `NARRATIVE_FIELD_PATHS_BY_ROLE` (exported): `body-prose` → `blocks[].content`; `section-intro` → `body`, `blocks[].content`; `client-gallery` → `blocks[].content`; `child-listing` → `items[].description`. Paths named by contract and fixtures only; no whole-vocabulary taxonomy pass.
   - Load-time assertion: every registered path appears in its role's declared `fields` (throws on drift, same posture as the existing empty-vocabulary throw).
   - `validateSectionContentPurity({ scope, page, sectionId, section, entry, strict, violations, warnings })`:
     - **Purity predicate:** for each declared role's registered paths, HALT a complete string entry that (a) is a fully-parenthesized whole entry, or (b) contains a `DISCLAIMER_PHRASES` member case-insensitively. `entry.disclaimer` is never inspected. Code: `SECTION_DISCLAIMER_IN_NARRATIVE:<page>/<sectionId>:<role>:<fieldPath>`.
     - **H1 predicate** (when declared roles include `hero`): candidates = `entry.heading`, and `entry.headingLine1` (+ `headingLine2` concatenation) when present; labels = same-entry `eyebrow`, `category`, `serviceCategory`. Normalize lowercase + collapsed whitespace. HALT when a candidate starts with a label followed by a separator boundary (whitespace, `:`, `-`, `—`, `–`, `|`) **and a non-empty remainder**; exact equality passes; no label fields present passes silently. Code: `HERO_H1_EYEBROW_DUPLICATION:<page>/<sectionId>:<fieldPath>`.
     - Emit through `recordMessage` so strict/warning semantics match `validateRequiredSectionFields`.
2. Wire the helper immediately after `validateRequiredSectionFields` at `verify-composition-coverage.js:575` (custom) and `:861` (template). No TS-lane wiring; name the JSON-paths-only limitation in the gate header comment.
3. Fixture runner `scripts/verify-section-content-purity-fixtures.js` cloned from the required-fields runner, `fixtureRoot` at `test/section-content-purity/`, plus a runner-level guard assertion that every `DISCLAIMER_PHRASES` entry contains whitespace (the no-single-token lock, test-time, no runtime branch).
4. Fixture corpus (each purity check and each H1 check covered on both custom and template kinds at least once):
   - disclaimer-in-array HALT (custom + template)
   - identical text in `entry.disclaimer` pass
   - `"(516) 517-4741 reaches a live person…"` phone-prefix pass (required)
   - fully-parenthesized whole-entry HALT
   - non-parenthetical multi-word-phrase HALT (required)
   - eyebrow-prefixed H1 HALT (custom + template)
   - bare-H1-with-separate-label pass
   - exact-equality H1 pass (H1 == eyebrow)
   - no-label-field silent pass
5. `package.json`: `test:section-content-purity` script; insert into `framework:verify` beside `test:section-required-fields`.

### Workstream D — Docs and hygiene

1. `.claude/docs/reference-index.md` rows for every touched surface (gate script, helper lib, fixture runner, section-shape contract, write-content contract).
2. Refresh the composition-coverage description in `verification-gates.json` and the `validation.md` row: the gate now owns section content purity and hero H1 label-duplication on JSON data entries; name the TS-lane limitation. (Both consultants: the current description already reads stale against the widened responsibility.)
3. Check-phase drift diff of the three purity-rule statements (planning R3).

## Review Addendum

### Review - Claude

- Last review date: 2026-07-06
- Checked by agent: Claude
- Checker LLM: Claude Fable 5 (claude-fable-5, Claude Code session)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: All four workstreams verified against the contract on the live worktree diff (23 files, +688/−19); suites re-run green independently; three-place purity-rule drift diff (planning R3) clean; the one recorded deviation (`blocks[].content` declared in `section-intro`/`client-gallery` `fields`) is judged correct — the plan's registry and its own load-time assertion were contradictory, and the conservative resolution preserves seed-proven coverage without touching `required_fields`.

#### Fix Checklist

No required fixes. Residual risk, not blocking: `framework:verify` fails at `test:mockup-refine` (sha-pinned fixture mismatch, reproduced identically on untouched main — environment/CRLF, unrelated to this issue), so the plan's "Full framework:verify green" regression item stays honestly unchecked; and the accepted phrase-set false-negative posture from `## Risks` stands. Reconciled in this pass: implementation bookkeeping had been written to the control-root plan.md only, leaving the worktree copy stale — worktree copy synced forward before this review was persisted.

### Review - Codex

- Last review date: 2026-07-06
- Checked by agent: Codex
- Checker LLM: Codex (GPT-5, Codex session)
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: No contract findings. The worktree diff satisfies the four workstreams, keeps the TS lane boundary documented, and the independently re-run targeted gates are green; only the already-recorded unrelated `framework:verify`/`test:mockup-refine` gap remains.

#### Fix Checklist

No required fixes. Residual risk, not blocking: this pass did not re-run full `framework:verify` because the plan already records an unrelated `test:mockup-refine` failure reproduced on main; I re-ran the issue-owned gates directly (`test:section-content-purity`, `test:section-required-fields`, `hooks:typecheck`, `docs:audit-drift`) and inspected the changed verifier, schema, docs, fixtures, package wiring, and reference-index rows.

## Regression Checklist

- [x] Existing required-fields fixtures pass unchanged; `bun run test:section-required-fields` green.
- [x] No section role's `required_fields` changes.
- [x] No change to the TS-heuristic lane's current behavior or output.
- [x] `verify-h1-meta-content.js` untouched (rendered-H1 count/emptiness remains its sole owner).
- [x] `bun run hooks:typecheck` passes.
- [ ] Full `framework:verify` green.

## Rollout Notes

- All changes are framework-internal; no client repo is touched. The gate widens an already-blocking verifier, so the only rollout surface is future generation batches failing on the new HALT codes — intended behavior.
- If a legitimate generated batch HALTs on the fully-parenthesized rule (accepted R4), remediation is moving the text to `entry.disclaimer` or de-parenthesizing genuine narrative; the HALT message says so.

## Done Means

The framework repo contains contract text, checklist entries, and a passing blocking gate such that regenerating either client batch through the framework pipeline would fail verification instead of shipping a disclaimer card or a label-prefixed H1.

## Grounding Anchors

- `.claude/skills/_shared/schemas/section-shape-contract.ts`
- `.claude/skills/_shared/schemas/section-shape-contract.md`
- `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js`
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`
- `.claude/skills/dev-build-astro/scripts/verify-section-required-fields-fixtures.js`
- `.claude/skills/dev-build-astro/scripts/lib/composition/ts-extraction.js` (Codex read)
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`
- `.claude/skills/dev-build-astro/kit/contracts.md`
- `.claude/skills/write-content/kit/contracts.md`
- `.claude/skills/dev-build-astro/verification-gates.json` (Codex read)
- `package.json`
- `issues/.scripts/lifecycle.ts`

## Doc/Code Tensions

- Planning R1 (composition-prop H1 reachability, *unverified-against-live-surface* at planning synthesis) — resolved: `content-extraction.md` step 3b merges composition `props` onto the structured entry before data-file write; both consultants confirmed independently against the live doc. *(confirmed)*
- `verification-gates.json` composition-coverage description mentions enriched-`props` script enforcement as a follow-up; adding these checks without refreshing it would leave the gate registry stale — refresh is in scope (Workstream D). *(diverged, resolution scheduled)* — resolved at check: description refreshed in this issue's diff and confirmed against the live worktree surface, alongside the matching `validation.md` refresh. *(resolved)*
- Vocabulary `fields` arrays are not a narrative taxonomy: they include non-narrative paths (`images[].media_path`, `items[].href`, `blocks[].shape`), which is why narrative classification lives in the helper registry, not the loader. *(confirmed, drives fork-1 merge)*

## Addendum Log

- 2026-07-06 — Scaffold created at issue import; awaiting planning approval.
- 2026-07-06 — Both independent implementation positions and both rebuttal addendums written; near-total convergence on the execution skeleton.
- 2026-07-06 — Implementation synthesis: loader reshape trimmed to fields-capture + load-time consistency assertion; H1 predicate gains non-empty-remainder rule + equality pass fixture; `DISCLAIMER_PHRASES` exported with test-time no-single-token guard; fixture corpus united with per-check template coverage; paragraph-role verdict (do-not-add) settled. No user fork remains; R1 resolved.
- 2026-07-06 — `framework:verify` fails at `test:mockup-refine` (variant-source sha256 mismatch in `design-create-mockup/test/refine-fixtures/two-round-baseline`) — pre-existing environment failure, reproduced identically on the untouched main checkout; unrelated to this issue. Every suite before it in the chain passed in the worktree, including `test:section-content-purity` and `test:section-required-fields`; `test:lens-connector` (sequenced after the failing step) passed when run directly.
- 2026-07-06 — [deviation] The plan's registered narrative paths and its load-time consistency assertion contradict each other on the live vocabulary: `section-intro` and `client-gallery` did not declare `blocks[].content` in `fields`, so registering that path (Workstream C step 1) would throw the Workstream C assertion at load time. Conservative resolution: declared `blocks[].content` in those two roles' `fields` (ts + md mirror; truthful — structured entries carry paragraph blocks, and `blocks` is already a declared component prop) rather than dropping the path from the registry, which would have gutted coverage of the seed-proven client-gallery defect. `required_fields` and gate behavior unaffected.
- 2026-07-06 — Review cycle (agent: Claude, LLM: Claude Fable 5, claude-fable-5): contract review clean, no required fixes; suites re-run independently (`test:section-content-purity`, `test:section-required-fields`, `hooks:typecheck` all green); three-place purity-rule statements diffed and consistent (planning R3 closed); deviation accepted; worktree plan.md synced forward from control root before persisting. Verdict: merge-ready, awaiting operator approval. Phase held at `C-ready` (no transition).
- 2026-07-06 — Review cycle (agent: Codex, LLM: Codex GPT-5): contract review clean, no required fixes; independently verified worktree diff against the implementation brief and re-ran `test:section-content-purity`, `test:section-required-fields`, `hooks:typecheck`, and `docs:audit-drift` green. Verdict: merge-ready, awaiting operator approval. Phase held at `C-ready` (no transition).
