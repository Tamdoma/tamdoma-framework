# Map D: render-coverage-truth

Slot D, 2026-11-20. Independent view. Every claim below was read on framework main or run in a scratch copy. No file outside this map was edited.

## Method

- Read on main: `render-paragraph-coverage/scripts/lib/{data-extractor,coverage-core,route-pairing,paragraph-splitter,types}.ts`, `INDEX.md`, `scripts/verify-fixtures.ts`, `mockup-paragraph-coverage/scripts/lib/{matcher,normalizer,mockup-extractor}.ts`, `_shared/schemas/section-shape-contract.ts`, the two hook tests, `dev-build-astro` page-assembly, finalize and `generate-status-pages.mjs`, `design-create-compositions` `candidate-binding.js`, `action-check.js`, `kit/contracts.md`.
- Diffed main against the Buffalo copy file by file.
- Built "main plus lock hunks" in the session scratchpad (main's `_shared`, `shared`, `dev-build-astro/{kit,scripts}`, with Buffalo's three changed source files and three new fixtures laid over). Ran `verify-fixtures.ts`, the two lock hook tests, and 20 probes shaped like the Korvat seed text (P1 to P10 below). Probe source: `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/1ea88333-95fb-4daa-8d8e-a95f0dad51f2/scratchpad/probes.ts` (session temp, not in the repo).
- Korvat has no local clone (N8). Every Korvat statement is the seed text plus a probe of that shape, never the real site.

Evidence tiers used: operator (locks), practitioner (file read or probe run by D on 2026-11-20), inference (stated as such).

## F1. Locks #770, #771, #774 are fully settled. Main lacks all of them.

Pick: port the locks as written. Cost: 6 files copied, 3 fixture folders added.

The Buffalo copy equals main plus exactly the lock hunks. Practitioner, `diff -rq` and `diff -u`, 2026-11-20:

- Changed: `scripts/lib/coverage-core.ts`, `scripts/lib/data-extractor.ts`, `scripts/lib/route-pairing.ts`, `INDEX.md`, `.claude/hooks/tests/page-map-data-pairing.test.ts`, `.claude/hooks/tests/approved-render-coverage.test.ts`. Every hunk is a lock hunk. Main has no newer hunk in these files that the copy would lose.
- Added: fixtures `pass-render-shape-normalization`, `pass-word-stream-match`, `fail-word-stream-drop`.
- Identical: every other file in `render-paragraph-coverage` (16 fixtures, `verify-fixtures.ts`, `handoff.ts`, `html-files.ts`, `paragraph-splitter.ts`, `types.ts`), plus `matcher.ts`, `normalizer.ts`, `mockup-extractor.ts`, `section-shape-contract.ts`, `nonindexable-archetypes.json`.
- Do not copy `mockup-paragraph-coverage` from Buffalo. Its copy is an older install (line endings, `types.ts` field placement). No lock touches it.

What main lacks per lock item:

| Lock | Main today | Function |
|---|---|---|
| #774 D1 | `APPROVED_SEGMENT`, `resolveClaimPath`, `hasApprovedSegment` still present | `route-pairing.ts` `resolveDataFileClaims` |
| #774 D2 | `SECONDARY_PROSE_KEYS` has no `home` | `data-extractor.ts` line 50 |
| #774 D3 | 3 rewrite cases in `page-map-data-pairing.test.ts`, 1 in `approved-render-coverage.test.ts`, INDEX step 3 | tests, `INDEX.md` |
| #770 D1 | no root `content` rule | `classifyLeaf` |
| #771 D1 | no `LINK_VALUE_PATTERN` | `classifyLeaf` |
| #771 D2 | `SECTION_IMAGE_KEYS` lacks `width`, `height`. No `candidates[].` rule | `classifyLeaf` |
| #771 D3 | no `matchParagraph`, no `wordStream` | `coverage-core.ts` `runCoverage` |
| #771 D4 | no `TABLE_HEADER_PATH` | `classifyLeaf` |

Two details the lock text hides:

- #771 D3 says the ordered-list marker strip and the `Label: body` pair "stay". On main the strip does not exist (`toTypedParagraph` strips only `#` markers) and the pair exists only for typed values. The Buffalo diff adds the strip and adds `withLabelBodyPair` for prose paragraphs in `buildParagraphs`. Both must be ported.
- The Buffalo `INDEX.md` still lists the archetype prose keys as `eyebrow`, `title`, `lead`, `heading`, `body`. `home` (#774 D2) is missing from that sentence. The leaf adds it.

The producer side of #774 is already on main: `generate-status-pages.mjs` writes `src/data/pages/<name>.json` with a `home` key, and `page-assembly-finalize.md` Step 11 records that path as `data_file`. So main halts today on any site with a mirror plus a status page.

Proof run by D on main plus lock hunks (scratch): `verify-fixtures.ts` 19 of 19 pass. The two lock hook tests: 8 pass, 0 fail. Main's current versions of those tests run against the lock source: 4 fail, exactly the 4 cases D3 replaces or deletes.

## F2. No lock is wrong. Three residues come from shapes Buffalo did not have.

Buffalo has no breadcrumb strings in page data, every `action` value there is a URL, and no typed value there is drawn in two places (practitioner, grep of `website/src/data` and compositions). So its proof did not exercise the Korvat shapes. Probe results on main plus lock hunks:

| Probe | Shape | Result |
|---|---|---|
| P1 | `Početna / Trgovina / [Noževi](/trgovina/nozevi/) / Bunka nož 25,5 cm – XinZuo X03` against `<ol><li><a>` with aria-hidden `/` spans | pass |
| P2 | `Početna > Trgovina > Oštrenje > Brusni kamenovi`, same markup | pass |
| P2b | P2 with one crumb removed from the page | fail, correct |
| P5 | SECONDARY `{content, meta, pageType, route, slug}` with heading, numbered list, table, quote, bold lead, `\(\*\)` | pass, 0 unclassified |
| P7 | project `/404` claiming `src/data/pages/404.json` beside an `_approved` mirror, no forms | pairs, archetype keys and `home` classified |
| P4 | `action: shopify-cart-add`, `reviewCtaAction: judgeme-write-review`, each as a data leaf and a shown literal | 4 false misses per page |
| P6 | typed `filterIntro` with two blank-line paragraphs drawn in two places | 1 false miss |
| P3 | two-crumb trails under 12 letters: `Početna / Blog`, `Home / About`, `Home / Contact` | false miss |
| P8 | bound copy values `/month`, `#1`, `#noževi` removed from the page | pass (not checked) |

Per lock:

- #770: no break. P5 covers the list, table, quote and escape shapes the seed left uninspected.
- #774: no break. Verbatim resolution also matches how the rest of the framework reads claims. The rewrite never covered offer roots (`src/offers/<slug>/data/...`), and the emdash readers take the claim as written (`build-seed.ts` family lookup, `route-families.ts` storefront check). Main fixture `pass-approved-mirror-boundary` claims `/` at `src/data/pages/home.json` beside a mirror. After the lock it reads the working copy, which is byte-identical, so it still passes. No fixture edit is needed.
- #771 D1: P8 is the cost of the value rule, not a mistake. A copy value that is one token starting with `/` or `#` is no longer checked. The vocabulary lookup runs first, so a field the vocabulary names as copy is still checked. I would not change the rule: telling `/month` from `/kontakt` needs the page's href list, which adds a second corpus and breaks on trailing-slash and base-path rewrites.
- #771 D3: P3 is the cost of the 12-character floor. See F4.
- #771 D5: P6 breaks on the origin site. See F5.

Project 404 note: stem `404` is an archetype, so only `eyebrow`, `title`, `lead`, `heading`, `body`, `home` classify. Any other key a project writes there is unclassified (P7 with an extra `shopLabel`). Seed #770 lists five unclassified SECONDARY pages and `/404` is not among them, so nothing shows Korvat has such a key. No action.

## F3. #766: the false copy comes from the checker. The composition is correct.

Where it comes from (practitioner, P4):

1. `classifyLeaf` ends with `if (entry !== null && entry.bound) return 'copy'`. The data leaf `action: "shopify-cart-add"` falls through to it.
2. `literalValues` plus `appendLiteralValues` send every shown literal through the same walk. That is the second miss per id. It explains 600 on 150 pages: 2 ids, each counted twice. The seed did not confirm `reviewCtaAction` is a shown literal. The count says it is (inference).
3. The composition is not at fault. `kit/contracts.md` says a form CTA needs a submit label and an action, and `action-check.js` reports `action-missing` when a cta section has no action prop in `shown`. `shown` means "the design uses this prop", not "this prop is visible text".
4. The vocabulary cannot take the role cheaply. `section-field-roles.test.ts` requires `field_roles` keys to equal `fields`, and `fields` drives extraction through `section-contract.js`.

The same miss exists on local-business sites. `candidate-binding.js` allows `formspark` as a non-URL action literal (`PROVIDER_MARKERS`). P9: a shown literal `action: formspark` is a false miss on main plus locks.

Options:

- O1 (pick). In `classifyLeaf`, after the vocabulary lookup and beside the link value rule, a leaf whose field name is `action` or ends in `Action` is `link`. Reason: an action id has no value shape (`formspark`, `shopify-cart-add`), so the lock's value rule cannot reach it, and the composition contract already identifies the form action by prop name (`ACTION_PROP` in `candidate-binding.js`). Cost: one line, one INDEX sentence, one pass and one fail fixture. Run in scratch: P4 and P9 pass, P10 (the label next to the action removed from the page) still fails, 19 of 19 fixtures pass. What it could break later: a visible label named `…Action` (for example `callToAction`) would go unchecked. What limits that: the composition contract names labels with `text`, `label` or `title` suffixes (`LABEL_PROP`), the vocabulary lookup runs first, and the only `…Action` names found are `potentialAction` (schema.org) in framework skills and `formAction` (an endpoint) in Buffalo.
- O2 rejected. Exact name `action` only. It has no collision risk but leaves `reviewCtaAction`, 300 of the 600.
- O3 rejected. Class by value shape (lowercase kebab token). Buffalo data holds `716-800-2847` in four visible fields (`secondaryCtaText`, `value`, `phone`, `rows`), which a kebab rule would stop checking, and `formspark` does not match it.
- O4 rejected. Add a vocabulary role. It changes the extraction contract (point 4).
- O5 rejected. Have the composition drop the action from `shown`. The contract forbids it, and the data leaf would still count once.
- O6 rejected. Widen `ACTION_PROP` in the composition checker. Buffalo's `formAction` would then become a form action there and change that gate's results.
- O7 rejected for now. Match ids against page attribute values. It needs a second corpus, a removed heading could pass through `alt` or `aria-label`, and the attribute that carries `shopify-cart-add` is unknown without the Korvat clone.

## F4. #767: lock D3 covers Korvat's breadcrumbs. Nothing new to build.

Pick: no new mechanism. Add the two seed strings to a pass fixture and one removed crumb to a fail fixture. Cost: fixture lines only.

Evidence: P1, P2, P2b (practitioner). The breadcrumb value sits in `blocks[].content`, so it takes the prose path. `stripInlineMarkdown` removes the link target, and the word stream ignores the separators and the glued inline elements.

What remains: a trail whose letters and digits number under 12 while its text is 12 or more characters. `Početna / Blog`, `Home / About` and `Home / Contact` are false misses (P3). `Home / Services` passes. Korvat's cited trails all start `Početna / Trgovina` (15), so Korvat is covered. The first site with a two-crumb trail to a short page name will fail on it.

Rejected:

- Per-label breadcrumb check (the seed's expected behavior). The checker cannot tell which entry is a breadcrumb. `breadcrumb-trail` is a site consumer id and the vocabulary has no breadcrumb role.
- Lowering the floor. The floor is the lock's guard against short collisions, and a short stream such as `homeabout` also matches the main nav text.

## F5. #771 Korvat-only parts

D5, typed values with blank-line paragraphs: in scope. Pick: adopt fix 3 from the seed patch. In `buildParagraphs`, split each typed value on blank lines and match each part on its own. Cost: 4 lines, INDEX step 5 and Typed Payloads wording, one pass and one fail fixture.

- Reason: the lock says "not needed on this site", which is a scope note about Buffalo. On the origin site it leaves 12 false misses (seed trace, toggled). P6 reproduces the miss. `development-render-verify` closes only on `repairs: []`, so 12 false findings block the plan.
- Run in scratch: with the split P6 passes, P6c (one of the two paragraphs removed) fails, 19 of 19 fixtures pass.
- What it could break: almost nothing. A part of a matching whole also matches, with one exception: a part of one word or under 12 letters whose inner punctuation the page redraws. That part falls back to the exact match and can newly miss. No fixture and no Buffalo value has that shape.
- This goes beyond lock D5. Under signposts 2a it is a found break on a shape the proof did not cover, so A records it as a dated correction.

The 163 product lines left to Shopify: off route, later. The reporter calls them true misses: text in page data that the built page does not show. That is a producer question (extraction writes lines the template leaves to the commerce backend), not a false check. `binding.outside` exists in the composition contract for props a commerce backend fills, and render coverage does not read it. Whether those lines are `outside` props cannot be judged without the Korvat clone (N8). Until then Korvat cannot reach `repairs: []` whatever this chart ships.

The 5 site-only structure markers: site data. Off route.

## F6. Split: one leaf, two ordered units

Pick: one leaf.

- U1: port the locks (F1). Done when the six files match the Buffalo copy except for the `home` word in INDEX, and the three fixtures are present.
- U2: the action name rule (F3 O1), the typed blank-line split (F5), the breadcrumb fixtures (F4), INDEX wording.

Reason: every change lands in three source files, one INDEX and one fixture root. #766 edits the same `classifyLeaf` lines as #771 D1. #767 is proven by #771 D3. #770 D2 is the #771 matcher. Fixture `pass-render-shape-normalization` proves #770 and #771 together. Separate leaves would conflict on the same lines.

Rejected: two leaves (locks first, extras second). It only pays if the F3 pick is contested after handoff, and it costs a second lifecycle run over the same files. Rejected: one leaf per seed.

Proof, no paid or live run:

- `bun run validators:verify-render-coverage-fixtures`. This is not part of `hooks:verify`. It sits in `framework:verify:rest-b` (`package.json`). The leaf must run it by name.
- `bun run hooks:verify` for typecheck and the two hook tests, plus `bun run skills:typecheck`.
- New fixtures, each failing without its rule: action ids pass, label beside an action removed fails, typed two-place value passes, one typed part removed fails, both seed breadcrumbs pass, one crumb removed fails.
- No recording changes. Nothing references `render-paragraph-coverage/INDEX.md` by path, and `test-verify/subroutines/verify/render-coverage.md` only runs the script.

## Pitfalls

- R1. After #774 D1 nothing forces a claim to name the file the page imports. `page-assembly.md` step 7 names `src/data/_approved/pages/[slug].json`, but the collection-entry step says only "the entry's data file", and finalize Step 11 records the route-mirrored working path for a project-authored status page. If a claim names the working copy of a page built from the mirror, the census reads a file the build did not load. It gives a wrong result only when the two copies differ. What removes it: the collection-entry step naming the mirror path, in the chart that owns `page-assembly.md` (assembly-finalize). Do not add a checker guard here.
- R2. `composition-spine.test.ts`, `writer-proof.test.ts` and `client-voice-spine.test.ts` differ between main and Buffalo, so Buffalo's green run does not cover main's versions. Main's versions write `_approved` claims explicitly, so verbatim resolution reads the same files. What removes it: the leaf's own `hooks:verify` run.
- R3. Word-stream matching is position-blind. A breadcrumb can match the main nav when the labels sit in the same order. The exact matcher has the same property. Accepted.
- R4. Link-shaped copy (`/month`, `#1`) is unchecked after #771 D1 (P8). What removes it for a given field: a vocabulary copy role, which runs first.
- R5. Short split values stay false misses (P3, and typed values such as `Kiwi – 3 kom.`). INDEX step 8 already states the floor. What removes it: nothing in this chart.
- R6. Copying Buffalo's whole `_shared/libraries` folder would regress `mockup-paragraph-coverage`. What removes it: U1 names the six files and three folders.

## Questions the chart should ask

- Q1. Does A accept adopting D5 as a dated correction to lock #771 (F5), or keep the lock as written and leave 12 Korvat misses?
- Q2. Does the chart promise "Korvat passes render-verify"? It cannot. The 163 Shopify lines block it. Done criteria should be fixtures only.
- Q3. Should the R1 wording fix be sent to the assembly-finalize chart?
- Q4. Does any other chart in this session touch `data-extractor.ts` or `coverage-core.ts`? If so, this leaf should land first.

## Bottom line

- The three locks are correct and land as a straight copy of six files and three fixtures. Main plus the lock hunks passes 19 of 19 fixtures and the lock tests. I found no mistake in any lock.
- Three gaps remain after the locks: action ids (#766), typed values with blank-line paragraphs (#771 D5), and very short split values. The first two need one small rule each. The third is accepted.
- #767 needs no code, only fixtures.
- One leaf. Fixtures are the done criteria. Korvat itself still cannot pass until the 163 Shopify lines are settled with the clone (N8).
