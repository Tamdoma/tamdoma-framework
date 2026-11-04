# Seat B blind notes: sameness-contracts

Written 2026-11-02. Independent position from the supplied intake, questions, carries and live code. No other file in this chart's slots directory was read. No live artifact, recording or source was changed. Evidence below is source inspection, not a fresh model run or a reproduction in either reporting consumer repository.

## Evidence that changes the choices

All code observations in F1-F6 are tier `better-than-training`, inspected 2026-11-02 at working-tree HEAD `77d0836490f841a920ef43354aa61ca44815a096`, unless a release is named. Intake observations and the operator's instruction to simplify are tier `operator`, dated 2026-11-02. A prior autopilot pick is a recorded constraint, not an operator statement.

### F1: Fixed parts are a heading refusal, not a coverage validator

- `write-satellite-content/scripts/page-kind-parts.ts:12` exports `PART_LABELS` for all 15 canonical kinds. `partLabelsFor` returns those lists.
- `scripts/assemble-page.ts:399` reads both lists and emits `part_label_heading` when a body heading equals a normalized label. It does not require every named part to exist or parse those labels into sections.
- `test/direction-instructions.test.ts` imports that map, requires `required_sections` in every template, and checks every mirrored label appears in its template. `test/assemble-page.test.ts` tests the refusal. These tests preserve the mandate and its duplicate representation.
- `write-review-copy/subroutines/lanes/satellite.md`, Input, explicitly restores a missing `required_sections` entry **as its own section**. Changing only the writer templates leaves this second authority unless it changes with them.
- `body_link_host` occurs in writer instructions. No inspected TypeScript consumer reads a field of that name. `content-weaver-contract.ts:163`, `injectClientLink`, counts and substitutes `[[BODY_LINK_HOST]]` anywhere in a planned body-linked page. It knows neither a section name nor whether the paragraph describes the publisher. `prepare-briefs.ts` passes `direction`, provider context and the planned client link, not a mechanically enforced named host.

### F2: The heading floor was present in the reported release

- Git history: `0c971d4f98`, 2026-10-29, introduces the floor. Release `083f4c5a82`, 2026-10-29, includes it. Direct `git show 521ffe4af255d660e1ca9433c5cdc40d8f7f15d6:.claude/skills/write-satellite-content/scripts/verify-network.ts` confirms the finding map, function and call exist in the exact reported 2026-11-01 release. An ancestor check also succeeds.
- `verify-network.ts:431`, `siteBody`, reads assembled `04-content/pages/<slug>.md`, not the draft under `bodies/` and not built HTML. `collectAffectedCopy:1312` visits **every manifest page** on every affected site. `collectPeerCopy:1326` adds read-only ledger peers. This is not a changed-page-only floor on repair rounds.
- `collectPageCopy:1252` collects Markdown H2-H6. `headingRepeatFindings:1436` normalizes case, punctuation and spaces, ignores empty headings and headings equal to that page's site's section-root display titles, and groups each remaining heading across distinct sites. Two sites suffice. It emits once per carrying affected page and maps to `paragraphs`. Short headings have no word-count exemption here. Disclaimer, quotation and factual sentence exemptions do not exempt headings in this function.
- `main:2353` obtains affected sites through `workspaces/seo/satellite-network/lib/update-cycle.ts:92`, `affectedSites`: all configured sites when no update cycle exists, otherwise only open sites in the last cycle. The floor runs at `main:2431-2443` when at least one affected site loaded. Read-only peers contribute collisions but never receive repairs.
- `test-audit-satellite-network/subroutines/phases/rendered-review-verify.md`, Process, runs `verify-rendered-review.ts`, not this floor. A clean later review envelope is not proof that current body headings passed content verification.
- Therefore the supplied code does **not** establish the actual reason the dr-v run missed the repeats. For ordinary initial content verification, the reported assembled `## What we cover` occurrences should flag unless they equal each carrying site's section-root title. `About this site` could be legitimately exempt, depending on the sitemaps. An empty affected set, absent/different collected pages, exempt titles, a different executed vendored file, or a content run before the upgrade are discriminating possibilities, not established causes. The consumer's actual ledger, executable bytes, handoff/run dates, manifest, assembled pages, sitemaps and `copy-evidence.json` were not supplied. Do not report a diagnosed skip without those artifacts.

### F3: A committed recording exists, but there is no full template-text pin

- `hooks/tests/fixtures/client-voice-spine/satellite-write/recording/` contains the committed writer transcript, four bodies, briefs, evidence and metadata.
- `hooks/tests/client-voice-spine.test.ts:1603`, test `(f)`, checks that the transcript contains each injected `targeted/page-kind-<unit_type>` marker, that untouched recorded bodies contain no H1, and that the home opening/closing have no heading. It does not compare recorded template bytes or hashes to today's templates. The metadata assertion checks a 40-hex source revision, not equality with current HEAD.
- The same test file's `(e-untouched)` near 1630 and satellite review replay near 1809 explicitly expect old recorded label-colliding bodies to fail current assembly with `part_label_heading`. Removing that refusal requires changing the expected current outcome. It does not require changing the recorded model output.
- The live instruction agreement tests in F1 pin required tokens and mirrored labels. They are deterministic tests of the present contract, not paid-session freshness checks. No inspected writer test or recorder hashes the full current page-kind template against the recording.
- `workflow/scripts/record-satellite-write-stage.ts` launches paid sessions, currently pins `claude-sonnet-5-5/high`, carries a 2026-10-23 grant string and records `total_cost_usd`. `capture-review.ts` stages the kept satellite writing recording. Neither a hardcoded old grant string nor the prior writer-recordings fork authorizes new paid sessions here.

### F4: All inspected client-first dependencies

| Consumer | Assumption now | Required replacement if client-first is removed |
|---|---|---|
| `arch-discover-providers/scripts/build-providers.ts`, `validateProviders:174` | `order[0]` is client, client strictly wins | Preserve permutation, evidence and sorted-order checks. Remove the client-win conditions. |
| Same file, `rankGeography:266`, `rankWithOverride:323` | Halt unless the client is strictly first, including ties | Keep sourced sort and client rankability. A client with evidence may occupy any earned place. |
| `arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts`, `loadProviderOrder:424` | Revalidates client first and strictly best | Read `file.client.name` for identity, evidence order for rank. Remove the win refusal. |
| Same file, generation around 619 and 675 | `order.slice(0, count)` automatically includes client; every top-N sitemap page carries the full order | Decide review-page membership explicitly when client falls outside the prefix. Do not restore a false rank to preserve inclusion. |
| `write-satellite-content/scripts/content-weaver-contract.ts`, `validateDossierGeography:548` | `order[0]` client and `orderedValues[0]` client evidence | Use dossier client identity when identity is needed. Preserve evidence/order consistency without a client-win check. |
| Same file, `assertLinkRules` around 1068, called through `assertClaimBindings` and `runReviewPageChecks` | Client target allowed only in numbered item 1 of planned top-N page | Allow only the actual client entry of that page, regardless of its position. `verify-network.ts:681/688` reruns these consumers. |
| `write-satellite-content/scripts/assemble-page.ts:529` | Planned link must be in `firstRankedListItem` | Validate the client entry by supplied identity and planned URL. |
| `_shared/libraries/ranked-list.ts`, `firstRankedListItem:16` | First LI of the located list represents client | Locate the ranked list separately from the client item. Share that interpretation between assembly and audit. |
| `test-audit-satellite-network/scripts/link-payload-core.ts`, `evaluateClientLinkPlan:74`, rank branch near 135 | Planned client anchor must descend from first ranked LI | Require the actual client item, while preserving planned route, one-anchor count, target and anchor-text rules. The site-design save checker calls this audit too. |
| Writer and repair prose | Top-N first sentinel, item-1-only link exception; provider-review verdict describes first place | Update `page-kind-topn_list.md`, `page-kind-provider_review.md`, `repair-paragraphs.md`, review/audit link instructions and their tests to the earned place. |

`arch-plan-satellite-network/scripts/network-plan.ts`, placement selection, chooses a top-N **page**. `link-allocator.ts:359` says to place the link on the client item, not item 1. These do not need a new rank-position field. The client already has a name in the dossier and a planned target URL. `page-kind-comparison.md` names the client's evidence value without asserting first place, but separately mandates tabling every ranked provider. That full-pool presentation mandate belongs with Q3.

### F5: Labels are optional at the stored dossier boundary

`arch-discover-providers/schemas/providers.schema.json`, `$defs.ranking`, requires criterion, direction, evidence and order, but not label. A present label must contain a non-space character. The builder's normal path writes `Google rating`; its operator override requires a label. That does not protect older stored dossiers. `content-weaver-contract.ts:523`, `parseRanking`, supplies known Google labels and otherwise returns the raw criterion key. `validateDossierRanking` also accepts an absent label. Thus fixing only new builder output leaves the reported path open.

### F6: Footer copy is audited as data, unbound in the current package renderer

`_shared/libraries/chrome-copy.ts`, `parseChromeJson:120/218`, requires nonblank `footer_line`; `chromeStrings:233/240` includes it. `write-satellite-content/scripts/verify-network.ts`, `checkChrome` and `chromeRepeatFindings`, and `scripts/dedupe-chrome.ts`, `findChromeCollisions`, validate chrome and compare its strings. This audits existence/schema and repeated wording, not publisher-client relationship meaning.

`dev-render-satellite/scripts/site-package-render.ts`, `PackageBindingContext`, `expandPackageBindings:130`, and `packageClientLinkHtml:241`, expose `client_link` as a generated anchor. There is no `footer_line` binding or `loaded.chrome.footer_line` use in the current script surface. Designer text around the placeholder survives. `_shared/scripts/check-site-design.ts` is the real checker path, not the path named in the brief. It calls package validation, rendering and `checkPackagePagesRender:794`, which runs `evaluateClientLinkPlan`. That audit checks anchor placement/count/text/target, not surrounding label text. Historical bundled renderers contain older footer-line handling, which does not establish a current binding.

## Writer-skeleton Q1: Outline authority and page kinds

**Pick, reason and cost.** Make `direction.section_intents` the sole presentation outline. Remove fixed `required_sections`/`optional_sections`, named-part coverage lists, mandatory heading-plus-prose presentation, the `PART_LABELS` mirror and `part_label_heading` refusal. Apply this to all 15 canonical kinds in the writer-template leaf, including home/about/topic_hub and the ranking kinds changed by this chart. Keep each kind's functional duties: source support, required child links, form behavior, ranked evidence, link counts and fact restrictions. Those duties do not each need a heading or section. Remove the review lane's restore-as-own-section rule in the same leaf. Cost: 15 small template edits, removal of one map/check path, and adjustment of the contract-dependent deterministic tests.

**Rejected options.** Removing only home/about/topic_hub leaves the same mandate and mirrored heading refusal on sibling kinds. Keeping labels merely as a forbidden-heading strip list preserves a duplicate arbitrary vocabulary after its source mandate disappears. Renaming, shuffling or seeding parts retains the shared skeleton. Adding a new outline-similarity checker treats generated symptoms while the authoring contract still demands them.

**Evidence.** Tier `better-than-training`, 2026-11-02: F1, especially assembly's only use of the part names and the review restore rule. Tier `operator`, 2026-11-02: intake scope and simplify/remove instruction. The heading floor and its existing judge remain under the supplied locks.

**Pitfalls and removal.** Losing meaningful coverage is removed by retaining the existing kind-specific facts/link/form duties without prescribing their display. Repair restoring deleted structure is removed by updating the review lane and paragraph repair instruction with the templates. A renewed duplicate outline source is removed by deleting the map rather than repurposing it.

**Unasked question.** Does A accept all 15 kinds as the bounded writer surface? If the intended leaf is only three kinds, record that explicitly and retain the other map entries temporarily rather than claiming all fixed skeletons are gone.

## Writer-skeleton Q2: Client-link paragraph

**Pick, reason and cost.** Delete named home/about hosts. A planned body link can sit in any relevant reader-facing paragraph, subject to the existing natural-host/refusal behavior. Add the semantic rule to the writer brief and existing copy review: never in publisher self-description or research-method prose, and never present the client as the unique practice the publisher reads or endorses. Apply that rule wherever such copy can occur, not only to headings named today. Cost: instruction and existing review-criterion changes, with existing assembly/link verification retained.

**Rejected options.** Keeping the current hosts directly creates the offending relationship. Moving the link to a new mandatory “local connection” or CTA section recreates a shared slot. Writer instruction alone lacks the existing independent review opportunity. A deterministic keyword/first-person rule cannot reliably distinguish publisher identity from a reader-directed local sentence and would add false refusals.

**Evidence.** Tier `better-than-training`, 2026-11-02: F1, `injectClientLink` only validates sentinel cardinality and replacement. `write-review-copy/subroutines/lanes/satellite.md` already edits the draft, refreshes judgments, assembles and finalizes. Tier `operator`, same date: #526 examples and required behavior.

**Pitfalls and removal.** A lone-client recommendation can occur outside self-description, so the review criterion must cover both meanings. A mandated provider inventory would add new unsupported names, so do not require more named providers to conceal the client. A new fake “safe host” field is avoided by using the existing body, sentinel and reviewer.

**Unasked question.** About is not selected by today's ordinary home/footer/rank planner. Is its host restriction legacy-only, or must manual/body-placement plans remain supported? The universal prose rule handles both without adding a new placement mode.

## Writer-skeleton Q3: Repeated required facts

**Pick, reason and cost.** Change prep guidance: site-wide `required_facts` are factual obligations, not reusable disclaimer copy or instructions to repeat a genre claim on every page. Place an educational-scope disclosure only where relevant and write it in the site's own words. Keep the shared disclaimer rule and existing copy judges. Do not add a required-fact similarity gate. Cost: prep/brief guidance adjustment and focused deterministic coverage of unchanged fact propagation.

**Rejected options.** Calling 85/90 pages “working as designed” confuses a per-site repeated instruction with the disclaimer rule. Banning a valid medical-scope fact across sites would suppress true information. Auto-paraphrasing the same mandatory sentence preserves its per-page recurrence. Adding cross-site equality checks on `required_facts` confuses shared facts with shared prose.

**Evidence.** Tier `better-than-training`, 2026-11-02: `prepare-briefs.ts:951` puts the entire site `required_facts` into each page's direction. `check-editorial-direction.ts`, `main`, compares normalized section-intent sequences, not required facts. `subroutines/phases/prep.md`, Editorial direction, does not mandate “general education.” `shared/disclaimer-instruction.md` defines disclaimers about publisher identity/relationships, requires page-specific wording, and has no medical-disclaimer mandate. Tier `operator`: #526's direction files and frequency report, 2026-11-02.

**Pitfalls and removal.** Do not remove actual page-relevant scope limits merely to vary text. Separate a fact obligation from stock phrasing in prep. Do not widen the copy judge beyond its existing scope to solve an upstream mandate.

**Unasked question.** Were those medical-scope facts explicitly required by the operator or invented during prep? The intake does not establish their provenance. An actual operator requirement cannot silently be deleted.

## Writer-skeleton Q4: Heading repeats

**Pick, reason and cost.** Keep the exact floor and existing judge, remove the generation mandates, and obtain the consumer trace before assigning a checker fix. Do not add paraphrase detection. Cost: one bounded historical trace using F2's artifacts. No paid session is needed to determine which bodies and sites a recorded invocation collected.

**Rejected options.** “The floor did not exist in release 521ffe4a” is disproved by the release source. “Repairs inspect only edited pages” is disproved by `collectAffectedCopy`. “Review-verify passed, so the floor ran” confuses gates. Broadening checks to semantic heading similarity would add a second interpretation mechanism while the structure mandate remains. Automatically treating section-root headings as defects contradicts the existing exemption lock.

**Evidence.** Tier `better-than-training`, 2026-11-02: F2's release inspection, functions, call site and affected-site selector. Tier `operator`: #530's reported final output, 2026-11-02. These sources establish an unresolved execution/input discrepancy, not its exact cause.

**Pitfalls and removal.** Built H1-H4 counts include surfaces outside the body H2-H6 floor. Compare the reported strings with collected assembled body headings and each site's root-title exemptions. Read-only peers cannot receive repairs, so inspect which carrying sites were actually affected. If the trace identifies a call/input omission, repair that cause using the existing floor rather than adding another detector.

**Unasked question.** Which exact content-verify invocation first ran after upgrading this network to 521ffe4a, and does its `copy-evidence.json` contain these headings? This is the missing causal evidence. Do not make “fixed the dr-v miss” a done criterion until it is available.

## Writer-skeleton Q5: Existing stock and proof cost

**Pick, reason and cost.** These leaves change new writes and future explicit repairs. They do not silently rewrite frozen networks. Prove contract removal, sentinel placement, kept evidence/link duties and earned-rank behavior deterministically. Keep the existing recordings intact and update current-consumer expectations where a removed refusal changes their result. Cost: local test changes and replay runs. A fresh demonstration that models now produce varied networks is a separate paid measurement, not implied by these done criteria.

**Rejected options.** Automatic repair of all existing networks expands scope and invalidates bound evidence/build/review state. “Every template edit requires paid recapture” has no current full-text pin in F3. Hand-editing a recording to pretend the model emitted new text is invalid evidence. Claiming deterministic contract tests prove generated diversity or repair convergence overstates what they measure.

**Evidence.** Tier `better-than-training`, 2026-11-02: F3's actual recording tests and recorder. The related `satellite-page-structure/forks/writer-recordings.md`, Taken, required recaptures for that earlier leaf's model-output proof. It does not demonstrate a global template-hash dependency today. Tier `operator`: the split/opening-map stock/proof-cost requirements, 2026-11-02.

**Pitfalls and removal.** Old untouched recordings now have deliberately negative assembly expectations. Update the expected behavior when its refusal is deleted, without altering captured bytes. If A chooses a new model-behavior criterion, name the needed writer/review captures, final committed inputs and a fresh grant before any launch. The old recorder grant is expired provenance, not permission.

**Unasked question.** Is the leaf promising removal of framework-imposed sameness, or measured diversity on a newly generated network? Only the second promise requires fresh generation evidence. Keep this distinction in the done criteria.

## Footer-label Q1: Label ownership

**Pick, reason and cost.** Make the dedicated footer client-link line contain only `{{{client_link}}}`, allowing styling wrappers but no designer-written label within that line. Extend the existing package save validator to enforce that structural ownership rule. Keep ordinary copyright/legal footer text in separate elements. Cost: one narrow rule and unit/repair instruction changes, using the existing save/check route.

**Rejected options.** Binding `chrome.json.footer_line` instead of designer text adds a renderer binding and another content path to resolve a label that need not exist. F6 shows that the field's current audit does not certify relationship meaning. A wording denylist misses synonyms and context. Designer instruction alone leaves the demonstrated gap in a deterministic ownership constraint.

**Evidence.** Tier `better-than-training`, 2026-11-02: F6's actual checker, package binding and audit chain. Tier `operator`: #527's `<p>Greenwich location: {{{client_link}}}</p>`, same date.

**Pitfalls and removal.** A check against only the slot's immediate inline wrapper could pass `<p>Branch: <span>{{{client_link}}}</span></p>`. Check the dedicated client line's content through its wrappers. Do not require the whole footer to contain only the link, which would delete legitimate footer content. This structural rule does not prove that a label in an unrelated sibling element cannot imply a relationship. The existing rendered review still owns semantic claims in surrounding copy.

**Unasked question.** Which text-bearing container is the dedicated client line when a designer uses nested divs rather than a paragraph? Define that boundary before implementation. Do not add a generic HTML relationship classifier. Whether unused `footer_line` should eventually be removed is separate work, not a prerequisite cleanup here.

## Footer-label Q2: Existing packages

**Pick, reason and cost.** Repair the offending line on the next authorized design save/repair. The same checker should report the violation when an existing package is explicitly checked, with its `chrome.html` owner and repair route. Do not run a mass migration or claim a frozen deployed package has changed. Cost: one design edit followed by the existing package acceptance, rebuild and review freshness cycle for each affected site when that work is invoked.

**Rejected options.** Leaving a known label permanently acceptable defeats the ownership rule. Refusing old packages without an available design-repair route creates a dead end. Mutating frozen HTML inside rendering or content verification changes the wrong owner's artifact and bypasses package acceptance/freshness.

**Evidence.** Tier `better-than-training`, 2026-11-02: F6, `check-site-design.ts` and `checkPackagePagesRender`. The rendered-review Process checks the package/build/capture hashes, so changing chrome requires fresh downstream artifacts. Tier `operator`: #527 names the existing frozen file and expected correction, 2026-11-02.

**Pitfalls and removal.** Template guidance changes alone do not change stored chrome. Record the next design repair as the effective boundary. Keep repair scoped to the label and use the ordinary package acceptance route, not a full redesign.

**Unasked question.** Does this chart authorize repairing the reported consumer's site-4 now? The supplied live surface is read-only, so these notes authorize no consumer mutation and claim none.

## Ranking Q1: Plain-language label

**Pick, reason and cost.** Require an explicit nonblank label in the shared stored-dossier schema and writer-facing parsed type, make discovery request plain words, and delete `parseRanking`'s derivation path once callers receive the validated label. Cover both new building and loading an existing dossier. A frozen missing-label dossier needs an explicit label-only correction at its owning boundary before another write. Cost: schema/type/caller changes, deterministic legacy-input tests and small data corrections in affected networks when authorized.

**Rejected options.** Fixing only `build-providers.ts` leaves old files accepted. Humanizing underscores cannot establish the measured quantity or scope and retains a fallback. Keeping known-Google derivation plus a custom-key fallback preserves multiple label authorities. A global snake_case detector in all public prose solves a broader problem than this field contract.

**Evidence.** Tier `better-than-training`, 2026-11-02: F5, including the optional schema field and `validateDossierRanking`/`parseRanking`. Tier `operator`: #528's custom missing-label dossier and raw-key output, same date.

**Pitfalls and removal.** Nonblank validation alone cannot certify good English. The discovery author and existing copy reviewer judge label meaning, while schema guarantees its presence. Do not regenerate provider evidence, order or frozen bodies to add a label. Existing raw-key bodies require an explicit content repair and evidence refresh, because metadata correction cannot rewrite them.

**Unasked question.** Who may supply the human label for each legacy custom criterion, and is that narrow correction legal under the dossier's freeze contract? Name the correction route before introducing a strict reader refusal.

## Ranking Q2: Evidence order and client identity

**Pick, reason and cost.** Reopen the autopilot client-first admission lock and accept the client at its evidence-earned place. Remove the client-win refusals across F4, keep sourced order and client identity/rankability, and make link consumers use the actual client entry. Cost: coordinated changes across provider building, sitemap loading/selection, writer loading/link validation, assembly, shared ranked-list lookup and audit, plus their instructions/tests. This is larger than deleting one validator condition but smaller than maintaining two definitions of rank.

**Rejected options.** Keeping strictly-first admission while varying display still requires the client to win and may still print identical justified rankings. Choosing a new criterion merely to restore client leadership is criterion shopping. Shuffling ranks, rotating client positions or sampling competitors for a fabricated ordinal is unsupported. Deleting the builder check alone leaves consumer refusals and wrong-item link enforcement.

**Evidence.** Tier `better-than-training`, 2026-11-02: F4's complete inspected code-consumer chain. Tier `operator`: intake scope says no client-first mandate and #529 supplies new evidence against the earlier autopilot pick. The old Taken Q1 is explicitly under review in this fork.

**Pitfalls and removal.** If the client is below a provider-review prefix, its dedicated review page may disappear. Decide page membership independently of ranking, preserving any necessary client subject explicitly without falsely moving it up the list. A client with no ranking evidence remains unrankable, not magically last. Preserve the existing evidence sort/tie behavior rather than inventing a new tie policy. Existing frozen plans/bodies are not silently reranked.

**Unasked question.** Must every review site contain a dedicated client provider-review page even when its earned position is outside that site's review-page count? F4 shows this was previously guaranteed accidentally by prefix slicing. Settle this before leaf handoff.

## Ranking Q3: List variation and supported scope

**Pick, reason and cost.** Stop requiring every top-N page to reproduce the complete geography order. Let the page's actual subject, geography and sourced provider relevance define coverage, keeping relative evidence order and stating exactly what the list ranks. A shortened list must be honestly scoped, for example the top N under the stated criterion. Do not promise different membership for genuinely identical evidence and scope. For this fork, preserve the locked “ranked list” suffix and vary reader-useful prefixes only. Cost: remove the full-list writer mandate, carry the chosen scope/membership consistently in the existing sitemap/brief path where it needs to be fixed, and coordinate with Q2 so the planned link's client is truly included.

**Rejected options.** Seed-only membership or arbitrary lengths optimize a footprint without evidence of relevance. Printing ranks 1..N after excluding a higher-ranked relevant provider fabricates a result unless the restricted universe is stated and justified. Letting writers invent city pools or criteria goes outside the dossier. Dropping the suffix silently violates the current locator lock. Requiring unique lists regardless of shared evidence cannot be guaranteed truthfully.

**Evidence.** Tier `better-than-training`, 2026-11-02: `generate-sitemap.ts:675` stores the full `providerOrder` on each top-N page; `prepare-briefs.ts:944` passes the geography context; `page-kind-topn_list.md` demands all of `ranking.order`. `page-kind-comparison.md:20` likewise says to table every ranked provider, so removing only the top-N mandate leaves comparison pages repeating the pool. F4's shared locator shows why changing heading syntax requires both assembly and audit. Tier `operator`: #529 reports identical provider pools across three geographies, 2026-11-02.

**Pitfalls and removal.** The dossier proves one geography-level ranking, not service-specific eligibility. Without sourced service relevance, retain the supported geography scope rather than inventing a filtered list. A top-N cutoff excluding the client conflicts with a required client-item link. Include the earned client honestly in the supported list or change that page's planning choice through the existing plan owner, never force a false rank. A new per-site selection schema is unjustified until the intended source actually requires it.

**Unasked question.** The intake requests no heading formula while the carried lock retains a required suffix. Which wins? My bounded pick honors the lock here. Removing the suffix requires explicitly reopening it and choosing a structural list locator shared by assembly and audit. Also, should the product accept identical lists when the underlying evidence and audience are identical? Truthful evidence can constrain cosmetic variation.
