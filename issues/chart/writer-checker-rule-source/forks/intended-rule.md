# Intended rule: where the writer's instructions and the script differ

## Question

Four places were found where the instruction text and the script say different things. One is settled by an earlier decision and is a carry. Three stay open.

Q1. Menu label word count. `write-satellite-content/subroutines/shared/chrome-copy-instruction.md` says "Every label is 1-3 words and at most 22 characters", and the chrome repair brief carries `min_words: 1, max_words: 3`. No script checks the word count. `_shared/libraries/chrome-copy.ts` `requireLabel` checks the 22 characters only.

- 1a The word rule is deleted from the instruction, the repair text and the repair brief. The 22-character cap stays and is printed from code. "The label still describes its page" stays as advice.
- 1b The script enforces it: a label of more than 3 words is refused.
- 1c The word rule stays as advice in one place, never refused.

Q2. Draft slug. `write-satellite-batch/SKILL.md` `## Work` lists the evidence draft fields without `slug`. `write-satellite-content/scripts/assemble-page.ts` refuses a draft whose `slug` differs from the unit's (`evidence_slug_mismatch`).

- 2a The script sets it. Assembly takes the slug from the brief, the writer writes none, and the draft comparison goes. `verify-network.ts` `checkPage` still rejects saved evidence that belongs to another page.
- 2b The writer is told to write the slug and both checks stay.

Q3. Hub children. `targeted/page-kind-topic_hub.md` and `page-kind-topic_cluster.md` say each child is linked exactly once with its title as the link text. `verify-network.ts` `checkPage` refuses only a child that is not linked at all (`hub_child_link_missing`).

- 3a The text follows the script. Every child page is linked. How often and with which words is the writer's choice.
- 3b The script follows the text. A child linked twice, or with other words than its title, is refused.

### Carries

- Settled, not asked: citation credit. The three "Citation rule, literal" blocks omit the third-party-host case, the heading-credit exception and the name-digit exception that the checker holds since claim-gate-scope (#554). The code follows that recorded decision, so the text is the stale side and P6 corrects it. Under check reduction 4a the line "Never print a raw URL" in those blocks stops being a mandatory rule.
- Check reduction Taken (forks/check-reduction.md): a rule a leaf touches first earns its place. The keep test is the operator's decision of 2026-10-16: a blocking check names the outcome it prevents and one valid variation it accepts, and the operator decides every change to what blocks. A retired refusal goes with its finding, remedy and mandatory wording. No keep-test checker is added.
- Scope Taken (forks/scope.md): existing contracts settle the intended rule first, the operator is asked only what stays open. The 22-character label cap stays, and the word count does not become a new refusal by accident.
- Transport Taken (forks/transport.md): values that live in code are printed by the context builder from the owner's export, common prose lives in one injected file, unit facts stay in the brief.
- Earlier lock: the 22-character cap exists because measured header offsets depend on it (satellite-check-latitude, content-caps).
- Signposts (forks/signposts.md `## Taken`), including the operator's direction of 2026-11-11.
- Related fork paths: forks/scope.md, forks/transport.md, forks/check-reduction.md. B's rebuttal on the slug: slots/check-reduction-rebuttal-B.md, section 1.
- Operator corrections: none for this fork.

## Findings

Full exchange: slots/intended-rule-A.md, slots/intended-rule-B.md, slots/intended-rule-merged.md, slots/intended-rule-rebuttal-B.md. A and B picked 1a, 2a and 3a independently. Skill paths are under `.claude/skills/`.

Research, all tier better-than-training, inspected 2026-11-11 at `d41fd0ce3f`:

- Q1. `_shared/libraries/chrome-copy.ts` `requireLabel` measures characters only. `write-satellite-content/scripts/verify-network.ts` `repairBrief` writes `min_words: 1, max_words: 3` into the chrome repair brief, no code reads them and one test asserts the object. The 22-character cap is read by `dev-render-satellite/scripts/measure-header-offsets.ts`, whose fixture labels are sized to `MAX_LABEL_LENGTH`. Nothing measured depends on words (B). Authority for the cap: A's autopilot correction of 2026-10-24 (satellite-check-latitude, content-caps), kept by the operator in this chart's scope Taken on 2026-11-10. What it changed: the word rule has no reader, so option 1b would be a new refusal with no consumer.
- Q2. Readers of the slug (B, two spot-checked by A at `finalize-network.ts:164,403`): `assemble-page.ts` `assemble` compares the draft slug with the unit's, spreads the raw draft into the final evidence and validates it against `data/page-evidence.schema.json`, which requires `slug`. `finalize-network.ts` `main` reads an unassembled draft's `doc.slug ?? filename` before assembly to pick the brief and body paths. `finalize-network.ts` `loadSite` keys saved evidence by `doc.slug ?? filename`. `verify-network.ts` `checkPage` compares saved `evidence.slug` with the manifest slug. The renderer and audit use page, sitemap and manifest identities. No writer text names `slug` as a draft field. No earlier decision assigns the draft slug. B's free probe on a temp copy of the assembler (4 tests, 15 assertions, temp folder deleted): a legacy draft passes, an omitted slug fails before and passes after, a stale slug is overwritten, a stale judgment hash still fails. The finalize route was inspected, not run. What it changed: 2a names two runtime changes, not one.
- Q3. `verify-network.ts` `checkPage` compares a set of body target paths with the sitemap children. The renderer builds its own title-labelled child list from the sitemap (`dev-render-satellite/scripts/site-package-render.ts` `packageItemsHtml`) and the child schema from the sitemap (`site-dist.ts` `fillSchemaPayload`), both separate from body links. The audit reads reachability (`link-payload-core.ts` `evaluateSiteReachability`) and counts client links only. B's free reachability probe accepted repeated links and other words and rejected an unreached child. Authority: `issues/closed/satellite-plan-fit/hub-child-links/` requires coverage (A under autopilot, 2026-10-17) and neither file requires a count or the title text. What it changed: a body-only count rule would not give one rendered link per child, since the renderer adds its own list.
- Citation credit carry confirmed by both slots. The decision is A's autopilot pick of 2026-11-05 (`issues/closed/claim-gate-scope/inline-claim-credit/design.md`), not operator words. Limits for P6's text (B): Google-form bindings need profile credit, other bindings name their source host, heading figures need a resolved binding and a matching credit in the section, name masking is no general exemption, and page-level Source stays accepted without being offered as new guidance.

Rebuttal (B), three points, no disagreement:

- 1. The smallest change for 2a is two runtime changes: `assemble` writes the slug from the brief after the draft spread, and `finalize-network.ts` `main` picks an unassembled draft's brief from its file name. `loadSite` stays. The required `slug` member leaves `EvidenceDraft` and the draft instructions follow. The final-evidence schema's required slug and `checkPage`'s mismatch finding stay. The leaf proof runs the real finalizer with an old saved draft and with a slug-free draft.
- 2. Two unasked questions are deferred, accepted by both: whether the renderer's generated child list alone satisfies hub coverage (a named candidate for framework-check-review), and `dilutor_link_duplicate`, which still meets the keep test if a leaf touches it and then goes to the operator by name.
- 3. Only 2a removes an existing script refusal. 1a and 3a change mandatory writer text with no change to what a script accepts. That does not prove writer or reviewer behavior stays the same, so the changed text is covered by the leaves' dispatch proof.

Standing disagreements: none.

## Taken

Operator, 2026-11-11 (door pane t3k), verbatim, after the round was shown twice (the second time in simpler words on the operator's "elid"): "1a | 2a | 3a"

- Q1: 1a. The 1 to 3 word rule for chrome labels is deleted from the instruction, the repair text and the repair brief. The 22-character cap stays and is printed from code. "The label still describes its page" stays as advice. Foreclosed: a word-count refusal, the word count kept as advice.
- Q2: 2a. The script owns the draft slug. The writer writes none and the draft comparison in assembly goes. Foreclosed: telling the writer to write the slug.
- Q3: 3a. The hub text follows the script. Every child page is linked. How often and with which words is the writer's choice. Foreclosed: refusals for a repeated child link or link text that differs from the title.

Carry, not asked: citation credit. The code follows the claim-gate-scope decision (A under autopilot, 2026-11-05) and P6 corrects the stale text within the limits recorded in Findings. The operator was told in the round's challenge check that this rests on an autopilot pick and did not ask for it to be put as a question.

Binding avoidance mechanisms of the chosen options, carried into each affected leaf:

- 1a: the word rule leaves `chrome-copy-instruction.md`, `repair-chrome.md`, `verify-network.ts` `repairBrief` (`min_words`, `max_words`) and the test assertion on that object in one leaf (P4), so no copy keeps stating the old rule.
- 2a: two runtime changes. `assemble-page.ts` `assemble` writes `slug` from the brief after the draft spread, and `finalize-network.ts` `main` picks an unassembled draft's brief from its file name. `finalize-network.ts` `loadSite` stays. The required `slug` member leaves `EvidenceDraft`. The final-evidence schema's required `slug` and `verify-network.ts` `checkPage`'s `evidence_slug_mismatch` with its remedy stay.
- 2a: the leaf proof runs the real finalizer with an old saved draft that carries a slug and with a draft that carries none. Both pass, with no migration.
- 3a: `hub_child_link_missing`, the brief's `children[]` and the repair remedy stay. The text keeps naming `children[]` so the writer uses the given urls.
- 1a and 3a change mandatory writer text with no change to what a script accepts. The changed text is covered by the owning leaf's dispatch proof inside the chart's USD 3 cap, each run named to the operator first.

Recorded, not decided: whether the renderer's generated child list alone satisfies hub coverage (candidate for framework-check-review), and `dilutor_link_duplicate`, which meets the keep test if a leaf touches it and then goes to the operator by name.

Correction 2026-11-11, handoff review, operator verbatim "1a | 2a |" (forks/paid-proof.md, C4): the last binding line above changes. 1a and 3a change mandatory writer text and no script acceptance, so each is proven free: the real context builder shows the corrected text reaches the create and repair writer once. Neither has a paid run. The paid runs of this chart are the two named in forks/paid-proof.md.

Correction 2026-11-11, charting observation: the Findings name `measure-header-offsets.ts` as an importer of the label cap. No such file exists at `d41fd0ce3f`. The importers of `MAX_LABEL_LENGTH` are `verify-network.ts`, `dev-render-satellite/test/fixture-ctx.ts` and `chrome-copy.test.ts`. The Taken answer is unchanged.
