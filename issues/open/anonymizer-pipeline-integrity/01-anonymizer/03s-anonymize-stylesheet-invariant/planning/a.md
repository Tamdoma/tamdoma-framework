# Position

Interview scan: scope, decision triggers, acceptance criteria, non-goals, and risk/rollout posture scanned; material fuzz: none. "Reported distinctly" in the acceptance criteria is resolved against the seed's own wording and the live halt wiring rather than asked, per the operator-locked seed text `issues/open/anonymize-stylesheet-invariant.md:52`.

### C1 — Replace the existence test with universal resolvability

- Recommendation: fail `stylesheets_resolvable` exactly when some local `<link rel="stylesheet">` href does not resolve beneath dist, instead of when none does.
- Evidence: `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts:stylesheetsResolvable` negates `.some(Boolean)` over the resolved candidate set, which produces both live defects in one expression — a zero-href page fails, and a dangling href beside a resolving one passes.
- Smallest safe change: replace the `.some(Boolean)` negation with a first-unresolvable lookup over the per-href candidates.
- Verify: `bun test .claude/skills/dev-anonymize-dom/test/post-anonymization-validation.test.ts`

### C2 — Keep each href paired with its resolution so the detail can name the reference

- Recommendation: build `{href, resolved}` records rather than a filtered path array.
- Evidence: `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts:stylesheetsResolvable` builds `candidates` as `hrefs.map(localStylesheetPath).filter(...)`, discarding the href-to-path pairing, so both current failure details are fixed generic strings naming no reference.
- Smallest safe change: map to records and drop the filter; the detail interpolates the failing record's `href`.
- Verify: the broken-link fixture asserts `errorContext.detail` contains the unresolvable href.

### C3 — A local-shaped href that escapes dist must stay a failure

- Recommendation: split `localStylesheetPath`'s single `null` return into `remote` (out of scope) and `escapes-dist` (failure) before the predicate is flipped.
- Evidence: `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts:localStylesheetPath` returns `null` for protocol-relative and scheme-carrying hrefs and for hrefs resolving outside dist alike; `.claude/skills/dev-anonymize-dom/test/post-anonymization-validation.test.ts:57-65` locks a `../../outside.css` traversal as `VERIFY_FAILED`, and it fails today only because the collapse leaves zero candidates and the existence test rejects the empty set. A naive flip to "fail iff some in-scope candidate is unresolvable" gives that page zero in-scope candidates and passes it, silently retiring the traversal guard.
- Smallest safe change: return a discriminated result from `localStylesheetPath`; the predicate fails on `escapes-dist` and on `local` plus `!isFile`.
- Verify: the traversal case stays `VERIFY_FAILED` with a detail naming `../../outside.css`.

### C4 — Stylesheet preservation is already owned upstream; do not re-add a presence requirement

- Recommendation: keep `stylesheets_resolvable` resolvability-only and add no styleless halt anywhere in the verifier.
- Evidence: `.claude/skills/dev-anonymize-dom/scripts/run-pipeline.ts:147` snapshots per-page `<link rel="stylesheet">` counts before the five passes and `:158` calls `verifyStylesheetCounts` after them, halting `STRUCTURAL_INTEGRITY_VIOLATION` with `stylesheet-count-baseline` on any per-page delta — and it runs before `verifyPostAnonymization` at `:163`. Anonymizer-caused stylesheet loss is therefore already fatal, decided against a pre-image the verifier does not hold. A presence requirement inside the verifier can only fire on pages the anonymizer did not change, which is the exact category error the seed names as the defect.
- Smallest safe change: none in `run-pipeline.ts`; this claim is a scope fence on the verifier.
- Verify: `.claude/skills/dev-anonymize-dom/test/structural-integrity.test.ts:105-133` stays green unchanged.

### C5 — Report the styleless page; do not halt on it

- Recommendation: carry styleless pages as a non-halting `notes` array on `VerificationReport`, not as a check key.
- Evidence: `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts:verifyPostAnonymization` halts on the first false entry of `checks`, so every boolean added there is a halt and no non-fatal channel exists today. `VerificationReport` is a local type with no JSON Schema behind it, and the only readers are `.claude/skills/dev-anonymize-dom/test/post-anonymization-validation.test.ts:12,21` (substring assertions) and `.claude/skills/dev-anonymize-dom/test/structural-integrity.test.ts:102` (one check key), all of which survive an added sibling field.
- Smallest safe change: add `notes: string[]` beside `checks`, one entry per styleless page, naming the page path.
- Verify: the inline-only fixture passes with empty `notes`; a purpose-built styleless fixture passes with exactly one note naming its page.

### C6 — Inline styling means a `<style>` element carrying non-whitespace text

- Recommendation: satisfy "this page is styled" on a `<style>` element with non-whitespace text content; do not count `style=` attributes.
- Evidence: `.claude/skills/dev-anonymize-dom/test/_fixtures/build-dist-fixture.ts:buildDistFixture` already emits `<style>.inline-only{letter-spacing:0}</style>` in head plus an SVG-nested `<style>`, so every fixture derived from the default builder is inline-satisfied by construction and cannot express the styleless case.
- Smallest safe change: collect `<style>` text in the same `walkHtml` pass that already collects hrefs; author the styleless fixture as a dedicated HTML string beside `structuralFixtureHtml` rather than by stripping links from the default builder.
- Verify: the styleless fixture emits the note; the default fixture with its links stripped does not.

### C7 — The existing missing-stylesheet assertion is inverted, not extended

- Recommendation: rewrite `.claude/skills/dev-anonymize-dom/test/post-anonymization-validation.test.ts:33-46` from expect-halt to expect-pass.
- Evidence: that block strips every `<link rel="stylesheet">` from the default fixture and asserts `VERIFY_FAILED` with `reason: stylesheets_resolvable` and `page: index.html`; under C1 plus C6 that exact page is the inline-only pass case, so leaving the assertion standing would directly contradict the leaf's first acceptance criterion.
- Smallest safe change: invert that block, keep the unresolved (`:48-56`) and traversal (`:57-65`) blocks, and add the mixed resolving-plus-dangling page that C1 newly catches.
- Verify: `bun test .claude/skills/dev-anonymize-dom/test/`

### C8 — Check contracts belong in the subroutine doc, not in SKILL.md

- Recommendation: enumerate every emitted check and the supported CSS delivery modes in the subroutine doc; give `SKILL.md` at most one delivery-mode sentence.
- Evidence: `.claude/skills/dev-anonymize-dom/subroutines/validation/post-anonymization.md` `## Checks` is the host's existing home for this list and already carries six numbered items, while `verifyPostAnonymization` emits nine check keys and the doc names neither `stylesheets_resolvable` nor `html_structure_intact`; `.claude/skills/dev-anonymize-dom/SKILL.md` `## Subroutines` routes the `validation/post-anonymization` capability to that file and enumerates no check itself. Writing a check table into `SKILL.md` would create a second canonical list beside an existing one.
- Smallest safe change: extend the existing `## Checks` list to the nine live checks with their contracts and delivery-mode statement.
- Verify: every key in `verifyPostAnonymization`'s `checks` object appears in the subroutine doc's list.

# Recommended Direction

Flip `stylesheets_resolvable` to universal resolvability with href-naming details, and split `localStylesheetPath`'s null so the traversal guard survives the flip. Leave preservation to the existing `stylesheet-count-baseline` and surface styleless pages as a non-halting report note. Document the checks where the subroutine doc already lists them.

# Simpler Alternative

Change only the `hrefs.length === 0` branch to pass and leave the rest of the predicate alone. Rejected: it fixes the reported symptom while leaving the dangling-beside-resolving hole open, and the brief's acceptance criteria require that tightening.

# Checklist

- Ground first: `verify-post-anonymization.ts:stylesheetsResolvable`, `:localStylesheetPath`, `:verifyPostAnonymization`; `run-pipeline.ts:60-83,147,158,163`; `post-anonymization-validation.test.ts` whole file; `structural-integrity.test.ts:93-133`; `_fixtures/build-dist-fixture.ts`; `subroutines/validation/post-anonymization.md`.
- Flip the predicate to first-unresolvable over per-href records. Basis: C1, C2
- Discriminate `localStylesheetPath` into remote / escapes-dist / local before flipping. Basis: C3
- Add no presence check; leave `run-pipeline.ts` untouched. Basis: C4
- Add `notes: string[]` to `VerificationReport` and emit one entry per styleless page. Basis: C5
- Detect inline styling from `<style>` text in the existing walk. Basis: C6
- Invert the missing-stylesheet test block; add inline-only, mixed, and styleless fixtures. Basis: C6, C7
- Extend the subroutine doc's `## Checks` to all nine checks plus delivery modes; one sentence in `SKILL.md`. Basis: C8

## Decision Table

| Fork | Decision | Choice | Why | Risk | Claims |
| --- | --- | --- | --- | --- | --- |
| F1 | What the check's failure predicate asserts | Fail iff some in-scope local href fails to resolve; detail names that href | The check exists to catch broken references, and the current existence test both false-fails and false-passes | If left as an existence test, a dangling href beside a resolving one keeps shipping undetected on every network run | C1, C2 |
| F2 | How a local-shaped href resolving outside dist is classified | Failure, via a discriminated `localStylesheetPath` result, not a skip | Remote and escapes-dist are collapsed into one `null` today, and only the existence test makes the traversal case fail | If treated as out of scope, the `../../outside.css` traversal guard silently retires and the leaf ships a regression disguised as a fix | C3 |
| F3 | Whether a genuinely styleless page halts | No halt; a non-halting `notes` entry on the report | Preservation is already fatal upstream via `stylesheet-count-baseline`, so a verifier presence check can only fire on pages the anonymizer did not touch | If made a check key, a legitimately unstyled page (redirect stub, JS-only route) halts the whole network run — the same defect class this leaf removes, one step smaller | C4, C5, C6 |
| F4 | Where the post-anonymization check contracts are documented | The subroutine doc's existing `## Checks`, with one delivery-mode sentence in `SKILL.md` | The host already has exactly one place for this list, and it is currently three checks short | If written into `SKILL.md`, two canonical check lists exist and drift apart at the next check added | C8 |
| F5 | What happens to the current missing-stylesheet test | Inverted to expect-pass, with mixed and styleless fixtures added | That block asserts the exact behavior the leaf must remove | If only extended, the suite asserts both that an inline-only page fails and that it passes, and the leaf cannot go green | C6, C7 |

## Outside Frame

Two observations that carry no decision. The verification report has no JSON Schema and no consumer outside this skill's own tests, so its shape is free to extend; that is why F3's `notes` field is cheap rather than why it is right. Separately, `.claude/docs/reference-index.md` `## Skills` has rows for `dev-anonymize-dom/test/inline-script-rewrite.test.ts` and `.../structural-integrity.test.ts` but none for `scripts/verify-post-anonymization.ts` or `test/post-anonymization-validation.test.ts`, both of which this leaf edits — an index gap wider than this leaf and not repaired here.

## Rebuttal Addendum

### A1 — b-F1 requiring a CSS source (C4 amended, C5 retained)

Concede the gap. C4 overstated "already owned upstream": `.claude/skills/dev-anonymize-dom/scripts/run-pipeline.ts:stylesheetCounts` counts `<link rel="stylesheet">` elements only, and `:domShapeHash` is computed at `:159` solely to populate `summary.dom_shape_hash` — it is never compared against a pre-image. Anonymizer-caused loss of an inline `<style>` is therefore caught nowhere in the run. C4 is amended to: link loss is owned upstream by `verifyStylesheetCounts`, `<style>` loss is owned nowhere.

Retain the placement anyway. `verifyPostAnonymization` holds no pre-image, so a styleless halt cannot separate "was styled, lost it" from "was never styled" and fires identically on a source-styleless redirect stub — the defect class this leaf exists to remove. The guard belongs where the pre-image lives, in `stylesheetCounts` extended to `<style>` presence, which `plan.md` `## Scope Of The Leaf` fences out of this leaf. Amendment: keep C5's non-halting `notes`, and carry the `<style>`-blind baseline into the synthesized plan as a named residual risk with its own follow-up rather than closing it here with a guess.

### A3 — b-F4 styleless detail vs a-F3 notes

Same fork as A1, decided there: channel is a `notes` entry, not a check failure. Adopt b-F4's diagnostic half outright — a distinct styleless string, and every failing original `href` listed in document order. C2 said "first (or all)"; document-order-all is strictly better and costs nothing. The seed does not require the halt b-F4 assumes: `issues/open/anonymize-stylesheet-invariant.md:43` makes the styleless assertion explicitly conditional ("If the check should still assert that a page is *not* styleless"), and `:52` asks only that the case be "reported, distinctly", which a note satisfies.

### A4 — b-F7 documenting in `SKILL.md` only

Contest the placement, adopt the content. `.claude/skills/dev-anonymize-dom/SKILL.md` `## Subroutines` routes the `validation/post-anonymization` capability to `.claude/skills/dev-anonymize-dom/subroutines/validation/post-anonymization.md`, whose `## Checks` already carries this list — six items against the nine keys `verifyPostAnonymization` emits, naming neither `stylesheets_resolvable` nor `html_structure_intact`. b-C4's own Risk field concedes the outcome ("The linked subroutine continues omitting this check"): the file every reader is routed to would be left wrong while a second list grows beside it. b-C4's delivery-mode mapping is right and confirmed live — `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs:102` sets `inlineStylesheets: 'auto'` and `.claude/skills/dev-build-astro/libraries/performance-checklist.md:553-626` documents `auto`/`always`. C8 is amended to carry that mapping into the subroutine doc's `## Checks`; the brief's naming of `SKILL.md` is satisfied by the one delivery-mode sentence C8 already allots it.

### A5 — b-F6 regression matrix vs a-F5 test inversion

Adopt b-F6's eight-case matrix; correct one mechanism. b-C3's "mutate the shared fixture per case" cannot express the styleless case: `.claude/skills/dev-anonymize-dom/test/_fixtures/build-dist-fixture.ts:buildDistFixture` writes two `<style>` elements into `index.html` — `.inline-only` in head and one nested in the inline `<svg>` in body — so a document-wide `<style>` scan reads every derived fixture as sourced no matter which links a test strips. C7 is amended: the styleless case is authored as a dedicated HTML string beside `structuralFixtureHtml`, every other case stays fixture mutation. Note both positions already require inverting `.claude/skills/dev-anonymize-dom/test/post-anonymization-validation.test.ts:33-46`, since that block strips links from a page whose head `<style>` survives.

### Unmatched Row Responses

- A6 (b-F3, remote-only page passes as sourced) — adopt. `:localStylesheetPath` returns `null` for `//` and scheme-carrying hrefs, so remote links are already outside filesystem scope under C1 and C3; b-F3 adds only the styleless consequence, which A1 resolves.
- A7 (b-F5, preserve check key, `VERIFY_FAILED`, page context, halt flow) — adopt. Identical to C1's requirement that `stylesheets_resolvable` stay the key; `verifyPostAnonymization`'s `contexts` map needs no change under either position.
- A9 (b `## Outside Frame`, scope exclusions) — adopt. It restates `plan.md` `## Constraints And Exclusions` and the sibling-leaf fences; no conflict with C4's run-pipeline fence.

## Addendum Log

- 2026-08-23 — Placeholder file created during series materialization (anonymizer-pipeline-integrity).
- 2026-08-23 — Slot A combined position written (`unified.position.a`). Position authored in-pane: no tier-only `subagent_spawn` API and no `subagent-seat` line on this dispatch, so `lanes/position.md` `## Bounded Judgment Child` rule 5 applies and no ledger row is recorded.
- 2026-08-23 — Slot A unified rebuttal written (`unified.rebuttal.a`) answering contested rows A1, A3, A4, A5 and responding to unmatched rows A6, A7, A9. Authored in-pane under the same rule 5 condition; no ledger row. Planning grounding manifest recorded before writing.
