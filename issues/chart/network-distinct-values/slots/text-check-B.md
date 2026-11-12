# Slot B: text-check fork notes

Independent notes, 2026-11-10, HEAD d41fd0ce3f.
Read text-check.md Question/Carries only. No Findings or other slot's notes read.
Picks: 1a, 2a, 3a, 4a as the required outcome with the repair gap below, 5a.
No paid proof is needed to settle these choices.

## Source key

Skill paths below are under .claude/skills/ unless otherwise stated.

- VERIFY: write-satellite-content/scripts/verify-network.ts
- PREP: write-satellite-content/scripts/prepare-briefs.ts
- ASSEMBLE: write-satellite-content/scripts/assemble-page.ts
- DIST: dev-render-satellite/scripts/site-dist.ts
- RENDER: dev-render-satellite/scripts/site-package-render.ts
- BODY: dev-render-satellite/scripts/render-page.ts
- PACKAGE: _shared/libraries/site-design.ts
- DESIGN: design-satellite-homepage/scripts/design-prep.ts
- PLAN: arch-plan-satellite-network/scripts/network-plan.ts
- DRAW: _shared/scripts/site-draws.ts
- PERSONA: arch-define-entity/scripts/generate-persona.ts
- VOCAB: .claude/workspaces/seo/satellite-network/lib/satellite-vocabulary.ts
- CYCLE: .claude/workspaces/seo/satellite-network/lib/update-cycle.ts

## Pipeline facts that constrain every pick

F1. Content verification does not have the whole site's authored text yet.
Blueprint satellite-network-v2's manifest and Workflow put content-prep, writing,
finalize, review and verify before photo-gate, homepage-design and network-build.
Content verification can read the plan, assembled pages/evidence and chrome.
VERIFY checkHomeDisplay validates a sidecar if present, but absence is permitted.
Source: .claude/workspaces/seo/blueprints/satellite-network-v2.md manifest/Workflow;
VERIFY main/checkHomeDisplay.

F2. Photos and display text can arrive after content verification.
The photo gate accepts placements, including authored alt text, and writes
06-images/photos.json. The operator supplies image files, while the placement
lane writes purpose-based alt text. It must not derive alt from filenames.
DESIGN emits a display-copy handoff before a new site's design handoff when the
sidecar is absent. write-satellite-content writes home-display.json there.
Source: dev-render-satellite/subroutines/phases/photo-gate.md Procedure and its
placement instructions; scripts/photo-gate.ts buildPhotosDoc/replyEntries;
DESIGN missing-display branch; design-satellite-homepage/SKILL.md Phase lane.

F3. Package literals arrive during design, still before the production build.
After a round's packages are saved, check-site-design.ts --network compares their
literal sentences and writes design-review requests. The per-site save check
already composes pages through the renderer and invokes the resolved frozen
bundle's prepare mode on a byte copy. A pre-build check need not invent a separate
rendering model or wait for a completed production dist.
Source: design-satellite-homepage/SKILL.md Phase lane;
_shared/scripts/check-site-design.ts network mode;
RENDER checkPackagePagesRender;
design-satellite-homepage/subroutines/repairs/site-design-repair.md Final gate.

F4. Production output is composed from several owners.
DIST collectSources takes page bodies and meta descriptions from assembled pages,
uses home-display.headline.text as the home title when present, and otherwise
uses page frontmatter title. RENDER adds templates, chrome, nav, breadcrumbs,
photos and head metadata. network-build precedes rendered review.
Source: DIST collectSources; RENDER renderPackagePage/packageHead;
blueprint manifest/Workflow.

F5. The late repair route is not the content route automatically.
Rendered-review verify halts PAGE_CONTENT_REPAIR_REQUIRED for content findings,
PHOTO_REPAIR_REQUIRED for photos, and emits an operator disposition for chrome.
Design findings become design-review requests. It does not automatically send
every late string to write-satellite-batch.
Source: test-audit-satellite-network/subroutines/phases/rendered-review-verify.md
Process; scripts/verify-rendered-review.ts finding/repair routing.

All F1-F5 are better-than-training evidence: primary repo source inspected
2026-11-10. Process sections were read by the names given above.

## Text sources, writers and current exact comparisons

T1. Page bodies, headings, lists, tables and code.
File: 04-content/bodies/<slug>.body.md, assembled to pages/<slug>.md body.
Writer: write-satellite-batch, or the review lane followed by content repair.
ASSEMBLE assembles links and writes the final page plus evidence and manifest.
Current cross-site reader: VERIFY collectPageCopy/positionedPageSentences and
headingRepeatFindings. Paragraph inline code and fenced code are omitted from
sentence input. H2-H6 are collected by ATX line regex. There is no complete
rendered body-unit inventory. The aggregate rendered audit can detect substantial
overlap but is not an exact per-field floor.

T2. Page meta descriptions.
File: evidence/<slug>.json meta_description from the writer's draft, copied by
ASSEMBLE into pages/<slug>.md frontmatter.meta_description.
Writer: write-satellite-batch. The draft field can be repaired and reassembled.
Current cross-site exact reader: none on the inspected paths.
VERIFY checks missing/invalid evidence metadata, not cross-site equality.
DIST collectSources reads frontmatter; RENDER packageHead emits meta and OG copies.
Treat those two emitted copies as one authored field, not two distinct writers.

T3. Ordinary page titles.
File: 03-ia/sitemap.json pages[].display_title -> PREP brief.title ->
ASSEMBLE frontmatter.title -> DIST PageSource.title.
Writer: planning scripts, using record titles, identity-owned about titles,
provider facts, folded pool values or fixed route names. They are not free page-
writer fields. ASSEMBLE always copies brief.title back on repair.
Current exact controls: PERSONA assertAboutTitleCatalog protects its catalog;
DRAW reserves several allocation identities, not all emitted title strings.
VERIFY uses page/root titles as sentence exemptions, not a title-repeat inventory.
Sources: PREP sitemapFields/briefJson; ASSEMBLE assemble;
DIST collectSources; VERIFY collectPageCopy; map V1-V5.

T4. Home display headline and display lines.
File: 04-content/home-display.json headline.text and lines[].text, each with claims.
Writer: write-satellite-content display-copy dispatch, including during design.
Existing repair: VERIFY displayBucket/repairBrief and targeted/repair-display.
Current exact cross-site reader: none on the inspected path. homeDisplayFieldErrors
validates factual coverage, proper nouns and links.
RENDER renderPackagePage binds display lines; DIST collectSources uses headline
as home title. This is the source to repair for a repeated rendered home H1,
not the sitemap's home title and not literal text added to the template.

T5. Chrome fields and 404.
File: 04-content/chrome.json nav_labels:<route>, menu_label, strapline,
footer_line, not_found.heading/body/return_link, and nav_routes selection.
Writer: write-satellite-content prep. The design lane can migrate nav_routes.
Existing content repair: chrome unit through targeted/repair-chrome.
Current exact reader: chromeStrings -> findChromeCollisions -> VERIFY
chromeRepeatFindings; the audit's compareChromeStrings shares that policy but
checkChromeRepeat skips package sites. Nav labels and return-link labels compare
at every length; other chrome strings compare from four normalized words.
RENDER packageNotFoundSource supplies /404 title, body and meta from not_found.
Those repeated projections still belong to the same chrome field.
Sources: prep.md Chrome copy; _shared/libraries/chrome-copy.ts chromeStrings;
test-audit-satellite-network/scripts/chrome-repeat.ts; RENDER packageNotFoundSource.

T6. Package literals, attributes and form text.
Files: 05-design-system/site-design/chrome.html and templates/<kind>.html,
selected through manifest.json chrome/templates. Text-bearing attributes include
alt, aria-label, placeholder and textual control values where authored.
Writer: design-satellite-homepage site-design or site-design-repair.
Current exact reader: PACKAGE packageSentences/checkNetworkPackageSentences,
via check-site-design.ts --network. It removes bindings and keeps punctuated
sentences of at least four words. Unpunctuated headings and attribute strings
are not covered by that extraction.
Contact/thank-you pages also have normal body/title/meta sources from T1-T3.
Their template literals are T6, not a separate universal fixed-page exemption.

T7. Required contact-field labels.
Original source: VOCAB CONTACT_FIELD_PROFILES fields[].label, selected by the
plan's sitemap contact_pair.field_profile. DESIGN puts the resolved profile into
the design spec. The designer renders labels and controls in the contact template.
Writer of the final HTML: designer, constrained by the supplied profile.
Current exact cross-site reader: no label-specific comparison. PACKAGE's sentence
extractor normally drops these short labels. The form save check validates field
identity, count and required state, not exclusive label wording.
Repeated Name/Email labels are intentional only in that form role. They do not
justify allowing a duplicate authored navigation label elsewhere.
Sources: VOCAB; DESIGN spec construction; site-design-repair.md Repair;
PACKAGE checkContactForm.

T8. Photo alt text.
File: 06-images/photos.json entries[].alt with file/page/placement/target/decorative.
Writer: photo placement lane, using the image's purpose; operator supplies photos
and the reply. photo-gate.ts validates and writes the placements.
Current exact cross-site reader: none found on the inspected photo/render paths.
BODY photoImg emits decorative alt="" or photo.alt. The photo byte uniqueness
check is not alt-text comparison. Decorative empty alt remains a valid state.
A repair must go to the placement entry, not rename the image or edit dist.
Sources: photo-gate.md Procedure/placement instructions;
photo-gate.ts buildPhotosDoc; photo-image.ts validatePhotoEntries; BODY photoImg.

T9. Other authored package assets and renderer-owned UI.
Package logo.svg may carry SVG text, title or description. PACKAGE checkSvg
forbids text in mark.svg but not logo.svg. The current package repeat pass reads
chrome/templates only, not those SVG strings or authored CSS content strings.
RENDER adds its own fixed Skip to content link and Home breadcrumb, and builds
nav links from chrome labels and item links from sitemap titles.
These need separate origins: package writer, fixed renderer UI, or an upstream
bound field. Do not send a fixed renderer constant to the page writer.
Sources: PACKAGE checkSvg/checkNetworkPackageSentences/checkSafety;
RENDER renderPackagePage/packageBreadcrumbs/packageItemsHtml/packageNav.
I did not establish a general existing rule forbidding authored CSS generated
text. Do not claim a simple HTML text walk sees it.

T10. Plan/entity and factual text projected into other surfaces.
File: 01-persona/persona.json business_name; 04-content/link-plan.json
client_link.anchor_text; 00-network/providers.json names/cities/labels;
citations.json titles and sourced passages in page evidence.
Writers: plan/entity scripts, operator-supplied config and recorded research,
then content writers for surrounding prose. RENDER binds site.name and footer
client text, while content links are assembled from their plan/draft inputs.
Current exact policies are final-name allocation, bounded data reuse, and
VERIFY factual/quotation/dossier-row exemptions, not global phrase uniqueness.
Sources: RENDER load inputs/bindings; DIST loadSiteInputs;
VERIFY collectPageCopy/rankedDataRows; map V1-V9.

T1-T10 evidence tier: better-than-training, repo source inspected 2026-11-10.
No real consumer network or outside document was inspected.
"None found" above is limited to the named producer and consumer paths.

## Mapping output back to ownership today

M1. Many origins are recoverable from known rendering inputs.
A route plus manifest/sitemap slug identifies pages/<slug>.md.
Meta descriptions map to that page and its writer evidence draft.
Home headline/lines map to the sidecar. 404 maps to chrome.not_found.
Nav labels map through packageNav's route. Photos retain their placement entry.
Template choice maps through page kind and manifest.templates.
Sources: DIST collectSources; RENDER renderPackagePage/packageNav/
packageNotFoundSource; BODY photoImg.

M2. There is no general string-to-source inverse map in the inspected output.
PageSource and RenderedPage hold page-level fields, not source file spans or
repair units. expandPackageBindings substitutes several owners into one string.
text-role-* classes identify presentation roles, not the writer or JSON field.
The same word can originate in a nav label, template literal or page title.
String matching alone cannot safely choose a repair owner.
Sources: render-page.ts PageSource/createMarkdown;
templates/context.ts RenderedPage; RENDER expandPackageBindings.

M3. A source origin does not imply a writable repair unit.
Page/chrome/display/package units already exist, with different entry phases.
A plan-owned title has no free title-edit field in normal page repair.
Alt entries use the placement lane rather than a content repair unit.
This distinction must be retained in the new inventory and refusal output.
Sources: ASSEMBLE assemble; VERIFY repairBrief; F5; T7-T8.

M1-M3 are better-than-training evidence, inspected 2026-11-10.

## Q1. Where the rule reads

D1. Pick 1a, as staged source checking, not one early content-only pass.
Run the same collection/comparison policy over the sources available when their
owners finish writing. At the closing pre-build point compare the complete
source set, including late display, photos and packages against earlier copy.
A phase that lacks future sources has not proved the final network clean.

For composed text use the renderer's existing composition semantics where needed,
including its resolved version. The source inventory retains ownership before
binding expansion. Do not reconstruct ownership by guessing from a built string.
The existing pre-build render/save path is the appropriate seam for proving
that bindings and inline formatting reach the same comparison units.

Cost: every authored source needs an explicit source/field/role/owner contract.
There must be a late complete comparison, not just content-verify.
Sources authored after that point require rechecking before acceptance.
This does not add a second production dist scanner or claim a browser-visibility
proof. Source registration and renderer composition must be tested together.

Rejected options:
- O1b. Reject 1b. The current built output has no general inverse provenance map.
  Waiting for build also crosses F5's different, partly manual repair routes.
  A page/string diagnostic is not enough to dispatch the correct writer.
- O1c. Reject 1c on current evidence. A second built-page floor needs authored-vs-
  generated classification, the same contextual exemptions and comparable units.
  Without shared provenance it can flag intentional renderer UI or differently
  segmented text, and it cannot always say which source was missed.
  Reuse the actual pre-build composer instead of adding another interpretation.
  A later demonstrated source/build mismatch could justify a bounded additional
  check, but none is established here beyond the known source omissions.

Evidence:
- E1. operator, scope Taken words supplied in text-check.md Carries, 2026-11-10:
  one collection rule with source-owned repairs, existing role rules, no new draws.
- E2. better-than-training, 2026-11-10: F1-F5 and M1-M3, especially
  RENDER expandPackageBindings/checkPackagePagesRender and VERIFY main.

Pitfalls and what removes them:
- R1. Checking before the field exists silently misses it.
  Give stages explicit expected source sets and require a final complete pass.
  F1-F3 establish why a content-only implementation is insufficient.
- R2. A new parallel parser disagrees with the pinned renderer.
  Share the actual composition/extraction boundary and test formatting, bindings
  and the relevant frozen/package version. Keep RAW_HTML_IN_PAGE refusal:
  BODY assertNoRawHtml already rejects raw HTML outside code on the current path.
  Parser completeness must not accidentally legalize forbidden raw HTML.
- R3. Late source correction leaves stale build/review evidence.
  Re-enter the owning writer's route and rebuild/review after changes.
  F5 and existing hash freshness checks already catch stale results.

Q6. What exact closing pre-build step runs the complete network comparison,
and how does a late display/alt finding route back to its owning writer?
Existing content and design dispatchers do not provide one generic router today.

## Q2. Which text counts

D2. Pick 2a. Include on-page, search-result and accessibility-facing authored text.
Meta descriptions and nondecorative alt text are authored output with clear source
fields. Their absence from today's exact collector is not a reason to exclude them.
Read composed output fields once with their upstream origin rather than treating
OG metadata, home H1 and 404 projections as unrelated new strings.

Cost: T2 and T8 need comparison policy and repair routing. T6/T9 require attribute,
SVG and any supported CSS text handling rather than structuredText alone.
Do not compare arbitrary JSON strings such as ids, file paths, prompts or directions
that the output never uses. Decorative empty alt stays valid.
This is authored-text coverage, not OCR of text embedded in photo pixels.

Rejected option:
- O2b. Reject 2b. Meta descriptions can reach search snippets; alt text reaches
  accessibility consumers and can appear when images fail. Excluding them keeps
  two named authored fields outside the promised inventory for no code constraint.

Evidence:
- E3. operator, 2026-11-10: scope's all-authored-text outcome and current fork
  Question/Carries name metadata, alt and fixed-page surfaces.
- E4. better-than-training, 2026-11-10: T1-T10;
  ASSEMBLE frontmatter construction, DIST collectSources,
  RENDER packageHead/packageNotFoundSource, BODY photoImg,
  PACKAGE packageSentences/checkSvg and the photos schema.

Pitfalls and what removes them:
- R4. A renderer projection is mistaken for independently authored text.
  Track original field identity through its projections. Compare across sites,
  not the home headline against its own title and OG title.
- R5. Deliberate conventional or factual text is sent for synonym repair.
  Preserve role/position-based exceptions. A fixed contact title/label can repeat
  in its declared role. The same word in nav_labels still follows its existing rule.
- R6. Late photo alt repair invalidates placement or misdescribes the image.
  Repair the actual photos.json entry through the placement lane and validate
  purpose/decoration/targets. Do not invent different wording merely to pass.
  photo-gate buildPhotosDoc and photo-image validatePhotoEntries are existing guards.

Q7. Confirm the output-bearing attribute/SVG/CSS boundary explicitly.
"All text" must not mean only element.textContent, and it must not expand into
unrequested OCR or internal writer instructions.

## Q3. Length for newly covered strings

D3. Pick 3a for new surfaces, with roles assigned at the source contract.
Authored headings and labels compare at any length. Newly covered prose uses
the existing four-word chrome/package precedent. A meta description or descriptive
alt is prose, not a label merely because it is short. A home headline/page title
is a heading. A designer's Our services is a heading even without punctuation.
Fixed contact labels/titles are handled contextually, not excluded by length.

Cost: a short prose repeat such as a two-word alt can remain. Role assignments
must be explicit, not chosen by the writer after a collision. This choice does
not establish semantic variety or mean every short string must become unique.

Preserve existing policies: body paragraph sentences currently have no four-word
minimum. Do not weaken them by applying 3a's new-surface prose threshold globally.
Existing chrome not_found.heading is presently a four-word prose field for this
checker despite its name. Preserve that carried rule unless separately changed.
Nav labels and not_found.return_link remain any-length comparisons.

Rejected options:
- O3b. Reject 3b. Every short alt, factual label and prose fragment would need
  a special exception or forced variation. It disregards the role-based carry.
- O3c. Reject 3c. It misses Our services, Contact as an unexempt authored heading,
  and other short headings. This repeats the demonstrated package-heading gap.

Evidence:
- E5. operator, 2026-11-10: text-check.md Carries keeps existing role rules and
  explicitly excludes a stricter chrome rule.
- E6. better-than-training, 2026-11-10:
  VERIFY repeatFindings/headingRepeatFindings;
  chrome-repeat.ts isLabelField/isRepeatable/compareChromeStrings;
  PACKAGE packageSentences; T3-T8's source types.
  Map probe: unpunctuated package H2 produced no sentences under today's filter.

Pitfalls and what removes them:
- R7. Global four-word filtering weakens today's body floor.
  Preserve existing eligibility first, add new surfaces with declared roles.
- R8. Inline markup changes word counts or hides code words.
  Normalize the complete composed textual unit before counting.
  Preserve sentence boundaries, table cells and headings as semantic units rather
  than concatenating an entire page. Do not match arbitrary substrings.
- R9. A field called heading gets a new rule despite a carried chrome lock.
  Keep a test for the exact existing chrome field policy, not an inferred name rule.

Q8. Does 3a explicitly apply only to new surfaces? Its phrase "nearest existing
role" must not silently lower the body sentence floor or tighten chrome headings.

## Q4. Accepted repeats on a network still being built

D4. Pick 4a as the outcome: earlier acceptance is not an exemption for an affected
building site's mutable text. Apply the complete policy and repair the owning
source. Live sites remain read-only comparison inputs and are not rewritten.

But 4a's claim "through the normal repair route" is not true for every source
today. Do not mark that implementation promise settled without the following
boundary. An unexempt locked title cannot be fixed by a paragraph repair.
The consuming/rendered text repair or upgrade path must be named with W3 before
that class of finding becomes an unconditional acceptance blocker.
Do not evade it with a recorded-text exception or by editing plans behind the guard.

What can change today:
- U1. Page body and draft meta_description: content repair rewrites the body and
  evidence draft, ASSEMBLE regenerates pages/evidence/manifest. The accepted
  body hash and bound copy verdict change and must be rechecked.
- U2. Chrome and display: distinct repair units rewrite only chrome.json or
  home-display.json. display's home title projection can therefore change without
  changing the plan title. These units do not modify the sitemap/link plan.
- U3. Package literals: site-design-repair changes the named package reasons,
  advances revision and clears acceptance, subject to its cycle repair allowance.
  DESIGN blocks another ordinary repair once repairs_used reaches the allowance.
  A newly found repeat does not automatically reset that allowance.
- U4. Photo alt/placements: the photo gate's done/placements path writes corrected
  entries and body hashes. keep is not an alt-authoring route; it retains entries.
  A body repair can stale inline placement targets and require replacement.
- U5. Plan fields: normal content repair does not own sitemap display titles,
  slugs, schema payloads, persona identity or link placement. PREP copies the
  planned title, VERIFY repairBrief copies the prep brief or existing title,
  and ASSEMBLE stamps brief.title again. PLAN checkDrift compares snapshot-covered
  entries; DRAW also retains recorded URL slugs. Update cycles support scoped
  refresh/link/new-article ideas, not arbitrary mutation of recorded plan fields.

Cost: more already-accepted mutable output may need repair, followed by rebuild,
photo revalidation and fresh review. Some cases hit existing repair bounds or
need W3's explicit route. A source owner cannot be promised unlimited retries.
The normal process may stop for an operator decision; that is not a clean pass.

Rejected options:
- O4b. Reject 4b as the destination. It preserves existing accidental repeats on
  a building network and needs an acceptance-time/version boundary to decide
  which bytes are immune. Recorded slugs were a specific allocation lock, not
  permission to grandfather every authored body, meta field and package literal.
- O4c. Reject 4c. An old exact repeat can then ship unchanged even though the
  network is still repairable. Reporting alone does not satisfy the taken outcome.
  Reports can support migration diagnosis, but are not acceptance.

Evidence:
- E7. operator, 2026-11-10: signposts Taken item 6 and text-check Carries require
  building networks to receive fixes and live networks to stay as they are;
  PLAN_DRIFT is also carried. Neither may be silently discarded.
- E8. better-than-training, 2026-11-10:
  U1: ASSEMBLE assemble, VERIFY collectCopyEvidence and bound-verdict path;
  U2: VERIFY repairBrief/displayBucket and repair-display/repair-chrome contracts;
  U3: DESIGN ordinary-repair bound; site-design-repair.md Repair;
  U4: photo-gate.ts replyEntries/buildPhotosDoc, photo-gate.md Procedure;
  U5: PREP sitemapFields/briefJson, VERIFY repairBrief, ASSEMBLE assemble,
  PLAN checkDrift, DRAW retained_url_slugs behavior, CYCLE UpdateIdea/affectedSites.
- E9. operator-named lesson, 2026-10-29, read during the map:
  drift-locked plan values stop replans and do not fix old consumers simply
  because a planner template is changed. The inspected U5 chain confirms why.

Pitfalls and what removes them:
- R10. Writer repairs endlessly regenerate the same planned title.
  Diagnose ownership before dispatch and require the W3 consumer/upgrade contract.
  Never send an immutable producer field as a paragraph-reword request.
- R11. Calling an entire network building authorizes edits to a live site inside it.
  Keep site-level affected/write permissions distinct from network state.
  CYCLE affectedSites and existing peer read-only guarantees are the starting point.
- R12. Exhausted package/copy repair budgets are mistaken for absence of findings.
  Preserve explicit blocked outcomes. Name the allowed fresh repair admission
  before claiming that every old accepted package can be automatically repaired.
- R13. Accepted-but-stale output remains available after source correction.
  Existing build/dist/capture hashes and photo content hashes must invalidate it.
  Do not hand-patch the old dist or accept the old rendered review.

Q9. Which named W3 behavior makes an unexempt recorded page title repairable
without moving its saved plan entry, and how is a newly admitted package repair
handled when its existing cycle allowance is already spent?
This is the material prerequisite missing from 4a's current wording.

## Q5. Unreadable peer text

D5. Pick 5a for every peer surface required at the current stage/version.
Name site, surface/path and parse/read failure. Keep the peer read-only.
Do not emit a successful complete network comparison over a silently reduced set.
A future stage's not-yet-created package and an unsupported old-version sidecar
are not currently required surfaces. State that expected set explicitly.

Cost: a live peer with missing local evidence can block a building site's
acceptance until the evidence is restored or the comparison membership is
explicitly resolved. This changes the old best-effort missing-peer contract.
It must not fabricate a repair unit under that peer or rewrite its live files.
An all-deployed cycle accepting no new output still stands down, as today.

Rejected option:
- O5b. Reject 5b. An empty peer contribution cannot prove absence of a repeat.
  The new promise of complete collection makes a clean partial result misleading.
  Read-only means do not mutate the peer; it does not require ignoring read errors.

What the tests assert today, and why:
- P1. verify-network.test.ts "cross-site repeat: a peer with a missing content dir
  is skipped without halt" creates site-1 in config and peer-gone only in the
  live ledger, with no artifact directory. It expects exit 0 and no repairs.
- P2. "criterion 2: a peer with missing content contributes no headings and receives
  no repair" creates a live peer's manifest row for a body that never landed.
  It expects exit 0, both sites in evidence, peer read_only true, null body hash,
  empty headings, no repairs, no peer briefs directory and identical peer manifest.
- P3. Their fixtures are not proof that the peer was intentionally out of scope.
  writeLedger marks those peers live. VERIFY main selects ledger ids outside
  affectedSites as peers. collectPeerCopy intentionally shrinks unreadable inputs.
  The second test's comment explicitly calls that the read-only contract.
  Thus the tests preserve tolerant reading plus non-mutation, not an upstream
  guarantee that every relevant peer is readable.

Change the success expectations under 5a. Preserve the byte-identical peer and
no-peer-repair assertions. Keep positive coverage for complete readable peers,
and separate legitimate phase/version absence from unreadable required data.
A "missing peer" test must not be removed just because its old exit code changes.

Evidence:
- E10. operator, 2026-11-10: scope's complete inventory and text-check Carries
  name the existing missing-peer proof and live-site preservation.
- E11. better-than-training, 2026-11-10:
  the two named tests and writeLedger helper were read directly this turn;
  VERIFY main/collectPeerCopy/chromeSource and CYCLE affectedSites.
  The earlier map run executed the heading-scale suite including P2: 4 pass,
  0 fail. That proves current behavior, not that 5b is the right future contract.
- E12. better-than-training, 2026-11-10:
  rendered-review-verify.md Process already halts on missing/stale out-of-cycle
  peer review evidence. Failing an incomplete required peer is not incompatible
  with the pipeline's existing read-only model.

Pitfalls and what removes them:
- R14. Every optional or future file is treated as required.
  Derive required sources from the accepted page set, phase and renderer contract.
  Never use file presence itself as the definition of what should be checked.
- R15. A failure routes a writer to change a live peer.
  Emit a comparison/input failure, not a peer content repair. Restoring required
  local evidence and editing live content are separate actions.
- R16. No affected work opens a new failure loop over unrelated historical rows.
  Keep the existing no-acceptance stand-down. Define compared peer membership
  before imposing completeness, including archived or historical ledger entries.

Q10. Which ledger peers must participate at each acceptance boundary, including
historical sites no longer in config? Today's missing-peer fixtures use precisely
that shape. Membership must be explicit rather than changed implicitly by 5a.

## Proof limits

No new test/probe, paid call, network call or agent was run in this fork turn.
All new evidence is read-only local source inspection. The earlier seven passing
map tests are held evidence on the same HEAD, not a new full-pipeline proof.
Only text-check-B.md was written. No git writes or temporary helpers.

No practitioner or model-knowledge claim is needed. Operator constraints,
producer/consumer code and the existing measured cases decide these choices.
