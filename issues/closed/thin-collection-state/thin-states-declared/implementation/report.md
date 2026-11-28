# Implementation report: thin-states-declared

Base: `bc8ea67550` (initial), refreshed once to `9fc908d221` (origin/main) before implement end. Committed head: `261070fc23` (12 commits over main).

## Summary

Implemented all five units across two delegated waves plus the test commit, with all five done-criteria proven green on the committed head. `akrogon verify` receipt: `verify leaf 261070fc23a10afa446a6fc76052d26386b7e16e: green` (check-cheap log `implementation/check-cheap-1795625963921-1050993.log`).

## Waves and worker returns

Wave 1 (3 workers, created at `39e670604e`):
- U1 derivation lane — commit `2379a122` cherry-picked as `168fe7f7e7`. Green: extraction fixtures, check-mode. One returned mismatch M1: the blank-collection-over-prose expectation in heading-only-extraction needed U2's section-contract half — by design, resolved at integration (`check-wave1-integration-heading: 0`).
- U2 composition gates — commit `d033ab0dd1` cherry-picked as `d273036077`. All four lanes green incl. composition-spine 105/105.
- U3 thin-state gate — commit `789d0f3381` cherry-picked as `5603732485`. 7/7 thin-state tests green. U3 carried a local minimal component_props parser because section-contract lacked one at its base; post-integration A consolidated the gate onto section-contract's exports (`refactor: thin-state gate reads collection vocabulary from section-contract`, −66/+5 lines, gates suite re-green `check-consolidate-gates`).

Wave 2 (2 workers, created at `766e928288`):
- U4 kit/build docs — commit `040b1fe8d5` cherry-picked as `ac4c3ffec4`. Pattern authored; Tailwind arbitrary-variant syntax verified against tailwindcss 4.3.3 compile output.
- U5 design-create-components docs — commit `8ef85de7` cherry-picked as `233045abc2`. U5 noted the verifier rewrites go beyond a bare re-point for correctness (comp-section-note binds no collection prop so it cannot itself render thin states).

Every worker worktree removed after its cherry-picks.

## A's own test corrections (the only test edits after planning, each in its own commit with Test-Change trailers)

1. `ccb32267/b576174a` — thin-build fixture corrections proven against real sources: (a) fixture `paragraphGroups` replaced with a copy of the kit's real heading-attached implementation after the naive split contradicted the design's one-question-FAQ-as-card behavior; (b) the prose-fallback member moved from faq to features — verified against real derivation output that a faq thin copy can never reach two paragraph groups (question, answer and outro merge into one) while list-items carries scalar prose `content`; (c) scratch HTTP server fixed to serve the stylesheet (otherwise no Tailwind utility applies), browser-owner import path corrected, padding assertion made viewport-relative.
2. `b576174a67` — fixture aligned to copy the shipped pattern's exact `[data-thin-form=note]` stacking utilities so criterion 1 proves the documented guidance; thin-docs scan regex window widened 300→600 chars because check-extracted-entries.js's real multi-line call exceeds 300 chars.
3. `75271ddf7d` — marker absence assertions tightened to attribute form `data-thin-form="note"` because the utility class text contains the bare substring.

## Criterion proof results (all on the rebased committed head `261070fc23`)

- Criterion 1 (thin rendering): `check-final-thin-build: 0` (`implementation/check-final-thin-build-1795625453045-1020958.log`) — 5/5: full member renders no thin root; single faq collapses to the note form with `data-state="single"` + `data-thin-form="note"`; empty member carries exactly 3 `data-state="empty"` roots (faq+features note-form, trust own-form without the marker); prose member keeps `data-state` without the note marker on the prose root; Chromium verifies adjacent notes collapse padding (second `padding-top: 0px`, first positive), both compute canvas `rgb(244,244,240)` over the inline panel surface, and the own-form trust keeps panel `rgb(51,68,85)` with positive padding. Wall time: minutes (astro build + Chromium; the run itself measured ~2-90s across iterations).
- Criterion 2 (data-state gate): `check-final-gates: 0` (`implementation/check-final-gates-1795625428480-1009683.log`) — all 7 verify-thin-state cases: green on correct empty/single dist, red naming page and section on missing/wrong/empty-valued `data-state`, ≥2 members unjudged.
- Criterion 3 (four-lane blank-collection matrix): same final-gates run — 18/18: declared passes, undeclared fails naming member+prop in candidate-bindings/coverage/extracted-entries, invalid thin_form counts as undeclared, no-library coverage run treats nothing as declaring, blank scalar heading fails even when declared. Plus `check-final-extract: 0` (write-mode fixtures: thin-form-blank passes, undeclared fails correctly, prose-member passes through its declaring map), `check-final-checkmode: 0` (check mode judges no blank collection; blank scalar keeps file:line finding).
- Criterion 4 (coverage scalar-only): `check-final-docs: 0` (text scan: no live caller invokes blankShownCovered without collectionProps; both required-field texts scope coverage to scalars) + `check-final-heading: 0` (scalar coverage cases green, blank collection over prose fails undeclared) + extraction fixtures' prose-member case.
- Criterion 5 (contract/specimen docs): `check-final-docs: 0` (thin_form row, optional-fields note, contract paragraph, specimen rule once in component-construction, absent in whole-skill-default, both verifier repairs) + spine suites green proving maps without the field stay valid: `check-final-spines: 0` (composition-spine + extract-template-family-spine).

Regression battery green: `check-final-readiness-lanes: 0` (content-authority-normalizer, template-shared-source, reader-consistency, conditional-consumer-ts-binding, page-data-guidance, site-capture-by-unit), `check-final-build-entry: 0` (page-data-build-entry), `check-final-check-extracted: 0` (test:check-extracted-entries).

## Refresh record

One refresh: prior base `bc8ea67550`, new base `9fc908d221`; prior head `75271ddf7d`, new head `261070fc23` (rebase of 12 commits, no conflicts). All proofs rerun on the new head as listed above.

## Changed files (product code)

- `.claude/skills/_shared/libraries/binding-resolution/index.js` — `collectionProps` exclusion option in blankShownCovered.
- `.claude/skills/dev-build-astro/scripts/lib/page-data/derive.ts` — shownErrors thin skip + threading.
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` — thinValid/collectionProps computation per section.
- `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js` — COMPONENT_PROPS_BY_ROLE, collectionPropNames, collectionRoleOf, thinFormDeclares; shownFieldErrors threading.
- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js`, `verify-composition-coverage.js` — threading.
- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js`, `check-candidate-bindings.js` — role/thinForm resolution and skip.
- `.claude/skills/dev-build-astro/scripts/verify-thin-state.js` (new) — the post-build gate.
- `.claude/skills/dev-build-astro/verification-gates.json` — `thin-state` gate registration.
- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` — gate documentation.
- `.claude/skills/dev-build-astro/kit/pattern-thin-note.md` (new) + `pattern-section-container.astro` + `component-build.md` + `component-library-analysis.md` + `kit/contracts.md` + `content-extraction.md` — build-side guidance.
- `.claude/skills/design-create-components/kit/contracts.md` + `component-construction.md` + `comp-section-note.md` + `comp-section-text-units.md` — contract field, specimen rule, verifier repairs.
- Test side: the five new/updated test files and fixtures from the red commit, plus A's three correction commits above.

## Known limitations

1. The faq thin copy can never reach two paragraph groups under the kit's heading-attached `paragraphGroups` (question, answer and outro merge), so the prose fallback is unreachable for faq-only thin copies in practice — it is exercised through list-items scalar prose content, which matches the design's "long thin copy" reading. Noted for review; no locked decision contradicts it (correction 4's FAQ example is satisfied by the walk's real assembly: a faq intro before the first item derives as a plain string INSIDE items — pre-existing derivation behavior outside this leaf's scope, recorded in plan.md discovery 4).
2. U4's pattern documents a slightly richer stacking-utility set than the walk (conditional predecessor/successor surface remap); the fixture copies the documented utilities exactly and proves them in Chromium.
3. `PAGE_MAP_MISSING` in the thin-state gate is fail-closed (mirroring composition-coverage), per U3's judgment; tests cover neither direction.
4. The empty-faq member's note card can render contentless when a writer section is heading-only — matching the walk and criterion 1's letter (the requirement is the root carries `data-state`).

## Unverified criteria

None. All five done-criteria green on the committed head; `akrogon verify` green.

---

## check.fix round 1 (2026-11-25)

Reviewed head: `261070fc23` (rebased form of the original head). Repair head: `d2a8c79c85410656aed7abdc02afe2c905b151ce` after a refresh rebase onto `b401e29b9c` with one conflict in `lib/page-data/derive.ts` `shownErrors` (main's projection-skip line vs the thin-skip line — both kept, they are orthogonal).

### Findings repaired

**Review-A Fix 1 / review-B F1 — thin roots took the note identity.** The pattern's own-root rule, the fixture and the assertions all rendered/asserted `data-section="note"` on thin roots, contradicting brief criterion 1 and design corrections 3/4, and the fidelity CLI exited 1 on the duplicate note keys (B's evidence `check-review-b-thin-fixture-observations`). Repaired in two commits: A's test commit `test: repair the thin-build render proof` (fixture components now render ONE literal root element each with the component's own `data-section`, the note form is inner `<div>` markup in `SectionNote.astro`, assertions pin identity and state together and that `data-section="note"` never appears; the fixture copies the checked-in `kit/section-content.ts` verbatim; single-faq gains a features section proving heading+intro+item inside the thin root through the ref-derivation path verified against real extraction output; the prose member uses a two-paragraph intro, the only shape reaching two groups under the real grouping) and worker R1's docs commit `docs: repair the thin-note pattern` (d2d739a933 cherry-picked): the pattern now teaches the one-root rule with both enforcement lanes, inner-only shared markup, the fixture-exact 8 stacking utilities, the real `paragraphGroups` semantics with corrected examples, and a single-root canonical example; component-build item 7 and checklist sharpened. Evidence: `check-fix-fidelity-after-bun: 0` (fidelity passes on the repaired fixture components, was exit 1 before), `check-fixfinal-thin-build: 0`, `check-fixfinal-docs: 0`.

**Review-B F2 — unmarked prose joined note stacks.** Stacking utilities sat on both thin branches, so a prose-fallback root behind a note collapsed onto canvas with zero padding (B's computed-style evidence). Repaired: utilities exist only on the note-form branch in fixture and pattern; new Chromium assertions on the prose-faq route prove panel surface + positive padding + no marker. Violation demo: reintroducing the utilities on every thin root turns the assertions red (`check-fix-prose-break-demo: 1`); green after restore (`check-fix-build-committed: 0`, `check-fixfinal-thin-build: 0`).

**Review-B F3 — lanes disagreed on variant thin resolution.** Red-first test commit `test: red-first variant thin-resolution cases` (candidate lane pinned already-correct resolution both directions; coverage/thin-state red both directions) plus extraction fixtures `fail-template-thin-variant-undeclared`/`pass-template-thin-variant-declared` (red both directions). Worker R2's product commit `fix: resolve thin_form on the rendered image-variant entry in every lane` (3b39382877 cherry-picked): one `thinFormKeyOf` helper in section-contract.js used by all four JS lanes and mirrored in extract-template-family.ts, resolving the image-variant key regardless of build status. R2's documented judgment call: the implicit image slot a bare `variant: "image"` synthesizes is suppressed for members that render thin (0-1 members on a thin-declaring component) because the thin form carries no image — explicitly declared `images[]` slots still fold. Green: `check-fixfinal-gates: 0` (25/25), `check-fixfinal-extract: 0`. Typecheck repair: A's red-first map literal tripped TS2783 (`astroComponent`/`status` overwritten by the variant spread); restructured in `test: restructure the variant map literal` — no assertion or input changed.

**Review-B F4 — render proof defects.** Repaired inside the same test commit: kit helpers copied verbatim (the local reimplementation deleted), intro proven inside the single features root, pattern grouping example corrected by R1. One additional harness defect found and fixed while re-asserting: negative `slice` window starts silently emptied root windows when the root sits near the document top (JS slice semantics) — replaced with the clamped `rootWindow` helper, same intent.

### Criterion proof after repair (all on head `d2a8c79c85`)

- Criterion 1: `check-rebase-thin-build: 0` — identity+state+marker assertions, heading/intro/item in the thin root, prose fallback isolation, Chromium stacking proofs.
- Criterion 2: `check-fixfinal-gates: 0` — all verify-thin-state cases green including the two variant cases.
- Criterion 3: same run (25/25) + `check-fixfinal-extract: 0` + `check-fixfinal-checkmode: 0` + `check-fixfinal-heading: 0`.
- Criterion 4: unchanged lanes re-green: `check-fixfinal-heading: 0`, extract fixtures.
- Criterion 5: `check-fixfinal-docs: 0` + `check-fixfinal-spines: 0`.
- Regression battery: `check-fixfinal-readiness: 0`, `check-fixfinal-build-entry: 0`, `check-fixfinal-check-extracted: 0`.
- `akrogon verify` receipt: `verify leaf d2a8c79c85410656aed7abdc02afe2c905b151ce: green` (`implementation/check-cheap-1795629984001-2440711.log`).

### Refresh record (round 1)

Prior base `9fc908d221`, new base `b401e29b9c`; prior head `8a8bc989d0` (pre-rebase), new head `d2a8c79c85`. One conflict resolution in `shownErrors` keeping both the projection-skip and thin-skip lines; `check-rebase-gates-verify: 0` and `check-rebase-thin-build: 0` rerun on the resolved head.

### Known limitations additions

- The extracted-entries lane has no variant pin of its own (its resolution already followed the selected entry pre-fix and is now routed through the same helper); the candidate/coverage/derivation/gate pins cover the shared rule it now uses.
- The fidelity CLI check on fixture components is implement-time evidence, not a standing suite test — the one-root shape is additionally pinned by the identity assertions in thin-build.

## check.fix round 2 report

Round-2 boundary at repair start: bb88cc7ffb (e5f178c33 plus B's own F9 repair). Round-2 repair head after rebase: ed5bb8526c on rebased base c9ba63d77c.

### Wave 4

One wave, two independent workers (r3: guidance docs; r4: extraction derivation), disjoint paths. The A-side test work (fixture coexistence, foreground proof, check-mode regression fixture) was committed first in daf669bb36 with citations. Note for future rounds: workers created their worktrees with --force on the same branch and committed directly onto it; their commits were integrated by resetting the main worktree to the branch head rather than cherry-picking, which is equivalent here because the leaf branch is exclusively this leaf's.

### F6 repaired — the shared card is NoteCard, never comp-section-note

- kit/pattern-thin-note.md (worker R3, ed5bb8526c): every mention of the shared card is NoteCard.astro; the doc now carries the explicit coexistence rule — the shared thin card is not comp-section-note, the canonical comp-section-note keeps its own section root and {heading, body} contract, and both coexist in one project. component-build.md item 7 carries the same naming and coexistence clause.
- Fixture (daf669bb36): the inner card unit is NoteCard.astro; a standalone CompNote.astro implementing comp-section-note's canonical contract (its own data-section="note" root, heading over body) joins the composition; the empty member writes the note section, so the built page renders thin faq/features notes beside the standalone note. Assertions pin the coexistence: exactly one data-section="note" root on the page, on the standalone note, carrying no data-state and no data-thin-form.
- Fidelity proof (check-fix2-fidelity-coexist log, exit 0): the strict fidelity checker over the fixture's four component files plus a mockup carrying all four section keys reports 4 component sections with zero duplicate-key errors — the exact failure the round-1 guidance would have produced (B's evidence log check-recheck-b-thin-direct-note-fidelity) is absent. NoteCard.astro is in the same directory and correctly contributes no section root.

### F7 repaired — predecessor role-color overrides restored and proven

- kit/pattern-thin-note.md (ed5bb8526c): the stacking utility block carries the full fixture set including the five predecessor-side role remaps, with prose explaining the mechanism — the kit surfaceStyle sets --role-* inline per the composition surface, so overriding only the background leaves the predecessor rendering its old surface's foreground on the canvas.
- Fixture (daf669bb36): thinNoteClasses carries the predecessor remaps; the fixture CSS models the kit token surfaces (canvas dark foreground, panel light foreground) and the thin copy consumes var(--role-body). Chromium assertions on the empty-faq route pin: both notes compute rgb(34,34,34) body text on the canvas; the own-form trust beside them keeps the panel foreground rgb(238,238,238).
- Violation demo (check-fix2-f7-break-demo log, exit 1): stripping the predecessor role overrides from the fixture turns the assertion red — the first note computes rgb(238,238,238), reproducing B's exact defect. The failure is silent without the demo because both surfaces are background-only in the old assertions.

### F8 repaired — image validation independent of the thin exemption

- extract-template-family.ts (worker R4, 13b92ca893): thinValid keeps its design role (check-mode blanket true for the collection-blank exemption), but the implicit-image suppression now keys on a separate thinDeclared, true only when the thin-resolution key actually declares thin_form. A thin-eligible section whose component declares no thin form no longer loses its bare-variant image validation in check mode.
- Regression fixture fail-check-image-bare-variant (daf669bb36): bare variant:"image" hero in check mode must report IMAGE_ALT_MISSING. Red pre-fix (check-fix2-checkimage-red-first log, exit 1 — the suppression hid it); green post-fix (check-fix2-verify-checkimage log, exit 0).
- pass-template-thin-variant-declared stays green: declared thin members still suppress the implicit slot, because their thin form carries no image (round-1 judgment, unchanged). The fail-template-thin-variant-undeclared fixture still fails extraction for its expected blank-items finding; post-fix it additionally surfaces IMAGE_ALT_MISSING noise for the no-longer-suppressed bare variant — expected behavior, documented in report-r4, no fixture edit needed since the runner asserts inclusion, not exclusivity.

### Criterion proofs after round 2

Criterion 1: thin-build 5/5 (check-fix2rebase-thinbuild log) — per-root identity/state/marker assertions (B's own F9 repair), coexistence of the standalone note, intro inside the single thin root, canvas foregrounds on both notes beside the panel foreground on trust. Fidelity coexistence proof in check-fix2-fidelity-coexist.
Criterion 2: pattern guidance verified by hand and scan — zero SectionNote shared-card remnants, fixture-exact utilities (worker R3 programmatically compared 13 tokens character-for-character), coexistence rule present; thin-docs 14/14 inside check-fix2rebase-gates-verify.
Criterion 3: fail-check-image-bare-variant red-to-green above; thin gates, checkmode, heading-only, extraction fixtures all green on the final head (check-fix2rebase-gates-verify, check-fix2final-heading-checkmode, check-fix2final-check-extracted, check-fix2final2-extractpkg).
Criterion 4: composition-spine 105/105 plus extract-template-family-spine inside check-fix2final2-spines.

### Refresh record

Second refresh: main moved to c9ba63d77c (office-pages and competition-reads work); rebase of 23 commits was conflict-free. Revalidation on the rebased head: check-fix2rebase-gates-verify and check-fix2rebase-thinbuild. One battery invocation initially failed on wrong reconstructed paths (test file locations mis-cited, not test failures); corrected invocations are the fix2final2 logs.

### Known limitations after round 2

- The fidelity coexistence proof is implement-time evidence over extracted fixture components with a hand-written mockup, not a standing suite test; the standing proofs of coexistence are the thin-build dist assertions.
- fail-template-thin-variant-undeclared now carries IMAGE_ALT_MISSING noise beside its expected blank finding; the noise is correct behavior, and the fixture asserts inclusion only. Tightening it would require giving the variant fixtures valid image inputs (explicit slots with alt), which neither review round required.

## 2026-11-25 · check.fix · recovery after second red merge

No new leaf edits. Latest slot-B entry has no handoff to A: B fixed F10–F12, and the remaining T-H blocker belonged to main. Main commit `175c1bb938c281fe6fb7f81184e71cc435ffa3ff` writes the same facts after each T-H dispatch admission without changing an assertion. It is the only file change between the prior and new base.

- Last slot-B review: base `c9ba63d77ceab1edaef1d574643f307ce76a16bc`, head `8e23a3604c9b5efb88237e395b6034a79bc0fe52` (ready). B's merge repairs then brought the leaf to `7f163614d5eac155c6da37c378b93442b3dbbf04`.
- Refresh: rebased that head from `c9ba63d77ceab1edaef1d574643f307ce76a16bc` onto `175c1bb938c281fe6fb7f81184e71cc435ffa3ff`. All 27 patches are unchanged in the range diff. Handed-off base `175c1bb938c281fe6fb7f81184e71cc435ffa3ff`, head `8b090776f7ebe12aaaf469a63f3f8a5b80143250`. B's F10–F12 repair commits now read `88708bdf19`, `0280212fcc`, `8b090776f7`.

Second rejected merge: run `72f4e1df-faba-4fa0-a66c-499ee020553a` ran `bun run framework:verify` at base `c9ba63d77ceab1edaef1d574643f307ce76a16bc` and top `96ac12e50b26cd32c853a0398b87902612632f6b`. The build route guard rejected two slug-built routes (F12, repaired by B). T-H expected unit-outcome evidence and received `NO_LOG: log at … predates this run`; B reproduced the timing failure with a delay in `check-thin-second-red-main-log-age-1795634203342-2838231.log`. Full rejected run: `check-verify-1795634054580-2290805.log`.

On the handed-off base and head above, `check-thin-recovery-merge-repros-1795642041716-1855769.log` exited 0:
- `bun test --timeout=30000 --isolate ./.claude/hooks/tests/unit-verdict-blocks.test.ts`: 10 pass, including T-H.
- `bun test --timeout=30000 --isolate ./.claude/hooks/tests/playback-lane.test.ts ./.claude/hooks/tests/gate-route-binding-replay.test.ts`: 8 pass, covering the first red merge's F10 and F11.
- `bun test --isolate ./.claude/hooks/tests/build-routes.test.ts`: 10 pass, including the second red merge's F12.
- `bun run test:thin-build`: 5 pass, criterion 1. This is B's correction of the original `bun test --isolate ./.claude/hooks/tests/thin-build.test.ts` proof: the browser-free hooks directory cannot house the Chromium test. The configured command runs the same five cases from the Astro skill test directory. B's F10 evidence `check-thin-core-browser-equivalence-red-1795633501901-2124406.log` shows that removing the single FAQ state still fails the proof.

`check-thin-recovery-criteria-1795642123311-1872963.log` exited 0 on the same head: live route-binding list 20/20, planned thin-state/candidate/coverage/extracted-entry filters 9/7/6/3, check-mode 15/15, extraction fixtures and 54 Bun tests, docs 14/14, heading-only 15/15, spines 108/108 and extracted-entry fixtures. `akrogon verify` returned green for `8b090776f7ebe12aaaf469a63f3f8a5b80143250` (configured leaf check, `check-cheap-1795642107773-1899398.log`). No merge suite or paid run was launched. The generated-site and finished-site review readings remain outside this leaf's recorded proof as stated in the design.
