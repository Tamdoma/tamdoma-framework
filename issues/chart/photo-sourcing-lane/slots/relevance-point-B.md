# relevance-point: blind notes B

Date: 2026-11-08. Independent position on the Question and carries. No other seat's fork notes read. Inspected revision: `cbc1a8d3ba61ae7c2d192c956dbf83361eff210c`.

## Pick, reason and cost

**D1. Judge every proposed placement before the photo gate accepts `done` or `keep`. Keep rendered review as a second opportunity to reject a visibly wrong photo on its captured pages.** The exhaustive semantic judgment belongs to the placement lane, where every entry and its original image bytes are available. Rendered review remains sampled and checks what rendering makes visible, including misleading crops. Do not expand all rendered captures merely to obtain photo coverage. Cost: the existing placement agent must open and judge every new or invalidated photo/page/target combination, and old placements without verdicts need a first judgment. There is no added automatic paid model launch.

The judge is the already-running image-capable agent. It must read the image bytes with an image-viewing tool and read the actual page context. Filename, search keywords, alt text, provenance and generation prompt cannot substitute for looking. An image the agent cannot inspect gets no passing verdict. The script establishes coverage and freshness, not semantic truth or proof that an agent obeyed its instructions.

**D2. Store one structured verdict per placed entry in a site-local `06-images/photo-relevance.json`, separate from the renderer's `photos.json`.** The current photos schema forbids additional properties, and `_content_hashes` already has a placement-anchor meaning. A separate record avoids overloading that meaning or changing frozen photo-entry formats solely to carry judgment. Cost: one necessary artifact and its boundary schema, consumed by the existing gate/build/review owners. No service or cross-repo registry.

Each record binds the site, page slug, file and placement/target to SHA-256 of the actual image bytes, a script-derived page-context hash and one explicit relevance-rule version. Record `pass` or `fail`, the visible subject, a concrete fit/mismatch reason, and judging session/model identity when available from the running harness. Identity is attribution, not authentication. An entry index can be included for diagnostics, but never establishes identity across reorderings.

Use one canonical context projection everywhere freshness is checked. Include the full page Markdown, its sitemap row (including kind, route and display title), and the specific site/business/location inputs actually supplied to the judge. Include placement, target and decorative status in the binding because the same image can fit one section and mislead in another. Derive the hashes from those real files, not an agent-supplied summary or claimed hash. Full Markdown intentionally invalidates more often than a selective topic extractor, while avoiding another fragile extraction rule. Reuse an existing canonical hash helper. Do not automatically change the old verdict's hashes to match edited inputs.

**D3. Enforce the same record contract at acceptance and consumption.**

- The gate's shared `buildPhotosDoc` path requires exactly one current passing verdict for every candidate entry before any affected `photos.json` is committed. This covers canned `--placements`, `keep`, decorative entries and every placement type. `keep` can reuse a matching verdict, but cannot bless missing, failed or stale ones by rewriting `_content_hashes`. Missing/stale records halt with site/page/file and the instruction to inspect those bytes against the current page, record the new verdict and rerun the existing gate. Preserve the existing inline-anchor `PHOTO_BODY_CHANGED` behavior.
- Build must apply the same freshness requirement before consuming placements. The blueprint allows entry directly at `network-build`, and bytes or page topics can change after the photo gate. Both supported render lanes need this check at their owning entry point. A source-only check hidden inside a newly frozen bundle would leave old pins uncovered.
- Rendered-review verification must require current coverage for every placement in the affected sites, independently of sampled captures, alongside its existing build/dist/capture freshness checks. A matching source verdict does not excuse a stale build or stale rendered review. This is deterministic reuse of placement judgment, not another complete model pass.

Existing `skip` still clears placements and builds without photos. Empty placement sets need no semantic judgments. Excluding a rejected candidate is valid only when it is actually absent from the accepted placements, with the existing exclusion reason in the run report. No bypass switch.

**D4. Define fit by the page's actual promise and the photo's role.**

- A treatment/service page's illustrative treatment photo must visibly support that specific treatment or an unambiguous relevant subject. Bath salts for CO2 laser, lip balm for lip filler, a beach runner for testosterone therapy and towel shelves for neurotoxin fail. A generic wellness association is insufficient. A setting photo may pass in an explicitly identified setting/location section of that page, but cannot stand in as a treatment illustration just because it is decorative.
- Home pages may use a credible spa/business setting appropriate to the page. They need not depict every offered treatment. Do not imply that stock is the actual clinic or staff when the page presents it that way.
- Location/landmark pages may use the actual named locality or landmark when that is their topic. They do not need treatment imagery. Named identity must be supported by the visible subject and available page/provenance context. A plausible-looking generic bridge does not establish Tower Bridge. If identity cannot be established, withhold a pass and name what needs checking.

These are semantic instructions, not a keyword whitelist or a deterministic classifier. The actual `page_kind` and page content decide which rule applies, rather than a new user-selected flag that could relabel a treatment page to pass it.

**D5. Use the existing photo finding and stop route.** An off-topic judgment becomes `kind: photo` with `photos_path`, `entry_index` and `failure` naming page/file, the visible subject and the mismatch, and halts `PHOTO_REPAIR_REQUIRED`. Before placement commit, name that the index refers to the proposed placements input, not the old file's entries. Reject the proposed document without replacing the accepted one. On a rendered photo failure, mark the owning P1 entry and whole review `fail`, then emit that same finding. The existing merger explicitly ignores photo findings on a passing review. Repair remains replacement/removal or corrected placement through photo-gate, then rebuild and fresh rendered review. Do not manufacture a site review with nonexistent captures to carry a pre-build rejection, and do not create another repair queue.

## Rejected options

**O1. Rendered review alone.** It samples page kinds, so another treatment page of the same kind can carry an unchecked photo. Capturing all pages adds browser work to solve coverage available directly from placements.

**O2. Placement prose alone, including another instruction to “inspect each photo.”** That instruction already exists. Canned placements and `keep` need a required, bound verdict at the script's accepting boundary.

**O3. Placement judgment with no later freshness check.** Direct build re-entry and changes after judgment would reuse approvals for different bytes or topics.

**O4. Complete independent model rejudgment of all photos during every rendered review.** It duplicates the exhaustive placement pass and increases recurring work. Current passing records plus sampled rendered rejection cover distinct responsibilities. This choice does not claim the placement model catches every mismatch.

**O5. Filename, alt text, prompt, image dimensions, a content hash, or provenance as a semantic judge.** These can identify or describe a file. None establishes what its bytes show or whether that fits this page.

**O6. One verdict per filename, image globally, or current entry index; body-only binding; timestamps or automatic re-signing on `keep`.** Those allow reuse after replacement, relocation, retargeting, title/kind changes or index movement. Bind the exact placement context and compare current values.

**O7. Generation first or paid classification in the script.** The failure happened with valid existing photos accepted on the wrong pages. Source-independent relevance comes first under signposts 2a/3a. No paid call was made for these notes.

## Evidence, tier, source and date

**F1. Operator, 2026-11-08:** `issues/chart/photo-sourcing-lane/INTAKE.md`, Observation and Reproduction. Reports 17/30 stock photos off topic after all ten sites passed review, four concrete mismatches, and accepted landmark/home-setting photos. This supplies the failure and prevents a treatment-only photo rule. This is a single reported network, not an independently measured catch rate.

**F2. Operator, 2026-11-08:** `forks/signposts.md`, Taken and carried picks 1a, 2a, 3a, 5a, 6a. Enforcement at the owner, relevance before producer, no newly recurring paid launches without run opt-in, consumer-local state, and a halt with a named fix are binding.

**F3. Better-than-training, repository inspected 2026-11-08:** `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md:48-55` already requires candidate inspection but emits only placement entries. `scripts/photo-gate.ts:301-363` validates schema/files/targets and records post-frontmatter body hashes. `:661-710` checks changed inline bodies on keep, then routes both reply types through the same builder before document writes. `test/photo-gate.test.ts:1203-1245` expressly covers non-inline keep re-recording changed body hashes. Therefore existing body freshness cannot be used as semantic approval freshness.

**F4. Better-than-training, repository inspected 2026-11-08:** `.claude/skills/_shared/libraries/satellite-site-capture.ts:131-159` captures home, one page per kind, a depth>=2 page and optional 404. `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md:90-94` already defines per-entry photo findings on captured pages, but does not require semantic relevance. `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts:394-410` skips passing reviews and raises `PHOTO_REPAIR_REQUIRED` on failed reviews with photo findings.

**F5. Better-than-training, repository inspected 2026-11-08:** `dev-render-satellite/scripts/site-dist.ts:808-862` consumes placements and compares body hashes, without image/topic verdicts. Its sitemap fields at `:105-115` include kind, display title and route. `schemas/photos.schema.json` disallows additional properties. `satellite-network-v2.md:99` supports direct build/review re-entry. These facts drive separate semantic binding and consumer-side enforcement.

**F6. Better-than-training, free observations 2026-11-08:**

- Identity: existing local slot B terminal `t8z`, repository above, Bun `1.4.4 (38afee6c8)`, no credential or model API. Command: `bun test ./.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts -t 'mergeReviewFindings.*photo'`, run through `hc run --bg --no-notify --name relevance-b-check ...`, terminal `t94`. Observed exit 0, 2 pass, 0 fail, 23 filtered, 3 assertions. Proves current failed-review photo routing and passing-review ignore behavior. Does not prove a new semantic verdict path, end-to-end gate acceptance or model accuracy. Terminal removed after output read-back. Preliminary runs with a path lacking `./` matched no files and count as no test proof.
- Command: `bun -e 'import { capturePageSet } from "./.claude/skills/_shared/libraries/satellite-site-capture.ts"; console.log(JSON.stringify(capturePageSet([{url_path:"/",page_kind:"home"},{url_path:"/laser/",page_kind:"service_description"},{url_path:"/filler/",page_kind:"service_description"}],false)));'`. Observed only `/` and `/laser/`; `/filler/` omitted. Pure in-memory probe, no files/resources to clean. Proves sampling for this input, not every production sitemap or rendering behavior.

## Pitfalls and what removes each

**R1. The binding is tested but the model still accepts wrong content.** Deterministic tests cannot establish catch rate. Require a real image-viewing exercise using a known-acceptable / known-unacceptable pair at the actual accepted source size, up to the existing 1600px cap, plus a representative rendered crop. Keep bytes, page inputs, observed subject, verdict and model/session identity in the proof. Prefer two photos for the same treatment page: an operator-accepted replacement showing the treatment versus the reported bath-salts image for CO2 laser. Add the reported acceptable spa-home or real-landmark case to prove the rule does not reject legitimate setting photos. Intake descriptions alone do not supply image bytes or constitute that proof. No real-size semantic pair was available in the permitted chart artifacts inspected, so this proof remains open. Do not claim measured catch rate or silently replace the exercise with mocked verdicts.

**R2. Deterministic tests pass only because they inject a passing record.** Test the contract honestly: missing and partial coverage across multiple same-kind pages; every placement type and decorative photos; done and keep; byte replacement under the same filename; body/title/kind/location changes; rule-version change; retarget/reorder; preserved reuse with unchanged inputs; failed/stale verdict rejection before placement commits; direct build/review re-entry; photo finding plus failing review reaching the existing halt. Use controlled verdict fixtures and name that these prove mechanics only. Existing technical header fixtures are not semantic image cases.

**R3. A “fresh” record is refreshed without reinspection, or the inspected image changes before consumption.** Scripts derive and compare hashes, never rewrite verdict bindings. Judge the exact byte snapshot named by the record, and compare again at consumption. Recompression/replacement invalidates it even under the same filename. A rule version change also invalidates it.

**R4. Relevance rejection disappears inside a passing rendered result or misidentifies a photo after reorder.** Failing judgment must fail the owning result. Match records by placement binding and derive the current entry index for finding output. Existing failed-review routing is observed, so reuse it rather than add dispatch machinery.

**R5. Hidden spend or inability to view images turns into an unchecked pass.** Use the running agent's image capability. If unavailable, halt with the exact missing inspection action. Do not spawn a paid classifier or accept a claimed verdict based on text. Additional model/API work belongs to an explicitly opted-in run, not this deterministic validator.

## Questions outside the fork

**Q1. Where are the actual operator-accepted replacement and reported rejected image bytes, with their page inputs, available for the required real-size exercise?** This is an evidence prerequisite before promising the semantic proof, not a reason to block designing the deterministic enforcement.

**Q2. Does “placed photo” include imagery authored directly into a site-design package outside `photos.json`?** The inspected gate enumerates `photos.json` entries. Do not promise coverage for other assets without first identifying their owning placement catalog. This fork should explicitly name its photo-gate coverage boundary.
