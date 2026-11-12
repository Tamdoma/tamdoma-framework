# Slot B territory map: network-distinct-values

Independent position at HEAD d41fd0ce3f. No other slot's map read.
No network, paid call, subagent, implementation edit, or git write.

## Position

D1. Keep the goal, narrow the proposed mechanism.
"Every value is distinct" is not today's contract.
Some values must be unique, some have a reuse cap, some must remain true data,
and some only need a spread. One allocator would have to encode all four.
Sources: ranked-window.ts assignRankedWindows, dilutor-contract.ts
maySiteTakeUrl, check-homepage-directions.ts validateHomepageDirections,
and generate-sitemap.ts buildPages, all identified below.

D2. The strongest remaining change is complete extraction of authored text,
with source ownership retained for repair. Compare exact text on that surface.
Do not start by replacing every draw algorithm.
The existing preview already centralizes the content-plan draws.
Sources: site-draws.ts previewSiteDraws; verify-network.ts collectPageCopy;
site-design.ts packageSentences. The probes below demonstrate actual gaps.

D3. Do not promise that exact text checking removes structural sameness.
#526 explicitly reports no equal sentences. #542 reports paraphrased moves.
Keep the existing network copy judgment and source-side freedom rules.
Sources: sameness-contracts/INTAKE.md #526 Observation;
home-about-formula/INTAKE.md #542 Observation and Suspected cause;
verify-network.ts collectCopyEvidence and routeCopyVerdict.

## Source key

Paths below are relative to the repo. These aliases name files, not new components.

- DRAW: .claude/skills/_shared/scripts/site-draws.ts
- PERSONA: .claude/skills/arch-define-entity/scripts/generate-persona.ts
- SITEMAP: .claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts
- PLAN: .claude/skills/arch-plan-satellite-network/scripts/network-plan.ts
- INIT: .claude/skills/arch-plan-satellite-network/scripts/init.ts
- LINKS: .claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts
- CAP: .claude/skills/arch-plan-satellite-network/scripts/dilutor-contract.ts
- POOLS: .claude/skills/arch-discover-providers/scripts/build-pools.ts
- PROVIDERS: .claude/skills/arch-discover-providers/scripts/build-providers.ts
- VERIFY: .claude/skills/write-satellite-content/scripts/verify-network.ts
- RANK: .claude/skills/_shared/libraries/ranked-window.ts
- PACKAGE: .claude/skills/_shared/libraries/site-design.ts
- AUDIT: .claude/skills/test-audit-satellite-network/scripts/audit-core.ts
- VOCAB: .claude/workspaces/seo/satellite-network/lib/satellite-vocabulary.ts
- PATHS: .claude/workspaces/seo/satellite-network/lib/pool-paths.ts
- FIXTURE: .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts
- CLOSED: issues/closed. CHARTS: issues/chart.

## Values handed to sites today

V1. Persona cells and editorial identities.
DRAW previewSiteDraws feeds earlier sites' cells and identity ids in config order.
PERSONA selectCell excludes occupied automatic cells within site-type eligibility.
An explicit archetype override bypasses that automatic exclusion.
PERSONA assertIdentityPoolFits checks identity count against network size;
selectEditorialIdentity excludes ids; assertAboutTitleCatalog rejects equal or
formula about titles. DRAW reserves peers and deployed personas before drawing,
then retries a fresh identity collision against those reservations.
Coverage: automatic cell, identity id, and catalog about-title uniqueness.
Misses: distinct ids do not prove distinct meaning or voice.
Preserved old personas can lack the newer title field.

V2. Business names.
DRAW previewSiteDraws reserves peers, snapshots, overrides, recorded names,
and acceptable working titles before new draws.
PERSONA allocateBusinessName tries candidates under businessNamesClash.
That comparator rejects equal normalized word sequences and near-equal
prefix/suffix patterns, rather than comparing pool row ids.
Exhaustion is a preview failure. INIT runInit checks fresh working titles too.
Coverage: final names, including future peers and fixed overrides.
Misses: semantic similarity beyond the explicit word rule.
A generic equality helper would weaken this existing rule.

V3. Contact profile and layout.
VOCAB contactPairs supplies 16 profiles x 2 layouts.
DRAW drawContactPair excludes by field_profile, not by full pair.
previewSiteDraws refuses more sites than profiles, preserves recorded pairs,
and retries collisions with reserved peer profiles.
Coverage: distinct profile per fresh site, not distinct individual labels or layouts.
Misses by design: Name, Email, Phone and Message recur across profiles.
Counting 32 pairs would overstate actual usable capacity of 16.

V4. Pool slugs and neighborhoods.
SITEMAP buildPages draws without replacement within a site.
DRAW previewSiteDraws holds URL_SLUG_POOL_KINDS across sites, per page kind;
service_city holds are additionally scoped to the geography file.
SITEMAP replaces a colliding pick from remaining values, leaving an uncolliding
old random sequence intact. It preserves recorded positions.
POOLS expectedFiles sums these files' network needs.
Coverage: the exact #564 failure already has a network draw and early size refusal.
Misses by design: same slug across different kinds or neighborhood geographies,
recorded repeats, contact and thank-you routes, and provider data routes.
This is not global URL-string uniqueness.

V5. Page records and QA groups.
DRAW previewSiteDraws excludes peer and earlier record_ids, question slugs,
folded topic slugs and folded geo-scope slugs.
SITEMAP buildPages/jointSelection jointly select section and child groups,
then check usable group capacity. POOLS expectedFiles sums demand.
POOLS checkPoolFile also rejects duplicate page-record and question slugs.
Coverage: allocation identities and viable parent/child selections.
Misses: two different records can still have equal titles or subjects.
Raw count is not a proof of group capacity or distinct published labels.
The per-record validator checks nonempty subject/title, slug syntax and smells,
not cross-record title uniqueness.
Source: .claude/workspaces/seo/satellite-network/lib/page-records.ts
assertValidPageRecord.

V6. New update pages.
DRAW resolveSiteIdeas compares proposed slugs and folded titles against drawn,
snapshot, pending-cycle and other recorded identities before appendedPages emits.
Coverage: a new idea cannot evade collision checks merely by avoiding a pool.
Misses: no general semantic similarity rule. Already planned/replayed ideas retain
existing behavior. This path is not a random pool consumer.

V7. Provider rankings and printed windows.
PROVIDERS buildProviders/rankGeography/rankWithOverride freeze evidence-ranked
orders per city and check observed provider count, not exclusive ownership by site.
SITEMAP buildPages takes provider reviews from the earned head.
RANK assignRankedWindows groups equal earned orders across pages, preserves fixed
windows, covers the client on one planned page, and spreads openings where possible.
When choices run out it deliberately repeats. checkRankedList enforces the assigned
window and true numbering. Prep and VERIFY use this same library.
Coverage: accurate data and maximum available window spread under this policy.
Misses by design: exclusive provider names or unique windows at any network size.
The probe below produces 11 assignments and only 2 distinct windows from 4 providers.

V8. Citation draws and client links.
LINKS allocateDilutors checks total per-site need and draws distinct URLs within
that call. allocateEligibleDilutors selects per-page eligible URLs and permits reuse
on a site's later pages. CAP projectedDilutorTally/maySiteTakeUrl reserve pending
refresh choices and permit a URL on up to 3 sites. Existing carriers may reuse it.
PLAN planSitePlacements and assignSiteAnchors distribute placements and anchor
shares. They deliberately repeat anchor types and client names, and refuse mixes
that cannot fit. They do not allocate exclusive client text to each site.
Coverage: fit, bounded citation reuse, placement and share requirements.
Misses: global unique citation titles or strings. Requiring them changes the product.
The swap selector in write-satellite-content/scripts/dilutor-opener.ts
selectSwapCandidates is another admission path. Its detailed matching algorithm
was not checked here. Its callers and function surface were located.

V9. Hosting accounts.
INIT runInit resolves pins to enabled account ids, rejects two pins on one account,
requests ledger assignments, then resolves the completed config's labels and checks
account collisions again before publication.
Coverage: the identity consumers actually resolve, not just distinct pool rows.
Existing-ledger sharing produces a warning rather than forced reassignment.
The backing SQL assignment algorithm was not fully reviewed here.
Source: .claude/skills/_shared/libraries/hosting-ledger/index.ts assign interface
and unique index; INIT runInit is the inspected consumer.
Do not fold this transactional external allocation into an in-memory helper.

V10. Legacy visual pools.
.claude/skills/dev-render-satellite/scripts/variant-assignment.ts
assignNetworkPairs excludes occupied hero/columns and header/footer pairs;
assignProfiles filters theme-compatible profiles and refuses exhaustion.
ensureNetworkAssignments has a network occupancy prepass and skips package targets
at renderer 1.12.0 and newer. I inspected its entry and assignment functions,
not every migration/release branch.
.claude/skills/dev-render-satellite/scripts/favicon-assign.ts planFavicons reserves
catalog marks and refuses exhaustion per letter. Package targets use package marks.
Coverage: pooled pair/profile/mark identities on their supported render paths.
Misses: perceptual difference. New package sites do not use those pools.

V11. Independent design draws and image generation.
.claude/skills/_shared/libraries/site-design-constraint.ts drawSiteConstraint
makes a 4-family shortlist per font role and an accent interval per site.
shortlist checks 4 available families, not network size. checkPackageConstraint
checks membership and hue/saturation, not sibling exclusivity.
.claude/skills/design-create-design-system/scripts/generate-satellite-tokens.ts
generateSatelliteTokens derives colors from persona id without peer exclusion.
.claude/skills/design-bootstrap-image-slots/scripts/generate-logo.mjs
generateLogoSvg picks shared logo family/composition/temperament independently.
generate-background.mjs generateBackgroundSvg makes a weighted pattern pick.
These intentionally allow component reuse. Distinct value allocation would not
prove distinct final appearance.
Slot-planner.ts planImageSlotsFromSources/buildSlot constructs slots from page
rules. It does not distribute a finite image pool among sites.

V12. Pool freezing and normalization are separate from allocation.
PATHS networkPoolPaths resolves shared files, slugify folds accents and truncates
to 50 characters, and geoKey combines folded city with region.
POOLS checkPoolFile rejects raw case-insensitive duplicates and schema defects.
expectedFiles counts rows. It does not count every consumer-normalized equivalence
class. A pool can have enough rows and too few usable outputs.
POOLS runRecordedBuild extends citations only. runRecordedCheck checks citations
and parity instead of rebuilding every frozen pool.
These are constraints on upgrades, not a missing generic draw function.

## Checks comparing sites today

F1. Body prose and headings.
VERIFY positionedPageSentences/rawPageSentences read Markdown paragraph tokens.
inlineProse drops inline code and bare/linkified URL text. Raw HTML blocks do not
enter those sentences. collectPageCopy separately finds ATX H2-H6 by line regex.
It does not discover every rendered heading form, H1, table cell or UI field.
repeatFindings groups exact normalized sentences across sites.
headingRepeatFindings does the same for collected headings, excluding the site's
section-root titles. Neither proves semantic variety.

F2. Current exemptions are already more than a tiny constant phrase list.
VERIFY collectPageCopy marks page/root titles, supplied author/headcount/background,
quotations, topic passages and claim bindings as exempt sentence norms.
rankedDataRows/isDossierRow remove only the three dossier name/city forms inside
the recognized ranked list. The structural location matters.
repeatFindings considers unexempt occurrences, not every visible copy of a string.
A replacement must retain this factual distinction without globally exempting any
paragraph that happens to name a provider.

F3. Peers and repair ownership.
VERIFY collectAffectedCopy reads manifest pages. collectPeerCopy silently reduces
its surface when peer directories, manifests, sitemaps or bodies cannot be read.
Peers contribute comparisons but do not receive repairs.
This can make an incomplete comparison look clean. It is different from pool size.
collectCopyEvidence binds bodies and selected evidence to a copy verdict;
routeCopyVerdict handles model judgments. A new exact floor must preserve stale
verdict detection and repair ownership. I did not review every verdict-state branch.

F4. Chrome has two consumers of one comparator.
write-satellite-content/scripts/dedupe-chrome.ts findChromeCollisions feeds
VERIFY chromeRepeatFindings and chrome repairs.
test-audit-satellite-network/scripts/chrome-repeat.ts checkChromeRepeat uses
compareChromeStrings for the audit. nav_labels and not_found.return_link compare
at any word count. Other fields need at least 4 normalized words.
_shared/libraries/chrome-copy.ts chromeStrings enumerates nav labels, menu label,
not-found fields, footer and optional strapline. It is not a rendered-text walk.
checkChromeRepeat skips package sites. Blanket exemption of nav labels would
weaken the existing short-label rule, not merely preserve current behavior.

F5. Designer package text has its own exact floor.
PACKAGE packageSentences removes bindings, extracts structured HTML text,
then keeps sentences ending in punctuation with at least 4 words.
checkNetworkPackageSentences compares chrome/template literals across packages.
_shared/scripts/check-site-design.ts --network writes design-review requests.
Coverage: repeated literal footer prose such as #536.
Misses: short/unpunctuated headings, text injected by bindings, and collisions
between a designer literal on one site and a writer field on another.
This check is already broader than the three VERIFY functions named in intake.

F6. Home display copy is another surface.
write-satellite-content/scripts/home-display.ts homeDisplayFieldErrors checks
claims, proper nouns and forbidden links. VERIFY checkHomeDisplay invokes its
validation. The body-copy collector does not collect the sidecar's text.
I found no exact cross-site home-display comparator on these inspected paths.
Rendered overlap may notice substantial overlap, not each equal field.

F7. Rendered audit compares aggregates, not all equal text slots.
AUDIT buildPayload builds 5-word text shingles from rendered HTML for manifest
pages, then suppressInvariantShingles removes shingles shared by every page within
a site. pairwiseResults compares maximum page containment, structural digest
Jaccard, URL-slug Jaccard, and equal design-system hashes against thresholds.
One equal heading or slug can pass. Site-wide repeated footer wording can disappear
with the invariant shingles. This cannot replace an exact authored-text floor.
AUDIT assertUniquePhotoHashes rejects equal photo bytes;
assertUniqueFavicons rejects equal mark ids or linked favicon bytes.
These prove identity equality, not visual resemblance.

F8. Design spread is not strict uniqueness.
.claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts
validateHomepageDirections rejects exact direction/per-kind idea duplicates and
requires lockup, pinning and per-kind arrangement spread with a two-thirds cap.
It intentionally permits equal axis values. Paraphrased identical compositions
can still clear text equality.
test-audit-satellite-network/scripts/network-near-similarity.ts advisoryPairs
reports DOM-tag shingle similarity without changing pass/fail.
verify-rendered-review.ts verify paths bind judged package/capture findings and
route repairs. I located and read its binding/repair surfaces, not every judgment
rule or paid review prompt. No claim that this is a complete semantic detector.

## The 15 issues

H codes identify reports, not 15 separate root causes.
State.yaml sources establish the delivered leaf associations. Some leaves cite
several issues, so the report's own Observation/Why controls classification.

| Code | Class | What actually failed | Inspected evidence |
| --- | --- | --- | --- |
| H328 | Other: mandated machine text | Methodology required raw criterion key. Uniqueness would only demand different wrong labels. | CLOSED/satellite-name-checks/criterion-label/brief.md What, Why; PROVIDERS buildProviders/rankGeography |
| H398 | Other plus missing heading coverage | Fixed home order/formulas converged. Exact and paraphrased headings mixed. | CHARTS/satellite-copy-variety/INTAKE.md #398 Observation, Suspected cause; CLOSED/satellite-copy-variety/editorial-direction/brief.md Why |
| H504 | Missing field plus writer formula | Heading text bypassed paragraph floor. Review templates taught a literal Source line. | CLOSED/archetype-templates/archetype-copy-rules/brief.md Why; VERIFY rawPageSentences/headingRepeatFindings |
| H526 | Other: required structure | Who-writes link host, fixed about order, required wording. Report says no two equal sentences. | CHARTS/sameness-contracts/INTAKE.md #526 Observation, Suspected cause |
| H528 | Other: legacy label reader | Missing custom label fell back to raw key. Recurrence of H328 through frozen data. | CLOSED/sameness-contracts/ranking-label/brief.md Why; CHARTS/sameness-contracts/INTAKE.md #528 Suspected cause |
| H529 | Other: forced ranked presentation | Client-first, whole earned order and common heading made all lists alike. There were 12 providers, not an undersized unique-value pool. | CLOSED/sameness-contracts/earned-rank/brief.md Why; CHARTS/sameness-contracts/INTAKE.md #529 Observation |
| H530 | Mixed, historical exact escape unresolved | Existing heading floor should have caught exact body headings. Paraphrases exceeded exact equality. Later 10-site proof passes. | CLOSED/network-spread/heading-floor-scale/brief.md Why; CHARTS/network-spread/INTAKE.md #530 Suspected cause; executed test P2 |
| H536 | Missing package field plus other design policy | Package footer literals unexamined, with common about composition, lockup and pinning. | CHARTS/home-about-formula/INTAKE.md #536 Observation, Suspected cause; PACKAGE packageSentences |
| H537 | Pool/title coupling too small | Three about slugs supplied titles to ten sites. Fixed by identity-owned titles, not by inventing seven more About synonyms. | CLOSED/about-titles/about-identity-title/brief.md What, Why; PERSONA assertAboutTitleCatalog |
| H539 | Other: in-flight compatibility | Missing label on frozen dossier now caused schema refusal. A stricter new writer did not upgrade its old input. | CLOSED/ranked-provider-lists/derived-criterion-label/brief.md Why |
| H542 | Other: mandated editorial moves | Home and display lines repeated a sequence through paraphrases. | CHARTS/home-about-formula/INTAKE.md #542 Observation, Suspected cause; CLOSED/home-about-formula/writer-move-duties/brief.md Why |
| H544 | Other: forced window/head formula | Shared earned head plus rank-1 start rule forced same opening. | CLOSED/ranked-provider-lists/ranked-list-window/brief.md Why; RANK assignRankedWindows |
| H558 | Choice capacity and placement policy | Six of eleven lists opened on same four names. Client-at-rank-1 constraint and no assignment prevented spread. Not evidence that the dossier contained only four providers. | CLOSED/ranked-opening-run/ranked-window-assignment/brief.md Why; RANK assignRankedWindows |
| H561 | Other: false positive | True provider name/city rows entered prose repeat repair and could never converge. | CLOSED/dossier-row-repeat/ranked-row-data/brief.md Why; VERIFY rankedDataRows/isDossierRow |
| H564 | Pool too small plus no exclusion | Two about slugs covered ten sites because sizing used largest site need. Both producer defects are now fixed. | CLOSED/network-distinct-slugs/network-distinct-slugs/brief.md Why, What; POOLS expectedFiles; DRAW previewSiteDraws |

Correction to intake: H558's "same four providers" describes an opening, not a
four-row provider pool. The inspected delivered brief does not support that count.
H530's historical exact-repeat escape remains unverified. Do not label it a
proven missing-field defect when the field's floor already existed.

## Prior decisions that bind this chart

L1. Preserve facts and remove prescribed wording/structure.
sameness-contracts CHART.md Forks taken deletes part lists and fixes footer-link
ownership and earned ranking. satellite-copy-variety Forks taken assigns network
editorial direction, voice inputs, honest contact routes, per-site nav routes,
and deterministic floor plus model review. satellite-sameness Forks taken keeps
disjoint QA draws and one reader-focus rule. D1-D3 keep these.

L2. Preserve allocation identities and recorded values.
pool-slug-repeat Forks taken requires network slug exclusion, summed needs,
and no repair for already planned networks.
satellite-identity-spread Forks taken fixes the final-name comparator, shared name
allocation, identity fit and deployed persona preservation.
satellite-slugs Forks taken requires one accent-folding slug function.
A helper that changes seeds, normalization or existing picks changes these locks.
The newer signpost says in-flight networks must receive fixes. That conflicts
with treating every already-planned network as permanently immune. This chart
must state the intended result and hand the upgrade mechanism to W3.

L3. Keep intentional factual reuse.
dossier-row-repeat Forks taken exempts only exact dossier rows in their ranked
location. ranked-provider-lists allows earned contiguous windows and derived
labels. ranked-opening-run Forks taken assigns windows and changes client-link
placement when a window excludes the client.
Strict unique-provider/window refusal changes these outcomes and needs a new
explicit decision. RANK currently repeats when available choices run out.

L4. Preserve existing floors until a replacement proves their behavior.
network-spread Forks taken covers the 10-site heading proof, declared design axes
and package sentence checking. chrome-copy-collisions keeps chrome avoidance at
write time and its prose scope. Current chrome comparator additionally contains
a later short-label rule. Blanket short-label exemptions would change live code.
pool-smell-freeze Forks taken keeps freeze-time smell refusal.
A general no-repeat helper does not replace any of these independently.

L5. Visual migration is mostly a different territory.
satellite-layout-spread Forks taken preserves its assignment prepass, frozen
variant pools and concrete photo checks. V10 shows package targets now bypass
pooled assignment. Do not revive pooled rendering as the new universal allocator.
All L claims above come from the named charts' Forks taken sections, read once.

## Material forks and practitioner questions

D4. Define equality and permitted reuse before extracting a helper.
O1a, recommended: retain each producer's existing uniqueness key, scope and reuse
policy. Unify text collection where it demonstrably loses output.
O1b: one strict network-wide allocator. This forbids true ranked data, font reuse,
shared contact labels and citations that CAP currently allows.
O1c: one configurable allocator for every policy. It can preserve behavior, but
creates a general engine without evidence it removes a current failure.
Sources: V1-V12 and P3. Question Q1: which specific new finite value pool still
lacks network reservation after H564, and what failing production case proves it?

D5. Choose the text unit and its ownership.
O2a, recommended: extract rendered/parsed authored text with site, page, role and
repair owner, then compare sentences and whole short authored headings/labels.
Use the same extraction rules across writer and designer outputs.
O2b: compare every text node or every word. Inline formatting then changes units,
and ordinary facts become failures. Long lists of exceptions follow.
O2c: keep only existing field enumerations. Cheap, but P3's omissions remain.
Sources: VERIFY inlineProse/collectPageCopy, PACKAGE packageSentences.
Q2: does "visible" include closed mobile navigation, form errors, 404, thank-you,
accessible names, generated CSS text and image alt text? Which rendered states
are required? A static HTML walk alone cannot prove runtime visibility.

D6. Make allowed sharing contextual.
O3a, recommended: fixed UI exemptions plus data/quotation exemptions resolved from
existing structured evidence and exact position. No model-created global allowlist.
O3b: raw phrase list per network. Simple initially, but every provider, citation,
quotation and locale adds entries. A copied marketing sentence could be exempted
elsewhere merely because it also occurs in a valid data slot.
O3c: no exemptions. Recreates H561 and forces false factual variation.
Sources: VERIFY collectPageCopy/rankedDataRows and VOCAB contact profiles.
Q3: should current nav-label uniqueness remain? Adding "Contact" to a global list
would relax that rule, while exempting the contact route alone need not.

D7. Choose the failure owner and upgrade boundary.
O4a, recommended: source-side failures repair the field's writer/designer;
render-stage exact checks catch composed output and attribute it to the source.
An incomplete required comparison is explicit, not a clean result.
O4b: put all comparisons in the late audit without source ownership. This catches
more bytes but can only reject the network or route speculative repairs.
Sources: VERIFY repairBrief/chromeRepeatFindings, check-site-design.ts network mode,
AUDIT buildPayload, and F3's tolerant peer reads.
Q4: which stage is authoritative for the new floor, and what can that stage read
and repair before a build exists? Q5: how does an in-flight network receive the
fix without changing deployed snapshots? PLAN checkDrift alone does not solve it.

## The two open points

F9. A short universal phrase list is not established.
Read-only static probe over all 79 fixture dist HTML files found 917 normalized
candidate slots and 7 forms shared across sites, 6 shorter than 4 words:
Contact, Thank You, Site pages, Skip to content, Cottonwood Plumbing & Drain,
Home, and Understanding Your Household Septic System.
The probe collected p, headings, links, buttons, labels, cells and related text,
ignoring script/style/head/template and explicit hidden attributes.
It did not compute CSS visibility or dynamic states, and nested elements can
contribute overlapping slots. These are candidates, not 7 approved exemptions.
Source data: fixture-network/sites/site-*/07-build/dist/**/*.html.

The fixed UI vocabulary can stay small. The full allowed data set cannot be
bounded by that count: VOCAB has recurring form labels, PROVIDERS supplies
network-specific names, LINKS supplies citation titles, and VERIFY exempts
verified passages. I did not inspect a real consumer network and cannot give
its phrase count. Recommend a small fixed UI rule plus contextual evidence,
not a promise that one short global string list is enough.

F10. Ten-site deterministic coverage belongs in the cheap gate.
P1 and P2 already prove the critical production paths at ten sites in under two
seconds combined on this machine. Add their relevant cases, or an equally thin
combined ten-site production-path case, to the cheap gate.
package.json framework:verify:cheap currently runs test:satellite-fixture-network.
The planner/content tests are in later verify groups, not that cheap command.

I would not make all ten sites full recorded pipeline copies yet.
FIXTURE SITES is four hardcoded sites. The README Recorded inputs says content,
builds and external outputs are recordings. buildSteps also has a separate two-site
homepage chain. The runner does two main runs for determinism, then extra phases.
package.json gives the entire fixture command 75 seconds. FIXTURE entry code also
limits each child to 75 seconds. Its timing comment reports an earlier 24.7-second
script-run measurement, not a current ten-site benchmark.
Adding six site specs alone supplies neither their genuine recordings nor enough
proven pool capacity. No ten-site full-fixture timing was run here.
Answer: yes for the slim ten-site draw/check proof. Full recorded ten-site fixture
inside today's gate is unproven, and should not be a prerequisite for closing
known extraction gaps.

## Proposed independently checkable outcomes

A1. Ten-site gate proof.
Use actual shared preview, planner output and exact check routing, including one
short-pool arm and an affected-to-peer arm. Preserve existing behavior.
Independent of production extraction changes. Existing P1/P2 are starting evidence.
Sources: their tests and package.json cheap gate.

A2. Complete authored-text comparison and repair attribution.
Close raw HTML/code, package headings, display-copy and cross-source omissions
through one collection policy, preserving factual/role exemptions and read-only
peers. Start with P3 failures and existing exact-floor tests.
This is one outcome with extraction, equality, exemptions and repair routing
proved together. Splitting extraction from exemptions into separately landable
changes invites an unusable checker in between.
Sources: F1-F6, P3 and H561.

A3. Boundary to W3: in-flight acceptance.
Require one already-building network to consume A2 and finish repairs, while a live
network remains unchanged. This is a dependency for claiming in-flight success,
not authority to design the upgrade system in this chart.
Sources: signposts Taken item 6; PLAN checkDrift; DRAW retained_url_slugs behavior;
POOLS runRecordedBuild. W2 and W3 need a concrete contract before claiming success.

A4. No standalone "replace every allocator" leaf on current evidence.
A new helper is justified only by a failing uncovered exclusive-allocation case
and a smaller implementation that preserves V1-V12 policies and saved outputs.
Otherwise leave the working allocation paths and their guards in place.
Sources: P1, existing DRAW centralization, and the different policies above.

Dependency: A1 can land alone. A2 can be developed against today's producers.
A2 must prove collection plus allowed sharing together. Its building-network
acceptance depends on A3's upgrade boundary. No dependency requires converting
hosting, variants, citations or ranked windows to one allocator first.

## Lifetime pitfalls

R1. Distinct rows can collapse to one consumer value.
Count and reserve normalized emitted identities, not raw rows. Already exemplified
by hosting labels resolving to one account. PATHS slugify also folds/truncates.
Sources: INIT runInit final label resolution; learnings/history/
2026-10-18-frozen-hosting-label-resolution.md Evidence and Learning.

R2. A new blacklist or pool order changes deterministic draws.
Do not widen seed inputs before replaying old picks. Do not reorder unrelated
random consumption in SITEMAP buildPages. Existing retained picks and retry-on-
collision behavior protect this. Snapshot checks can otherwise stop maintenance.
Sources: PERSONA identityDrawSeed; DRAW drawContactPair/previewSiteDraws;
PLAN checkDrift; learnings/history/2026-09-28-seed-fed-blacklist-breaks-replan.md
Evidence and Learning.

R3. Pools are shared files, not per-site fixtures.
A staged neighborhood or slug file can move every sibling draw and fail later as
PLAN_DRIFT. New tests must isolate or restore it.
Sources: PATHS networkPoolPaths; SITEMAP buildPages;
learnings/history/2026-10-24-staged-pool-bytes-drift-sibling-draws.md Evidence/Learning.

R4. More complete reading can expose impossible requirements.
H561's loop is the concrete warning. Repeated true names, references and UI text
must not require writer repairs. Conversely, exemptions must not swallow full
paragraphs or all nav labels by string alone.
Sources: VERIFY rankedDataRows/isDossierRow; chrome-repeat.ts compareChromeStrings.

R5. Source and rendered checks can disagree.
Bound expressions, inline code, HTML structure, pooled renderer versions and
package templates change what the visitor receives. Both acceptance and repair
must refer to the same emitted text. Keep current guards until their replacements
prove the old failures, including cross-source collisions.
Sources: PACKAGE packageSentences, VERIFY inlineProse, AUDIT buildPayload;
learnings/history/2026-10-29-cross-site-repeat-fix-layer.md Evidence/Learning.

R6. Network extension and subset work change reservations.
Future peers, recorded holdings, rejected/pending ideas and already-deployed sites
all affect capacity. A static pool-size >= site-count assertion is insufficient.
Sources: DRAW previewSiteDraws/resolveSiteIdeas; CAP projectedDilutorTally;
SITEMAP jointSelection; variant-assignment.ts assignProfiles.

R7. Passing fixtures can miss the relevant production path.
Four distinct site types are not ten sites competing for one file. Four synthetic
headings are not a composed package plus display sidecar. Keep both an exact
capacity-boundary case and an actual emitted-output case.
Sources: FIXTURE SITES/buildSteps; P1's cloned-site test; P3.

## Local proof and limits

P1. Ran:
`bun test ./.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts --test-name-pattern 'network-distinct-slugs criterion'`
3 pass, 0 fail, 105 assertions, 691 ms reported.
The ten-site draw/plan agreement case, nine-slug exhaustion case, and held-
neighborhood exhaustion case passed. Test stage writes under createTempProjectRoot
and afterAll cleans it. The helper was inspected.

P2. Ran:
`bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts --test-name-pattern 'heading floor at network scale'`
4 pass, 0 fail, 121 assertions, 778 ms reported.
The ten-site heading table produced 24 heading findings. The all-deployed,
missing-affected-body and missing-peer cases passed as currently designed.
makeRepo stages temp roots and afterEach removes them. Existing AJV unknown-format
warnings were printed. These tests do not establish correctness of URI formats.

P3. Inline Bun probe called existing exported functions without writing files.
pageSentences('<p>This identical line reaches both sites.</p>') returned [].
pageSentences('Use `shared diagnostic label` today.') returned ['Use  today'].
packageSentences('<h2>Read these guides</h2>', 'home.html') returned [].
assignRankedWindows with 11 fresh pages sharing a four-provider order returned
11 windows, with only two distinct windows. This demonstrates current honest-reuse
behavior, not a new allocator defect.

P4. The F9 HTML inventory was an inline Python read-only probe. No script or scratch
folder was created for P3/P4. P1/P2 used their own temp folders and cleaned them.
No paid/model/full-fixture run or outside-network inspection was done.
No performance claim about a full ten-site recorded pipeline is established.

## Simpler change and final recommendation

D8. H537 already demonstrates the simpler source fix: stop deriving an editorial
title from a tiny navigation slug pool. Identity-owned titles remove that coupling.
H526/H542 similarly needed removal of mandated copy moves, not more rejection.
Sources: PERSONA assertAboutTitleCatalog; SITEMAP buildPages about-title projection;
CLOSED/about-titles/about-identity-title/brief.md; home-about-formula/writer-move-duties/brief.md.

Keep existing network allocation and its early refusals. Put the known ten-site
proofs in the cheap gate. Close demonstrated authored-text omissions with contextual
factual exemptions and source-owned repairs. Do not claim one universal allocator
or one short phrase list solves these 15 different reports.
