# Plan: satellite-spread-copy

Three independent changes to the satellite surface:

- **Directions spread**: `check-homepage-directions.ts` stops refusing on axis coverage, prints every axis's value counts for judgment, and `network-plan.md`'s pinned rule text follows.
- **Copy residuals**: the copy judge disposes residuals inside `copy-verdict.json`; `verify-network.ts` consumes the disposition into `copy-judgment-state.json` with no operator wait. `COPY_BOUND` and the decisions path (bound leftovers, voided accepts, stop, discard_state) stay operator-answered.
- **Caps**: `MAX_LABEL_LENGTH` (22) and the 3-line home display cap are deleted from source and writer text, and a new renderer release `1.18.0` freezes the cap-free parse.

Blocked-by satellite-prose-pins stands: this leaf's `chrome-label-context.test.ts` edit lands on that leaf's post-deletion file; the planned diff touches only the owner-case block, which prose-pins' own plan marks for deletion, so the rebase cleanup is mechanical.

## Decisions

- **D1 Spread counts replace the spread refusal.** `validateHomepageDirections` drops the lockup/pinning `<2 values` and `>floor(2n/3)` violation pushes and the per-kind arrangement spread pushes; the count maps stay computed and are exposed on the `valid:true` result as `axis_counts` (`{lockup: Record<value,n>, pinning: Record<value,n>, arrangements: Record<kind, Record<value,n>>}`). `main` prints them on exit 0: `axis lockup: integrated=2 separate=2`, `axis pinning: sticky=3 static=1`, `arrangements <kind>: grid=2 one-column=2`. Printed on every valid file regardless of size; the count is evidence for judgment, not a gate.
- **D2 Pinned writer text becomes a report note, not a rule.** `DIRECTION_SPREAD_RULE` → `DIRECTION_SPREAD_NOTE`: `the gate prints each axis value's site count as evidence for judgment; a concentrated draw is no longer refused`. `ARRANGEMENT_SPREAD_RULE` → `ARRANGEMENT_SPREAD_NOTE`: `the gate prints each page kind's arrangement counts across its sites as evidence for judgment`. `check-design-instructions.ts` keeps the same verbatim-pin mechanism on the renamed constants. `network-plan.md` rules 6–7 keep the declaration instructions (`lockup`/`pinning`/`arrangements` values and keys) and swap only the spread sentence for the note.
- **D3 Verdict findings carry the judge's disposition.** `CopyVerdictFinding` gains optional `disposition: {choice:'accept', reason:string, evidence:string}`. `loadCopyVerdict` shape-checks it when present (object, choice `accept`, non-blank reason and evidence strings; anything else `COPY_VERDICT_INVALID`). Only `accept` is lawful for a residual: `repair_again` needs an affected page by definition and `stop` is the operator's call, so the judge's one disposition is accept.
- **D4 Residuals consume the disposition into `consumed[]` — the residual disposition key.** A finding routing to no affected page with a disposition becomes a `ConsumedEntry` on the existing `consumed` key (schema: two new optional props `decided_by: 'judge'` and `evidence: string` on consumed items; absent `decided_by` reads operator, so old files stay valid). The entry carries `choice:'accept'`, the judge's reason/evidence, `bound_pages` from the finding's pages, and generation from the matched awaiting entry else `awaiting_generation++`; a changed judged entry voids it later exactly like an operator accept. A residual finding with no disposition halts `COPY_VERDICT_INVALID` — a malformed judge verdict, not an open question. Voided accepts merge into `awaiting` and still halt `COPY_RESIDUAL` until re-decided (judge re-presents the finding with a disposition, or an operator decision); bound records still halt `COPY_BOUND` and answer through the unchanged decisions file. `copyDispositions` filters `decided_by === 'judge'` out of the envelope: judge records live in the cycle state, `operator_dispositions` stays operator-only (`f.producer === 'operator'` is what `gate-repairs.ts` classifies as a disposition).
- **D5 Caps deleted; non-blank stays.** `chrome-copy.ts`: delete `MAX_LABEL_LENGTH`, `requireLabel`, the over-length halt; labels keep `requireNonBlankString` (blank still fails). `home-display-contract.ts`: delete the `lines.length > 3` halt; `lines` stays a required array of fields. `context-build.ts`: drop the `## Chrome facts` label-limit print and the `MAX_LABEL_LENGTH` import; the instruction-file splice stays. `fixture-ctx.ts labelOf`: drop the cap import and budget arithmetic; label = last-segment title-cased words + site id (still per-site unique, which is what the canned chrome needs).
- **D6 Renderer 1.18.0 is the new release; pins stay.** Bump `RENDERER_VERSION` to `'1.18.0'` in `render-sites.ts` and run `freeze-renderer.ts`, committing `renderers/1.18.0/` + `test/fixtures/renderer-expectations/1.18.0.json`. Resolution order is unchanged: `07-build/build-record.json` pins built sites, `00-network/renderer-upgrade.json` names upgraded ones, and only sites with neither take the new version — so already-built sites keep their frozen 22-char/3-line bundles until an upgrade intent, and the new release is the default for new sites only (answers the design's open question). `dev-render-satellite/SKILL.md`'s "New sites use 1.17.3" updates to 1.18.0.
- **D7 Writer text loses both caps.** `chrome-copy-instruction.md` line 28 drops the "at most the label limit printed" clause ("every label keeps the destination's meaning"). `repair-chrome.md` drops both label-limit mentions (over-limit bullet, "stay within the limits" → meaning rules). `display-copy.md` drops `lines` "at most three entries" ("any number of entries; zero is fine"). `repair-display.md` drops "with at most three lines". `quickref.md`/`SKILL.md` "up to three display lines" → "the display lines". `design-satellite-homepage/subroutines/units/site-design.md` "the sidecar's 0-3 lines" → "the sidecar's display lines". Last two are readers the design's owned list missed; noted for review.
- **D8 `site-design-constraint.ts` and `home-display.ts` need no edit.** Design's owned list includes the constraint library and the contract; inspection shows the constraint file carries no cap or spread text, and the 3-line halt lives in `home-display-contract.ts`. No product change there; noted for review.
- **D9 Judge-choice reading on criterion 2's record.** The disposition record takes function checks only: consumed entry exists with `choice:'accept'`, `decided_by:'judge'`, non-blank reason/evidence. No test asserts what the judge chose. The run the leaf makes anyway is the residual-disposition test; the implementation copies the fixture's `copy-judgment-state.json` into `implementation/` (or the report names the tmp path) so the reviewing seat can read the recorded choice.
- **D10 Waves.** U1 directions, U2 copy cycle, U3 caps+renderer: disjoint owned paths, no shared test resource, no ordering between them → one wave of three.

## Read-first paths

- `.claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts` — validator + printed output.
- `.claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts`, `subroutines/units/network-plan.md` — pinned rule text.
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — copy cycle (`COPY_CYCLE_FILE`, verdict parse, `applyCopyDecisions`, `routeCopyVerdict`, residual/bound halts, `copyDispositions`).
- `.claude/skills/write-satellite-content/subroutines/phases/verify.md` — judge's verdict shape and decisions doc.
- `.claude/skills/_shared/libraries/chrome-copy.ts`, `write-satellite-content/scripts/home-display-contract.ts` — the caps.
- `.claude/skills/dev-render-satellite/scripts/{render-sites.ts,freeze-renderer.ts}` — version + freeze.
- Tests: `design-satellite-homepage/test/{homepage-directions,design-instructions}.test.ts`, `write-satellite-content/test/{verify-network,chrome-gate,home-display,chrome-label-context}.test.ts`, `_shared/libraries/chrome-copy.test.ts`, `dev-render-satellite/test/home-display-render.test.ts`, `dev-render-satellite/test/fixture-ctx.ts`.
- Grounding: `docs/reference-index.md`, `learnings/LESSONS.md` (applied: leaf artifacts live in the registered checkout's `issues/` tree; `bun test` needs `./` prefix; `bun install` before tests in a fresh worktree).

## Interfaces

- `DirectionsValidation` valid arm gains `axis_counts` (D1 shape); `check-homepage-directions` CLI prints counts on exit 0.
- `CopyVerdictFinding.disposition` (D3 shape); `ConsumedEntry` gains optional `decided_by`, `evidence`; cycle-state `consumed` items gain the same optional keys (1.0.0 schema unchanged version — additive optional props on already-lenient items).
- `chrome-copy.ts` loses `MAX_LABEL_LENGTH`/`requireLabel`; `home-display-contract.ts` loses the 3-line halt. All five `MAX_LABEL_LENGTH` importers (context-build, fixture-ctx, two test files) updated.
- `RENDERER_VERSION` → `1.18.0`; `renderers/1.18.0/` + `renderer-expectations/1.18.0.json` committed.

## Units and waves

| Wave | Unit | Owns | Lands first |
|---|---|---|---|
| 1 | U1 directions spread | `design-satellite-homepage/scripts/check-homepage-directions.ts`, `scripts/check-design-instructions.ts`, `subroutines/units/network-plan.md`, `design-satellite-homepage/test/homepage-directions.test.ts`, `design-satellite-homepage/test/design-instructions.test.ts` | — |
| 1 | U2 copy judge disposition | `write-satellite-content/scripts/verify-network.ts`, `write-satellite-content/subroutines/phases/verify.md`, `write-satellite-content/test/verify-network.test.ts` | — |
| 1 | U3 caps + renderer release | `_shared/libraries/chrome-copy.ts`, `write-satellite-content/scripts/home-display-contract.ts`, `_shared/scripts/context-build.ts`, `dev-render-satellite/scripts/render-sites.ts` (version), `dev-render-satellite/renderers/1.18.0/`, `dev-render-satellite/test/fixtures/renderer-expectations/1.18.0.json`, `dev-render-satellite/test/fixture-ctx.ts`, `_shared/libraries/chrome-copy.test.ts`, `write-satellite-content/test/{home-display,chrome-gate,chrome-label-context}.test.ts`, `dev-render-satellite/test/home-display-render.test.ts`, writer docs: `subroutines/shared/chrome-copy-instruction.md`, `subroutines/targeted/{repair-chrome,display-copy,repair-display}.md`, `kit/quickref.md`, `write-satellite-content/SKILL.md`, `design-satellite-homepage/subroutines/units/site-design.md`, `dev-render-satellite/SKILL.md` | — |

U3's `fixture-ctx.ts` is imported by tests in other files but is U3-owned text; U1/U2 touch none of U3's paths. Serial-solo does not apply (wave holds 3).

## Test plan

Committed red on the leaf branch before product code. Edits to existing test files carry the `Test-Change` trailer.

- **U1**: `homepage-directions.test.ts` — rewrite the four spread-refusal cases into acceptance+counts cases: every-site-same lockup passes and prints `axis lockup: separate=10`; a value over the old cap passes and prints counts; the same for arrangement counts on a shared kind; a `<3`-site file still validates and prints. New: "two identical direction records and an invalid enum still fail" (fully-identical record pair plus `lockup:'floating'`, expecting both refusal classes). `design-instructions.test.ts` — repoint the two pin tests at `DIRECTION_SPREAD_NOTE`/`ARRANGEMENT_SPREAD_NOTE`.
- **U2**: `verify-network.test.ts` — new cases: residual finding with `disposition` exits 0, empty repairs, `consumed[0]` matches `{choice:'accept', decided_by:'judge'}` with non-blank reason/evidence and `awaiting:[]`; a verdict mixing a routed finding and a disposed residual routes the repair and consumes the residual in the same run; a residual without a disposition halts `COPY_VERDICT_INVALID`; a malformed disposition (blank reason) halts `COPY_VERDICT_INVALID`. `seedResidual` reworked: operator-decision tests re-seed through a `COPY_BOUND` awaiting entry (bound records are the remaining operator surface); the `COPY_RESIDUAL` replay test becomes a disposition-consumes-on-replay case; unanswered/voided/stop/discard tests keep asserting on bound or voided entries.
- **U3**: `chrome-copy.test.ts` — four-word label test loses cap arithmetic (uses a long label); the at-cap/over-cap test becomes "accepts a 30-char label"; blank-label case kept. `home-display.test.ts` — four lines accepted (flip the current rejection). `chrome-gate.test.ts` — a 30-char `nav_labels` entry passes `check-chrome-set`; a blank label still fails. `chrome-label-context.test.ts` — the `Label limit` print assertions and the patched-owner test are removed; the instruction-splice and base-build delta assertions stay (post-prose-pins file shape). `home-display-render.test.ts` — new criterion case: staged site with a 4-line sidecar and a 30-char chrome nav label renders through `renderers/<RENDERER_VERSION>/render.js`, asserting the fourth line and the long label in the output; the check scripts pass on the same fixture.

## Verification

| Criterion | Proof command | Sees | Size / rerun |
|---|---|---|---|
| 1 spread→counts, enums+dupes fail | `akrogon run-check --name c1-directions -- bun test --isolate ./.claude/skills/design-satellite-homepage/test/homepage-directions.test.ts` | exit/stdout of the real gate over a directions file; catches a spread refusal that still fires or counts that stop printing | seconds; on change to the validator or test |
| 1 pinned text | `akrogon run-check --name c1-instructions -- bun test --isolate ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts` | the doc-vs-export drift boundary | seconds; on change to constants or subroutines |
| 2 residual completes on judge disposition; COPY_BOUND halts | `akrogon run-check --name c2-copy-cycle -- bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts` | in-process gate runs over a fixture repo: state file, envelope, halts | minutes; on change to verify-network or cycle tests |
| 2 record (function checks only) | same run — asserts record shape, not the choice; choice reading per D9, else report states unproven | — | — |
| 3 caps dropped, blank fails | `akrogon run-check --name c3-caps -- bun test --isolate ./.claude/skills/_shared/libraries/chrome-copy.test.ts ./.claude/skills/write-satellite-content/test/home-display.test.ts ./.claude/skills/write-satellite-content/test/chrome-gate.test.ts` | the real parse and check-script boundaries | seconds |
| 3 renders on the new release | `akrogon run-check --name c3-render -- bun test --isolate ./.claude/skills/dev-render-satellite/test/home-display-render.test.ts` | the frozen `renderers/<v>/render.js` subprocess on the staged site | ~minutes |
| 3 context print removed | `akrogon run-check --name c3-context -- bun test --isolate ./.claude/skills/write-satellite-content/test/chrome-label-context.test.ts` | `buildContext` output on the real handoffs | seconds |

No `merge_checks` additions; the configured `cheap` check runs at verify as usual.

## Condition checks

- **C1 kept — invalid enum refuses**: case = existing "refuses an entry … carrying another value". Break: delete the `LOCKUP_VALUES` push → red (demoed below).
- **C1 kept — identical direction records refuse**: case = existing "refuses duplicate directions". Break: delete the normalized-direction push → red (demoed below).
- **C1 new — counts printed, no coverage refusal**: the new acceptance cases are themselves the deliberate break (fails while the spread pushes exist / no print); shown red at commit.
- **C2 kept — bound halts**: case = existing "third routed wave halts". Break: `COPY_CYCLE_ROUNDS_BOUND = 99` → red (demoed below).
- **C2 kept — unanswered/voided entries still halt**: case = existing voided-accept arm; break candidate: delete the `awaitingNow` `COPY_RESIDUAL` throw → that arm goes green-red (named, not demoed).
- **C2 new — no operator wait for a residual**: new consumption cases, shown red on the current residual-halt path.
- **C2 new — record exists with non-blank reason/evidence**: the malformed-disposition `COPY_VERDICT_INVALID` case is the break for the missing-record violation.
- **C3 kept — blank label fails**: case = existing blank-label test. Break: delete `requireNonBlankString`'s blank arm → red (demoed below).
- **C3 kept — headline non-empty fails**: case = existing home-display blank-headline test; break candidate: drop the trim check → red (named).
- **C3 new — 30-char label, 4 lines, new release**: new cases, shown red (parse refuses today; `renderers/1.18.0` does not exist yet).

## Catch gap (design's stated naming)

A cross-site defect confined to read-only peer pages is now caught only by the copy judge's recorded disposition — nothing mechanical re-checks a wrongly-accepted peer collision. The mechanical floor still emits verbatim cross-site repeats (`cross_site_sentence_repeat`, `chrome_copy_repeat`, `home_display_repeat`, headings, meta descriptions) before judgment, and bound/voided entries still halt for the operator. The judgment-level peer-only acceptance is the named gap.

## Notes for review

- Design's owned list omits `site-design.md` ("0-3 lines"), `chrome-copy-instruction.md`/`repair-chrome.md` ("label limit"), and `dev-render-satellite/SKILL.md` ("New sites use 1.17.3"); each carries a stale claim this leaf makes false, so D6/D7 include them as readers.
- Design's owned list includes `site-design-constraint.ts`; it carries no cap or spread text (D8).
- `decisions_json_path` stays: it answers bound, voided, stop and discard_state entries, not fresh residuals.
- `ConsumedEntry.snapshot_reference` for a judge accept follows the existing `ref`-index convention (verdict index; kept findings carry their snapshot index).
- Model-facing inputs changed by this leaf, for the report under standing-design's recorded-output rule: `network-plan.md` spread text, `chrome-copy-instruction.md`/`repair-chrome.md` label text, `display-copy.md`/`repair-display.md` lines text, `verify.md` verdict shape (`disposition`), `context-build.ts` chrome-writer section. Replays consuming these re-read the new text; nothing is re-recorded under this leaf.

## Red runs (test layer on the pre-product tree, 2026-11-17)

Test layer = the eight touched test files plus `fixture-ctx.ts`, `renderer-expectations/1.18.0.json`, the seed chrome lengthening, and `chrome-pre-cap.json`; product files held at HEAD.

- `c1-directions`: 7 fail — the six new acceptance+counts cases (spread prints not yet emitted; refusal still fires) plus the `<3`-site case: `(fail) a 10-site file where every site declares separate passes and prints the axis counts` and siblings. `bun test … exit 1`.
- `c1-instructions`: 3 fail — `Expected: "string" Received: "undefined"` reading `DIRECTION_SPREAD_NOTE`/`ARRANGEMENT_SPREAD_NOTE` (constants absent at HEAD).
- `c2-copy-cycle`: 8 unique fails — every disposition path: `criterion 3 … completes with it`, `mixing a routed finding and a disposed residual`, `malformed disposition`, `criterion 5 un-disposed`, and the three replay-disposition cases; `seedBound` halts `COPY_RESIDUAL` (not `COPY_BOUND`) at HEAD so the seeded-accept arms fail too.
- `c3-caps`: 3 unique fails — `parseChromeJson accepts a label past the retired length cap`, `four lines validate`, `labels past the retired character cap passes` (the cap and the 3-line halt still live).
- `c3-render`: fails before render — `CHROME_COPY_INVALID: site-1 /plumbing-installation-services nav_labels: … label over 22 chars: 30`; the frozen-bundle assertions never reach 1.18.0 (not yet released).
- `c3-context`: 3 fail — `prep no printed character limit` / `chrome batch no printed character limit` / the instruction still prints the label limit at HEAD.

Deliberate-break demos (temporary edits, discarded): enum refusal — deleting the `LOCKUP_VALUES` push reddens `refuses an entry … carrying another value`; duplicate-record refusal — deleting the normalized-direction push reddens `refuses duplicate directions`; bound halt — `COPY_CYCLE_ROUNDS_BOUND = 99` reddens the third-wave bound case; blank label — deleting `requireNonBlankString`'s blank arm reddens the blank-label case.

## check.fix plan corrections (merge-reject round)

**D5 correction:** labelOf keeps a cap. The plan said the fixture helper
loses the cap as evidence the rule is gone; merge review M1 showed every
canChrome consumer renders through frozen bundles that still enforce the
22-char cap inside their frozen closure. labelOf's budget arithmetic is
restored with the retired cap inlined (`legacyCap = 22`), documented as
compatibility for old renderers, not a live rule.

**D3 correction:** the checked-in long-label record moves off the shared
seed. Seed `04-content/chrome.json` reverts to the ≤22 label; the
30-character record becomes `seed/sites/site-1/chrome-long-label.json`,
staged by the two criterion-3 frozen-render tests only (merge review M2).
The criterion-3 gate test never read the shared seed (own override).

**Repair context:** writer-contract-context's byte-equal set drops the
prep route and chrome repair batch — chrome writers this leaf changed
(merge review M3); their new shapes are asserted in
chrome-label-context.test.ts, which also carries the base-build shim the
missed reader now mirrors.
