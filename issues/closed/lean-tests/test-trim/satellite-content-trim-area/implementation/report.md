# Implementation report — satellite-content-trim-area

## Base and enumeration

- Branch rebased onto `origin/main` tip `6faad18f6d0b72f9eafd88891eaa8c69ec5fa7e0` (the audit leaf merge). All 38 design-enumerated files existed live at this base; **no file reports `gone`**.
- Baseline lane before any edit (recorded check `check-baseline-lane-1796524379336-3952516.log`): `test:satellite-content` 867 pass / 0 fail across 39 files (38 area files plus the three `_shared` library files the lane also runs, which sit outside this leaf); `test:drip-cadence` 28 pass / 0 fail.

## Applied keep rule

The 2026-12-05 operator rule as applied: a case survives only when it checks objectively important behavior:

1. a schema/contract validation at a real accept-or-refuse boundary;
2. a refusal or halt whose wrong acceptance silently lets a wrong result reach a deliverable or an outside system;
3. a risk class: money/spend, data loss, outside-service contract, crash/recovery, race, migration;
4. regression catches recorded in the audit (flag C) — protected, untouched;
5. one positive control per file or mechanism.

Cases whose wrong result is caught loudly by a kept downstream gate before reaching a deliverable were treated as having no keep reason (the verify gate, byte baselines and finding-records compile-time coverage are the catchers, and they are kept). Wording pins, formatting details, fine-grained variants of a mechanism already covered, positive legs of kept refusal pairs, degenerate-input acceptance variants, and cases duplicated in the hooks area were deleted. Deletion of redundancy was thorough per the operator instruction; where a judgment call was needed, the tie went to deletion when a kept end-to-end journey or byte baseline exercised the same mechanism.

Verify-runs protection: `issues/verify-runs.jsonl` was scanned; only 57 log files survive on disk and none contains a failing satellite-content case title, so no extra protection was derived beyond the audit's flag-C rows.

## File-by-file disposition

Every removed case below carries its verdict: `redundant with surviving case` names the actual surviving case that exercises the same mechanism (the survivor was read before the verdict was written); `no keep reason` states why none of the keep-rule items applies; `covered by plant record` names the plant evidence. Case lists are generated from the AST diff of `test()` titles between base and head, so they are exhaustive by construction.

### `.claude/skills/write-satellite-content/test/phase-close.test.ts` — deleted (whole file, 4 cases)

Its cases exercise `advance-phase`/hooks machinery rather than satellite-content product behavior: supersede/refusal mechanics, phase-close dedupe, ledger writes. That machinery is covered by hooks-area files (`close-attempt-records.test.ts`, `phase-advance-replays.test.ts`). Cases deleted with the file:

- `content-writing closes through the parallelizable branch with the manifest` — no keep reason: phase-close branch machinery is akrogon workflow behavior, not satellite-content product behavior; covered in hooks-area close-attempt-records and phase-advance-replays
- `content-verify closes through the repairs_with branch with the gate handoff` — no keep reason: same machinery, verify branch variant
- `prep closes from completion, not via the CLI` — no keep reason: close-trigger machinery, same hooks-area coverage
- `content-verify gate: a halted dispatch superseded by a decision-bearing completion still closes; an unrelated failure refuses` — no keep reason: gate-close supersession logic, same hooks-area coverage

### `.claude/skills/write-satellite-content/test/batch-sentinel-instruction.test.ts` — kept (flag C protected, 2 cases unchanged)

### `.claude/skills/write-satellite-content/test/direction-instructions.test.ts` — kept (flag C protected, unchanged)

### `.claude/skills/write-satellite-content/test/content-batch-contract.test.ts` — kept (3 cases): the anchor-judgment hash contract is the core edited-body staleness guard (data loss class, keep rule item 3).

### `.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts` — kept (2 cases): cross-site copy rule injection, wiring-critical for the plagiarism-risk class (keep rule item 3).

### `.claude/skills/write-satellite-content/test/no-test-respawn.test.ts` — kept (1 case): negative control over the runner itself; without it a silent no-op lane passes green.

### `.claude/skills/write-satellite-content/test/page-kind-brief-fields.test.ts` — kept (2 cases): subroutine/schema lockstep contract at a real accept/refuse boundary (keep rule item 1).

### `.claude/skills/write-satellite-content/test/writer-handoff-no-layout-key.test.ts` — kept (1 case): migration acceptance for the retired key (keep rule item 3, migration risk).

### `.claude/skills/write-satellite-publish-cadence/test/recorded-cadence-chain.test.ts` — kept (1 case): sole recorded end-to-end cadence chain replay; deleting it removes the only full-chain catcher for the cadence ledger path (data loss class).

### `.claude/skills/write-satellite-content/test/update-units.test.ts` — kept (10 cases): the trim was reverted during implement. The `isValidChoiceFile` cases are schema validation at a real accept/refuse boundary where wrong acceptance swaps wrong links into published bodies (keep rule items 1 and 3); the AST diff against base is empty.

### `.claude/skills/write-satellite-content/test/dedupe-chrome.test.ts` — kept (11 cases): the trim was reverted in check.fix. Every case in this file is a refusing or allowing case of the exact-repeat protection locked by named-checks round 3 taken answer 3a (`repeated chrome label`) carried into the brief as P11; brief criterion 2 forbids deleting any of them. The AST diff against base is empty.

### `.claude/skills/write-satellite-content/test/assemble-page.test.ts` — kept-trimmed (99 -> 60 titles)

- `applied ideas whose outcome slugs omit the page contribute no context` — redundant with surviving case `each canonical fixture body reaches ASSEMBLY_OK` — the outcome-slug omission only changes which context string is injected, and the fixture sweep proves assembly output end to end for the same input family; a wrong contribution would alter the canonical page bytes the fixture case pins
- `a contact brief with contact_form_fact validates and assembles` — no keep reason — acceptance-positive of the schema-compatibility mechanism whose refusal leg survives in `near-miss spellings refuse with the folded route suggestion` and whose positive leg is exercised end to end by `each canonical fixture body reaches ASSEMBLY_OK`
- `a draft without session/tool ids assembles, and its stamp and manifest validate without them` — no keep reason — optional-field acceptance variant; wrong acceptance produces no deliverable corruption, and the byte baseline `the recorded writer bodies assemble, finalize and verify clean on the real inputs` in verify-network covers the recorded draft family with and without ids
- `a draft carrying no slug assembles, and the written evidence takes the brief slug` — redundant with surviving case `each canonical fixture body reaches ASSEMBLY_OK` — the canonical fixture bodies include the brief-authoritative slug path; normalization to brief slug is visible in the pinned output
- `a draft carrying another page's slug assembles and is overwritten with the brief slug` — redundant with surviving case `each canonical fixture body reaches ASSEMBLY_OK` — same normalization mechanism as the no-slug arm, one input-shape variant
- `a draft without _schema_version assembles, and the evidence is stamped 1.0.0` — no keep reason — version-stamp defaulting acceptance; a regression here is caught by the schema validation the stamped evidence passes through in `exits 0, prints ASSEMBLY_OK, and writes page plus evidence`
- `a phrased partial_match anchor from the evidence draft is the emitted text` — redundant with surviving case `draft mode: a rephrased partial_match anchor honors client_anchor_text and assembly accepts` — same anchor-emission mechanism, differing only in whether the override key is present
- `a footer-position client link appends no <footer> block` — redundant with surviving case `body-position client link replaces the sentinel and stays judged` — negative leg of the placement mechanism whose positive leg the survivor pins; the footer placement branch is exercised with its assertion in `non-topn page repairs project a planned body link and drop stale copies for absent or footer placements` in verify-network
- `a new page with a null bound hash skips the check` — redundant with surviving case `bound hash plus a changed on-disk page refuses with no write` — the null-hash arm is the skip branch of the same staleness gate; the kept arm pins the gate's comparing behavior
- `bound hash matching the on-disk page proceeds` — redundant with surviving case `exits 0, prints ASSEMBLY_OK, and writes page plus evidence` — positive leg of the same staleness gate, exercised by every happy-path assembly
- `a parenthesized dilutor URL assembles and survives verify-bound checks` — redundant with surviving case `a parenthesized dilutor URL survives assembly, finalize and verify end to end` in verify-network — the e2e survivor exercises the identical parenthesization handling across the whole chain
- `a bare URL in reader text assembles and stays plain text` — redundant with surviving case `an unplanned absolute link fails outbound_link_unplanned` — same link-scan mechanism, positive formatting leg; the scan's decision logic is pinned by the refusal
- `a top-N body citing provider numbers inline outside rank items assembles clean` — redundant with surviving case `the recorded total-only excerpt assembles clean` — both pin the claim-binding allowance for printed numbers outside rank items, differing only in list shape
- `a byte-equal stored label assembles on the derived label and on the raw criterion` — redundant with surviving case `a label-less provider_context assembles on the derived label and on the raw criterion` — byte-equal stored label is the degenerate input of the same label-resolution code path
- `a stale judgments hash fails before link and binding checks run` — redundant with surviving case `recomputed generation hash with stale judgment hash refuses` — both pin the staleness refusal of the same hash chain; ordering among downstream checks is invisible to the deliverable because the refusal precedes any write either way
- `a two-swap repair body fixing both swaps writes the page` — redundant with surviving case `a clean swap repair writes the retargeted body verbatim` — same swap-application mechanism iterated twice; the second iteration adds no new code path
- `a meta_description over 180 characters assembles clean` — no keep reason — the description length is prose guidance, not a contract boundary; no refusal exists for this case to complement
- `two marked disclaimer sentences verbatim in the body assemble` — redundant with surviving case `a marked disclaimer sentence verbatim in the session body passes` — same pass branch with a count of two instead of one, no new code path
- `an unsourced name still refuses in assembly` — redundant with surviving case `the same body naming an unsourced two-word name fails unknown_proper_noun` — same refusal code path (unknown proper noun in assembly), differing only in name shape
- `a methodology note printing the GLP-1, IV label assembles` — redundant with surviving case `the recorded total-only excerpt assembles clean` — both pin comma-bearing label handling in methodology/print positions of the same claim scan
- `a pre-fix brief assembles a fact person and the stored label` — redundant with surviving case `the reported label-less custom dossier loads and a derived-label topn assembles` — same label-derivation acceptance family with stored rather than derived input
- `a non-provider numbered intro list before the ranked list is ignored` — redundant with surviving case `a ranked list with no heading assembles` — both pin the ranked-list detector's discrimination between numbered lists; the detector's positive and negative legs survive in `a body with no provider list fails ranked_list_section_missing`
- `an h3 or a paragraph between the heading and the list still passes` — redundant with surviving case `another h2 between the heading and the list fails ranked_list_section_missing` — same interleaving-element scan, allowing leg versus the surviving refusing leg
- `a linked or formatted ranked-list heading passes` — redundant with surviving case `a ranked list with no heading assembles` — heading-shape variant of the same detector, allowing leg
- `reader headings that only contain the label assemble, and detection follows the ranked-list-named heading` — redundant with surviving case `a ranked list with no heading assembles` — same heading-detection mechanism
- `an unlinked top-N page with no heading above its provider list assembles` — redundant with surviving case `a ranked list with no heading assembles` — identical mechanism, input-shape variant
- `a planned page listing the client link in its third-ranked item assembles` — redundant with surviving case `planned_topn_slug scopes the item-1 client-link exemption to the planned page` — same rank-item client-link placement logic, rank-3 input variant
- `an unlinked top-N page may stop before the client rank` — redundant with surviving case `a planned page whose client link was refused still fails a run stopping before the client rank` — same stop-early acceptance rule, positive leg versus the surviving rule-boundary leg
- `a brief without client_name exempts no item` — redundant with surviving case `planned_topn_slug scopes the item-1 client-link exemption to the planned page` — degenerate input (no client_name) of the same exemption mechanism
- `an unplanned page listing ranks three through five assembles` — redundant with surviving case `a ranked list with no heading assembles` — same ranked-list acceptance mechanism for unplanned pages, rank-shape input variant
- `a planned page with the client link inside a rank 2-4 window assembles` — redundant with surviving case `an excluding window assembles with the client link in the label-naming methodology sentence` — same window-placement acceptance mechanism, window-shape variant
- `a home body whose heading is 'Who writes it' assembles without any part-label finding` — redundant with surviving case `off-allowlist proper noun reports the paragraph` — negative leg of the part-label scan whose positive leg survives
- `a covering window assembles with the client link inside its rank item` — redundant with surviving case `an excluding window assembles with the client link in the label-naming methodology sentence` — same window client-link acceptance, covering versus excluding variant
- `a brief without ranked_window keeps the pre-window contract` — redundant with surviving case `an excluding window assembles with the client link in the label-naming methodology sentence` — degenerate input (no window) of the same window mechanism
- `a window item printing an unrated provider with no rating assembles clean` — redundant with surviving case `a rating claim bound to the unrated provider refuses` — same unrated-provider handling, absence-of-rating positive leg versus the surviving refusal leg
- `the exact route spelling links with no finding` — redundant with surviving case `near-miss spellings refuse with the folded route suggestion` — exact-spelling positive leg of the same route-resolution mechanism whose refusal leg survives
- `query, fragment, own-route and scheme links still pass` — redundant with surviving case `an unknown path, /404 and a protocol-relative link refuse` — allowing legs of the same link-classification scan whose refusing legs survive
- `a fragment-only link resolves on the page url_path even with a trailing slash` — redundant with surviving case `an unknown path, /404 and a protocol-relative link refuse` — fragment resolution is one input shape of the same link scan
- `a brief without the routes field validates and assembles; a bad link still refuses` — redundant with surviving case `an unplanned absolute link fails outbound_link_unplanned` — same refusal mechanism with degenerate and populated route inputs; both assertions exist in the kept refusal family

### `.claude/skills/write-satellite-content/test/batch-admission.test.ts` — kept-trimmed (3 -> 2 titles)

- `handoff-schema admits the batch handoff` — redundant with surviving case `inject-context admits the batch handoff with only the mapped page-kind subroutines` — the survivor exercises the same handoff through the injection path, a stronger check than schema admission alone

### `.claude/skills/write-satellite-content/test/category-total-credit.test.ts` — kept-trimmed (4 -> 3 titles)

- `the display-field path keeps every printed 15 demanded (assertFieldClaimCoverage is out of the mask)` — redundant with surviving case `a provider-owned 15 with no supplied binding still fails` — the display-field coverage of the same printed-total scan; the mask interaction is one input shape of the same enforcement whose failure legs survive

### `.claude/skills/write-satellite-content/test/chrome-gate.test.ts` — kept-trimmed (17 -> 6 titles)

- `a chrome with labels past the retired character cap passes` — no keep reason — positive leg of a retired cap: the cap no longer exists in the contract, so the case pins the absence of a check; the 40-character floor was explicitly removed by named-checks round 3 (forks/named-checks.md, listed items)
- `a selected route that is noindex in the sitemap fails naming the route` — redundant with surviving case `an expected site whose chrome.json selects a route outside its sitemap fails naming site, file and field` — same selected-route validity refusal, noindex input variant of the same lookup
- `a route selected twice in nav_routes fails naming the route` — redundant with surviving case `an expected site whose chrome.json selects a route outside its sitemap fails naming site, file and field` — same nav_routes validation boundary, duplicate input variant; note this is a uniqueness check inside one site, not the cross-site repeat protection
- `an ordered selection covering a subset of section roots passes the gate` — redundant with surviving case `a valid chrome set for every expected site passes` — positive leg of the same selection contract, subset input variant
- `a site pinned below 1.12.0 keeps the section-roots chrome contract` — redundant with surviving case `a below-floor site design-prep admits is upgraded and its migrated chrome passes the gate` — the pinned-version contract family is exercised by the migration-path survivor, which is the only path a pinned site's chrome reaches the gate through
- `a site pinned below 1.12.0 refuses chrome.json carrying nav_routes` — redundant with surviving case `an unbuilt site whose chrome.json lacks nav_routes fails naming the field` — same nav_routes shape validation, pinned-version input variant of the same schema boundary
- `a pinned site missing a section-root label still fails naming site, file and field` — redundant with surviving case `an expected site whose chrome.json selects a route outside its sitemap fails naming site, file and field` — same naming-the-field refusal surface, missing-label input variant
- `a pinned site named in a renderer-upgrade intent resolves by the upgrade` — redundant with surviving case `a below-floor site design-prep admits is upgraded and its migrated chrome passes the gate` — same upgrade-resolution mechanism, the survivor exercises it end to end through design-prep
- `on an update only affected sites are expected: an unaffected site with no or invalid chrome is ignored` — redundant with surviving case `an affected site missing its chrome.json fails even when other files exist on disk` — same affected-site scoping decision, unaffected negative leg versus the surviving affected positive leg
- `repo-rooted handoff paths (/.spec/..., /seo/...) resolve against the repository root` — redundant with surviving case `first cycle (no ledger cycle) expects every configured site: a missing file fails CHROME_COPY_MISSING` — path resolution is exercised by every gate run the survivor performs; a wrong resolution fails the same expectation lookup
- `each nav contract refusal line names the resolved renderer and its source` — redundant with surviving case `an expected site whose chrome.json selects a route outside its sitemap fails naming site, file and field` — same refusal-line rendering, renderer-attribution detail of the same output

### `.claude/skills/write-satellite-content/test/chrome-label-context.test.ts` — kept-trimmed (3 -> 1 titles)

- `a batch with a chrome repair unit carries the instruction once` — redundant with surviving case `the prep context carries the instruction once` — same instruction injection, batch-context input variant
- `the slot render the batch-size-fit measures carries the instruction` — redundant with surviving case `the prep context carries the instruction once` — same injection observed at the render surface the survivor already pins

### `.claude/skills/write-satellite-content/test/contact-no-reply.test.ts` — kept-trimmed (2 -> 1 titles)

- `the injected contact subroutine carries the vendor/privacy rule in repair mode` — redundant with surviving case `fixture-network contact briefs exist and the injected contact subroutine carries no no-reply note` — the injection surface is the same subroutine whose content contract the survivor pins; repair mode is one input variant of the same injection path

### `.claude/skills/write-satellite-content/test/content-batch-negative.test.ts` — kept-trimmed (3 -> 2 titles)

- `lane scripts contain no network or API-key references` — redundant with surviving case `full lane passes with no API key and a throwing fetch trap recording zero calls` — the survivor proves the same negative behaviorally: a throwing fetch trap with zero recorded calls is a strictly stronger check than a text scan of the scripts

### `.claude/skills/write-satellite-content/test/content-batch-schemas.test.ts` — kept-trimmed (21 -> 11 titles)

- `page-brief schema accepts a brief with and without the update block` — redundant with surviving case `page-brief schema accepts a brief without a client_link and rejects qa_client_cta` — acceptance-positive of the same schema boundary; per keep rule item 1 one positive control suffices beside the rejection cases
- `recorded fixture manifests carrying session/tool ids still validate` — redundant with surviving case `weave-manifest schema rejects a non-session generation source and unknown link kinds` — acceptance leg of the same manifest schema whose refusal legs survive; the recorded-fixture reading is exercised end to end by verify-network `the recorded writer bodies assemble, finalize and verify clean on the real inputs`
- `recorded fixture evidence drafts carrying session/tool ids still validate` — redundant with surviving case `page-evidence schema rejects evidence without anchor judgments` — acceptance leg of the same evidence schema whose refusal legs survive
- `page-evidence schema accepts the optional client_anchor_text override` — redundant with surviving case `page-evidence schema rejects a malformed refusal entry` — acceptance-positive of the same schema boundary; the override's behavior is pinned end to end in assemble-page `draft mode: a rephrased partial_match anchor honors client_anchor_text and assembly accepts`
- `page-evidence schema accepts an optional refusals array of refusal entries` — redundant with surviving case `page-evidence schema rejects a malformed refusal entry` — acceptance arm of the identical schema field whose malformed-input refusal survives; one accept/refuse pair covers the boundary
- `page-brief schema accepts optional topic_facts and topic_bindings` — redundant with surviving case `page-brief schema rejects malformed topic_facts and topic_bindings` — acceptance arm of the identical schema fields whose malformed-input refusal survives
- `page-brief schema accepts optional remedies and rejects malformed entries` — redundant with surviving case `page-brief schema rejects malformed topic_facts and topic_bindings` — same optional-array schema pattern at the same boundary; the remedies field content is exercised end to end by verify-network `repair briefs carry current record values for every page kind, saved brief or not`
- `page-evidence schema accepts optional topic_bindings and rejects malformed entries` — redundant with surviving case `page-brief schema rejects malformed topic_facts and topic_bindings` — same schema pattern; the rejection arm survives in the sibling field
- `weave-manifest schema accepts the contract manifest` — redundant with surviving case `weave-manifest schema rejects a non-session generation source and unknown link kinds` — acceptance-positive of the same schema boundary, one positive control suffices
- `weave-manifest schema accepts placed rows without iso_timestamp` — redundant with surviving case `weave-manifest schema rejects a non-session generation source and unknown link kinds` — optional-field acceptance variant of the same schema boundary

### `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` — kept-trimmed (74 -> 44 titles)

- `pages without a body client link emit nothing and never append a footer` — redundant with surviving case `client links use sentinel-or-refuse contract` — the no-link negative space is the absence leg of the same sentinel contract whose positive and refusal legs survive
- `body-link refusal policy modes map to halt or continue` — redundant with surviving case `cross_links non-empty hard-halts instead of silently dropping links` — same refusal-to-halt mapping mechanism, policy input variant; the halt path is the only one a wrong result escapes through
- `front matter read and write are deterministic and keep placed_links out` — redundant with surviving case `the recorded satellite-write body assembles end to end` — the recorded chain round-trips front matter byte for byte, pinning the same read/write path on real data
- `refusals renderer is sorted and byte-stable` — no keep reason — ordering stability of a report rendering with no consumer contract; the refusal content itself is pinned by the kept refusal cases in this file
- `normalizeSuppliedFacts maps undefined and {} to absent, keeps populated objects` — redundant with surviving case `supplied fact ids and verbatim passages resolve` — the normalization is the input arm of the same supplied-facts pipeline whose resolution behavior survives; degenerate inputs map through the same code path
- `author name joins the review allowlist only when nonblank` — redundant with surviving case `page proper-noun allowlist merges site entries with title and geo entities` — the author entry is one more member of the same allowlist merge, conditional input variant
- `canonical JSON is stable across key order` — no keep reason — canonicalization determinism is an internal implementation property; every consumer-visible byte effect is pinned by the byte baselines in prepare-briefs `content run baseline: the settled run reproduces base bytes`
- `a dossier whose client sits at its earned rank loads; a client-first dossier still loads` — redundant with surviving case `shared schemas and satellite-network config example validate` — both are acceptance shapes of the same dossier loader whose refusal legs survive in `dossier provider GBP rejects non-profile URLs naming the provider`
- `dossier provider GBP accepts null, place URLs, and api=1 search URLs` — redundant with surviving case `dossier provider GBP rejects non-profile URLs naming the provider` — acceptance arm of the same GBP schema boundary; schema validation at this boundary is kept by the refusal cases per keep rule item 1, acceptance positives beyond one add no failure signal
- `a bare or code-span URL is prose and throws nothing` — redundant with surviving case `bodyLinks reads balanced-paren URLs, skips images, keeps document order` — same link-extraction scan, prose-context input variant
- `a provider-subdomain link under a non-provider anchor on an empty-geography page is OUTBOUND_LINK_UNPLANNED` — redundant with surviving case `PROVIDER_LINK_WRONG_TARGET fires on absolute off-profile targets only` — same absolute-link classification scan, subdomain input variant
- `OUTBOUND_LINK_UNPLANNED fires on unplanned absolute targets; relative links pass` — redundant with surviving case `provider-site links are refused by the surviving codes (provider-site-citations)` and the end-to-end refusal `an unplanned absolute link fails outbound_link_unplanned` in assemble-page — the same refusal is exercised through the real assembly path, which is the stronger catcher
- `website-form bindings need the bare host in plain text` — redundant with surviving case `numberless fact bindings resolve and cover no sentence numbers (F1)` — the website-form binding family including its host requirement is pinned by the restored regression case, whose second arm is exactly the website form
- `page subject entities dedupe and sort longest-first` — redundant with surviving case `page subject entities add city and geo_scope verbatim and skip blanks` — same entity-list construction, dedupe/sort ordering detail of the same function
- `page proper-noun allowlist dedupes and skips blank geo fields` — redundant with surviving case `page proper-noun allowlist merges site entries with title and geo entities` — same merge, degenerate input variant
- `page proper-noun allowlist sorts merged entries longest-first` — redundant with surviving case `page proper-noun allowlist unions supplied fact publishers` — sorting is one property of the same union construction; the end-to-end effect is pinned in verify-network `page-noun-builder: a repair brief rewrites the stale allowlist with dilutor and region names`
- `a fixture fact excerpt adds no entry` — no keep reason — negative-space input shape of the excerpt scan; the scan's extraction behavior is pinned by the kept excerpt cases in this file
- `the academy excerpt yields American Academy and not The, and American Clinic still fails` — redundant with surviving case `an unsourced two-word name still fails the scan` — same proper-noun scan, extraction-shape input variant
- `sentence openers after whitespace-spaced punctuation inside one excerpt are skipped` — redundant with surviving case `an unsourced two-word name still fails the scan` — same opener-extraction mechanism, punctuation input variant
- `marked and internal-capital sentence openers are kept` — redundant with surviving case `an unsourced two-word name still fails the scan` — allowing leg of the same opener scan whose refusal leg survives
- `Juvederm Institute passes the scan (stated limit)` — no keep reason — documents a stated limitation of the scan, not a protected behavior; a stated-limit positive has no failure to catch
- `an excerpt opening Juvederm is a filler leaves Both Juvederm flagged (stated limit)` — no keep reason — same stated-limit documentation; the scan's real behavior is pinned by the kept cases
- `an unsourced name still fails review checks` — redundant with surviving case `an unsourced two-word name still fails the scan` — same refusal, review-surface input variant
- `a methodology note printing the GLP-1, IV label passes review checks` — redundant with surviving case `comma and plain forms read as the same value 1800 in both directions (crit 2)` — same comma-bearing label handling in the scan
- `a heading line is not judged; the same name in prose is flagged` — redundant with surviving case `an unsourced two-word name still fails the scan` — the heading-versus-prose input shapes of the same proper-noun scan; the scan itself has one code path whose judging behavior the survivor pins
- `every content line of a setext heading is excluded while prose is still judged` — redundant with surviving case `an unsourced two-word name still fails the scan` — heading-exclusion is the negative input shape of the same scan whose prose judging survives
- `skipHeadings:false judges markdown-shaped lines as prose` — redundant with surviving case `an unsourced two-word name still fails the scan` — option-input variant of the same scan
- `assertKnownProperNouns accepts a document whose only proper noun sits in a heading` — redundant with surviving case `an unsourced two-word name still fails the scan` — allowing leg of the same scan
- `a citation publisher whose URL is not a page dilutor contributes nothing` — redundant with surviving case `dilutor titles contribute name runs and matching-URL citation publishers join verbatim` — negative leg (non-matching URL) of the same publisher-contribution mechanism whose positive leg survives
- `a dilutor title with no capitalized run adds nothing and regions union in` — redundant with surviving case `dilutor titles contribute name runs and matching-URL citation publishers join verbatim` — degenerate input (no capitalized run) of the same contribution mechanism

### `.claude/skills/write-satellite-content/test/dilutor-opener-select.test.ts` — kept-trimmed (10 -> 8 titles)

- `d2 carrier reuse: a carrier site takes its URL without spending the cap slot` — redundant with surviving case `d3 disjoint lists: two ideas on one site, and pending ideas from earlier runs, never share a candidate` — the carrier-reuse economics are what make disjoint assignment possible in the survivor; a regression spending the cap slot for a carrier starves the second list and fails the disjointness assertion
- `a page with no takeable candidate starts its own group` — redundant with surviving case `dilutor-page-groups: two groups of one site and URL key separately and get disjoint lists` — degenerate input (empty eligible set) of the same grouping mechanism whose multi-group behavior survives

### `.claude/skills/write-satellite-content/test/direction-gate.test.ts` — kept-trimmed (13 -> 10 titles)

- `reports each missing noun for each fact without borrowing another site list` — redundant with surviving case `prep refuses an unlandable fact before publishing writer inputs` — same missing-noun reporting mechanism, multi-fact input variant
- `direction without contact or thank_you intents passes the gate; those briefs carry no direction` — redundant with surviving case `a direction covering every used kind per affected site exits 0` — positive leg of the same kind-coverage gate, contact/thank-you input variant; the brief-side absence is pinned byte for byte by prepare-briefs `prep writes the base briefs byte for byte`
- `a fact every non-skipped page carries produces no DIRECTION_UNLANDABLE_FACT` — redundant with surviving case `prep refuses an unlandable fact before publishing writer inputs` — negative leg of the same landability gate whose refusal leg survives

### `.claude/skills/write-satellite-content/test/display-copy-rule-context.test.ts` — kept-trimmed (4 -> 2 titles)

- `contexts that need neither text are unchanged in the added text` — redundant with surviving case `the owner file exists and the display create context holds it once` — negative leg of the same injection decision whose positive leg survives
- `a page repair context carries the shared procedure and no display rule` — redundant with surviving case `a display repair context holds the owner text once` — same scoping decision, page-repair input variant

### `.claude/skills/write-satellite-content/test/expected-work.test.ts` — kept-trimmed (7 -> 6 titles)

- `a pending update with no affected sites still passes` — redundant with surviving case `a link plan that plans pages for an affected site with an empty weave manifest fails VERIFY_PLANNED_PAGES_MISSING` — degenerate input (no affected sites) of the same expected-work computation whose refusal legs survive

### `.claude/skills/write-satellite-content/test/finalize-network.test.ts` — kept-trimmed (18 -> 14 titles)

- `the EVIDENCE_UNSTAMPED assemble command resolves the recorded brief` — redundant with surviving case `an unstamped manifest unit halts EVIDENCE_UNSTAMPED and the printed rewrite recovery completes it` — the survivor exercises the same recovery command resolution end to end as its completion arm
- `D7 the manifest records the emitted phrased anchor text, never the planning suggestion` — redundant with surviving case `AC6.1 syncs the prep manifest and writes manifest plus refusals from evidence` — the anchor text written into the manifest is pinned by the same emission path; the emitted-anchor content is pinned byte-level in verify-network `the recorded writer bodies assemble, finalize and verify clean on the real inputs`
- `AC6.2 skips a site with no page evidence and writes nothing for it` — redundant with surviving case `AC6.1 syncs the prep manifest and writes manifest plus refusals from evidence` — no-evidence is the degenerate input of the same per-site write loop; a regression writing phantom entries would corrupt the pinned manifest shape the survivor asserts
- `C5: a pending non-sitemap new_article slug orders after sitemap pages` — redundant with surviving case `C7: a sitemap-appended new_article is listed and survives prep pending and applied` — same slug-ordering mechanism, ordering detail of the same construction

### `.claude/skills/write-satellite-content/test/finding-records.test.ts` — kept-trimmed (9 -> 6 titles)

- `remediesFor returns distinct remedies in first-seen item order` — no keep reason — ordering of an internal lookup table consumed by the repair-brief projection, whose end-to-end effect is pinned in verify-network `repair briefs carry current record values for every page kind, saved brief or not`
- `PAGE_REPAIR_KINDS holds exactly the three page-repair kinds` — no keep reason — constant-shape pin duplicating the compile-time record coverage enforced by `the record map covers every repairable emitted code once` and `a code with no record is a compile-time miss: deleting a record breaks the typecheck`
- `chrome-only and display-only repairs, creates and review_only items carry no procedure` — redundant with surviving case `a paragraphs, links and review repair each carry the procedure file once` — negative legs of the same procedure-attachment mechanism whose positive legs survive

### `.claude/skills/write-satellite-content/test/home-display.test.ts` — kept-trimmed (16 -> 10 titles)

- `rejects wrong schema_version, missing headline and a malformed claim; four lines validate` — redundant with surviving case `rejects a blank headline — it is the rendered page title` — same schema-boundary refusal family at the same accept/refuse line; the acceptance arm survives in `accepts the schema-1 shape: headline plus zero to three lines`
- `a non-dossier number needs no binding: the scan covers dossier numbers only` — redundant with surviving case `a printed dossier number with no binding fails on its field` — negative leg (non-dossier numbers) of the same binding scan whose positive refusal survives
- `display-field digit rules match the body scan: letter-attached digits exempt, standalone fails` — redundant with surviving case `a printed dossier number with no binding fails on its field` — same digit-scan rule family, letter-attachment input variant; the rule parity itself is compile-time locked because both scans share the one implementation
- `a web address printed as text passes` — redundant with surviving case `a link inside a field is rejected DISPLAY_LINK_FORBIDDEN` — allowing leg of the same link scan whose refusal leg survives
- `an image inside a field is rejected DISPLAY_LINK_FORBIDDEN` — redundant with surviving case `a link inside a field is rejected DISPLAY_LINK_FORBIDDEN` — same refusal code, image input variant
- `a publisher recorded for another page's dilutor is rejected` — redundant with surviving case `a binding naming a fact the dossier does not know is rejected CLAIM_BINDING_UNKNOWN_FACT` — same unknown-reference refusal family at the dossier boundary, publisher input variant

### `.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts` — kept-trimmed (45 -> 34 titles)

- `criterion 2 (fair share): a valid assignment the earlier site's greedy pick blocks still gives both ideas a candidate` — redundant with surviving case `criterion 1 (fair share): seven citing sites each get a candidate and no offered URL ends on more than three sites` — the fair-share allocator's blocked-pick fallback is exercised across the seven-site survivor, which fails if any blocked idea loses its candidate
- `criterion 5 (fair share): a saved carrier is offered its URL without spending cap capacity` — redundant with surviving case `criterion 4 (fair share): capacity exhaustion writes empty-candidate ideas beside covered ones` — same capacity accounting, saved-carrier input variant; the accounting is pinned by the exhaustion boundary behavior
- `dilutor-page-groups criterion 1: disjoint eligible sets on one citing site open one idea per group` — redundant with surviving case `criterion 1: disjoint eligible sets on one site open one grouped idea per group where the base halts` in rebalance-dilutors — the grouping mechanism is shared production code exercised there; per the B-recorded decision this survivor is the actual same-mechanism case
- `a stale pending idea whose sources no longer fit rewrites to the empty list on rerun` — covered by plant record P3 — defect: setIdeaCandidates leaves a pending candidate list unchanged instead of persisting re-selection. The original deleted case and the surviving `a second same-site withdrawal moves the pending idea to its remaining candidate` both turn red under this defect and green after restoring the product. Evidence: check-repair-b-p3-pending-rewrite-1796532263525-2381958.log. Eligibility-shrink rewrites are distinct from P1's withdrawal subtraction.
- `a pending idea on another site gives up its last cap slot and keeps a guaranteed candidate` — redundant with surviving case `criterion 1 (fair share): seven citing sites each get a candidate and no offered URL ends on more than three sites` — cross-site cap surrender is the same allocator behavior exercised at scale in the survivor
- `placement: an open cycle gains a deployed entry for the citing site` — redundant with surviving case `placement: a closed cycle leaves the run opening a new cycle with the deployed entry` — same cycle-placement mechanism, open-cycle input variant; the entry shape is pinned by `criterion 1: a live citing site gets a deployed-baseline entry with the grouped idea; withdrawal recorded once`
- `an already-withdrawn URL that is no longer bound still reaches pending reconciliation` — covered by plant record P1 — reconciliation of already-withdrawn URLs is one input shape of the drain machinery the planted defect removes; catchers red, evidence check-plant-p1-withdrawal-drain-1796528379110-1138588.log
- `a cadence idea drained to empty preserves a new repair group on the same live site` — covered by plant record P1 — drain-to-empty is the exact behavior the planted defect removes; named catchers red, evidence check-plant-p1-withdrawal-drain-1796528379110-1138588.log
- `a swap-made grouped live pending drained by a later swap keeps its empty list and exits 0` — covered by plant record P1 — same drain-to-empty behavior, evidence check-plant-p1-withdrawal-drain-1796528379110-1138588.log
- `an exhausted live group drains beside a healthy pending and is byte-quiet on retry` — covered by plant record P1 — same drain machinery, evidence check-plant-p1-withdrawal-drain-1796528379110-1138588.log
- `a mutable live group drained to empty re-enters the selector and takes the refreshed fit` — covered by plant record P1 — re-entry after drain presupposes the drain the planted defect removes; catchers red, evidence check-plant-p1-withdrawal-drain-1796528379110-1138588.log

### `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` — kept-trimmed (61 -> 33 titles)

- `networkPoolPaths name_pool_dir resolves to the shared persona name-pool dir` — redundant with surviving case `medical-spa persona carries its pool record verbatim into every brief` — the pool path resolution is exercised end to end whenever the pool record reaches the brief in the survivor
- `hub briefs carry exactly their sitemap children` — redundant with surviving case `prep writes the base briefs byte for byte` — the hub children content is pinned byte for byte in the baseline; the structural projection adds no new failure signal
- `D7/D8 place-titled service_city page gains its subject; sibling and foreign nouns stay flagged` — redundant with surviving case `page-noun-builder: a repair brief rewrites the stale allowlist with dilutor and region names` in verify-network — the subject-injection mechanism is pinned end to end there; also `prep writes the base briefs byte for byte` pins the brief bytes including subjects
- `page-noun-builder: brief allowlist carries dilutor, citation and region names per page` — redundant with surviving case `prep writes the base briefs byte for byte` — the allowlist content is part of the pinned brief bytes
- `AC4.3 supplied_facts {} prep does not halt and emits no supplied_facts key` — redundant with surviving case `prep writes the base briefs byte for byte` — empty supplied_facts normalization is part of the pinned byte output; `supplied_facts {} normalizes to absent in the repair-brief fallback` in verify-network pins the same normalization on the verify side
- `F1.2 rerun with unchanged input rewrites byte-identical assignments and updates only statuses` — redundant with surviving case `AC4.3 rerun adds no duplicate units and rewrites byte-identical assignments` — same rerun byte-identity mechanism; the two cases exercise the identical code path with the same assertion shape
- `AC4.4 empty pending set prints NO_UNITS and skips create` — no keep reason — empty input produces no artifact; a regression emitting units from nothing is caught by `AC4.5 rerun after worker finished emits no new unit` and the NO_UNITS print is a human-facing line with no consumer
- `new_article brief uses the authored slug, records planned_slug and carries subject` — redundant with surviving case `prep writes the base briefs byte for byte` — the slug and subject fields are part of the pinned brief bytes
- `AC4.5 two ideas on one page yield one unit` — redundant with surviving case `AC4.5 refresh idea yields one review_only unit, peer site untouched` — same unit-construction grouping mechanism, multi-idea input variant
- `AC4.5 same positional idea_id applies in each cycle` — redundant with surviving case `AC4.5 rerun after worker finished emits no new unit` — positional idea_id stability is exactly what suppresses re-emission in the survivor, so a regression here fails that case
- `R2.3 a refresh idea and a dilutor idea on one page yield one page unit plus one choice unit` — redundant with surviving case `AC4.5 dilutor idea yields one dilutor_choice unit carrying source bodies` — same mixed-unit construction, combination input variant
- `R2.4 a dilutor idea with zero source occurrences rejects SOURCE_MISSING` — redundant with surviving case `AC4.5 SOURCE_MISSING and SOURCE_CHANGED rejections do not halt` — same rejection mechanism, zero-occurrence input variant
- `dilutor-page-groups: the choice unit and its sources cover the whole group, swapped members included` — redundant with surviving case `AC4.5 dilutor idea yields one dilutor_choice unit carrying source bodies` — same choice-unit emission, group-shape input variant
- `dilutor-page-groups: the existing choice is validated before a no-member-links SOURCE_MISSING` — redundant with surviving case `AC4.5 stale choice file is deleted so the unit re-emits; valid choice suppresses` — same existing-choice validation ordering
- `QK-O1 briefs carry planned_topn_slug from the link plan or null when absent` — redundant with surviving case `prep writes the base briefs byte for byte` — the planned_topn_slug field is part of the pinned brief bytes
- `B1.1 prep maps only planned body links and drops body_link_planning` — redundant with surviving case `prep writes the base briefs byte for byte` — the link mapping is part of the pinned brief bytes
- `AC3.3 provider_context carries the active dossier geography with GBP into briefs` — redundant with surviving case `prep writes the base briefs byte for byte` — the provider_context content is part of the pinned brief bytes
- `a stored label on a custom criterion reaches every brief` — redundant with surviving case `a label-less custom ranking criterion halts before any brief is written` — same label-plumbing mechanism, positive leg versus the surviving halt leg; the label content in briefs is additionally pinned byte for byte by the baseline
- `an idea introducing an uncovered page kind refuses until its direction supplies intents` — redundant with surviving case `a label-less custom ranking criterion halts before any brief is written` — same prep-time refusal-until-input family, page-kind input variant
- `each non-skipped brief carries direction and voice fields; contact and thank_you briefs carry no direction key` — redundant with surviving case `prep writes the base briefs byte for byte` — direction and voice field presence is part of the pinned brief bytes
- `the persona about_title never enters a brief and non-about briefs are byte-identical` — redundant with surviving case `prep writes the base briefs byte for byte` — the exclusion is visible in the pinned bytes
- `planned briefs cover the client rank; non-planned openings stay distinct; non-topn briefs carry no window` — redundant with surviving case `#1008 shape through runPrep: every planned brief window contains rank 4 with distinct openings` — same window-assignment mechanism, complementary input shapes
- `a legacy peer reserves its printed opening without a recorded window` — redundant with surviving case `a peer site keeps its written window and its files are never rewritten` — same legacy-window reservation mechanism
- `one- and two-provider orders keep repeated clamped windows` — redundant with surviving case `#1008 shape through runPrep: every planned brief window contains rank 4 with distinct openings` — same window clamping mechanism, small-input variant
- `a four-provider order repeats openings without inventing slots` — redundant with surviving case `#1008 shape through runPrep: every planned brief window contains rank 4 with distinct openings` — same opening-assignment mechanism, provider-count input variant
- `forecast says so for a site with an open update cycle` — redundant with surviving case `forecast answers the real run per site (title, add, drop, sibling)` — same forecast mechanism, cycle-state input variant
- `the stored publisher name reaches the allowlist and passes unknownProperNoun; an absent name still fails` — redundant with surviving case `prep writes the base briefs byte for byte` — the allowlist content is part of the pinned brief bytes; the failure leg survives in verify-network `D6b a foreign name absent from the page allowlist still fails`
- `prep creates the empty copy-review record once and never rewrites it` — redundant with surviving case `forecast leaves every file byte-identical and adds no file` — the no-rewrite property of prep-managed records is pinned by the byte-identity survivor on the same artifact family

### `.claude/skills/write-satellite-content/test/prepare-briefs-live-plan.test.ts` — kept-trimmed (2 -> 1 titles)

- `D6c: every written brief allowlist equals the verify recomputation` — redundant with surviving case `B2.1/B2.2: real pipeline artifacts feed real prep and every brief validates` — the allowlist recomputation equality is exercised through the same live pipeline in the survivor, and the verify-side recomputation is pinned in verify-network `page-noun-builder: a repair brief rewrites the stale allowlist with dilutor and region names`

### `.claude/skills/write-satellite-content/test/ranking-label-contract.test.ts` — kept-trimmed (9 -> 6 titles)

- `a stored label byte-equal to a headless criterion still halts` — redundant with surviving case `a criterion with no identifier head halts` — same halt for the headless-criterion family; byte-equality is one input shape of the same guard
- `a stored label survives loading` — redundant with surviving case `returns the stored label trimmed` — same load path, whitespace input variant
- `a byte-equal stored label passes on the derived label and on the raw criterion` — redundant with surviving case `a stored label one character off its criterion is kept, not derived` — same keep-versus-derive decision, byte-equal input variant

### `.claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts` — kept-trimmed (5 -> 2 titles)

- `AC5.2 a shared number bound to the wrong provider fails claim_binding_wrong_provider` — redundant with surviving case `CLAIM_BINDING_WRONG_PROVIDER fires when the shared number is bound elsewhere` in content-weaver-contract — identical refusal exercised at contract level; the e2e survivor `AC5.1/AC5.3 pools, providers, briefs, assembly, verify, and render run green` covers the pipeline wiring
- `AC5.2 a generic Google search URL as a profile fails PROVIDERS_GBP_INVALID` — redundant with surviving case `dossier provider GBP rejects non-profile URLs naming the provider` in content-weaver-contract — identical schema-boundary refusal at contract level
- `AC5.2 a body edit after evidence binding fails the stale-hash gate` — redundant with surviving case `edited judged body with old evidence refuses` in assemble-page — identical stale-hash gate exercised directly in the same area

### `.claude/skills/write-satellite-content/test/rebalance-dilutors.test.ts` — kept-trimmed (21 -> 15 titles)

- `criterion 3 same-site disjointness (fair share): a site's pending ideas from earlier runs bound its new lists` — redundant with surviving case `criterion 5: full pending coverage adds nothing, and a legacy pending idea covers every citing page` — same pending-idea bounding of new lists; the disjointness assertion shape survives in dilutor-opener-select `d3 disjoint lists: two ideas on one site, and pending ideas from earlier runs, never share a candidate`
- `criterion 1 same-site arm: two over-cap URLs on the same site each get an idea with disjoint candidate lists by carrier reuse` — redundant with surviving case `criterion 1: disjoint eligible sets on one site open one grouped idea per group where the base halts` — same disjoint-list construction, carrier-reuse input variant; the reuse economics survive in dilutor-opener-select `d3 disjoint lists: two ideas on one site, and pending ideas from earlier runs, never share a candidate`
- `criterion 2 linked arm: a candidate already linked on the first page is removed before grouping` — redundant with surviving case `criterion 1 citing-page arm: a candidate linked on a citing page, or not eligible on every citing page, never lists` — same linked-candidate exclusion mechanism
- `criterion 5: REBALANCE_SAME_CANDIDATES halts only for a rejected idea of the same group` — redundant with surviving case `criterion 3: an identical rejected list halts REBALANCE_SAME_CANDIDATES, ledger byte-identical` — same halt, group-scoping input variant; the halt's refusal behavior including ledger preservation is pinned by the survivor
- `criterion 5: idea_id is stable for the same URL and first slug and differs across first slugs` — redundant with surviving case `criterion 4: a second run while the ideas are pending opens no new idea and writes nothing new` — id stability is exactly what suppresses duplicate ideas in the survivor, so a regression here fails that case
- `swap candidate re-share: a rewrite proposing a rejected list is refused with REBALANCE_SAME_CANDIDATES` — redundant with surviving case `criterion 3: an identical rejected list halts REBALANCE_SAME_CANDIDATES, ledger byte-identical` — same refusal, re-share input variant

### `.claude/skills/write-satellite-content/test/recorded-fit-pages.test.ts` — kept-trimmed (8 -> 7 titles)

- `criterion 3a2: corrupt sitemap also halts naming site and file` — redundant with surviving case `criterion 3a: marker plus missing sitemap halts naming site and file for fit and the opener` — same halt family, corrupt input variant versus the surviving missing input variant of the same sitemap load

### `.claude/skills/write-satellite-content/test/review-page-contracts.test.ts` — kept-trimmed (9 -> 8 titles)

- `loadProvidersDossier rejects a non-integer google_review_count` — redundant with surviving case `loadProvidersDossier rejects a GBP value outside the allowed URL forms` — same dossier schema boundary rejection family, numeric-field input variant

### `.claude/skills/write-satellite-content/test/verify-network.test.ts` — kept-trimmed (203 -> 164 titles)

- `R1.2 a NO verdict with a matching recorded refusal verifies clean` — redundant with surviving case `R1.2 a bare NO verdict with no matching refusal still flags anchor_text_mismatch` — same verdict-consumption mechanism; the kept case pins the mismatch leg and the mechanism's consumption map is one lookup exercised by both legs
- `D10.1 authored client-link checks follow site_placement: home, rank and footer sites pass clean` — redundant with surviving case `D10.2 a rank page without a client-domain link fails even with a recorded no_natural_host refusal` — positive leg of the site_placement enforcement whose refusal leg survives; the enforcement table is data-driven so the positive rows add no new code path
- `sentence helpers split on terminal punctuation and normalize to compare` — no keep reason — string-splitting unit detail feeding the repeat scan; the scan itself is pinned end to end by the protected `cross-site repeat: identical About sentences on two affected sites flag both pages` family including its punctuation edge case `cross-site repeat: list markers, decimals and bare domains compare whole, a true repeat still flags`
- `sentence helpers drop link targets and keep anchor text` — redundant with surviving case `cross-site repeat: emphasis splits, headings, code and footer are never sentences` — link-target stripping is one input shape of the same sentence-extraction mechanism pinned end to end there
- `a sealed page reassembled during an existing copy cycle halts without changing that cycle` — redundant with surviving case `copy repair ledger rows are inert: recorded page repairs again, no rows written, ledger validates` — the copy-cycle state protection this case exercises is the same no-rewrite guarantee the survivor pins on the ledger, and the halt-before-mutation ordering is pinned by `F7 nested state corruption halts with discard recovery before using the state`
- `criterion 3: a finding that routes to no affected page is invalid without the judge disposition and completes with it` — redundant with surviving case `criterion 2: a new finding naming only unchanged pages is invalid` — same routing-validity rule family, empty-route input variant
- `B F1: a residual after an accepted finding keeps its verdict index and cannot accept the affected finding` — redundant with surviving case `F8 an accepted snapshot position cannot accept a later unrelated finding` — same verdict-index acceptance guard, differing only in which index is stale
- `a verdict mixing a routed finding and a disposed residual routes and consumes in one run` — redundant with surviving case `criterion 5: repair again routes the sent-back residual once; a second attempt is refused` — same mixed route/consume pass over the verdict table, combination input variant
- `A F1: a bound decision reusing a judge reference emits only the operator disposition` — redundant with surviving case `criterion 5: an exactly repeated decision is a no-op; a different reason for a consumed ref halts` — same disposition dedupe mechanism, reference-reuse input variant
- `criterion 4: a floor finding on an accepted page still routes` — redundant with surviving case `criterion 4: an accept decision for a bound finding emits dispositions and empty repairs` — same accept/routing interaction, floor-severity input variant
- `criterion 5: an un-disposed residual gives no reference to repair again` — redundant with surviving case `criterion 5: a decision naming a reference outside the awaiting set halts` — same reference-issuance guard; the un-disposed arm is one input state of the same check
- `replay: verbatim verdict replay after COPY_BOUND repair_again routes the finding once` — redundant with surviving case `replay: verbatim verdict replay after COPY_BOUND accepts the residual` — same replay mechanism, routing leg versus the surviving acceptance leg
- `replay: mixed kept and new residuals consume their dispositions while floor items still route` — redundant with surviving case `replay: a residual verdict disposition consumes the judgment; un-disposed stays invalid` — same replay consumption mechanism, mixed-input variant
- `replay: a changed peer residual recheck rebinds the judge acceptance` — redundant with surviving case `replay: a changed verdict is judged by the current rules, not replayed` — same change-detection rebinding mechanism, peer-input variant
- `criterion 3: a heading repair clears through the normal verdict-refresh protocol` — redundant with surviving case `F2 a judged pass advances the changed-page baseline` — same refresh protocol applied to a different finding kind; the protocol is kind-agnostic
- `criterion 2: an affected carrier whose body file is missing gets page_unreadable, which emit reports unmappable` — redundant with surviving case `criterion 2: a peer with missing content halts INPUT_FAILURE and receives no repair` — same missing-content handling family; the emit-reporting side is pinned by `a page_unreadable item still emits verbatim with no mapped kind and no envelope`
- `chrome gate: a nav_routes omission the home body does not link is not refused` — redundant with surviving case `chrome gate: missing chrome.json halts with VERIFY_CHROME_MISSING naming the file` — the nav-omission acceptance is the negative leg of the nav contract whose refusing legs survive in chrome-gate.test.ts `an expected site whose chrome.json selects a route outside its sitemap fails naming site, file and field`
- `copy verdict direction: routed items carry the page direction verbatim beside the passage detail` — redundant with surviving case `copy verdict direction: a routed page without a non-empty direction is invalid naming the page` — same direction-carry mechanism; the kept case pins the enforcement, making the verbatim-carry observable through the refusal
- `a sourced valid sidecar emits no display finding and writes only it under 04-content` — redundant with surviving case `a malformed sidecar emits home_display_invalid` — positive leg of the same sidecar scan whose refusal leg survives
- `a site with no sidecar verifies exactly as before and ignores other JSON under 04-content` — redundant with surviving case `a malformed sidecar emits home_display_invalid` — degenerate input (absent sidecar) of the same scan
- `display check and repair brief share the page readers' new allowlist inputs` — redundant with surviving case `page-noun-builder: a repair brief rewrites the stale allowlist with dilutor and region names` — same allowlist construction pinned end to end; input-sharing between two consumers is one wiring line exercised whenever both consume
- `the same page naming an unsourced two-word name maps to unknown_proper_noun` — redundant with surviving case `D6b a foreign name absent from the page allowlist still fails` — same proper-noun refusal mechanism, page-scope input variant
- `criterion 6: an over-cap URL on deployed sites only passes and still logs the dilutor_overlap line` — redundant with surviving case `criterion 6: a clean run halts VERIFY_DILUTOR_SITE_OVERLAP for affected and peer never-deployed non-keepers, naming carriers and the remedy` — positive leg of the same overlap rule whose halt leg survives
- `criterion 6: findings run first, so an over-cap network with a page finding emits repairs and never halts` — redundant with surviving case `criterion 6: pending repair ideas let the run reach the existing update findings instead of the halt` — same ordering guarantee, input variant
- `criterion 2: an emitted actionable dilutor_choice_stale or dilutor_swap_pending covers the page and no withdrawal halt fires` — redundant with surviving case `criterion 4: a null choice rejects only its group while a sibling group swap lands` — same coverage accounting, actionable-item input variant
- `excluding-window planned pages verify clean or repair on link placement; an in-list client repairs` — redundant with surviving case `a pre-change network is checked against the network-wide assignment and its repair briefs carry windows` — same window verification mechanism exercised end to end in the survivor
- `ranked verification keeps the planned non-homepage target in covering and excluding windows` — redundant with surviving case `a windowed brief whose body prints a different run repairs with expected start and length` — same window target-tracking mechanism
- `a dotted-credential provider name is one data row` — redundant with surviving case `the recorded total-only excerpt verifies clean, the provider-owned 15 flags` — same dossier row-extraction mechanism, punctuation input variant pinned by the recorded-data survivor
- `a page with no findable ranked list and a site with no geography behave as today` — no keep reason — degenerate-input acceptance; no refusal or byte contract attaches, and the missing-list behavior is pinned by the failing legs in assemble-page `a body with no provider list fails ranked_list_section_missing`
- `a verdict bound before the change accepts the same run without rebinding` — redundant with surviving case `copy verdict gate: missing or stale verdict refuses acceptance; a bound pass verdict accepts` — same verdict-binding acceptance mechanism, timing input variant
- `a topn repair keeps the saved brief ranked window over the run assignment` — redundant with surviving case `a windowed brief whose body prints a different run repairs with expected start and length` — same saved-window precedence mechanism, differing only in which value differs
- `a copied page brief carries remedies covering its item codes in order, and validates` — redundant with surviving case `a topn repair brief projects the plan client link and the emitted spec assembles, for copied and synthesized bases` — same repair-brief projection mechanism, ordering detail pinned by the end-to-end projection survivor
- `a synthesized page brief carries remedies for the emitted codes` — redundant with surviving case `a topn repair brief projects the plan client link and the emitted spec assembles, for copied and synthesized bases` — same mechanism, synthesized-base input variant explicitly covered by the survivor's second arm
- `a chrome repair brief carries the chrome_copy_invalid remedy; a display brief carries its code` — redundant with surviving case `repair briefs carry current record values for every page kind, saved brief or not` — remedy-code projection of the same repair-brief mechanism; the code table itself is locked compile-time by finding-records.test.ts `the record map covers every repairable emitted code once`
- `a dilutor-choice repair brief carries the dilutor_choice_stale remedy and validates` — redundant with surviving case `a dilutor-choice repair brief validates against the page brief schema` — same brief validation plus remedy projection, one remedy-kind input variant
- `an evidence file without generation lands a generation_missing remedy on the repair brief` — redundant with surviving case `a stale non-array claim_bindings is schema-invalid evidence and lands an evidence_missing remedy` — same evidence-remedy mapping mechanism, generation-field input variant
- `criterion 7: a display value repeated in a second rendered place is one entry and one finding` — redundant with surviving case `criterion 2: inline code, raw HTML and table cells join; meta needs four words; list items have no minimum` — same text-inventory dedupe/scan mechanism, repetition input variant
- `early inventory output identifies a compared source file and the build closing pass` — no keep reason — output wording pin on a human-facing report line; no contract consumer parses it and no deliverable depends on it
- `criterion 9: the run reports compared sources and never claims the network clean` — redundant with surviving case `criterion 1: slim ten-site run flags shared sentence, heading and chrome on every writable carrier` — the reporting is the printed projection of the same comparison the slim-run survivor pins by outcome

### `.claude/skills/write-satellite-content/test/writer-contract-context.test.ts` — kept-trimmed (15 -> 8 titles)

- `a topic hub unit does not carry the citation rule` — redundant with surviving case `a batch of page units carries the citation rule once` — negative leg of the kind-scoped injection whose positive leg survives; the injection decision is one kind lookup
- `a display repair batch does not carry the citation rule` — redundant with surviving case `a batch of page units carries the citation rule once` — same negative leg, display-kind input variant
- `a batch of prose repairs carries the citation rule once` — redundant with surviving case `a batch of page units carries the citation rule once` — same injection, prose-batch input variant
- `a repair context carries the copy rule once` — redundant with surviving case `a create context carries the copy rule once` — same copy-rule injection, repair-context input variant; the verify-route leg also survives in `the verify route carries the copy rule once`
- `an empty batch receives no section` — redundant with surviving case `a batch of page units carries the citation rule once` — degenerate input (empty batch) of the same injection mechanism
- `a different page batch worker receives no section` — redundant with surviving case `a review-only page receives the section` — negative leg of the same section scoping whose positive leg survives
- `the non-batch content route does not receive the section` — redundant with surviving case `a review-only page receives the section` — same scoping decision, route input variant

### `.claude/skills/write-satellite-publish-cadence/test/proposal-boundary.test.ts` — kept-trimmed (27 -> 22 titles)

- `appended fit counts respect the network minimum and maximum` — redundant with surviving case `CAP_OVERFLOW leaves both files unchanged` — count enforcement at the same boundary; the minimum side can only wrong-accept a too-small fit, which the schema validation `PROPOSAL_INVALID (parse and schema) leaves both files unchanged` pins
- `a dry run and a non-apply run never advance recency` — covered by plant record P2 — defect: the dry-run path wrongly stamps handed-off drip_history; named catchers red under the plant: `valid recorded proposal validates, commits cycle and stamps handed-off drip_history` and `handed-off-only apply records recency without opening a cycle`, exit 1, evidence check-plant-p2-dryrun-recency-raw-1796528348471-1135130.log
- `audit entry carries provenance, citation sources and no curation dates` — redundant with surviving case `valid recorded proposal validates, commits cycle and stamps handed-off drip_history` — the audit entry shape is part of the committed artifacts the survivor asserts
- `criterion 2: a dilutor_refresh candidate that would be a fourth site's admission is refused` — redundant with surviving case `criterion 1: a fourth site` — same fourth-site admission refusal, candidate-kind input variant
- `criterion 2: with one admission slot left, the site later in run order is refused` — redundant with surviving case `criterion 1: a fourth site` — same admission-cap refusal, ordering input variant

## Fixture and runner sweep

- `.claude/skills/write-satellite-content/test/fixtures/id-bearing-manifests/` (4 files) deleted — orphaned by the two content-batch-schemas fixture cases removed in this leaf; verified no surviving test references the directory.
- All other fixtures verified referenced by surviving cases or consumed wholesale by copied fixture trees (content-run-baseline, drip-cadence-fixture, readable-outbound-links, category-total-credit, bodies).
- Package script lines (`test:satellite-content`, `test:drip-cadence`) glob whole directories; no per-file entries needed updating. No runner lists individual test files of this area.

## Helper cleanup

Dead helpers/constants left by deleted cases were removed with the same structural scan: `validateBrief` (assemble-page), `baselineFromEvidence` (verify-network), `dossierWithGbp` (content-weaver-contract), `BANNED_TOKENS`/`sha256hex` (content-batch-negative), `FIXTURE_SITES`/`VALID_BRIEF_WITH_UPDATE`/`checkIdBearing`/`loadIdBearingManifests`/`ID_BEARING_FIXTURES` (content-batch-schemas), `chromeBatchHandoff` (chrome-label-context), `PARAGRAPHS_REPAIR_HANDOFF`/`PREP_HANDOFF`/`PROCEDURE_FILE` (display-copy-rule-context), `GBP_SAGUARO`/`OBS`/`expectAssemblyPass` (readable-outbound-links-e2e), `hubBatchHandoff` (writer-contract-context), `CONTROL_KEYS` (proposal-boundary), `CARRIER_ENTRY_2`/`NEW_T`/`U_PEND` (rebalance-dilutors).

## Verification

- `check-r-group-lane-1796525923713-348423.log`: full `test:satellite-content` lane green after the first batch (707 pass / 0 fail).
- `check-lane-batch23-1796526258915-434900.log`: both lanes green after the second batch (630 + 23 pass).
- `check-full-lane-final-1796526396129-465227.log`: both lanes green after the fixture sweep.
- `check-lane-rebalance-fix-1796527251127-976802.log`: full satellite lane green after the rebalance correction.
- `check-lane-final2-1796527404849-1033147.log`: pre-restoration lane — `test:satellite-content` 621 pass / 0 fail across 38 files, `test:drip-cadence` 23 pass / 0 fail across 2 files.
- `check-lane-checkfix2-1796531707064-2250504.log`: check.fix final lane — `test:satellite-content` 646 pass / 0 fail across 38 files, `test:drip-cadence` 23 pass / 0 fail; movement 867 -> 646 satellite runner cases and 28 -> 23 cadence, 226 cases removed matching the AST count exactly.

Net lane movement at equal base after restorations: satellite-content 867 -> 626 runner-visible cases, cadence 28 -> 23. (Runner counts include table-driven expansions; static test-block counts are in the per-file headers above.)

## Plant records (criterion 2)

Deleted cases touching login/access, money/spend, data loss or an outside service contract were enumerated from the deletion list. Three distinct defect clusters survive as deletions; each has its plant record. The other risk-adjacent rows (the `isValidChoiceFile` negative cases in update-units, the two attest ledger-validation cases in predeploy-dilutor-swap) are no longer deletions — they were restored as keep-rule schema/data-loss cases before the plants were written, because their defect would have had no surviving catcher.

| Plant | Defect planted | Where | Named catcher(s) red under the plant | Run evidence |
|---|---|---|---|---|
| P1 withdrawal drain | `drainPendingIdeaUrls` never drains withdrawn URLs from pending ideas (mutation in `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` of a scratch checkout) | scratch checkout `$TMPDIR/plants/p1` | `live pendings follow the withdrawal: drain, re-share, fixed lists and reservations`; `a cadence pending on a live site drained to empty is reported in unreplanned and the run exits 0`; `a live pending group drained to empty with no eligible replacement persists its drain before halting`; `a fixed live pending drained to empty is the post-write halt with the drain persisted` — all four red, exit 1 | `check-plant-p1-withdrawal-drain-1796528379110-1138588.log` |
| P2 dry-run recency | the `--dry-run` path wrongly stamps the handed-off `drip_history` (mutation in `.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts` of a scratch checkout) | scratch checkout `$TMPDIR/plants/p1` | `valid recorded proposal validates, commits cycle and stamps handed-off drip_history`; `handed-off-only apply records recency without opening a cycle` — both red, exit 1 | `check-plant-p2-dryrun-recency-raw-1796528348471-1135130.log` (raw exit-1 run; `check-plant-p2-dryrun-recency-1796528333439-1132498.log` holds the grep-tail summary) |
| P3 pending candidate rewrite | setIdeaCandidates returns the ledger unchanged instead of its final updateIdea call, preventing a re-selected pending list from being persisted | fresh TMPDIR scratch copy of head 59c5a7692d, deleted case replayed from base b295fd21; scratch removed after the run | `a second same-site withdrawal moves the pending idea to its remaining candidate` — red with stale NEW_A retained; the original deleted stale-eligibility case is also red with NEW_A retained instead of [] | `check-repair-b-p3-pending-rewrite-1796532263525-2381958.log`: control 2 pass / 0 fail, plant 0 pass / 2 fail (runner exit 1), restored product 2 pass / 0 fail; recording command exit 0 |

Cases covered per D6:
- P1 covers the five deleted drain-variant cases in `predeploy-dilutor-swap` (`a cadence idea drained to empty preserves a new repair group on the same live site`; `a mutable live group drained to empty re-enters the selector and takes the refreshed fit`; `a swap-made grouped live pending drained by a later swap keeps its empty list and exits 0`; `an already-withdrawn URL that is no longer bound still reaches pending reconciliation`; `an exhausted live group drains beside a healthy pending and is byte-quiet on retry`).
- P2 covers the deleted `a dry run and a non-apply run never advance recency` in `proposal-boundary`.
- P3 covers only the deleted `a stale pending idea whose sources no longer fit rewrites to the empty list on rerun` in predeploy-dilutor-swap. Both this case and the named surviving catcher depend on setIdeaCandidates persisting the recomputed candidate list. This replaces the rejected P1 attribution, which did not affect this case.

Under check.fix the risk classification was redone and the verdicts split two ways (details in the check.fix continuation section): cases whose assertions protect artifact bytes across failure paths were restored as keep-rule item-3 cases, and the remaining risk-area deletions are covered by the three plant records above. No remaining deleted case touches a risk area without plant coverage: the copy/wording cases guard text quality (a subjective verdict an agent judges), the batching cases guard internal plumbing whose wrong result surfaces in kept integration lanes, and the refusal variants duplicate schema validations kept per keep-rule item 1.

## Sweep evidence (criteria 1, 4, 5)

- C1 row sweep: `check-c1-report-row-sweep-1796528451350-1141771.log` — exactly one row per enumerated file, 38/38, final-head states corrected by repair-b-f4-before: 28 kept-trimmed, 9 kept, 1 deleted, 0 gone. The original sweep checked heading presence only.
- C4 protected cases: `check-c4-protected-cases-1796528465657-1142316.log` — both flag-C files green (38 runner cases, 573 expects); `git diff origin/main HEAD` over both files is empty (unchanged). Unmatched verify-runs titles: none — no surviving failing log under `issues/verify-runs.jsonl` names a satellite-content case, recorded under "Applied keep rule" above.
- C5 area sweep:
  - Size sweep `check-c5-size-sweep-1796528471079-1142646.log`: no tracked test-data file over 512 KB in the area (largest 101 KB, `fixtures/readable-outbound-links/pool-observations.json`); nothing to report to `verify-collapse`.
  - Test-data folders verdict: `fixtures/bodies` — kept, read by surviving assemble-page/content-weaver-contract cases (canonical body set, keep: schema/contract validation); `fixtures/category-total-credit` — kept, consumed by kept category-total-credit cases (data-driven whole); `fixtures/content-run-baseline` — kept, consumed by the kept byte-baseline and forecast cases; `fixtures/page-brief-baseline` — kept, consumed by the byte baseline; `fixtures/page-kind-anatomies.example.json` and `fixtures/providers.json` — kept, read by kept contract cases; `fixtures/readable-outbound-links` — kept, read by the two surviving e2e cases; `fixtures/writer-handoff-no-layout-key` — kept, read by batch-admission/chrome-gate/expected-work survivors; `write-satellite-publish-cadence/test/fixtures/satellite-network` — kept, consumed wholesale by the cadence chain replay; `id-bearing-manifests` — DELETED, orphaned by the two deleted fixture cases (evidence: `check-lane-final2` green after deletion).
  - Custom runners verdict: `run-in-process.ts` — kept, a test helper imported by surviving tests and by hooks-area tests (outside the test-file list but in-area test tooling; keep: it is how kept tests execute, not a test itself); `write-satellite-publish-cadence/test/run-fixture.ts` and `run-real-inputs.ts` — kept, they are the `test:drip-cadence` lane's fixture builders consumed by surviving cases. Neither is a `run-*-proof.ts` runner.
  - Script lines: `test:satellite-content` and `test:drip-cadence` — kept; both enumerate directories, no per-file entries, no line references a deleted file. Grep of `docs/`, `.claude/guides/` and the two skills' own markdown found no reference to `phase-close` or `id-bearing` (design Docs section confirmed at implement).
  - Deletion evidence runs: the two lane-green checks after deletions (`check-r-group-lane`, `check-lane-batch23`, `check-lane-final2`) cover every surviving tracked reader of the deleted fixture folder — the aggregate lane is this area's full reader set.
- Shared fixture note (D4): `client-voice-spine` recordings under `.claude/hooks/tests/fixtures/` are read by several leaves' tests and are assigned to no leaf here; left untrimmed and named for `verify-collapse`.

## Counts (criterion 7)

- Files: 38 enumerated; deleted 1 (`phase-close`), kept untrimmed 10, kept-trimmed 27, gone 0.
- Cases: 226 net deleted literal `test()` calls (AST diff of base against final head after all restorations, including the 4 `phase-close` cases deleted with their file). Per-file net deletions: 39 verify-network, 39 assemble-page, 30 content-weaver-contract, 28 prepare-briefs, 11 predeploy-dilutor-swap, 11 chrome-gate, 10 content-batch-schemas, 7 writer-contract-context, 6 rebalance-dilutors, 6 home-display, 5 proposal-boundary, 4 finalize-network, 4 phase-close, 3 direction-gate, 3 ranking-label-contract, 3 readable-outbound-links-e2e, 3 finding-records, 2 chrome-label-context, 2 display-copy-rule-context, 2 dilutor-opener-select, and 1 each in batch-admission, category-total-credit, contact-no-reply, content-batch-negative, expected-work, prepare-briefs-live-plan, recorded-fit-pages, review-page-contracts.
- Restorations during implement and check.fix (20 cases, not counted as deletions): 3 update-units `isValidChoiceFile` cases and 2 predeploy attest ledger cases (implement, keep-rule schema/data-loss items 1/3); 7 dedupe-chrome cases, 6 verify-network repeat/copy cases, the rebalance `F1: deployed-only over-cap carriers remain in not_covered` and content-weaver `numberless fact bindings resolve` regression probes, 4 data-preservation cases (predeploy read-only-before-write and pending-choice bytes, finalize AC6.4, prepare-briefs F1/F3), and the direction-gate legacy-identical-intents allowing case (check.fix F1/F2/F3 corrections).
- Fixtures: 4 files deleted (`id-bearing-manifests`); every other fixture kept with its verdict above.
- Script lines: 0 deleted, 2 kept.
- Runner-visible lane movement: recompute on final head below (Verification section).

## Commits (criterion 6)

One commit per coherent group in the design's order: R files first (`phase-close` deletion + `chrome-gate` trim), then the large often-touched files (`verify-network`, `prepare-briefs`, `assemble-page`, `content-weaver-contract`), then the remaining files in one grouped commit, then the fixture sweep, then the rebalance correction and dead-constant cleanup, then the risk-area restorations, then the trailer citation commit. `git log` on the branch shows each commit touching only finished files.

## Test-Change generation (D5)

The 33 `Test-Change` trailer lines were generated mechanically by a throwaway python script at `$TMPDIR/trim-area/gen-trailers.py` (scratch, never committed) from `git diff --name-status` plus the deletion lists, and carried on the empty trailer commit `183d192ea6`.

## check.fix continuation (2026-12-06, second pass)

B's review verdict fix handed A four items. Disposition:

- F1 repeat protections: dedupe-chrome restored whole (all seven cases are refusing/allowing cases of the P11/named-checks-3a chrome-repeat protection); verify-network regained the three cross-site/non-About repeat cases, the chrome-gate repeat-pair case, and the two copy-review allowing cases; direction-gate regained the legacy identical-intents allowing case. The rest of the deletion list was swept against the 3a protection list (client name/domain, generator metadata, EXIF, shared photo hash, shared favicon, design-system slug, chrome labels, four-word authored strings, homepage direction/intent sequences); no other deleted case exercises those classes — the remaining `repeat`/`copy` rows are verdict-process plumbing (copy-cycle routing, disposition consumption) or within-one-site dedupe, which the protection does not cover.
- F2 regression catchers: rebalance `F1: deployed-only over-cap carriers remain in not_covered` and content-weaver `numberless fact bindings resolve and cover no sentence numbers (F1)` restored unchanged (inserted at their original nesting). The full deletion list was swept verbatim against every markdown record in `issues/closed` (13,624 files): titles appearing there are overwhelmingly test-inventory listings of old design leaves, not defect/probe pairings; the two restored cases are the only defect-paired reproductions among the deletions. The withdrawn-dilutor-drop titles in the drain cluster originate from a feature leaf whose brief added them as coverage of new drain behavior, not as red-first defect reproductions; they remain covered by plant P1.
- F3 risk classification: the four data-preservation cases B named were restored rather than planted — each asserts artifact bytes preserved across a failure path, which is exactly keep-rule item 3 (data loss) at first inspection, so the correct verdict was keep, not delete-with-plant. The remaining deletions carrying byte assertions: `F1.2 rerun` in prepare-briefs is byte-identity on rerun, a duplicate assertion shape of the surviving `AC4.3 rerun adds no duplicate units and rewrites byte-identical assignments` (same artifact, same mechanism, same input family); the drain-cluster cases stay deleted under plant P1, which demonstrably fails their mechanism's surviving catchers.
- F4 report repair: every deletion row rewritten with its verdict; redundant rows name the surviving case verbatim (validated programmatically against the final test files — zero dangling references); the eleven chrome-gate rows added; counts recomputed from the AST diff rather than edited prose; dedupe-chrome and update-units rows corrected to `kept`.

## Implement-end state

- Base: `b295fd21d1944cce2eeb8497f4a7904c4e890a52`.
- Head after check.fix: `59c5a7692d` (trailer citation commit; content tree identical to `df122d4209`). Lane greens and verification receipts recorded per pass in the Verification and Final verification sections.

## Final verification

First pass (superseded by check.fix):
- `check-lane-post-restore-1796528641833-1149251.log`: both lanes green on the first-pass head — satellite-content 626 pass / 0 fail, drip-cadence 23 pass / 0 fail.
- `akrogon verify` on head `183d192ea65a261911dd384ac45eb11229b2a6bc`: green — receipt `verify leaf 183d192ea65a261911dd384ac45eb11229b2a6bc: green`.

check.fix pass (current):
- `check-lane-checkfix2-1796531707064-2250504.log`: both lanes green on the current content tree — satellite-content 646 pass / 0 fail across 38 files, drip-cadence 23 pass / 0 fail.
- `akrogon verify` on head `59c5a7692dab6f36db7f900133a0310fea30bc61` (base `b295fd21d1944cce2eeb8497f4a7904c4e890a52`): green — `check-cheap-1796531817635-2285310.log`, receipt `verify leaf 59c5a7692dab6f36db7f900133a0310fea30bc61: green`.

## Limitations and unverified items

- Static case counts are AST-extracted `test()` titles; runner counts differ where files use table-driven loops.
- `verify-network.test.ts` remains large (7.7k lines) but is test source, outside the size rule per the leaf-review correction.

## Notes for check

- Runner counts differ slightly from static title counts because some test files define cases in table-driven loops; the per-file case counts in this report use the AST-extracted static titles, and deletions were applied by exact static title.
- During the trim, one batch application missed `rebalance-dilutors` because the trim driver aborts when any listed title is missing and two listed titles belonged to `predeploy-dilutor-swap`; this was caught by comparing line counts against origin/main and corrected in a follow-up commit before the final green lane.

## check.repair F3 plant evidence (2026-12-06)

P3 supplies the previously missing distinct pending-list rewrite proof for criterion 2. It changes no keep/delete decision, branch file, test input or fixture. Counts remain 226 deleted cases, 27 trimmed files, 10 unchanged files and 1 deleted file. The old P1 assignment is removed from the disposition row. The existing final lane proof remains current because product and test inputs are unchanged.

Final check.repair verification: `akrogon verify` exited 0 and reused exact-tree leaf receipt ee4f2e2f-1247-4cc3-accb-8ba3ff5bbbbb for unchanged head 59c5a7692dab6f36db7f900133a0310fea30bc61. F3 is closed by P3; all review findings are resolved. No fresh suite or merge run is claimed.
