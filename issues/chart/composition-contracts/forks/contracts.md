# Contracts: composition-contracts

## Question

This round settles how each of the four reports gets fixed, where each fix sits, and which recordings go stale. It comes now because the map found one structured phone record, three writers of image paths, and a second reader of the family key, which change the obvious ports.

### 1 · Where should the phone checker get the list of correct phone numbers?

The composition checker (a script that reads each planned page and flags wrong values) compares every phone on a page with one number the agent types as `--phone`. Contact and locations pages that show two offices fail on the second office's real number. The offices' phones already sit in a structured file, `facts/gbp-profiles.yaml`, which the page writer already copies from.

Research: better-than-training · `admin-add-business-records/scripts/business-facts.ts` `readGbpProfiles`, `write-content/subroutines/prep/extract-unit-specs.md` "Office phones", `check-candidate-bindings.js` flag loop, read 2026-11-21 · the checker can read the same office record the writer used · it removed the agent-typed comma list from the options.

- **1a (recommended)** The checker reads the office phones from the record when given the business folder, adds the one main number from `--phone`, and fails any phone outside that set. The record alone turns the check on. Writer and checker use one source.
- **1b** Same, but when the record exists the `--phone` number is ignored. A correct main number that no office row holds (a toll-free line) fails, and nothing in the build can fix it.
- **1c** Buffalo's port: the agent types every allowed number, comma-separated. The agent that wants the finding gone writes the list.

How to choose: 1a is safe for every business shape. Pick 1b only if every main number is always an office phone.

Pitfalls avoided: a third number no record holds fails (done-criterion); an absent record keeps today's one-number check and a broken record stops loudly (done-criterion); one-number findings keep today's text (done-criterion); the right office on the right page stays unproven, a stated limit.

### 2 · Where should a page image chosen from the approved mockup be resolved?

A page plan names an image by path. Buffalo's plan named the managed photo copy, which is byte-identical to the copy inside the approved mockup bundle, and the media publisher (the build step that copies images into the site) refused it two phases later. Three writers produce such paths: mockup enrichment, the direct-mode media input, and the missing-slots repair.

Research: better-than-training · `site-media-publisher.ts` reviewed branch, `image-slot-assignment.ts` assign and check (`reviewed` exempt from `shared_identity`), `mockup-bundle.ts` `stageMockupBundle`, `targeted/missing-slots.md`, read 2026-11-21 · the photo record names each managed copy with its hash · it ruled out relabeling in the assigner.

- **2a (recommended)** The publisher accepts a path the photo record names exactly, with the hash that record holds for it, and publishes that recorded photo; anything else still stops by name. Fixes all three writers, no instruction change, no stale recording.
- **2b** Tell the page composer to write the bundle copy's path. Fixes one writer of three and changes the composer's instructions, so four recordings go stale.

How to choose: 2a fixes the whole class. Pick 2b only when the published bytes must be the bundle's copy even after the photo record changes.

Pitfalls avoided: hash meaning differs for source and derivative paths (one done-criterion each); unrecorded paths and hash drift still fail (done-criterion); a photo re-encoded after mockup approval publishes the current recorded copy, a stated limit of 2a (B's case).

### 3 · What names a page family?

A family is one template file and the pages it serves. The family resolver (the script that assigns each page to one template) keys families by the template's type, and the plan now writes several templates of one type, so 65 of 123 Buffalo pages vanished from its output and the image assigner gave templates the wrong page lists.

Research: better-than-training · `family-membership.ts` `loadCompositions`, `resolveFamilies`, `image-slot-assignment.ts` assign, `page-assembly.md` step 2, `compute-content-batch-assignments.md` Step 1, `dev-build-emdash` `route-families.ts` and `build-seed.ts`, read 2026-11-21 · the file basename equals the planner unit id and is unique · it kept the type as a label and left the EmDash builder out.

- **3a (recommended)** Key families by the template file name; keep the type as a label; the image assigner joins each template on its own file; page assembly's route parameter sentence names the key. The EmDash builder keeps its own type buckets, recorded for a future report.
- **3b** Rename the type field everywhere so every reader must change, EmDash included. Wider than the report.
- **3c** Refuse two templates of one type. Refuses plans the planner writes on purpose.

```text
3a                         3c
templates/                 templates/
 service-location.json      service-location.json
   -> family service-       service-location-
      location (29)          sanborn.json
 service-location-           -> STOP: two files
   sanborn.json                 share a type
   -> family service-
      location-sanborn (6)
```

Pitfalls avoided: a page in two files still fails naming both files (done-criterion); every existing recording keeps its keys because each file name equals its type there (done-criterion: replays pass unchanged); a consumer built on the old keys rebuilds after the framework update, named in the finding line (signpost 6a).

### 4 · When should the checker treat a section as a form?

The checker decided "form" from the component's whole prop list, so every hero with optional form props failed on the props its page never shows (147 false findings). The lead agent decided to read form-ness from what the section shows and delete the prop-list sweep.

Research: better-than-training · `candidate-binding.js` `checkBinding` CTA rule, `component-loader/index.js` `required` flag, read 2026-11-21 · the sweep is the only rule that catches a required form prop the section leaves empty · it narrowed the lead agent's deletion.

- **4a (recommended)** Form-ness comes from what the section shows or binds; the sweep stays only for props the component marks required. Optional unshown props pass, required ones still fail.
- **4b** Delete the sweep, the lead agent's pick. A required `action` the section omits passes with nothing else to catch it.

Pitfalls avoided: an optional unshown pair gives 0 findings, a shown blank submit label fails, a required unbound action fails, and a formless binding of a form-capable component takes the link rules (done-criteria).

### 5 · How should a link to a missing on-page target be caught?

A cta links to `#inspection-form` on a page whose hero renders no form. Nothing checks this on the built site; the planning check counts every id the component could render.

Research: better-than-training · `verify-href-gate.js`, `lib/link-resolution.js` `hrefTarget`, `post-build-gate.md` remediation table, read 2026-11-21 · no built-output check reads element ids, and the href repair row sends the fix to the link, wrong for a target that never renders · it added the remediation row.

- **5a (recommended)** The existing link gate (`href-gate`) fails a fragment whose id is absent from the page it resolved, and a new repair row sends the fix to whoever owns the missing target: the page plan or the link.
- **5b** Buffalo's hunk alone. It skips trailing-slash and rewritten pages and keeps the old repair row, so the repair edits data and the finding returns.

Pitfalls avoided: `#` and `#top` pass, `#main` must exist, a target rendered only in the browser counts as missing and the rule says targets are server-rendered, grouped failure lines stay, EmDash server pages are skipped as a stated limit (done-criteria and design lines).

### 6 · How do the leaves split and which recordings go stale?

Research: better-than-training · `.claude/hooks/tests/fixtures/composition-spine/recordings/{stage-2,finalize,landing/finalize}` contain the Gate 13 text; held drafts in `issues/chart/assembly-finalize/slots/leaf-drafts/assembly-recordings/`, read 2026-11-21 · three held re-record drafts cover the stale families · no new re-record leaf.

- **6a (recommended)** Five leaves under four owners, no order between them. The held composition-spine re-record grows to stage-2, finalize and landing finalize, blocked by the phone leaf and the family leaf; the held schema-spine re-record waits on the family leaf; the held gate-route-binding re-record waits on the fragment leaf. All stay held on needs row N1.
- **6b** One leaf per report: #748's two outcomes share one leaf and cannot be checked apart.

Pitfalls avoided: re-records run only under an approved grant, each stage at most 2 attempts; stage-2 records before stage-6 because stage-6 reads its output.

Reply `1a 2a 3a 4a 5a 6a`, or a numbered free-text answer.

Challenge check: B holds 2b (the approved bytes should be the bundle copy) and 1b (a typed main number could approve a wrong one); D holds 1a, 2a and 4a. A practitioner could say 2a widens the publisher; the answer is that it accepts only a path the photo record names with its recorded hash, which is the pool's own provenance. B also asks to correct the batch-assignment label "template type name"; A leaves it, since the operative line there already takes the family name from the resolver's key, and the edit would stale client-voice recordings no chart holds.

### Carries

- Signposts (forks/signposts.md): 2a, 3a bounded by 4a, 5a, 6a; N1 corrections 2026-11-20.
- #748 lead-agent decisions (INTAKE.md) as the starting recommendation for Q4 and Q5; `Not in scope:` a composition-time variant-aware anchor check.
- Extraction-lane leaves own `looksLikeRef` (`path-like-copy`), `sectionComponent` use (`variant-component-lookup`), `componentPropsFor` forms (`loader-props-forms`), blank-shown in the entry checker (`shown-rule-one-definition`).

## Findings

- Maps: slots/map-A.md, slots/map-B.md, slots/map-D.md; merged slots/map-merged.md; rebuttals slots/map-rebuttal-B.md, slots/map-rebuttal-D.md (2026-11-21).
- Q1: structured office phones in `facts/gbp-profiles.yaml` (B,D); Buffalo's list passes a third number once typed (B ran it); Buffalo's notes used different lists per file (D). Union versus record-wins: B and D disagree (rebuttals).
- Q2: three writers (D; direct-mode writer is declared, not observed, D rebuttal); `reviewed` exempt from `shared_identity` at `image-slot-assignment.ts` check (A verified); `containedIdentity` also filters reviewed assignments in the publisher's bundle-closure step (A verified, must be read). B keeps 2b for the re-encode sequence.
- Q3: `image-slot-assignment.ts` assign joins on `templateType` (A,B,D); `page-assembly.md` step 2 parenthetical defines the route parameter from `templateType` (A,B,D); compute-content-batch-assignments.md Step 1 label (B); the label and page-assembly line deliver to many recordings (A grep). EmDash keeps its own type buckets (A read, D withdrew L4).
- Q4: required flag from `component-loader` `tsTypeShape`; no other required-prop rule besides hrefs (A grep, D).
- Q5: no built-output id check (A,B,D); repair row (D R22); trailing slash and rewrites (B,D); `client:only` (A,D); EmDash server pages skipped (D R25).
- Q6: held drafts and their blocked-by (A read); declared-surfaces `composer` holds no Gate 13 text (A, D withdrew).
- Recorded only: `SITE_MEDIA_DERIVATIVE_MISSING` names no producer skill (D Q3); Gate 0 stderr versus stdout (D Q5); a structured main-contact record (D Q6); EmDash shared-type collision (D).
- Final-shape checks: slots/contracts-final-shape.md; slots/final-check-B.md (F1 to F7), slots/final-check-D.md (C1 to C8), 2026-11-21. All adopted as corrections in Taken; D found L3 has no defect.

## Taken

A's picks under full autopilot (signposts: A), 2026-11-21, not operator words: 1a 2a 3a 4a 5a 6a, in the final shape slots/contracts-final-shape.md with these corrections from the focused checks (2026-11-21):

1. Phone source, 1a (signposts 4a: fix the false check; built-in value: anticipate breakages). The checker reads `offices[].phone` from `facts/gbp-profiles.yaml` under the business data folder through `business-facts.ts` `readGbpProfiles` when `factsFileExists`, and the expected set is those phones plus the single `--phone`. The record arms the rule without `--phone`; an empty office set with no `--phone` skips like an absent record (D C7); a malformed record throws. The business folder reaches Gate 13 through the receiving route's bound inputs (the four blueprints' `composition-maps-finalize` rows bind `business_data_path`, B F4), and the CLI turns the repo-rooted `/.spec/...` spelling into the checkout path at its boundary (B F4). On landing, `--phone` carries the landing copy's phone when it has one (D C7). One-member sets print today's finding text. Rejected 1b (a correct main number in no office row fails with no repair, D) and 1c (the agent writes its own expected list, B ran it). Standing dissent: B prefers 1b (a typed `--phone` could approve a wrong number). Stated limit: right office on right page is not proven.
2. Media identity, 2a (removing over adding: no prose, three writers fixed). The publisher's reviewed branch, after bundle and brand, accepts an identity equal, after stripping leading slashes as the brand lane does, to a photo-map entry's `output_path` (assignment hash equals `output_hash`) or `source_path` (assignment hash equals `source_hash`), and for both the bytes at `output_path` must hash to `output_hash` (B F2, D C5, D C6); it publishes that derivative under the verbatim identity. When the approved bundle copy and a re-encoded pool copy reach one destination with different bytes, the existing `SITE_MEDIA_NAME_COLLISION` stops the build, which replaces the earlier stated limit (B F1). `dev-build-astro/subroutines/phases/site-media-map.md` `entries` output contract names the photo-record case (B F3); no recording holds that sentence (B search), so no re-record. Rejected 2b (one writer of three, four stale recordings) and assigner relabel (`reviewed` exempt from `shared_identity`, D). Standing dissent: B prefers 2b.
3. Family key, 3a (simplicity: one identity, no alias map). Key = template file basename; `templateType` stays a label; image assigner joins each template on its own key; `page-assembly.md` step 2 parameter sentence names the key. EmDash keeps its own type buckets: Off route, recorded for a future report. `compute-content-batch-assignments.md` Step 1 label stays: its classification line already takes the family name from the resolver's `families` key, and an edit would stale client-voice recordings no chart holds. Rejected 3b (wider than #744) and 3c (refuses planned output). Standing dissent: B asks to correct that label.
4. Form rule, 4a (signposts 3a: main contradicts the lead agent's deletion, since the sweep is the only catcher of a required form prop). `isForm` from `binding.shown` and `binding.props`; the sweep keeps only Props-required action/submit props and runs whatever `isForm` says. Port Buffalo's two fixture-input edits in `test/action-check-fixtures/cases/{form-unwired,marker-missing-submit}` so their bindings show the props their expected findings name (B F5); the link-branch case uses a valid href with an absent paired label or an unresolved ref-bound href (B F5); fixtures use `interface Props` (D C8 note); the composition-spine, writer-proof and internal-gate-function live-check replays still exit 0, and a flipped verdict goes to the operator, never a recording edit (D C8). Rejected 4b (a required unbound action passes with no catcher). Pick against the lead agent's recommendation, recorded in CHART.md.
5. Built fragment, 5a (signposts 4a: nothing else catches it on built output). The fragment check runs only when the href's outcome is `ok` (D C1, B F6: a slash variant keeps `variant-of`); `lib/link-resolution.js` `resolveHref` `ok` outcome carries the resolved page pathname, additive, so a 200 rewrite's terminal page is checked (B F6, D C2); a fragment on a non-HTML built file passes (D C3, B F6); `#`, empty and `#top` pass; text directives are not ids; grouped lines kept. `post-build-gate.md` gains a `missing-fragment` repair row (restore the target at its owner or fix the link at its origin) and the server-rendered-target rule. It applies to the EmDash crawl too, which has no repair row for any href finding today (D C4). Rejected 5b (repair loop, skipped rewrites).
6. Split and recordings, 6a (signposts 5a). Owners `office-phone-set/office-phone-set` (#742), `recorded-photo-identity/recorded-photo-identity` (#743), `template-family-key/template-family-key` (#744), `form-link-truth/{binding-form-rule, built-fragment-targets}` (#748); no blocked-by among them. Held assembly-finalize drafts: `composition-spine-rerecord` grows to stage-2, website finalize, the whole landing walk (prep, compose, finalize, since `capture-landing-composition.ts` always runs all three and rewrites `recordings/landing/`, B F7), then stage-6 and stage-10; a verified stage-2 is committed before website finalize, stage-6 and stage-10, which consume it (B F7); blocked-by adds `office-phone-set` and `template-family-key`. `schema-spine-rerecord` adds `template-family-key`. `gate-route-binding-rerecord` adds `built-fragment-targets`. Each stage at most 2 attempts; all stay held on needs row N1. Rejected 6b.
- Leaf reviews: slots/leaf-review-B.md (LR1 to LR8), slots/leaf-review-D.md (P1 to P11), 2026-11-21. All adopted in the leaf drafts. On the binding replay set B LR6 and D P7 differ; A took D P7, since `internal-gate-function.test.ts` never runs the binding checker (A grep, 0 matches) and cannot flip on that leaf.
