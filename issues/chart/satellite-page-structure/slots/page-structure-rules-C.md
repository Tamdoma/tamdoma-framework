# Fork notes: page-structure-rules (slot C)

Blind notes, 2026-10-21. Repo at de47ddc0e (descendant of brief's fe67110ec), `RENDERER_VERSION` 1.9.1.
Evidence tiers: OP = operator (INTAKE, chart locks), PR = practitioner (consumer network reports in INTAKE), BT = better-than-training (code read this session), MK = model-knowledge.

## Q1. One h1 per page: who owns it

### Pick
(a), without (d). The renderer owns the h1 from the planned title, as today. Templates stop asking for an H1. One token-based body-h1 detector is used by `assemble-page.ts` as a repair finding and by `renderPage` as a halt naming the page. Pinned sites stay untouched. An upgraded site with old bodies halts until its bodies are repaired.
Reason: the hero title is already a planned, recorded artifact: sitemap `display_title` -> brief `title` -> frontmatter `title` -> hero h1, `<title>`, og:title, breadcrumbs. A body `# ` is a second, unplanned title channel. Deleting that channel at both gates makes two h1s impossible for new writes and loud for old bodies.
Cost: 5 templates change (article, blog_post, provider_review, service, service_city); one shared detector; renderer version bump and freeze (see X3); recorded writer fixtures that start with `# ` must be fixed (see Pitfalls).

### Rejected
- (b) Body owns it (consumer patch): hero text would come from the writer while `<title>`, og:title, nav labels and breadcrumbs still use the planned title. The page would carry two different titles in different places. It also breaks the page-titles locks: snapshot pages keep their recorded `display_title`, and the home title equals `business_name` with the renderer omitting the suffix on that equality. A writer-invented home headline as h1 breaks both.
- (c) Silent strip or demote: strip shifts `parseBodyBlocks` block indexes, so inline photo targets (`<index>:before|after`) point at the wrong blocks. Demote turns the title into an opening h2 section, changing section ids, cards grouping and photo section targets. Both silently delete a headline when the body h1 text differs from the title (the home-page case in #343).
- (d) h1-count check in the network audit: `audit-core.ts` is imported by `render-sites.ts` from current source. It is not frozen with the renderer. An ungated count would fail every pinned legacy site on its next rebuild, which is the opposite of "pinned sites stay untouched". Gated on the new renderer version it adds nothing, because the renderer halt already guarantees the count.

### Evidence
- BT, `.claude/skills/dev-render-satellite/scripts/render-page.ts` `heroModule`, 2026-10-21: always emits `<h1>` from `source.title` for every hero variant. `createMarkdown` emits a body `# ` as a second h1.
- BT, `.claude/skills/dev-render-satellite/scripts/site-dist.ts` `collectSources`, 2026-10-21: `title: page.fm.title`, `metaDescription: page.fm.meta_description`, `bodyMarkdown: page.body`.
- BT, `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` and `assemble-page.ts`, 2026-10-21: brief `title` is `page.display_title`; assemble writes it to frontmatter. One planned title source already exists end to end.
- BT, `.claude/skills/write-satellite-content/subroutines/targeted/`, 2026-10-21: page-kind-article ("`title`: H1 matching the article topic"), blog_post, provider_review, service, service_city all instruct an H1 as first output item.
- OP, `issues/chart/satellite-page-titles/CHART.md` Forks taken and Off route, 2026-10-21: recorded `display_title` wins on snapshot pages; home `display_title` is the final business name (renderer 1.8.8); repairing deployed networks is off route; "criteria here check hero H1 text, never H1 count".
- PR, INTAKE #343, 2026-10-21: 65 of 85 pages with two h1s on renderer 1.8.6; home hero reads "Home" with the real headline as second h1; local 1.8.7 patch moves the body h1 into the hero "keeps the token count".
- BT, `.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/bodies/`, 2026-10-21: all four recorded writer bodies start with `# `. The habit is baked into the repo's own recordings, not only into template text.

### Pitfalls
- P1 Detector by regex misses setext h1 (`Title` over `===`) and false-fires on `#` inside code fences. Removal: detect markdown-it `heading_open` tokens with tag `h1`. Both skills already parse with markdown-it (`createMarkdown`, `createLinkParser`).
- P2 Detector home: `assemble-page.ts` importing `render-page.ts` pulls renderer context into the content phase; `render-page.ts` importing the content contract pulls it into the frozen bundle. Removal: one small pure module both import, with no file reads at import time so the frozen bundle stays self-contained.
- P3 One halt per page means a legacy upgraded site fails, gets one body fixed, fails again on the next page, dozens of times. Removal: run the detector over all collected sources at render start and halt once listing every offending page.
- P4 Removing a leading `# ` from an old body shifts block indexes and body hashes. Removal: legacy repair must rerun assembly, anchor-judgment hashes and the photo gate, same chain as #348's late fix. New writes are unaffected because assembly runs before photo planning.
- P5 The consumer's local "renderer 1.8.7" patch reuses a version number the framework has since frozen for different code (`renderers/1.8.7/render.js` here still emits h1 from `source.title` only). A site recorded as 1.8.7 in that consumer does not name the same code in this repo. Removal: that consumer must treat its patch as lost on framework update and repair bodies with the upgrade; framework code cannot detect the collision.
- P6 Recorded fixtures break: the content-weaver test "the recorded satellite-write body assembles end to end" assembles bodies that start with `# `. Removal: strip the `# ` lines from the four recording bodies and their recorded pages as part of this change, or the new assemble finding fails the test suite on day one.

### Unasked question
When a body h1 exists at upgrade time, who repairs consumer bodies, and is a mechanical strip of duplicate `# <title>` lines (text equal to the planned title) sanctioned as a consumer-side script? The fork settles framework behavior but not the migration path for the 62-of-80 bodies already written.

## Q2. Where the ranked list is: content phase vs audit

### Pick
(a). Keep the heading-located list. The topn_list template states the ranked-list h2 ends in the words "ranked list". One pure predicate on heading text is shared by `firstRankedListItem` (HTML side) and a new assemble-page check (markdown side) that runs on the planned rank page after client-link injection: the ranked-list section exists and its first numbered item holds the client link. Failure is a content-phase repair finding.
Reason: rank placement is a position guarantee inside a named section, not "some numbered list on the page". The audit's rule is already precise; the defect is that nothing upstream applies the same rule where repair is cheap.
Cost: one shared predicate, one token-walk check in assembly, one template line, tests in three places. Writers lose free choice of that one heading's ending on planned rank pages.

### Rejected
- (b) First numbered list by structure: false positives are built in. `breadcrumbs` renders an `<ol>` before the body on deep-nav pages, so the first `<ol>` in the page can be the breadcrumb trail. Intro and methodology sections can carry numbered steps or criteria. The audit would then pass a client link in the wrong list or fail a correct page. Changing audit-core also applies instantly to pinned sites (audit is current source, not frozen), so previously passing pinned rank pages on deep-nav could start failing with no renderer change.

### Evidence
- BT, `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` `firstRankedListItem`, 2026-10-21: finds the first h2 whose canonical text matches `(^|-)ranked-list$`, then the first `<ol>` before the next h1/h2, then its first `<li>`. `checkLinkPayload` requires the single client anchor to descend from that item, else `position_mismatch`.
- BT, `.claude/skills/dev-render-satellite/scripts/render-page.ts` `breadcrumbs`, 2026-10-21: emits `<ol>` inside `<main>` before the body when hierarchy is `deep-nav` and depth > 0.
- BT, `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` `rankItems` and `assertClaimBindings`, 2026-10-21: content phase treats every line matching `^(\d+)\.\s` anywhere in the body as a rank item. It exempts the item-1 client link on the planned top-N page but never checks which section the items are in, and never requires the client link to be in item 1.
- BT, `.claude/skills/write-satellite-content/scripts/verify-network.ts` `authoredClientLinkFindings`, 2026-10-21: counts client-domain links per slug (expected 1 on `rank_topn_slug`, 0 elsewhere). Count only, no position.
- BT, `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-topn_list.md` LLM Template, 2026-10-21: names section id `ranked-list` and the sentinel rule, never states required heading text.
- BT, `.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e-runner.ts`, 2026-10-21: contains a third copy of the finder, matching h2 text exactly `ranked-list`. Any shared predicate should replace this copy too, or the e2e keeps its own drift.
- PR, INTAKE #348, 2026-10-21: `## The ranking` passed assembly, verify and photo gate, then halted network-build; sites after site-5 never rendered.

### Pitfalls
- P1 Assemble check runs at the wrong moment: before injection the item holds `[[BODY_LINK_HOST]]`, not the link. Removal: check the final body after `injectClientLink`, against `brief.client_link.url`.
- P2 Double-reporting the refused case: when assembly already records a client-link refusal for the planned page, a second ranked-list finding sends the repair lane in two directions. Removal: run the new check only when an effective client link was injected.
- P3 Scope creep to all topn pages: the audit only judges the planned rank route. Removal: gate the assemble check on `page_kind === topn_list` and `slug === planned_topn_slug`, so unplanned top-N pages keep free headings.
- P4 Markdown-side finder by line regex (`rankItems`) cannot express "first list under this h2, before the next h2" and misreads restarted or all-`1.` lists. Removal: token walk over markdown-it output mirroring the DOM walk.
- P5 Finding kind invention: assemble findings route repairs by kind (`paragraphs`, `links`, `review`). A new kind with no repair routing strands the finding. Removal: emit under an existing kind (`links`) with paragraph 0.
- P6 Heading constraint vs Q3: "ends in ranked list" limits reader copy, and the simplest compliant heading `## Ranked list` has slug `ranked-list`, which Q3(c) would flag as a printed section id. Removal: take Q3(a) (below), and let writers vary the prefix ("Providers, ranked list" style) per site.

### Unasked question
Should verify-network get the same check as a second net, given `authoredClientLinkFindings` already loads the link plan and knows `rank_topn_slug` per site, while assemble-page only sees one brief? Assemble catches it per page at write time; verify would catch hand-edited pages that skip assembly.

## Q3. Section ids printed as visible headings

### Pick
(a). Remove the section ids from the writer-facing page-kind templates. Describe each part's purpose in words, state which parts get a `##` heading at all, and add one line: every `##` heading is written for the reader.
Reason: the ids are the affordance that produces the defect. Writers on all 5 home pages copied them. The repo's own test helper generates fixture bodies as `## ${section}`, which shows the framework itself modeled sections as headings. Removing the labels from the writer's view removes the copy source.
Cost: all 15 page-kind templates reviewed; the contract test that requires each id to appear in its subroutine must be rewritten; the generated-fixture helper and 15 recorded fixture bodies that use `## <id>` headings must be regenerated with reader headings.

### Rejected
- (b) Keep ids plus "never print them": leaves `h2-sections`, `title`, `hero`, `footer` sitting in the output-structure list the writer is told to follow in order, with a negative instruction as the only guard. #343 shows what writers do with that layout. Negative instructions are the weakest control available here (MK).
- (c) Assemble finding when a heading slug equals a section id: assembly currently reads no template and no anatomy. Reading ids out of subroutine markdown at runtime is brittle, and the only anatomy JSON in the repo is a test fixture. False positives are real reader headings ("Verdict", "Hours", "Confirmation"). It also conflicts head-on with Q2(a): `## Ranked list` is required there and flagged here.

### Evidence
- BT, `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-home.md` LLM Template and Validation, 2026-10-21: section order given only as ids (`hero`, `services-summary`, `about-snippet`, `cta`, `footer`); Validation says "Required sections exist in order" with no heading guidance. Same shape in all 15 templates (grep, 2026-10-21).
- BT, `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` "all canonical page-kind subroutines preserve canonical fixture expectations" and "recorded body fixtures contain one canonical body per page kind", 2026-10-21: asserts every required-section id appears in the subroutine, generates bodies with `## ${section}` headings, and validates recorded `test/fixtures/bodies/*.body.md` for those exact headings.
- BT, grep across `.claude/skills/write-satellite-content/scripts`, 2026-10-21: no runtime code reads `required_sections`, checks section existence or order, or compares headings to ids. `body_link_host` is enforced only as sentinel count via `injectClientLink`; nothing checks the sentinel sits inside the named section.
- BT, `.claude/skills/dev-render-satellite/scripts/render-page.ts` `parseBodyBlocks` and `photo-targets.ts`, 2026-10-21: runtime section ids are slugs of the actual h2 text, and the photo catalog is derived from the written body. No template id is consumed (see X1).
- PR, INTAKE #343, 2026-10-21: all 5 home pages show "Hero", "Services summary", "About snippet", "Local proof", "Call to action"/"CTA", "Footer" as h2s; rendered review logged it as non-blocking only.

### Pitfalls
- P1 Some parts must not become headings at all: home `hero` is opening prose under the hero h1, and `footer` is renderer-owned (`footerModule` ignores the body). Removal: per template, mark each part as "heading plus prose", "prose only", or "renderer-owned, write nothing".
- P2 Losing the id shorthand for `body_link_host`: templates use the id to say where the sentinel goes. Removal: name the host part by purpose in the same sentence ("in the about paragraph").
- P3 The anatomy lockstep test deletes the only mechanical tie between `page-kind-anatomies.example.json` and the templates. Removal: replace it with a check that no template prints its anatomy ids as backticked output labels, and that fixture bodies carry no heading whose slug equals an anatomy id (except `ranked-list` under Q2(a)). That keeps a mechanical guard pointed at the actual defect.
- P4 Heading-text changes rename renderer section ids, so any photos.json section-background target planned against old headings stops resolving. Removal: templates only affect new writes, where assembly precedes photo planning; do not rewrite headings on already-photo-planned bodies outside the repair chain.

### Unasked question
Is `required_sections` itself still needed as writer input, or is it planning data (word bands, dilutor ranges) that only the anatomy schema and tests should carry? The fork asks how writers stop printing ids, not whether writers should ever see the anatomy.

## Q4. 404 message shown twice

### Pick
(a). On `not_found` pages the hero prints no lede. The body keeps the message and the return link. This is what `hero-plain` already shows, extended to all variants.
Reason: one visible copy, identical structure across hero variants, and `metaDescription` stays intact for the meta and og description tags. The fix is one condition on page kind where the lede is built.
Cost: one renderer condition plus a count assertion in the existing 404 test. Same version bump and freeze as Q1 (see X3).

### Rejected
- (b) Body keeps only the link, lede carries the message: `hero-plain` prints no lede, so on plain sites the message would vanish entirely unless the plain variant gains a not_found special case. `<main>` would hold a single link paragraph on every 404.
- (c) Drop text when lede equals first paragraph: needs first-paragraph extraction and normalization decisions (links, emphasis, trailing punctuation) for a defect that exists on exactly one synthetic page. It would also silently change normal pages where a writer repeats the meta description as the intro.

### Evidence
- BT, `.claude/skills/dev-render-satellite/scripts/render-page.ts` `render404` and `heroModule`, 2026-10-21: `metaDescription: notFound.body` and `bodyMarkdown: notFound.body + return link`; lede prints for `hero-lede`, `hero-split`, `hero-band`, not for `hero-plain`. This is the only synthetic `PageSource` in the renderer (grep, 2026-10-21).
- BT, same file `renderPage`, 2026-10-21: `metaDescription` also fills `<meta name="description">` and og:description, so emptying it in `render404` would drop those tags and still emit an empty lede element.
- BT, `.claude/skills/dev-render-satellite/test/render-page.test.ts` "404 page", 2026-10-21: asserts the copy is present (`toContain`), never counts occurrences. The duplication passes this test today.
- PR, INTAKE #346, 2026-10-21: 8 of 10 sites double-print; the two `hero-plain` sites print once. Rendered review judges not_found for P1 only (`.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` Process Step 2, read 2026-10-21).

### Pitfalls
- P1 Counting raw HTML occurrences overcounts: the message legitimately appears in `<meta name="description">` and og:description attributes. Removal: count occurrences inside `<body>` only in the test.
- P2 Variant geometry: hero variants are required to differ measurably between sibling sites. A lede-less 404 hero is already the `hero-plain` shape, and lede presence is only one of the measured separators. Removal: none needed if the existing geometry tests still pass; do not special-case geometry for 404.

### Unasked question
Do we care that normal pages can still repeat their meta description as a visible lede plus a near-identical intro paragraph? That is writer copy, not construction. The fork only settles the synthetic 404.

## Cross-cutting answers

### X1. Does any code consume the template section ids at runtime?
No. Grep over write-satellite-content, arch-plan-satellite-network and workspace libs (2026-10-21) finds `required_sections` only in the anatomy schema (`.claude/workspaces/seo/satellite-network/schemas/page-kind-anatomies.schema.json`), the test fixture `page-kind-anatomies.example.json`, the templates themselves, and `content-weaver-contract.test.ts`. Runtime section identity comes from the written body: `parseBodyBlocks` slugifies actual h2 text, `photo-targets.ts` catalogs those slugs, and `photo-image.ts` resolves photo targets against that catalog. Changing template ids breaks tests and fixtures, not runtime behavior.

### X2. Does thank_you or any other page show the 404 duplicate shape by construction?
No. `render404` is the only place one string is assigned to both `metaDescription` and the top of `bodyMarkdown`. Normal pages, thank_you included, take `metaDescription` from frontmatter (evidence draft `meta_description`, checked in `assemble-page.ts`) and the body from the writer. A thank_you page repeats its message only if the writer copies the meta text into the first paragraph. Not by construction.

### X3. How is a renderer change released, and would two parallel renderer leaves collide?
Release: bump `RENDERER_VERSION` in `render-sites.ts` (now 1.9.1), then run `freeze-renderer.ts`, which bundles current source into `renderers/<version>/render.js` with assets and `closure.json`, and records `test/fixtures/renderer-expectations/<version>.json`. Freeze refuses to overwrite an existing frozen version. Sites keep their recorded version on rebuild (`resolveRendererVersion`); only an approved `renderer_upgrade` moves a site. Q1's halt and Q4's lede fix reach a site only through that upgrade.
Collision: yes, direct. Two leaves each bumping 1.9.1 to the same next version and freezing write the same `renderers/<version>/` tree and expectations file, and both edit `heroModule`/`renderPage` in `render-page.ts`. Q1 and Q4 must be one renderer leaf, or sequential with the second leaf bumping again and re-freezing. Q2 (audit-core, assemble, topn template) and Q3 (templates, contract test) touch no renderer code, but Q1's template edits and Q3's template rewrite hit the same five page-kind files. Template work should be one leaf or explicitly ordered.

### X4. Proving each done-criterion with existing tests and fixtures
- Q1 one h1: extend `.claude/skills/dev-render-satellite/test/render-page.test.ts` (a body with `# ` and a setext h1 both halt `RenderPageHalt` naming the url path; a clean page renders exactly one `<h1`). Extend the assemble path exercised by "the recorded satellite-write body assembles end to end" in `content-weaver-contract.test.ts` once recording bodies lose their `# ` lines, plus one negative assemble case emitting the repair finding. The freeze expectations recording (`record-expectations.ts`) proves no other rendered bytes moved.
- Q2 ranked list: `test-audit-satellite-network/test/run-fixtures.ts` already has RankLinkScenario cases including `the-ranked-list` pass and `position_mismatch` failures; add the #348 body (`## The ranking`, sentinel as item 1) as an assembly-finding case and keep audit cases green unchanged against the shared predicate. `one-client-link-e2e-runner.ts` proves the full brief -> assemble -> render -> audit chain for the rank site; swap its exact-text finder for the shared predicate.
- Q3 section ids: rewrite the two anatomy lockstep tests in `content-weaver-contract.test.ts` to assert templates carry no anatomy id as an output label and recorded fixture bodies carry no heading slugging to an anatomy id (`ranked-list` exempt under Q2). Regenerated `test/fixtures/bodies/*.body.md` are the fixture proof. Live writer behavior itself is only proven on the next real network write; no fixture proves an LLM will not invent label headings.
- Q4 404 once: extend the "404 page" tests in `render-page.test.ts` to count the not_found body string inside `<body>` exactly once for each hero variant (lede, split, band, plain), link still present.
- Regression floor for all: repo verify commands from CLAUDE.md (`bun run hooks:typecheck`, targeted `bun test` per skill) plus the freeze step for the renderer leaf.

### X5. Live or outside calls
None needed. Every criterion above is provable with local unit tests and fixtures. Do not use the audit's dilutor-liveness check as proof; it probes live HTTP and is unrelated. Real-network confirmation (a consumer rebuild on the upgraded renderer) is operator-side follow-up, and repairing already-built consumer bodies is separate work per the page-titles Off route.
