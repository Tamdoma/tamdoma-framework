# Map B: writer-checker-rule-source

Read-only investigation at d41fd0ce3f062f52158fe65d0539473eee82e8c5.
Only this return file was written in the checkout.
No agents, network, paid calls, git writes, or implementation changes.

## F1. Position

The useful change is one owner for each executable rule and its writer-facing
facts, with that owner's guidance injected into create and repair contexts.
Do not make a universal checker rule table the source of all writing policy.

There are three different failures here:

- F1a: a writer instruction and a checker encode different rules.
- F1b: two scripts encode different rules, with no model between them.
- F1c: a checker implements its intended rule incorrectly.

Shared definitions remove F1a and F1b drift. They do not remove F1c.
Generating instructions from a defective checker would teach its defect to
writers. Independent positive and negative examples still matter.

Evidence: the inventories below, the #584 probe in F4, the humanizer probe in
F9, and LESSONS.md's 2026-10-22 observation about checker-derived expectations.

The named projection leaves are data projections, not a general system for
generating writing instructions from checker rules. That distinction changes
the size of this chart. See F5.

## F2. Evidence notation and reach

Paths below are repo-relative. These aliases name exact inspected sources:

- S = `.claude/skills/write-satellite-content/`
- C = S + `scripts/content-weaver-contract.ts`
- A = S + `scripts/assemble-page.ts`
- V = S + `scripts/verify-network.ts`
- P = S + `scripts/prepare-briefs.ts`
- W = `.claude/skills/write-content/`
- R = `.claude/skills/write-review-copy/`
- T = `.claude/skills/test-verify/`
- D = `.claude/skills/design-satellite-homepage/`
- L = `.claude/skills/_shared/libraries/`
- B = `.claude/skills/dev-build-astro/`

“Shared” means the same data/function is actually consumed, not two matching
sentences. “Copies” means separate descriptions or implementations remain.
“Partial” means the checker proves a narrower property than the prose says.
An unchecked claim is marked explicitly.

I inspected all 15 satellite page-kind templates, the five satellite repair
subroutines, the batch writer, quickref and three shared copy instructions.
I followed the live claim, noun, link, rank, display, chrome and repair-brief
paths into their functions. Website, design and build pairs are enumerated
below, including partial enforcement and model-only checks.

This is an opening map, not a certified census of every rule in the framework.
I did not trace every architecture gate, every website unit type, or every
legacy validator into every caller. I name that remaining territory in F9.
Do not close an “entire framework inventory” criterion on this map alone.

## F3. Satellite writer/checker inventory

### S1. Page and evidence structure

Writer: `.claude/skills/write-satellite-batch/SKILL.md`, `## Work`.
Also S `kit/quickref.md`, `## Batch lane and zero-API loop`.
Checker: A `assemble`, S `data/page-evidence.schema.json`, and V `checkPage`.

The overlapping rules are:

- Markdown body separate from published frontmatter.
- Evidence identifies the slug and carries a nonempty meta description.
- Claim bindings, applied ideas, anchor judgments and final-body judgment hash.
- Valid binding kinds/keys, source metadata and judgment fields.
- Reassemble after changing a body or evidence draft.
- Assembly stamps generation metadata and writes the final page/evidence.

Copies: the draft instructions list fields by hand, while the final schema
lists required fields independently. They are not identical contracts.
Current gap: Work does not explicitly tell the writer to emit `slug`, but
A `assemble` rejects a draft whose `draft.slug !== brief.slug`.
The schema requires `_schema_version`, but A now stamps it itself. Do not
turn that already-solved field into another writer requirement.
A also stamps frontmatter and generation, so their deterministic fields
should stay out of model work.

### S2. Body H1 ownership

Writer: batch `## Work`, plus page-kind article/blog_post/provider_review
`## LLM Template` explain that the hero prints the planned title.
Checker: A `assemble` and V `checkPage` both call shared `findBodyH1s`.
Copies: model instruction versus shared executable heading scan.
Agree on no authored body H1. A table is unnecessary for the scan.

### S3. Client-link sentinel and placement

Writer: batch `## Work`, every page-kind `## LLM Template`, and
`targeted/repair-{paragraphs,review,links}.md`, `## Item resolutions` and
`## Draft conversion and swap repairs`.
Checker: C `injectClientLink`, `projectWriterClientLink`, A `assemble` /
`finalBodyFor`, V `authoredClientLinkFindings`, and L `ranked-window.ts`
`checkRankedList` for rank placement.

Shared: actual injection and the prep/repair four-field link projection.
Copies: the prose about permitted page kinds, sentinel count, refusal and
placement remains handwritten across templates and repairs.
The basic body/no-body and rank placement rules agree in the paths read.
The writer's “natural host” judgment is not proved by sentinel counting.
The no-self-description/client endorsement rule in quickref is semantic.

Important boundary: A may assemble an explicit refusal without the link;
V can still fail a site whose plan requires it. That is deliberate separation
of recorded refusal from site acceptance, not necessarily rule drift.
Evidence: A `assemble` clientLinkRefused branch, V
`authoredClientLinkFindings`, repair-links `## Refusals`.

### S4. Dilutor links and outbound targets

Writer: all 15 page-kind `## LLM Template` sections say one worded link per
assigned URL. Repair `## Item resolutions` enumerates missing, duplicate,
empty-anchor, URL-anchor and unplanned-outbound failures.
Checker: C `assertPageLinks`, called by C `assertClaimBindings`, A `assemble`
and V `checkPage`.

Rules enforced: each planned dilutor exactly once, nonblank anchor, no URL
as anchor, no unplanned absolute HTTP(S) destination, provider website link
ban, provider-named external anchors restricted to recorded profile targets,
and rank-item link restrictions.
Copies: writer prose and checker predicates. The basic URL/count rules agree.
The checker permits relative internal destinations without this outbound
allowlist. “Provider anchor always targets its profile” is therefore broader
in the templates than `assertPageLinks`, which exempts relative links and
the client URL. Do not claim the prose is an exact description of that code.

### S5. Claim binding and credit

Writer: page-kind topn_list/comparison/provider_review `## LLM Template`
“Citation rule, literal”, batch `## Work`, quickref `## Writing brief`, and
repair `## Item resolutions`.
Checker: C `resolveBinding`, `assertClaimBindings`, `assertNumberCoverage`,
`googleForm`, `printedNumbers`, `maskProviderNames`.

The executable rule resolves a real provider reference with exact source URL
and observation date. Printed dossier numbers require bindings and the
proper credit form. It masks provider-name digits and letter-led codes.
Heading figures can be credited by a same-binding non-heading sentence in
the heading's section. Linked page-level Source lines remain supported.

Copies, and currently incomplete agreement:

- The templates say every provider number/date/named credential is bound.
  `assertNumberCoverage` only demands coverage for numbers in the dossier
  number set. It is not a complete claim or credential truth checker.
- The templates select profile-link credit when the provider has a profile,
  with a website-host/no-profile alternative. `googleForm` instead selects
  the profile form for Google kinds or a source equal to that profile URL.
  A non-Google third-party fact can require its own plain host even when
  the provider has a profile. The prose still omits that case after #554.
- The heading-credit and name/code-number exceptions are in code and tests,
  not fully stated in the three literal citation blocks.

This is a good first bounded family for shared guidance. It needs a decision
about intended truth/credit policy before copying current checker behavior.

### S6. Category totals

Writer: quickref `## Writing brief`, last bullet.
Checker: C `rankingCategoryTotals`, `categoryTotalOwners`,
`maskCategoryTotalFigures` inside `assertClaimBindings`.
Copies, with the same intended three clauses: label/criterion exemption,
“of N/of the N” outside it, provider-owned same-number exception requiring
source credit. #566 changed the checker and added the manual quickref bullet.
It did not create shared generated guidance.
Display fields use `assertFieldClaimCoverage`, which does not apply the
page category-total masking. That is a separate field contract, not proof
that one identical claim algorithm should be imposed on both surfaces.

### S7. Proper nouns

Writer: quickref `## Writing brief`, page-kind input bullets and repair noun
items. Display has its own plain-text wording.
Checker: C `buildReviewProperNounAllowlist`, `buildPageProperNounAllowlist`,
`unknownProperNoun`; A `assemble`; V `checkPage` / `repairBrief`;
S `scripts/home-display.ts` `loadDisplayCheckCtx` / `homeDisplayFieldErrors`.

Shared builder/scan now includes page subject entities, assigned dilutor title
runs, matching citation publishers, regions and service areas. Repair rebuilds
its list rather than trusting a stale prep copy. #559 removed assembly's scan.
Writer prose is still copied, but the dynamic name lists are projected from
shared code. Agreement is materially better than before #559.

Limits: page prose skips headings. Display uses `skipHeadings:false`.
A capitalized multiword-run heuristic is not a check of every proper noun.
Single-word inventions and semantic factual accuracy need the review lane.

### S8. Topic facts

Writer: quickref `## Writing brief`, batch `## Work`, repair topic-binding
items, R `subroutines/lanes/satellite.md`, `## Process`.
Checker: C `assertTopicBindings`, A `assemble`, V `checkPage`.
Copies, partial: code proves each declared binding names a known fact and its
passage exists in the body. It does not discover every stated fact, prove
entailment against excerpts, or require publisher attribution for every such
passage. Those duties remain with the writer/reviewer. Do not generate a
claim that the script certifies them.

### S9. Methodology and rank windows

Writer: page-kind topn_list/comparison `## LLM Template`; repair-links
`## Item resolutions` contains all ranked_list_* resolutions.
Checker: C `assertMethodologyNote`, L `ranked-window.ts` `checkRankedList`,
A `assemble`, V `checkPage`.

Shared: rank-window assignments/checks and the label parser.
Copies: instructions for window start/length, real provider order, client
position, exactly one provider list, methodology link on an excluding window.
These structural rank rules agree in the paths read.
Partial: `assertMethodologyNote` only requires the label in non-heading prose.
It does not prove the complete method, client's evidence value or source.
The comparison's contiguous-window/table duties are not implemented by the
topn-only `checkRankedList` call sites.

### S10. Hub children

Writer: page-kind topic_hub/topic_cluster `## LLM Template` and
`## Validation`: one `[title](url)` per child, exactly once.
Checker: V `checkPage` checks sitemap child route membership using a Set.
Shared: P `briefJson` and V `repairBrief` obtain children through
`sitemapChildren`, then project slug/display_title/url.
Copies, partial: verify proves a child destination is present. It does not
prove exactly one occurrence or the exact title anchor. A `assemble` has no
corresponding hub-child loop in the function inspected.

### S11. Disclaimer evidence

Writer: S `subroutines/shared/disclaimer-instruction.md`, all page kinds'
`## Validation`, plus quickref's facts rule.
Checker: A `assemble` disclaimerSentences/disclaimerHash block.
Copies: the hash and verbatim-presence requirements agree. The script only
checks marked sentences. It does not discover disclaimers or prove identity
claims. Avoid generating a promise that those judgments are mechanical.

### S12. Cross-site copy

Writer: quickref `## Writing brief` and
S `subroutines/shared/cross-site-copy-rule.md`, `## Rule`, `## Exempt matches`,
`## Marking`.
Checker: V `collectPageCopy`, `repeatFindings`, `headingRepeatFindings`, plus
the copy-verdict routing functions. Semantic review is instructed in S
`subroutines/phases/verify.md` and the shared copy rule.

Copies remain even though the shared doc calls itself the single source:
quickref restates four rule bullets, and phases/verify.md `### 2. Judge`
repeats the rule/exemption list too. Exact normalized sentence and heading
repeats have script checks. Framing, reader usefulness and drafting-constraint
narration have a model verdict. Never flatten both into string matching.
The shared doc exempts headings from repeated-sentence matches but separately
calls repeated headings a review finding. Those are different checks, not an
instruction to exempt all headings everywhere.

### S13. Chrome shape, selection and label bounds

Writer: S `subroutines/shared/chrome-copy-instruction.md`, `## Which contract
applies`, `## Selection contract`, `## Roots contract`, `## Label rules`;
repair-chrome `## Item resolutions`; V `repairBrief` label_constraints.
Checker: L `chrome-copy.ts` `sectionRoots`, `parseChromeJson`, `requireLabel`;
S `scripts/check-chrome-set.ts`; V `checkChrome`.

Shared among script consumers: parser, section roots, MAX_LABEL_LENGTH=22.
Copies in guidance: renderer threshold 1.12.0, 1–3 words, 22 characters,
selection/roots contract and JSON example.
Agree on selected routes being unique sitemap non-noindex entries, exact
label key coverage, required fields and nonblank optional strapline.
A 1–3-word bound is not enforced by `requireLabel`; it only checks length.
Free probe accepted nav label `a b c d` under the routes contract.
This is under-enforcement, not a valid writer being rejected.
Destination meaning and whether identity supports a strapline are judgments.

### S14. Chrome uniqueness

Writer: chrome shared instruction `## Label rules`, repair-chrome item for
`chrome_copy_repeat`.
Checker: `.claude/skills/test-audit-satellite-network/scripts/chrome-repeat.ts`
`isRepeatable` / `compareChromeStrings` / `checkChromeRepeat`;
S `scripts/dedupe-chrome.ts` `findChromeCollisions`; V `chromeRepeatFindings`.

Shared predicate across verify and audit: label fields compare at any length,
prose at four normalized words, either side's field can make a match count.
Copies remain in writer prose. Basic rule agrees.
Package-site audit exclusion exists in `checkChromeRepeat` via `hasSitePackage`.
Do not assume pooled-chrome checking covers authored package chrome too.

### S15. Home display

Writer: S `targeted/display-copy.md`, `targeted/repair-display.md`;
S `scripts/home-display.ts` `DISPLAY_COPY_RULE`.
Checker: S `scripts/home-display-contract.ts` `parseHomeDisplay` /
`parseDisplayField`; home-display `homeDisplayFieldErrors` calls C's shared
claim and noun functions; `check-home-display.ts` invokes these.

Rules: schema_version=1, nonblank headline, at most three lines, text/claims
field shape, no links/images/bare URLs, in-field binding for dossier figures,
and proper noun list.
Shared code among checkers. Writer rule constant is manually copied into both
docs, and S `test/home-display.test.ts`, `describe('DISPLAY_COPY_RULE')`,
requires inclusion. This is synchronized text, not dispatch-time generation.
Shape example and line cap still have independent prose/parser literals.

### S16. Updates and swaps

Writer: batch `## Work`, repair-links `## Draft conversion and swap repairs`
and `## Evidence, judgments, assembly`, S `units/dilutor-choice.md` route.
Checker: A `swapContexts`, `assemble`; S `scripts/update-units.ts`
`choiceSourceState`, `isValidChoiceFile`, `resolveDilutorEntry`, `buildUpdateBlock`;
V `repairBrief` and update findings paths.

Shared: source/hash helpers and update resolution used by prep/verify/assembly.
Copies: published-body versus sentinel draft conversion, no old URL, preserve
replacement count, rejudge every final anchor, applied_ideas and refreshed
source hashes. The named repair-links and A paths agree on these duties.
repair-paragraphs/review carry their own shorter swap prose, so they remain
additional edit sites. I did not exhaustively run every multi-source swap
branch. Preserve this as a verification requirement, not a claimed proof.

### S17. Policy, drift and direction inputs

Writer: quickref `## Refusal Policy`, `## Voice Seed`, `## Drift Acceptance`,
`## Writing brief`; P `briefJson`.
Checker/helpers: C `refusalPolicyAction`, `detectDrift`, `assertCanonicalPageKind`;
S `scripts/editorial-direction.ts` `requireIntentsFor`; page-brief schema.

The brief carries actual direction, voice, allowed nouns and data projections.
Shared data is useful here. Direction precedence, voice quality and support
for all prose facts remain model policy. The presence/schema checks cannot
certify compliance with that policy. I read the named helper definitions and
brief composition, not every resume caller of drift policy.

## F4. Script-to-script duplication

### X1. #584, still present and reproduced

Producer: `.claude/skills/arch-discover-providers/scripts/build-providers.ts`,
`expectedEvidenceProviders`, `validateProviders`.
Consumer: C `validateDossierGeography`, reached by `loadProvidersDossier`.

Producer requires evidence for rankable providers, sorts them, then retains
unranked names at the tail. Consumer requires evidence for every provider and
checks the full order against numeric values. These are separate definitions
and they disagree today.

Free probe used a clone of fixture-network/homepage-chain/seed/00-network/
providers.json. One nonclient provider was made unrated with zero reviews,
its evidence omitted, and its name placed after the ranked providers:

- `validateProviders`: accepted.
- `loadProvidersDossier`: `PROVIDERS_SCHEMA_INVALID: geography Tucson missing evidence entry`.

Probe directory `/tmp/map-b-providers-7dwL8G` was deleted.
No reporter data or network request was needed.

This belongs in the same “one rule owner” chart, but not in the prompt
projection leaf. A shared rankable-provider/order contract plus an actual
producer-to-consumer test fixes it without touching a prompt or paid recording.
Do not fix it by deleting unrated providers or inventing evidence.

### X2. Prep versus repair page-brief projection

P `briefJson` and V `repairBrief` separately construct identity, voice,
direction, children, topic facts and update shape. Client links alone now
share C `projectWriterClientLink`. Nouns share a builder.

Both validate the page-brief schema before output. This catches shape drift,
but synthesized repair briefs still use `dilutors: []` while prep projects
assigned dilutors. Copied prep and synthesized repair contexts are not the
same construction. Missing semantic context can pass the same schema.
Evidence: P `briefJson`; V `repairBrief` synthesized-page branch.
I did not run a no-prep dilutor repair end to end, so this is a concrete
construction difference, not a proven failing production case.

### X3. Assembly versus verification routing and anchor coverage

A `CLAIM_CHECK_KIND` and V `ITEM_KIND` separately map claim codes to repair
kinds. C owns `CLAIM_BINDING_FAIL_CODES`, but it is not the source of both
mappings. A also implements the anchor multiset comparison inline while V
calls C `validateAnchorJudgments`.
These are same-rule copies with matching intended behavior in the read code.
No current divergence was proved. They belong here if this chart covers
script duplication; do not create a defect claim just because copies exist.

### X4. Already shared script contracts

- C `projectWriterClientLink`: prep and repair link payload.
- L `ranked-window.ts`: assignment and ranked-list checking.
- C noun builder/scan: prep, assembly, verification and display.
- L `chrome-copy.ts` and chrome-repeat `compareChromeStrings`: chrome consumers.
- L `site-design.ts` rule facts/bindings: package checker and writer text.
- B `scripts/lib/composition/section-contract.js` loads shared TS vocabulary
  rather than restating role required fields.

These need no replacement merely to fit the working statement.

## F5. Delivered issues and existing projection reach

### H1. #440 was missing cross-lane context

`issues/closed/satellite-design-lane/contact-form-fact/brief.md`, `## Why`,
and its implementation/report.md `## Changed files` say the writer was never
told about the rendered form and wrote “there is no form”.
The fix added `contact_form_fact` to P and the contact instruction, with an
optional schema property. It patched the writer side, not a shared rule owner.

The sibling client-link-save-rule is #436 per its `brief.md`, `## Why`.
It did create one executable client-link payload rule for design save/build
audit and passed placement to the designer. renderer-target-chrome names
#427/#431, not #440, in its `## Why` and fixes renderer-target timing/migration.
All six sibling state.yaml files carry the epic-wide source set including
#440. That source list does not prove all those leaves fixed #440 itself.

### H2. #549 was bad writer policy, not a checker disagreement

`issues/closed/form-copy-stance/form-topic-silence/brief.md`, `## Why`, says
#440's delivery fact invited copy explaining that the form did nothing.
The fix deleted new `contact_form_fact` emission and changed contact,
thank-you, design-create, design-repair and verify-judge instructions to
silence about form behavior. Stored briefs remain schema-valid.
It patched several instruction sites. It did not introduce generated policy.
No script could decide that the old copy was an acceptable visitor message.

### H3. #554 was primarily a checker rejecting valid credit

`issues/closed/claim-gate-scope/inline-claim-credit/brief.md` and
implementation/report.md `## Changed files and reasons` identify name/code
digits, heading figures, third-party/www host credit and review link counts.
Fixes changed C's digit/credit algorithms and R `check-review-edit.ts` from
link-target multiset to set. Existing page-level Source credit stayed valid.
This repaired checker behavior. It did not generate citation instructions or
remove their independent copies. S5 records a remaining description gap.

### H4. #559 was writer context versus checker allowlist disagreement

The page's own assigned sources named publishers/places the noun gate rejected.
`issues/closed/claim-gate-scope/page-noun-builder/brief.md`, `## Why`.
The fix shared a widened page noun builder, moved assembly's scan into C,
and wired all four consumers. This removed script copies for this rule.
The implementation report also records manual doc/constant updates.
This is a successful shared-function precedent, not a rule-table precedent.

### H5. #566 was a checker credit false positive

`issues/closed/ranking-label-total/category-total-credit/brief.md` and
implementation/report.md `## Changes`: category totals collided with provider
figures. The fix added category-total masking in C and a quickref bullet.
Checker and description were edited together, but remain independent.
It did not move the whole rule to a single generated source.

### H6. #572 was script projection drift

`issues/closed/repair-client-link/repair-brief-projection/brief.md`, `## Why`:
repair copied planner-only `body_link_planning`, which page briefs forbid.
The fix extracted C `projectWriterClientLink`, used it in prep and repairs,
projected the five identity fields for synthesized repairs and schema-checked
page-style repair briefs before writing/dispatching.
No model was needed to produce the invalid shape. This is F1b.

### H7. brief-plan-projection was also script projection drift

`issues/closed/satellite-network-simplify/satellite-content/brief-plan-projection/`
`implementation/report.md`, `## Changed files and reasons` and
`## Brief field by source projection`: fresh picks for client links, dilutors
and update ideas prevented planner-only fields leaking into strict briefs.
It added a real init/providers/pools/plan-to-prep test.
It did not generate the page-kind prose, repair instructions or evidence guide.

### H8. What actually derives writer-facing text today

- P `briefJson` and V `repairBrief` derive JSON context, not a complete prompt.
- L `site-design.ts` `ruleFacts` / `sitePackageRules` interpolate manifest
  version, theme modes, palette groups, bindings, external attributes and
  client-link inline tags from checker data into SITE_PACKAGE_RULES.
- D `check-homepage-directions.ts` exports DIRECTION_SPREAD_RULE and
  ARRANGEMENT_SPREAD_RULE. L `site-design-constraint.ts` exports its rule and
  override text alongside the constraint draw/check.
- S `home-display.ts` exports DISPLAY_COPY_RULE.

The last three currently live as matching copies in Markdown, enforced by
D `check-design-instructions.ts` `checkSubroutines` / `checkRuleBlock` and
S `test/home-display.test.ts`. They are not dynamically generated into the
writer at dispatch. Rule prose still needs hand synchronization.
The two read-only commands passed during this investigation:
`check-design-instructions.ts --check-subroutines` and humanizer
`verify-rule-consistency.ts`.

## F6. Website writer/checker inventory

### W1. Page frontmatter, section markers and metadata boundary

Writer: W `libraries/writer-brief.md`, `## 7. Structural outputs`;
W `kit/contracts.md`, `## Unit Artifact Contract`, `### Heading Hierarchy`.
Checker: T `scripts/check-writing-pages.ts`, `structureIssues`,
`frontmatterIssues`, `sectionBody`, reached by `checkWritingPages`.

Copies: page_type/slug/route, section membership/order/nonblank bodies,
metadata after sections, hero H1 presence.
The script takes expected routes and sections from manifest/spec data.
That is shared input, not a separately authored page inventory.

Partial: frontmatter checker validates only page_type, slug and route equality,
not every field in contracts' Required Frontmatter Fields. It checks hero H1
presence, not exactly one H1 or exact canonical title. It does not reject
duplicate section markers just because the writer says “one”.
The script permits sections:null for custom-page and core-homepage, matching
the writer-owned-outline contract. Do not introduce section rigidity here.

### W2. Proper-noun sourcing

Writer: writer-brief `## 5. Facts only from records` / `## 7. Structural outputs`.
Checker: T `scripts/proper-noun-core.ts`, `generateAllowedSurfaceForms`,
`extractCandidatesFromMarkdown`, `validateProperNounSources`, called by
check-writing-pages `manifestFindings` / `landingProperNounFindings`.
Copies, partial: script sources known person/credential/affiliation surfaces
from evidence and checks authored content only. It does not check every name,
number or business claim. No exact whole-policy agreement can be claimed.
This heuristic is distinct from the satellite capitalized-run heuristic.

### W3. Render-ready headings/anchors

Writer: W `kit/contracts.md`, `## Render-Ready Field Contract`.
Checker: T `scripts/render-ready-core.ts`, `validateRenderReadyFields`,
`extractRenderReadyFields`, `authoringLabelViolations`.
Shared data: forbidden prefixes come from
`.claude/skills/_shared/constants/render-ready-prohibitions.json`.
The Markdown has example prefixes, but names that JSON as authority.
Partial by explicit contract: only body Markdown headings/anchor text are
scanned. CTA values and later component props are a wider producer duty.
Do not mistake partial deliberate coverage for a complete validator.

### W4. Review preservation

Writer: R `kit/quickref.md`, `## Edit rules`; R
`subroutines/lanes/website.md`, `## Process`.
Checker: R `scripts/check-review-edit.ts`, `websitePage`, `comparePage`,
`compareLane`.
Shared constants: section-markers.json and metadata-boundary.json.
Copies: preserve frontmatter, marker sequence and approved spans; require
one metadata delimiter. Script behavior agrees for those checked properties.

Current gap: lane prose also says everything after the delimiter stays
byte-identical. websitePage records only its count, not its suffix.
Free probe changed a Handoff Notes value after METADATA and compareLane
returned `[]`. Temp `/tmp/map-b-review-Q6ApUc` was deleted.
This is an unenforced promise. Whether to add that guard or narrow the
promise is a policy choice, not solved by generating the promise from a table.

### W5. Other review lanes

Writer: R `subroutines/lanes/satellite.md`, `## Process`, and quickref Edit rules.
Checker: check-review-edit `satelliteBody`, `satellitePage`, `comparePage`.
Copies agree on preserving sentinel count, link-target set and published title.
The code also supports landing headings/title and pitch structure/nonempty
prose through `landingPage` / `pitchPage` / `comparePage`.
I inspected those functions, but did not trace landing/pitch writer contracts
beyond the shared quickref, so complete pair agreement there is unchecked.

### W6. Purchase fact handoff

Writer: W `subroutines/prep/extract-unit-specs.md`,
`#### Ecommerce Purchase Facts Admission (Step 2.9)` and R website Process
require known purchase facts to survive into specs and visible copy.
Checker: W `scripts/check-purchase-facts.ts`, `specFacts`, `recordFacts`,
`diffLines`, `deepEqual`.
Shared function compares record/spec facts structurally. It does not judge
visible copy equivalence or missing facts by meaning. That is the reviewer.
Do not collapse fact handoff and prose entailment into one table row.
The named prep admission section and R's website Process both separate
record/spec completeness from semantic review of the visible copy.

### W7. General deliverable audit is a model checker

`.claude/skills/test-check-batch/SKILL.md`, `## Work`, permits Read/Write and
no Bash. It injects test-audit-deliverable's rule libraries, including
`libraries/rules/writing.md`. That library lists frontmatter, placeholders,
logs, manifests and heading hierarchy, but these are instructions to a model.
Do not count every “Check” bullet there as an executable checker rule.
T `subroutines/verify/content-writing-coverage.md` separately invokes the
actual check-writing-pages script and maps its findings to repairs.

## F7. Design writer/checker inventory

### G1. Site package rules

Writer: D `subroutines/units/site-design.md`, `## The rules`, and
`subroutines/repairs/site-design-repair.md`, `## The rules`.
Source: L `site-design.ts`, `sitePackageRules` / `ruleFacts`.
Checkers in that file:

- G1a: `parseSitePackage`: manifest version, theme mode, required object/array
  fields, acceptance, font declarations and nonblank paths.
- G1b: `validateSitePackage`: declared files exist, exact palette scheme set,
  palette groups/keys/values, font SHA and required sitemap templates.
- G1c: `checkBindings`: known text/HTML binding sets and no stray braces.
- G1d: `checkSafety`: no scripts/handlers and no external/javascript asset refs.
- G1e: `checkContactForm`: one contact form, no action, drawn fields present,
  correct required state, no unknown or duplicate named fields.
- G1f: `checkSvg`: viewBox and no mark text. Font name decoding is checked by
  `parseFontFace` / `parseFont` through parseSitePackage.
- G1g: `validateSitePackage` uses `checkSatellitePairs` for declared contrast.
- G1h: `checkPackageRender`: required chrome/body/nav binding counts, main,
  header ancestor, no literal H1, exactly one title binding, isolated client slot.
- G1i: `checkPackagePinning`: sticky/static CSS against the actual header.
- G1j: `checkNetworkPackageSentences`: normalized four-word literal sentence
  repeats across package templates/chrome.

Shared enum/key/binding facts are used in guidance generation and predicates.
The prose descriptions of algorithmic rules are still independent sentences.
Both Markdown files carry the generated rule string verbatim, checked by
check-design-instructions `checkRuleBlock`. That guard passed locally.
I read the principal functions and named helper call sites. I did not inspect
every palette/font/pinning edge case, so full semantic equivalence of every
English sentence and every helper is not proved by that equality check.

### G2. Rendered package rules

Writer: same SITE_PACKAGE_RULES block: CARRIER, RENDER, CLIENT_LINK,
REACHABILITY. Also site-design `## Inputs` gives client_link_placement.
Checker wiring: L sibling scripts `check-site-design.ts` invokes
`checkPackagePagesRender`, alongside `validateSitePackage`,
`checkPackageConstraint`, `checkPackageRender`, `checkPackagePinning`.

`.claude/skills/dev-render-satellite/scripts/site-package-render.ts`,
`checkPackagePagesRender`, renders actual pages in memory, calls
`validateStaticSemanticCarrier`, then `evaluateClientLinkPlan` and
`evaluateSiteReachability`. The guidance is paired with those actual consumers,
not a second design-only approximation of built HTML. The delivered
client-link-save-rule contract also binds the build audit to that payload rule.
I read this render/check wiring, not every predicate inside the imported
carrier/link/reachability helpers. Their full semantic agreement is unchecked.

### G3. Drawn font and accent constraints

Writer: D site-design `## Reading inputs`, repair `## Repair`, and
network-plan main rule text.
Checker/source: L `site-design-constraint.ts`, `drawSiteConstraint`,
`constraintSpec`, `checkPackageConstraint`, `hueInInterval`, `hslOfHex`.

Shared facts: role shortlists of four, hue halfwidth 15 degrees, saturation
floor 35%, rule version, network/site-based deterministic draw, catalog names.
Writer spec carries the actual draw. Prose rule/override constants are copied
verbatim into docs and checked by checkSubroutines.
Agree for the membership/hue/saturation properties read. It is not a model
judgment of tasteful typography or color choice.

### G4. Network direction schema and spread

Writer: D `subroutines/units/network-plan.md`, main Rules 1–7 and
`## Repair mode`.
Checker: D `scripts/check-homepage-directions.ts`, `validateHomepageDirections`.

Copies, except shared exported spread-rule text constants:
site coverage, nonblank directions/ideas, exact sitemap kind/arrangement keys,
lockup/pinning/arrangement enums, two-value spread with floor(2N/3) caps,
normalized duplicate directions/same-kind ideas, denied client/site tokens
with industry-token exemptions.

Current mismatch: prose requires exactly one row per config site. Validator
checks coverage with Sets but never rejects duplicate site_id rows.
Free pure-function probe supplied one config site and two different direction
rows for it. It returned valid:true with both rows. This needs a checker fix,
not generation of the weakened “at least one” policy.
The desktop-nav-treatment wording is semantic steering. This validator does
not prove a direction describes a real treatment or that rendered treatments
vary. Arrangement declaration validity is not rendered-layout proof either.

### G5. Variant plan schema

Writer: `.claude/skills/design-create-mockup/subroutines/prep/variant-planner.md`,
`### Step 9: Self-Check the Briefs`, `### Step 11: Write Variant Assignments`,
`## Validation`.
Checker: same skill `scripts/verify-variant-plan.ts`, `verifyPlan`, `pathError`.

Copies: nonzero matching counts, total_variants/count_source, required unit
keys, readable nonempty briefs, provenance/source hash and source bytes,
readable declared paths, nonempty section_ids, known/all hard requirement IDs,
landing five facts, approved-copy membership and forbidden variants-copy path.
Those checked structural properties agree in the read code/text.
Partial: “supplied brief verbatim” is a byte-subsequence check, not exact file
identity, because header/appendix are allowed. The checker does not prove
requirement appendix prose or distinct structures. Those are planner judgments.

### G6. Variant visual/functional review

Writer: design-create-mockup `subroutines/build/variant-builder.md`,
`### Step 4: Build the HTML`, `### Step 5: Content Census (advisory)`;
`subroutines/validation/visual-validation.md`, `## Process`.
Consumer: test-audit-design-impeccable `kit/scripts/review-variants.mjs`,
`reviewVariant` / `run`; `subroutines/phases/rendered-variant-review.md`,
`### Step 1: Measure`, `### Step 2: Judge P1`, `### Step 3: Judge P2`.

The script produces measurements. The model judges P1/P2 and records verdicts.
It is incorrect to call all visual rules duplicate executable predicates.
The writer names 375/768/1024/1440 checks; review measures 360/1440. These are
different coverage sets, not proof that one side refuses an allowed viewport.
Token fidelity, semantic copy preservation, useful motion and distinctness
must remain review rules. Script evidence can support them.
I read measurement function locations and the judge contract, not the whole
browser measurement implementation, and made no browser calls.

## F8. Build writer/checker inventory

### B1. Composition, canonical keys and required fields

Writer: B `subroutines/phases/content-extraction.md`,
`### Step 1: Determine Content Authority`, `### Step 2: Extract Content to JSON`,
`### Step 3: Writer Content Integration`; `kit/contracts.md`,
`## G. Required Section Fields`; `phases/page-assembly.md`,
`### BLOCKING — Composition Fidelity Rule`.
Checker: B `scripts/lib/composition/section-contract.js`,
`loadSectionShapeContract`, `requiredSectionFieldErrors`,
`validateRequiredSectionFields`, `shownFieldErrors`;
`lib/architecture/composition-checks.js`, `checkCompositionParity`;
`verify-composition-coverage.js`, `main`.

Shared data: TS SECTION_SHAPE_VOCABULARY is read for required fields and field
roles; composition binding.shown and sources drive the later check. The
component map and compositions own components/keys rather than prompt literals.
Copies: precedence/merge/extraction instructions and checking algorithms.
Core read properties agree: structured entries, required role collections,
resolved nonblank shown props, approved component membership/order.

Limit: architecture parity skips order for a file serving multiple template
families and excludes inline components. The broad prose promise has narrower
script proof. I did not audit every branch of verify-composition-coverage's
large main function. No claim of whole build equivalence.

### B2. Narrative purity and H1 label duplication

Writer: W `kit/contracts.md`, `## Render-Ready Field Contract`;
B `kit/contracts.md`, Required Section Fields;
`.claude/skills/_shared/schemas/section-shape-contract.md`, `## Field-Type Purity`.
Checker: B `lib/composition/section-contract.js`,
`validateSectionContentPurity`, `containsDisclaimerPhrase`,
`renderedHeadingCandidates`, `hasLabelPrefixWithRemainder`.

Shared vocabulary covers role field existence. Registered narrative paths and
DISCLAIMER_PHRASES are independently maintained in the checker module.
The docs explicitly describe registered paths and whole-parenthesis/phrase
heuristics. This does not certify all legal or privacy meaning.
H1 check resolves the rendered candidate and rejects label-prefix-plus-rest,
not an eyebrow key merely existing. Preserve that settled latitude.

### B3. Metadata isolation

Writer: content-extraction Step 3 truncates at METADATA with canonical fallback
headings; post-build-gate `### Gate 3` says no writer metadata in data files.
Checker: B `scripts/verify-metadata-boundary.js`, `main`.
Shared constants: `_shared/constants/metadata-boundary.json` fallback_headings.
Copies: orchestration/extraction wording versus scan.
Partial: scanner detects forbidden headings in all data-file source lines.
It does not prove provenance of all values or validate that every trailing
metadata value stayed out of data. Shared constants solve only the prefix set.

### B4. Markdown rendering

Writer: B post-build-gate `### Gate 3` and `## Hook-Enforced Gates`.
Checker: B `lib/architecture/rendering-checks.js`,
`checkNestedParagraphSetHtml`, `checkContentAreaClasses`,
`checkBareProseInterpolation`.

Copies for md() nesting and required prose wrapper rules. Shared component-map
markdownFields/proseClasses supply actual field/class inventories.
Read code agrees with current guidance: md() is not nested inside a p;
mdInline() remains allowed; declared Markdown props render through a helper.
The checker-false-reports fork explicitly settled these behaviors.
Do not regress them by generating instructions from an older sibling check.

### B5. Content completeness versus syntactic bans

Writer: content-extraction Step 2/3 and post-build-gate Gate 3.
Checker: rendering-checks `checkContentTruncation`, `checkBlockTypeFiltering`.
Copies. The executable predicates ban source spellings such as `.slice(0,`,
`.substring(0,`, `blocks[0]`, split-first and a b-variable filter pattern.
That is narrower than detecting every truncation and broader than proving
that every matched operation discards visitor content.
I did not produce a real false report here. This is a known semantic limit,
not grounds to remove a guard without a replacement proof.

### B6. Rendered H1 and Content Specimen

Writer: post-build-gate Gate 3, W writer-brief Structural outputs.
Checker: B `scripts/verify-h1-meta-content.js`, `verifyDist`: indexable routes
have one nonblank H1 using the shared meta-slice extractor.
Copies; single-H1 expectation agrees. Canonical title identity is not proved.

Writer: post-build-gate Gate 3 invokes the specimen checker.
Checker: B `scripts/verify-content-specimen.js`, `main`, REQUIRED_ELEMENTS:
h3, h4, p, ul/li, ol/li, blockquote, table/thead/tbody, hr, anchor and strong,
plus comp-rich-text/content-specimen/details/summary markers.
Copies. Its 20KB string region is not actual subtree proof. I did not trace
the component-library producer's own specimen instructions, so full pair
agreement remains unchecked.

### B7. Other build gates remain separate territory

B `scripts/verify-astro-architecture.js`, `main`, dispatches 29 checks.
B post-build-gate `## Hook-Enforced Gates` also names navigation/href closure,
font delivery, consent, schema, motion, page map, sitemap and more.
I located those surfaces but did not read every corresponding producer
section and predicate. This map does not claim their rules agree.
They should not be swept into a content-rule rewrite because they are in the
same gate registry. Their independent owners are useful boundaries.

## F9. Other discovered rule libraries and limits

### J1. Humanizer contract/adapter duplication

Writer-facing rule library: L `humanizer-contract/rules/<id>.md`.
Adapters: L `humanizer-validator/kit/rules/<id>.yaml`.
Checker: `scripts/lib/rule-loader.ts` `loadRules`,
`rule-runner.ts` `runRules`, `runPatternRule`, `matchesForParagraph`.
Drift guard: `scripts/verify-rule-consistency.ts`, `checkRule`.

The guard checks contract_source, severity, pass and thresholds against the
Markdown metadata and index for nine IDs: chatbot-artifacts,
knowledge-cutoff, em-dash, banned-words, formulaic-sentences,
promotional-tone, vague-attribution, hedging, formatting-tells.
It does not compare English detection rules, exception semantics or patterns.
The consistency command passed locally.

I inspected the full em-dash pair and rule runner, not all eight other rule
bodies/adapters. Em-dash says count occurrences, cap 12 per thousand words and
2 per paragraph. `matchesForParagraph` creates one match per pattern present,
not per occurrence. Free probe: 200 words plus three em dashes in one paragraph
returned pass with no violations. Its per-paragraph rule is therefore wrong,
even though metadata consistency passes.
The English compound-date-range exception is also not represented in this
adapter's pattern/exempts fields. Full upstream paragraph preprocessing of
that exception was not checked, so do not claim a proven end-to-end exception
failure from this fact alone.

These libraries are not currently injected as the website writer's required
library: W quickref `## Required Libraries` names writer-brief only. If the
chart includes dormant/general library pairs, include J1; do not claim this
proves a live website writing rejection.

### J2. Judgment cannot be generated from a predicate table

Keep one shared, directly read/injected policy for:
voice and customer wording, page job, evidence entailment, balanced review,
reader-useful headings, form-topic silence, natural anchor placement,
strapline support, framing similarity, visual distinctness and taste.

Evidence: quickref Writing brief, the 15 page-kind Duties, R quickref's Four
questions, G6's explicit model P1/P2 judgments and shared cross-site-copy Rule.
Their existence as policy is useful even when a script cannot certify them.
A rule can be stored in a table for convenience, but that does not turn its
judgment into an executable invariant. Keep mechanical evidence checks about
hashes/shape separate from the judgment being recorded.

## F10. Existing decisions that bind this chart

I read the named CHART.md `## Forks taken` sections.

- K1: brief-plan-projection assigns all plan-to-brief projection to the content
  batch side and one leaf, rather than one field per leaf. Preserve its explicit
  projection semantics; do not copy planner objects through to strict briefs.
- K2: checker-false-reports chooses shared scheme rules and fixes checks to
  honor legitimate producers, including mdInline and literal-only shape checks.
  Its checker-rules `## Taken` and corrections were read too.
- K3: check-accuracy uses vocabulary copy roles/shown props/secondary prose and
  real producer recordings or deterministic producer cases. Preserve those
  sources and independent expected outcomes.
- K4: satellite-check-latitude keeps real defect guards and removes only settled
  form caps. In particular its content-caps correction keeps the 22-character
  label cap because measured header offsets depend on it. Do not replace that
  with the observed unenforced 1–3-word rule or drop it as mere style.
- K5: copy-bound-accept keeps bound verdict replay/operator dispositions.
  Shared copy-rule injection must not invalidate an acceptance silently or
  reset the copy-cycle bound by changing prose packaging.
- K6: verifier-boundaries settles one shared schema-plan reader and explicit
  completed dist input. This chart must not reintroduce rebuild/fallback reads
  or convert plain repairs/form judgments into new phase blockers.
- K7: shared-contracts moved file-read/schema/step-check retirement work to
  agent-latitude. Keep this chart out of a second lifecycle/schema overhaul.
  Its stub recordings/capture decisions are about tool contracts, not a mandate
  to re-record every model fixture whenever any Markdown file moves.
- K8: repair-owners assigns data/component repair ownership and per-run receipts.
  Shared rule definitions must preserve route ownership and receipt identity.

The operator signposts add two locks: a network under construction must receive
fixes, and a live network stays unchanged. Do not couple rule sharing to renderer
upgrades or edits of deployed content. Source: signposts `## Taken`.

No listed lock requires a universal rule DSL. Removing static duplicate
instruction copies in favor of runtime injection would replace their text-
equality guards. The leaf must name that replacement and prove the rule still
reaches create/repair writers, per signposts' guard-removal condition.

## F11. Material forks

### K9. What is authoritative?

- O1, recommended: per-domain rule functions/data own executable behavior;
  their writer guidance is injected from the same module/library.
  Keeps schemas, complex parsers and judgment policies in their natural owners.
  Risk: a separately authored explanation beside a predicate can still lie.
  Mitigation: independent examples and writer-to-checker integration, not
  exact-English assertions.
- O2: universal checker table generates all briefs and all checks.
  Invites a rule language, conditional routing/version logic and future pressure
  to express semantic judgments as string checks. It still cannot guarantee
  that an algorithm or its interpretation is right. No observed need justifies it.

### K10. Projection or shared inclusion?

- O3, recommended: project dynamic data; inject a canonical prose fragment once
  for shared explanation. Delete duplicate paragraphs, rather than regenerate
  whole subroutines. The parent kit/batch injection already provides the route.
- O4: retain hand-copied fragments and add more equality tests.
  Lower immediate code change, but every rule edit still updates multiple files
  and tests. Existing design/display mechanisms show that cost today.

### K11. Include script-only duplication?

- O5, recommended: yes, as separate independently checkable leaves under the
  same ownership principle. #584 needs no prompt rewrite or paid call.
- O6: exclude it and chart only model guidance. Then remove #572 and the
  brief-plan-projection story from evidence that prompt generation solves it.
  Otherwise scope and claimed benefit would not match.

### K12. Preserve broad policy or narrow it to what scripts prove?

- O7, recommended: retain useful human policy in one shared review brief;
  expose only actual structural guarantees as mechanical rules.
- O8: rewrite policy to mirror current heuristics. That could legitimize the
  duplicate-direction bug, humanizer undercount and unsupported factual copy.
  A script's current acceptance set is evidence, not automatic policy authority.

### K13. Compatibility and rule timing

- O9, recommended: shared code/injection applies to new dispatches and explicit
  re-entry for networks under construction; existing published/frozen artifacts
  remain valid under their recorded contracts. Prove stale prep repair contexts.
- O10: regenerate all briefs/recordings/content automatically on update.
  Risks stale sibling hashes, expanded paid work and unintended live changes.
  Conflicts with the operator's signpost unless separately authorized.

### K14. Proof for a prompt change

- O11, recommended: old captures remain historical acceptance/compatibility
  tests; obtain a small new recording for behavior whose model-facing input
  actually changed, including a repair. Keep unrelated captures unchanged.
- O12: reuse old captures as proof of new model behavior.
  Cheap but cannot establish that generated/injected wording reaches or helps
  a current writer. A schema-valid injected prompt alone does not show convergence.

## F12. Questions for a practitioner

- Q1: Is the promised outcome preventing instruction/data drift, or every false
  rejection? F1c requires independent checker repairs, not shared prose alone.
- Q2: Are producer/consumer mismatches in scope? I recommend O5 and landing #584
  independently before any model-facing rewrite.
- Q3: Which current discrepancies are intended policy: literal citation credit,
  hub exact-once/title, draft slug ownership and metadata-suffix preservation?
  Do not silently pick the current checker whenever prose and code differ.
- Q4: Can we replace manual design/display rule copies with shared injection
  while preserving the same emitted rule text on the first step? This offers
  structural simplification before changing model behavior.
- Q5: Which caller owns the resolved context for copied and synthesized repairs?
  Can prep/repair share that construction without importing planner-only fields?
- Q6: What is the smallest new paid producer/repair recording that proves the
  selected change, and what untouched capture proves old inputs still work?
- Q7: How do new dispatches in an in-progress network pick up the new rule without
  rewriting completed sibling artifacts or a deployed renderer snapshot?
- Q8: Which checks can be retired because the duplicated input no longer exists,
  and which still catch an independent visitor defect?

These questions do not block the free #584 fix or the ownership inventory.
They precede decisions that would change policy or spend money.

## F13. Recordings, frozen fixtures and recorded cost

A brief change is model-input change. A replay of old output proves consumer
compatibility; it cannot prove what the new writer will produce.
Do not edit a recorded transcript to make it look like a new run.
The repo already distinguishes untouched captures from declared adaptations.

### E1. Satellite fixture weave

`.claude/workspaces/seo/satellite-network/test/fixture-network/README.md`,
`## Recorded inputs` and `## Command inventory`, names
`.claude/workflow/scripts/record-fixture-weave.ts --grant ... --units ...`.
It records named page/chrome units and keeps unnamed units byte-identical.

The four `sites/site-*/04-content/recording-meta.json` files all report the same
2026-11-06 whole-run total, USD 13.7905741, 24 sessions, 3517 seconds,
5 verify rounds and 2 copy-judgment sessions. Do not multiply that total by four.
A broad change to every page/evidence instruction touches these writer units
and their repair paths. A chrome-only change can request named chrome units.
A new run's price is unknown until measured; this is a historical cost, not a quote.

Changed content also affects recorded `07-build` output and renderer expectation
fixtures. The README says rerender at recorded renderer/frozen time, then use
`dev-render-satellite/test/record-expectations.ts --record <v>` for moved
expectations. Those are deterministic work, not necessarily paid model calls.
Do not regenerate unaffected frozen renderer versions.

### E2. Client voice satellite writer and review

`.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/`
`meta.json`: USD 0.5177221, capture command
`.claude/workflow/scripts/record-satellite-write-stage.ts`.
The meta records prior editorial-direction and contact-form-fact adaptations,
with original captured bytes under `original/` and transforms in
`.claude/hooks/tests/client-voice-spine-adaptations.test.ts`.

`review/satellite/01-review/claude-result.json`: USD 0.6769181.
A changed satellite create/repair guide needs a new targeted current-input
proof. A changed review guide needs that review proof too. Keep these original
captures for compatibility. Do not change the historical adaptation to claim
new wording was recorded. The fresh-prep/recorded-brief comparison in
client-voice-spine.test.ts must be reviewed explicitly when JSON shape changes.

### E3. Home display and homepage design chain

fixture-network `homepage-chain/recordings/s1-display-copy/meta.json` reports
USD 0.4930963 for the two display-copy sessions.
`homepage-chain/recordings/spend.json` reports USD 6.256697 for the old full
chain. README caps a capture at USD 15 and says G23 is consumed.

Current design-plan, site-packages and review legs are explicitly hand-written
fixtures. They are not fresh recorded model proof and need no paid “re-record”
merely to update deterministic consumers. The display stage is actually recorded.
If this chart changes the design writer instructions, it needs a named current
model proof rather than relabeling those hand-written packages as recordings.
Package/render changes may also move audit-evidence keys and require the
separate deterministic/browser capture. No browser capture was run here.

### E4. Website prompt reach

If W writer-brief or unit/repair instructions change, relevant frozen captures
include client-voice-spine's website/happy, rewrite, refine and repair,
ecommerce known-fact cases, review/website, plus composition-spine's
recordings/write-content. Not every case needs a fresh paid run for every
rule edit; choose the affected modes and keep old cases for compatibility.

Recorded stage costs from each case's `claude-result.json`:

- E4a: website/happy: prep 1.0010866, writer 0.5413949, verify 0.498931 USD.
- E4b: website/rewrite: first writer 0.3758137, rewritten writer 0.3305989 USD;
  whole six-stage case 2.9262421 USD.
- E4c: website/refine: two stages total 1.2072797 USD.
- E4d: website/repair: 0.2518553 USD.
- E4e: ecommerce/good whole case 1.5851744 USD; omit-fact 1.6675059;
  contradict-fact 1.6590269; equivalent-fact 1.5867335.
- E4f: review/website: reviewer 0.5775982, verifier 0.6738837 USD.

The review root `result.json` duplicates the reviewer result. Do not sum both.
composition-spine/write-content/meta.json has model/revision/proof facts but
no numeric cost. I did not locate a complete stage-cost ledger for that writer,
so its recorded cost is unchecked, not zero.

### E5. Scope and grants

A pure #584 shared-function fix changes no model-facing input. Reuse its existing
captured provider inputs and add a free producer/consumer case, no paid call.
A semantics-preserving instruction injection can first prove identical emitted
content with deterministic tests, then reserve paid proof for semantic changes.

The signposts' suggested USD 15 is for this charting session's proofs, and names
each paid call before it runs. E1 alone historically cost 13.79 USD, so a whole
framework prompt rewrite cannot be assumed to fit. No paid call is authorized
by my brief, and none was made. The eventual leaf must name its exact grant,
affected recording and estimated cap before capture.

## F14. Lifetime pitfalls

- R1: Wrong checker becomes policy. G4 and J1 probes show why shared metadata
  and matching text cannot substitute for independent behavioral examples.
- R2: A schema-valid repair lacks context. X2's synthesized dilutors:[] is an
  example. Test copied and synthesized repairs through real assembly, not only
  Ajv or a snapshot of generated JSON.
- R3: Version drift. S13's roots/routes split belongs to the resolved renderer.
  New guidance cannot order a frozen renderer to consume nav_routes. Preserve
  pinned output and apply fixes during explicit construction re-entry.
- R4: Shared definitions widen a fix silently. Nouns, category credit, display
  fields and page prose have legitimate different scopes. Keep explicit mode
  boundaries rather than one global allowlist or one merged acceptance rule.
- R5: Repair loop still gets only the first error. LESSONS.md 2026-11-06 names
  parseChromeJson plus a shape-free chrome repair and ten paid repair rounds.
  A complete generated artifact shape can help; merely sharing error labels
  does not make missing context available to the repair writer.
- R6: Prompt duplication survives in the injector. Removing paragraphs from
  docs helps only if create, review and all repair routes actually receive the
  shared fragment. Test the real injected context for each affected mode.
- R7: Coupling test to implementation hides shared mistakes. Never derive all
  expected verdicts from the same rule table/function under test. Use recorded
  real producer cases plus independently planted negatives.
- R8: Historical fixtures get rewritten as fresh proof. Retain originals and
  named adaptation transforms. The contact-form-fact report records two merge
  failures from a changed brief snapshot and an undeclared adaptation.
- R9: Hash side effects stale siblings. LESSONS.md 2026-11-05's evidence glob
  staled an earlier batch. A leaf must exercise unit-scoped edits and untouched
  sibling hashes. Do not “repair” artifacts with directory-wide schema edits.
- R10: Convergence is not guaranteed by one definition. Semantic disagreement,
  unavailable facts and model errors remain. Measure repair count and total
  cost on the named proof rather than promising no more refusals.

## F15. Proposed split and dependency order

### A1. Shared provider ranking contract, #584

Independent outcome: the real producer's valid null-tail ranking loads in the
consumer, while missing rankable evidence and wrong order still fail.
Move membership/order semantics into one owner and call it from both scripts.
No prompt change, no dependency on A2–A5, no paid call.
Use the real provider producer-to-content-prep path for the positive case.

### A2. Complete page create/repair context projection

Outcome: copied and synthesized page repairs receive the correct writer-facing
context and pass real assembly. Share existing projection functions rather
than extending the planner object or introducing a universal rule schema.
Start with X2 and the existing #572 tests. Resolve the dilutor context difference
before calling prep and repair equivalent. Independent of A1 and design work.

### A3. One injected satellite mechanical guide

Outcome: create and every page repair receive the same canonical guidance for
evidence shape, link/credit semantics, noun inputs, rank rules and hash duties,
with duplicate prose removed. Use existing schema/functions and direct shared
fragment injection. Choose intended policy for S1/S5/S10 first.
Dynamic examples/required fields should be derived where they remove a copy.
Keep page-kind duties and semantic rules as shared prose, not script predicates.
Depends on its settled policy and A2 if it claims identical repair context.
A small producer plus repair recording proves current model behavior.

### A4. Remove manual design/display rule-text synchronization

Outcome: the same existing SITE_PACKAGE_RULES, spread/constraint text and
DISPLAY_COPY_RULE reach relevant writers directly, eliminating static copies
and the equality checks that only guarded those copies.
Independent of A1/A2/A3. First preserve emitted instructions exactly, then change
policy in separate work. Existing package/display acceptance negatives stay.
Do not fold the duplicate-direction checker defect into an instruction-only
leaf unless that leaf explicitly owns it and its behavioral proof.

### A5. Website/build targeted pairs, only after selected defects are settled

Independent outcomes exist for W4 metadata preservation and J1 occurrence
counting. They should not block satellite projection work or be hidden in a
framework-wide generator rewrite. J1's live caller reach must be checked first.
The broader build gate inventory in B7 is remaining charting work, not a ready
implementation leaf. Do not issue an “all rules unified” leaf from it.

### A6. Integration and recording proof belongs with each changing leaf

Do not defer every integration test to a final leaf. A1 proves its boundary
immediately. A2 proves repair-to-assembly immediately. A3/A4 prove actual
injected inputs and affected recordings with their changes. This follows the
2026-09-29 lesson about serial defects discovered only in the last epic leaf.

These outcomes can be checked separately. Only a claim that the entire framework
has one shared rule source requires all selected migrations plus the unfinished
inventory. I would not make that broad claim or create a generic table first.

## Work record

Read-only free commands/probes completed:

- `check-design-instructions.ts --check-subroutines`: three OK lines, exit 0.
- `humanizer-validator/scripts/verify-rule-consistency.ts`: PASS, exit 0.
- Four-word chrome label accepted by parseChromeJson.
- Metadata suffix edit returned no compareLane findings.
- #584 producer accepted / consumer rejected the same mutated fixture document.
- Duplicate site direction rows accepted by validateHomepageDirections.
- Three em dashes over the paragraph cap returned pass in runRules.

The only new temp folders were `/tmp/map-b-review-Q6ApUc` and
`/tmp/map-b-providers-7dwL8G`; both were removed in their probe commands.
The last two pure-function probes wrote no files.
No full suite was run. No claim is made that these observations constitute a
merge gate or that uninspected families are complete.

Recommendation: take the shared-owner change, lead with the free #584 boundary,
and remove duplicate instruction copies through existing injection. Reject the
promise that a checker-owned universal table alone prevents false rejection.
