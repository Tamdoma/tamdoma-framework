# Slot B leaf review

Draft paths below are relative to `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/bw/`. Evidence paths are relative to the repository unless absolute.

## landing-capture

**F1. Stop on unresolved drafts, including AMBIGUOUS.**

Draft: `landing-capture/brief.md:4`, `:11`, `:12`; `landing-capture/design.md:47`.

Evidence: `.claude/hooks/infrastructure/handoff-resolver.ts:1034` returns AMBIGUOUS ahead of MISSING, so a draft with both ambiguous and missing fields reports AMBIGUOUS. The proposed MISSING-only launch stop permits this unresolved draft to reach the session launcher. Merely obtaining every key from the resolver does not establish that it resolved the required inputs.

Change wanted: require a RESOLVED draft before launch, after applying the recorded operator values through the supported resolution boundary. Name unresolved fields and launch no session for either MISSING or AMBIGUOUS. Add this refusal to the done-criteria. Keep the base copy-prep failure as the historical reproduction, but use deliberately unresolved inputs for the durable machinery refusal proof so the producer fix does not remove it.

## receiving-contract-draft

**F2. Renaming the model procedure's inputs does not waive the real-call requirement.**

Draft: `receiving-contract-draft/design.md:36`, `:40`, `:50`.

Evidence: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md:15` requires a real call through the consumer and checks when a prompt changes. `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md:68` uses `ia_pages` to derive SECONDARY units, and `:302` passes it to Gate 12. These are executable model instructions whose meaning must change from the old name to a file read through `ia_path`. Resolver admission alone does not execute either instruction.

Change wanted: remove the no-live-run exemption. Give this leaf a real website composition consumer run covering the renamed prep/finalize inputs and their actual gate calls, with a fresh recording and the property proved. Name an existing capture path that can run it, or put any missing machinery in a prerequisite and add that dependency. Update readiness and the done-criteria accordingly. The separate landing-route recording cannot establish that the website procedure reads the renamed input correctly.

## landing-copy-sequence

agree

## landing-census

**F3. Define how the native variant bundle becomes selected variant pages.**

Draft: `landing-census/brief.md:4`, `:13`; `landing-census/design.md:34`, `:41`.

Evidence: `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md:567` produces headline and CTA alternatives together in `landing-page-variants.md`, not separate complete variant-page files. `:752` and `:753` make composed variant pages conditional on use. `.claude/skills/dev-build-astro/subroutines/prep/offer-reservation.md:25` requires variant IDs, each with its own route. The cited happy recording has no `landing-page-variants.md`; its provenance is `.claude/hooks/tests/fixtures/client-voice-spine/landing/happy/meta.json:3`.

Change wanted: settle the census input/output contract for selected variant IDs and their base-copy overrides, including which existing input selects the variants to publish. Specify how the native alternatives bundle supplies those values and how composition and later reservation receive the same IDs. Do not equate each headline/CTA alternative or the bundle file itself with a published page. Make the synthetic positive variant case use that native bundle contract. If this requires the copy producer to change its output, assign that change and the resulting dependency explicitly instead of leaving independent leaves to invent incompatible shapes. Preserve the valid empty selected-variant scope.

## landing-copy-verify

**F4. The repair criterion lacks the runtime adapter and the second writing-route consumer.**

Draft: `landing-copy-verify/brief.md:12`; `landing-copy-verify/design.md:39`, `:43`, `:45`.

Evidence: `.claude/skills/test-verify/SKILL.md:249` runs the repair epilogue only for phases registered in the adapter. `.claude/skills/_shared/scripts/gate-repairs.ts:20` omits `copy-verify`, and `:88` and `:118` reject unknown routes. Editing the coverage procedure alone therefore cannot emit the intended native repair dispatch. Also, the writing route runs `proper-noun-consistency` (`test-verify/SKILL.md:124`). Its repair mapping still requires write-content manifest/assignment units (`test-verify/subroutines/verify/proper-noun-consistency.md:72`) and declares findings without those units unmappable (`:74`).

Change wanted: assign this leaf the runtime repair adapter and the necessary dispatch/receiver bindings for landing page-and-section findings, plus the landing branch of `proper-noun-consistency`. Define how both writing checks use native evidence and identify the landing repair target without inventing a writer manifest or batch units. Extend the done-criterion to cover an actual failing landing check reaching an accepted write-draft-landing-copy repair handoff, including a proper-noun finding. If accepting that handoff needs a writer change, put it in landing-copy-sequence and add the dependency. Preserve the existing website repair path.

## landing-composition

**F5. Gate 12's promised census input has no implementation owner.**

Draft: `landing-composition/design.md:52`, `:54`, `:56`.

Evidence: `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js:178` accepts an optional IA path but no census input. It discovers routes only from writer frontmatter (`:228`, `:232`) and IA (`:236`, `:238`), and skips route-to-fragment inventories for pages without a route (`:245`). The real landing copy begins with a Markdown title, not route frontmatter (`.claude/hooks/tests/fixtures/client-voice-spine/landing/happy/artifacts/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/landing-page.md:1`). The caller at `subroutines/finalize/composition-validator.md:302` likewise passes no census. The owned surfaces name only that validator's Gate 0 inputs.

Change wanted: explicitly own the Gate 12 checker and its caller's landing binding. Feed the shared census's page, route and section identities into the actual checker so it can resolve landing links and fragments without IA or fabricated frontmatter. Add a done-criterion that a known landing/legal route resolves and a broken relation fails through Gate 12, while the website path retains its behavior. A statement that Gate 12 “gets the census routes” is insufficient without this reader boundary.

**F6. Pre-reservation route authority and the empty-variant consumer must be included.**

Draft: `landing-composition/brief.md:4`, `:13`; `landing-composition/design.md:52`, `:62`.

Evidence: `.claude/skills/dev-build-astro/subroutines/prep/offer-reservation.md:48` places reservation in the later extraction-prep route. The executable route construction is private to `dev-build-astro/scripts/reserve-offer.ts:72`, with the base, variant and legal routes at `:74`, `:79`, `:80`. That same consumer rejects an empty variant list at `:108`, contradicting the chosen valid empty scope. No leaf currently owns this downstream rejection.

Change wanted: settle the pre-reservation route source now. Have composition and reservation share the existing offer-route calculation, supplied with the bound offer slug and the selected variant IDs from F3, without making composition reserve an offer or creating a second registry. Add the required reservation surfaces to this leaf's ownership and allow zero variants to retain the base/legal routes. Require the base-only result to remain valid when passed to reservation, not merely inside the composition census.

## producer-walk-check

**F7. Composition admission is weaker than the agreed combined consumer proof.**

Draft: `producer-walk-check/brief.md:14`; `producer-walk-check/design.md:35`; related `landing-composition/design.md:46`, `:60`.

Evidence: `issues/chart/blueprint-walk/forks/walk-sensor.md:19` requires fresh prep/execution outputs through the landing composition consumer. The criterion instead stops at admitting their census. The composition leaf independently captures against the old happy copy, whose metadata explicitly records the campaign-brief-as-wireframe workaround (`.claude/hooks/tests/fixtures/client-voice-spine/landing/happy/meta.json:14`). It has no dependency on the leaf producing corrected copy. Its output therefore cannot automatically be treated as a recording of composition consuming that corrected copy.

Change wanted: make landing-composition depend on landing-copy-sequence and use that leaf's fresh outputs in its composition capture, retaining the documented provenance of any independently recorded component input. Change the combined criterion to replay that recorded composition output through the real composition consumers and gates against the same fresh copy/census, checking the selected pages and section order. Record and verify the input provenance that joins the stages. Admission remains one step, not the composition proof. Keep producer-walk-check deterministic and reuse these recordings without another model run.
