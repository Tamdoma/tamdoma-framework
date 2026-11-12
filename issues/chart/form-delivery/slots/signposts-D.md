# Signposts return, slot D

Read: operator section, signposts.md, needs-draft.md, Scope and Provenance of all ten charts, and the Observation, Location, Expected and Suspected cause of all 30 reports. Skipped: Reproduction, Urgency, the #582 patch diff. Checked at HEAD on 2026-11-12: the paths named under V below.

## 1. Missed signposts

- S1. Is domain purchase a supported lane? #506 and #508 were closed on 2026-11-05 as "removed, domain purchase not tested for now" (cited in #582, #613). Five networks bought real domains through it between 2026-11-03 and 2026-11-11, with a local patch and throwaway scripts.
  - S1a Supported: chart all six domain-lane reports, with proofs from recorded live replies.
  - S1b Not supported yet: chart only what protects money already spent (#580 records, #613 one command), record the rest.
  - Steers: domain-lane size, N2, and whether #602 and #606 justify new setup refusals.
- S2. Does a side route owe the same closing checks as the main route? Four reports are a second route that skipped the main route's rules: targeted edit (#587), localization mirror pass (#603 cause 5), per-site purchase with no command (#613), operator patch after deploy (#581, #609).
  - S2a Checks attach to the changed artifact, so any route that changes a built site reruns that site's closing checks.
  - S2b Each side route lists its own checks.
  - S2c Remove the side route and send the work through the main route.
  - Steers: form-delivery, ecommerce-keywords, domain-lane, and how slow a targeted edit may get.
- S3. What counts as redundant enough to delete? 3a allows removal but does not define it. Candidates: `register-legacy-domain.ts` (0.3.0 lane), the `per-network` purchase route, a second DNS liveness implementation, a second wrangler pin.
  - S3a A part no blueprint or extension in this repo routes to may be deleted by a leaf.
  - S3b Deletion of a whole route or skill is listed on the needs sheet first, because Direct mode use is invisible from this repo.
  - Steers: domain-lane, deploy-lane, dispatch-contract.

## 2. Changes to proposed questions

- C1. Chart order: put update-install and #611 first. Under 6a every fix reaches consumers only through `framework:update`, and #605 says that command itself fails. `run-factory-update.ts:652` still has `--ignore-scripts` (V). #611 is still red on main (V: 19 pass, 23 fail), which makes every later leaf's check run start red.
- C2. Question 6 conflicts with 1a for the top harm class. Live forms on yalepest.com and on at least two satellite networks lose every lead today. Add a rider to 6a: each leaf names the existing path that carries its fix to a live site (`framework:update`, `admin-satellite-republish`, rebuild) and proves it on a fixture of an already built network. No path found is a finding, not a silent skip.
- C3. Question 4 and N4 disagree. 4a says fix the producer, yet N4 adds a check for #609, #594, #603, #600, #599. Producer versions that need no new block:
  - #581, #609: the renderer writes the whole form opening tag (action, method, hidden fields). The package supplies fields only. `site-dist.ts:326` already states that intent. The `action` rule at `site-design.ts:532` then stays as is.
  - #594, #589: the resolver fills `log_path` and `report_dir` from the skill registry, so the orchestrator never guesses them. Same mechanism in two charts.
  - #603: assign keywords by intent per page type. Keep one mechanical check on exact normalized duplicates only. A suffix word list (vodič, guide, kupite) is per-language and will miss the next language.
- C4. Question 4, CSP: no producer can guarantee #587 because forms entered without `forms.yaml`. Recommend one browser run of the built pages under the shipped headers that fails on any CSP violation and includes one submit. That covers forms, Botpoison, Lens and media without a per-service contribution model. `validation/form-integration.md` already has the Playwright fixtures.
- C5. Question 3: add "a fix that already exists in a sibling copy is merged, not ported". #608 is #19 again: `dev-cf-workers-deploy/scripts/libraries/domain-readiness.ts:74-76` already queries three public DoH resolvers while `cf-transport/transport.ts:22` still uses the OS resolver (V). Same pattern: #607 after #87, #593 after #193.
- C6. Question 2: every report says "vendored copies, not the destination source". Each chart's opening map must re-check its reports at HEAD before any fork. Still present at HEAD (V): #582 (`purchase-approval.ts:301` reads `result?.status`), #613 (scripts folder holds only `register-legacy-domain.ts`), #605, #608, #611, #614 (`gather-network-state.ts:223`), #615 (`:239`).

## 3. Missed needs rows

- N5. Read access to the consumer repos named in the reports (paths on this machine), to turn real artifacts into free fixtures: registrar replies in `08-domain/` (may replace the USD 11 purchase in N2), `phase_log` for #614, site-8 capture JSON and PNG for #612, `site-review.json` history for #616. Consumers: domain-lane, review-records, review-capture.
- N6. Approval to commit client names and domains into framework fixtures, or an instruction to anonymize them. Consumers: every leaf that uses N5.
- N7. Botpoison public and secret key pair on the test form, or approval to stub the challenge. N3 names Botpoison runs but no key. Consumer: form-delivery.
- N8. The new skill name for #585 (operator asked for a shorter one). Consumer: dispatch-contract.
- N9. Human step: tell affected site owners now. Known live loss: yalepest.com lead forms (#587), contact forms on soris-tinley-park and ankle-foot-elk-grove (#581), site-2 form sends name, email and message in the URL (#609). Uncommitted purchase records on soris (#580). Consumer: form-delivery, domain-lane.
- N10. Which client assets a cancelled client is owed, and R2 bucket access for the media move. Consumer: client-offboarding.

## 4. Grouping

- G1. Move #615 from domain-lane to review-records. #614 and #615 are both `gather-network-state.ts` deriving a fact from a different source than the ledger. One leaf, one file.
- G2. Move #593 from deploy-lane to sit with #600 and the deployed-host part of #601. Shared mechanism: a checker more lenient than the platform (`normalizedRoutePath` strips the slash, `followRedirect` accepts a chain). One rule fits both lanes: an internal href equals a built canonical route exactly. The existing `url-smoke` (redirects off, direct 200) is the deployed-host check #601 asks for.
- G3. Merge the setup checks of #602 and #606 with the missing-wrangler case of #590 and the form-id input of #581 into one setup readiness step. Shared mechanism: the first contact with an outside system happens at phase 16 or 17. Move the existing `preflight.md` readiness report to `foundation-init` instead of adding four checks.
- G4. Split #580. The shared `09-network/` files belong to domain-lane and vanish once #613 gives each site its own files. The untracked `site-design/templates/` in the same run shows held paths are never released or announced in general. That part belongs in dispatch-contract.
- G5. Sequence, do not merge: #589, #610 and #616 all edit `verify-rendered-review.ts` from two charts.
