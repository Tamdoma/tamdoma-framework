# Territory map: ranked-provider-lists, seat B
Read 2026-11-04. Independent map. No other seat's map read.

## Material forks
- D1: How does a frozen custom criterion acquire a readable label?
  O1a (pick): reader normalization derives the identifier before ":" into spaced words, while preserving an explicit label and the two existing Google labels.
  Example: "treatment_menu_breadth: number of 20 fixed ..." becomes "treatment menu breadth"; criterion, evidence, direction and order remain untouched.
  Reason: repairs legacy data without reopening discovery or mutating a frozen dossier. Cost: change both validateDossierRanking and parseRanking, plus focused contract tests.
  R1: mechanical humanization cannot recover omitted units or explain an opaque identifier. Define its supported input meaning before implementation rather than claiming semantic recovery.
  O1b: neutral label such as "documented comparison score". Cheap, but hides the metric and can misdescribe a count or duration.
  O1c: migration/relabel command or new model call. Can supply meaningful labels, but adds an operation, strands unattended rebuilds, and conflicts with 2a/3a.

- D2: Does legacy repair include already-written raw criterion prose?
  O2a (pick): normalize the exact known legacy criterion occurrence in prose when that body is reassembled, before validation and final evidence/body hashes.
  Reason: label derivation alone only unblocks reads; runReviewPageChecks still rejects an old body containing only the raw criterion.
  Cost: a narrowly scoped assembly transform and proof that citations, claim bindings, preserved front matter and paragraph-repair checks still refer to the published body.
  R2: blind global replacement can alter URLs, evidence keys, code, or quoted source facts. Scope the transform to publication prose and leave structured evidence unchanged.
  O2b: derive the label only and let the writer repair prose. Smaller diff, but frozen raw bodies remain until a separate writing pass and rebuild-alone repair is unproven.
  O2c: rewrite every stored body eagerly. Broadens ownership and invalidates frozen hashes beyond the requested page; reject.

- D3: What difference can be truthful when city evidence has the same winners?
  O3a (pick, locked by 3a): preserve earned ranking and remove prescribed presentation formulas at the writer contract. Reader-oriented introductions, headings and blurbs may differ.
  Reason: rankWithOverride filters one evidence set by city provider membership, then sorts deterministically; shared winners naturally retain the same opening.
  Cost: update targeted writer/repair contracts and compatible list discovery together. Same provider order remains permitted.
  R3: this does NOT guarantee #544's literal expectation of different opening provider runs. Record the signpost as an explicit narrowing of that expectation.
  O3b: rotate, omit higher-ranked providers, vary tie breaks, or use arbitrary per-city scoring. Produces visual difference by changing the claimed ranking; reject.
  O3c: gather genuinely city-specific evidence. Can earn different orders, but adds discovery/API work and is outside this presentation fix.

- D4: How is the ranked list found once headings become free?
  O4a (pick): identify the provider list structurally using existing expected provider data, retaining independent earned-order and client-item validation.
  Reason: headings are presentation, while the required providers and planned client URL already identify the relevant content.
  Cost: shared rankedListItems API and its assembly/audit callers must evolve together; test an intro numbered list, multiple lists, linked headings and a client below rank 1.
  R4: selecting the first ordered list alone can accept an intro list or audit the wrong client item. Candidate selection must be unambiguous and still reject malformed/missing provider lists.
  O4b: explicit body marker/schema field. Unambiguous, but creates another producer/renderer contract and compatibility burden.
  O4c: change only heading wording instructions. Current shared parser requires the suffix "ranked list"; this would turn valid new prose into missing-section failures.

## Practitioner questions and pitfalls
- Q1: Which legacy custom criterion forms must normalize beyond the reported "identifier: explanation" and existing identifier-only test? Resolve before promising universal recovery.
- Q2: Is "different openings" satisfied by editorial freedom while identical earned provider runs remain? Signpost 3a says yes operationally, but intake wording says more.
- Q3: Does the actual rebuild lane reassemble existing bodies, or only render stored Markdown? Assembly repair cannot affect a renderer-only rebuild.
- A1: Verify label-less custom dossier load, old provider_context briefs, explicit/Google labels, raw prose reassembly, and unchanged criterion/order/evidence.
- A2: Verify assembly plus rendered audit with a free heading, an unrelated preceding list and a client at rank 3; preserve the planned-page-only client-link rule.
- A3: Keep client .spec files untouched under 5a. Framework tests currently asserting a custom-label refusal or mandatory heading suffix must change.
- External operations: none for O1a/O2a/O3a/O4a. Local parsing, assembly and audit suffice; no API proof call is required. O3c would require a real discovery-provider proof call before handoff.

## Evidence and confidence
- E1 [operator, via intake]: #539/#544 reports and t3k instructions copied into issues/chart/ranked-provider-lists/INTAKE.md; actual consumer dossiers/rendered pages were not independently inspected.
- E2 [operator-session constraint, A-authored picks]: forks/signposts.md, Taken, 2a/3a/5a/6a. These are A's autopilot choices, not verbatim operator decisions.
- E3 [better-than-training, inspected code]: .claude/skills/write-satellite-content/scripts/content-weaver-contract.ts, validateDossierRanking rejects missing custom label before loadProvidersDossier reaches parseRanking; parseRanking separately rejects it.
- E4 [better-than-training, local execution]: bun import of parseRanking with the reported custom-criterion shape emitted PROVIDERS_SCHEMA_INVALID on 2026-11-04. This proves the parser refusal, not a full network rebuild.
- E5 [better-than-training, inspected code]: .claude/skills/arch-discover-providers/schemas/providers.schema.json, $defs.ranking, does not require label; build-providers.ts/buildProviders requires it for new operator_ranking input.
- E6 [better-than-training, inspected code]: build-providers.ts/rankWithOverride filters evidence by provider name, not city-specific value, and compareRanked sorts by value then provider name for custom criteria.
- E7 [better-than-training, inspected code]: .claude/skills/_shared/libraries/ranked-list.ts/rankedListItems requires an h2 suffix, then its first following ol; assemble-page.ts/assemble and test-audit-satellite-network/scripts/link-payload-core.ts share it.
- E8 [better-than-training, inspected code]: content-weaver-contract.ts/runReviewPageChecks/assertMethodologyNote require label in prose; assemble-page.ts/assemble reads sessionBody unchanged before checks. Reader-label repair alone does not rewrite published text.
- E9 [better-than-training, git history]: f3ad7b6d3d (2026-11-03) introduced the custom-label load refusal; 7336bf7dd3, e561b22a24 and 7794d56a03 (2026-11-03) delivered earned-rank producer, audit and writer changes.
- E10 [better-than-training, inspected tests/contracts]: write-satellite-content/test/ranking-label-contract.test.ts asserts legacy custom refusal; targeted/page-kind-topn_list.md and repair-links.md prescribe prefix ordering and heading suffix.
- No external practitioner consultation or model-knowledge claim is used as proof. All evidence above read 2026-11-04.

## Fog
- F1: Actual consumer criterion vocabulary, frozen-dossier digest enforcement and renderer-only rebuild behavior remain uninspected.
- F2: No end-to-end proof yet shows a frozen raw body repaired through the real content-review entry lane without client edits. Make that implementation acceptance evidence.
