# Closing pass: where it runs and how a late finding reaches its owner

## Question

Q1. Which step runs the closing pass, the one comparison over every text source of the network before the build?

- 1a The build step. The first thing the network build does is the complete comparison, and it refuses to build when a repeat is found.
- 1b The last writing step. The homepage design step already runs a cross-site package check (`check-site-design.ts --network`). That check becomes the complete comparison.
- 1c A new step of its own between design and build.

Q2. How does a late finding reach the owner of the text?

- 2a The pass stops and names, for each finding, the site, the source field and the owner's existing repair route (page repair, chrome repair, display repair, design repair, photo placements). The run goes back to that step through the blueprint's existing entry phases. Nothing dispatches automatically.
- 2b A new router sends each finding to its writer automatically.

Q3. When two sites that are both still being built hold the same string, which one is repaired?

- 3a Today's rule of the content floor, applied to every source.
- 3b One fixed side, the later site in config order.

Q4. How are allowed repeats decided for the newly covered writer-owned sources (meta descriptions, home display lines, alt text, package literals and attributes)?

- 4a Reuse the marks that exist: a string that is a supplied fact, a quotation or a bound claim is exempt, where the source carries that data. A source without such data gets no exemption.
- 4b A new exemption list per source.

Q5. A site that is live and has no update cycle: is it being worked on or a peer?

- 5a A peer. Site state decides: a live site is never writable by this rule.
- 5b Today's behavior, whatever `affectedSites` returns.

Q6. A live site that is inside an open update cycle (a new article, a refresh): which of its text can this rule send back for a fix? (added 2026-11-10 after the slot exchange)

- 6a Only the pages the update writes or changes. Every other page and field of that live site is read-only input.
- 6b Today's behavior: every page of a site that is open in an update cycle.
- 6c Nothing on a live site.

Q7. A network that was built before the rule lands and is not live yet: how does it get compared? (added 2026-11-10 after the slot exchange)

- 7a The operator enters it once at the build step. Nothing new is built for this.
- 7b The review step also refuses a build that was made before the rule.
- 7c It is not compared.

### Carries

- Scope fork (forks/scope.md `## Taken`): 1a, 2a, 3a, 4a. The draws stay. One collection rule for all authored text with its source, exact repeats fail, the repair goes to the source. Each leaf brings its own slim 10-site case inside a suite the merge check runs. No paid test for this chart, at most one as a named exception.
- Text-check fork (forks/text-check.md `## Taken`), binding decisions B1 to B9: source files, checked when the page text is done and once more in a closing pass before the build. Only the closing pass may report the network clean. One authored field shown in several places is one string. Roles are set in the source entry. Live sites are read-only. A spent package repair allowance keeps today's stop. Peers exclude states `archived` and `aborted`. An unreadable required peer surface is an input failure. Three owner kinds: writer-owned fails and is repaired, plan-owned is input only, renderer-fixed is never a finding.
- Signposts (forks/signposts.md `## Taken`): remove a whole class of repeat failures first, then run time, then tokens. A fragile part may be replaced by a simpler one when its existing proofs still pass. A guard goes with the part it guarded. A network still being built must be able to receive fixes and a live network stays as it is. This repo only.
- Earlier locks: the chrome rule (`chrome-repeat.ts`), deterministic proofs only for sameness (sameness-contracts), one model copy review behind the deterministic floor (satellite-copy-variety), dossier rows are data (dossier-row-repeat), recorded plan values never move (`PLAN_DRIFT`), the package sentence check in `check-site-design.ts` (network-spread design-axes).
- Lesson 2026-10-29: an exact repeat fix belongs on the layer that receives the field and converges.
- Related fork paths: forks/scope.md, forks/text-check.md. Merged notes: slots/text-check-merged.md, slots/text-check-rebuttal-B.md.
- Operator corrections: none for this fork.

## Findings

Full exchange: slots/closing-pass-A.md, slots/closing-pass-B.md, slots/closing-pass-merged.md, slots/closing-pass-rebuttal-B.md. A and B both pick 1a, 2a, 3a, 4a, 5a. A's notes were written after B's were read.

Research, all tier better-than-training (inspected code and local observation, 2026-11-10, HEAD d41fd0ce3f):

- Q1. Every build goes through `render-sites.ts` `renderSites` (:592), which refuses stale bodies before any write (`assertBodyBindings`, :608-:617) (A,B). The blueprint allows entry straight at `network-build` (`satellite-network-v2.md` :11 `entry_phases`) (A,B). The design step's cross-site check runs only after a design dispatch (`design-satellite-homepage/SKILL.md` Phase lane step 5) and the phase closes straight to the build when prep emits nothing (step 7) (A). No cross-site check exists at the build today (agent). What it changed: 1a is the only host a run cannot skip. The design step's check stays as feedback on the shared collector.
- Q2. Rework is blueprint entry by the runbook table (`satellite-network/runbook.md` :63-:71): copy at `content-review`, photos at `network-photo-gate`, design at `network-homepage-design` (A). Content verify writes page, chrome and display repair briefs (`verify-network.ts` `repairBrief`) (B). The design step consumes `05-design-system/design-review-request.json`, written today by `check-site-design.ts` (:140-:151, both sites of a pair) (agent, A checked). The design repair allowance is 1 (`homepage-design.ts` :16) and a spent one writes a blocked row (`design-prep.ts` :660-:669) (agent, A checked). Photo alt has no request file. `photo-gate.ts` `keep` keeps entries and a placements reply writes new ones (B). What it changed: three concrete return routes, and two added rules (below) so each route can consume a late finding without a router.
- Q3. Today every writable carrier of a repeated string gets the finding, and peers never do (`verify-network.ts` `repeatFindings` :1738, `headingRepeatFindings` :1776) (B, agent).
- Q4. Marks today (`verify-network.ts` `collectPageCopy` :1583-:1641): section-root titles, page title, supplied facts, evidence quotations, topic passages, claim bindings, the page's own headings. Sentences use all marks, headings only section-root titles (agent). Home display fields carry `claims` (`home-display-contract.ts` :9-:15). Meta descriptions, alt text and package literals carry no marks (A,B).
- Q5 and Q6. `affectedSites` returns every config site when the ledger has no cycle and never reads site state (`update-cycle.ts` :135-:141) (A,B). Inside an open update cycle, content verify checks every page of the site's manifest (`verify-network.ts` :2786-:2810, A), so today a live site in an update can get a repeat repair on any page. What it changed: question 6 was added.
- Q7. Entry at `review-prep` never runs the build entry (B). What it changed: question 7 was added.

Observations (A, 2026-11-10, free, no identity, read-only, nothing to clean up):

- O1. `ls .claude/skills/dev-render-satellite/renderers | wc -l` gives 45. `grep -L RAW_HTML_IN_PAGE .claude/skills/dev-render-satellite/renderers/*/render.js | wc -l` gives 0. Limit: the code is present in each frozen bundle. It does not show that each bundle halts on every raw tag. Result of the limit (B's rebuttal accepted): the collector does not rely on the render refusal. It reads the text inside raw HTML tags and inline code itself. The render refusal stays as it is.
- O2. `grep -cE '(^|[^-])content\s*:'` over the five package stylesheets in the repo gives 0 each (two under `dev-render-satellite/test/fixtures/renderer-expectations/seed-pins/`, three under `satellite-network/test/fixture-network/homepage-chain/site-packages/`). Limit: no real client network is on this machine. Result: the package check can refuse word-producing CSS `content` without breaking a known package.

Key-part observations for the leaf contracts (A, 2026-11-10, free, local user, repo d41fd0ce3f, bun 1.4.4, tsc 5.9.3):

- O3, the type check catches an undeclared text input. Command: `bunx tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun <file>` (the flags of `skills:typecheck`) on two scratch files outside the checkout. Each held one object per type, checked with `satisfies Record<keyof T, ...>`, for `SiteInputs`, `ChromeJson`, `HomeDisplay`, `PhotoEntry`, `SitePackage` and `PageSource`. Result: the full file exits 0 in 1.1 s. The file with `homeDisplay` and `alt` removed exits 2 and names both missing properties. Cleanup: scratch folder deleted, checked. Limits: a scratch file, not the leaf's module. `SiteInputs.persona` is `Record<string, unknown>`, so persona fields are not covered. `render-sites.ts` and `prepare-rendered-review.ts` are in the `skills:typecheck` file list and `verify-network.ts` is not, so the collector module must be listed itself.
- O4, the content verify cases are green at the base. Command: `bun run test:satellite-content`. Result: exit 0, 785 pass, 0 fail, 37 files, 18.1 s. Cleanup: none needed, `git status` shows only the untracked chart folders. Limits: this host. It shows the guards are green before the leaf starts, nothing about the leaf's code.
- O5, the build, review-prep and design cases are green at the base. Commands: `bun run test:render-satellite` (exit 0, 272 tests, 35 files, 29.3 s), `bun run test:audit-satellite-network` (exit 0, fixtures plus 123 tests in 12 files, 75.4 s), `bun run test:homepage-design` (exit 0, 217 tests, 14 files, 41.2 s). Cleanup: scratch logs deleted, `git status` unchanged. Limits: as O4.
- O6, the package repeat and chrome rule cases are green at the base. Command: `bun test --isolate` over `_shared/scripts/check-site-design-network.test.ts`, `test-audit-satellite-network/test/chrome-repeat.test.ts` and `_shared/libraries/chrome-copy.test.ts`. Result: exit 0, 37 pass, 3 files, 2.5 s. Limits: as O4.
- O7, the type check catches an undeclared nested text field. Command: the same tsc flags as O3 on scratch files that use a recursive declaration type over `SitemapPage`, `PhotoEntry` and `HomeDisplay` extended with a `subtitle` inside `headline`. Result: complete declarations exit 0. A declaration with no entry for the nested `subtitle` exits 2 (TS2741). A flat declaration for the nested `contact_pair` field exits 2. Cleanup: scratch folder deleted, checked. Limits: scratch files, typed inputs only. It replaces O3 as the proof for criterion 8, after B showed (slots/leaf-review-B.md F3) that top-level keys alone let a nested field pass.

Settled by evidence for the leaf designs, not asked (A, 2026-11-10, to be checked by B in the leaf review):

- S1. The inventory stays complete through the type check (O3). This empties the chart's Fog. The property is a compile-time one: no smaller test proves it without a hand-copied list of the types' fields, which standing design forbids. So leaf `network-text-inventory` criterion 8 is proven by `skills:typecheck`, a command `checks` already runs.
- S2. Each step sends repairs only for text its own lane can rewrite. Content verify repairs bodies, meta descriptions, chrome and home display. The design check repairs package text. The build and review-prep report every carrier. Reason: a finding nobody in the lane can repair never converges.
- S3. The copy-review evidence document does not change. `collectCopyEvidence` in `verify-network.ts` hashes the site list with `read_only` and per page `headings`, `opening_paragraph`, `client_mentions`, `heading_sequence` and `exempt_sentences`, and an accepted copy review is bound to that hash. A changed sentence reader or peer list would void accepted reviews on networks in flight and force a paid review. The new units sit beside today's reader, and the site modes apply to the repeat comparison only.
- S4. The build and review-prep also run the CSS `content` check on each writable site's saved package. Reason: `validateSitePackage` runs in the design save check and the source render path, and a site pinned to a frozen renderer uses that renderer's own copy.
- S5. No pinned recording moves. The only skill-tree pin is `check-shape-inline-trace.ts` `skillSourceTree`, which hashes `.claude/skills/design-create-components`. Neither leaf touches it. The designer's rule text changes through `SITE_PACKAGE_RULES`, which `check-design-instructions.ts` holds the subroutines to. No criterion needs a designer run.

Rebuttal (B), slots/closing-pass-rebuttal-B.md, and A's answers:

- Early check compares present sources: accepted for registered sources that the site's renderer consumes. A sidecar the renderer ignores (home display on a pooled site, `site-dist.ts` `loadSiteInputs`) is not compared. A accepts.
- The build refusal writes the design-review request for package findings: accepted, with today's merge and allowance.
- Alt route: accepted. The report names the exact placement entry and the route is a corrected placements reply.
- Live site in an open update cycle: B rejects any reading that makes it writable and asks for the operator. It is question 6.
- Network built before the rule: accepted as an operator-approved step, not a guarantee. It is question 7.
- CSS: B rejects allowing `attr()`, which can emit words. A accepts: `attr()` is refused in a `content` value. Raw HTML: code presence is not proof. A accepts and drops the reliance (O1).
- Split into two dependent leaves: accepted.

Remaining disagreements: question 6 (A recommends 6a, B holds 6c unless the operator says otherwise).

Leaf review (B), slots/leaf-review-B.md, 2026-11-10, and A's answers. All eleven are accepted and corrected in the drafts, with changed lines tagged (A,B):

- F1. Chrome against chrome keeps the pair rule of `compareChromeStrings`: either side eligible is enough (inventory R2a).
- F2. The comparison reads complete sentences with inline code text kept. The evidence document keeps today's reader. List items keep today's rule with no minimum (inventory R6, criterion 2).
- F3. The declaration type is recursive, so a nested field needs a declaration (inventory R12, criterion 8, O7). S1 is corrected by this: the type check covers typed inputs at any depth, not package HTML.
- F4. Criterion 5 and R4 state the read-only rule first and the cycle-page exception second, for writer-owned text only.
- F5. Marks apply by role. Headings are exempt only by section-root titles, as today (inventory R8).
- F6. A home display field is exempt when it equals a claim of its own accepted claims (inventory R8).
- F7. Equality with a plan value does not make package text plan-owned. A designer heading "Contact" is writer-owned and fails against another site's page title (inventory R7, gates criterion 7). The designer's rule text says so.
- F8. Design prep drops a text-repeat or CSS reason that no longer holds before it emits a repair, so repairing one side repairs nothing on the other (gates G7, criterion 5). `design-prep.ts` joins the owned surfaces.
- F9. The CSS rule is an allowed list. `var()` and any other function are refused (gates CSS rule, criterion 8).
- F10. A CSS hit is its own kind of report entry for one site, not a repeat (gates G5).
- F11. The build passes its target sites to the gate for required sources only. The compared set stays the whole network (gates G1, G2, criterion 3).

Remaining disagreements after the leaf review: none new. B's dissent on question 6 stands.

## Taken

Operator, 2026-11-10 (door pane t3k), verbatim: "1a | 2a | 3a | 4a | 5a | 6a | 7b"

- Q1: 1a. The build runs the complete comparison before it builds anything and refuses on a repeat. Foreclosed: 1b (skippable by entry at the build), 1c (a new phase).
- Q2: 2a. The refusal names the finding and the step to go back to. Nothing dispatches automatically. Foreclosed: 2b.
- Q3: 3a. Every writable carrier gets the finding, as today. Foreclosed: 3b.
- Q4: 4a. Existing fact marks only. A source without marks gets no exemption. Foreclosed: 4b.
- Q5: 5a. A live site with no update cycle is a read-only peer. Foreclosed: 5b.
- Q6: 6a. On a live site inside an open update cycle only the pages the update writes or changes can receive a repair. Foreclosed: 6b, 6c. B's standing dissent: B read text-check B5 strictly and leaned to 6c.
- Q7: 7b. The review step also refuses. A recommended 7a. Foreclosed: 7a as the only cover, 7c.

Binding decisions from the chosen options, carried into each affected leaf:

- C1. The complete comparison sits in `render-sites.ts` `renderSites`, before any build write, and covers the whole network even when a subset of sites is built. Direct entry, subset builds and `--dev-source` all pass through it (1a).
- C2. No stored "clean" result. Every caller collects again (1a).
- C3. The design step's network check (`check-site-design.ts --network`) runs on the shared collector in place of `checkNetworkPackageSentences` and never reports the network clean (1a).
- C4. A refusal names both sites, the text, the writable site, the source file and field, the owner kind and the entry phase from the runbook's rework table. One authored field is one finding (2a).
- C5. The early check at content verify compares every registered source that exists and that the site's renderer consumes. Required sources decide what fails when missing (2a).
- C6. For a package-owned finding on a writable site the refusal writes `05-design-system/design-review-request.json` with today's merge and allowance. It writes nothing else (2a).
- C7. An alt finding names the site and the exact `photos.json` entry. The route is `network-photo-gate` with a corrected placements reply (2a).
- C8. A mark exempts only the exact unit it marks, in its own source and field. Invalid evidence is a failure, never an exemption (4a).
- C9. Site states: read-only peers are `live`, `handed_off` and `tearing_down`. Left out are `archived` and `aborted`. Every other state follows `affectedSites`. The decision is local to this rule and does not change `affectedSites` (5a).
- C10. On a read-only site that is open in an update cycle, the writable set is the pages named by the cycle's ideas. Every other page and every site-level field of that site is input only (6a).
- C11. The review-prep step runs the same complete comparison before it prepares a review, and refuses on a repeat or an unreadable required source with the same report as the build. It stores nothing and reads no marker from the build, so a network built before the rule meets the comparison at its next review entry (7b, with C2). Limit, stated to the operator at the handoff review: a network that is already past review when the rule lands meets neither the build nor review-prep.
- C12. From the observations: the collector reads the text inside raw HTML tags and inline code itself and does not rely on the render refusal, which stays. The package check refuses a CSS `content` value that produces words, `attr()` included, in the stylesheet, `<style>` blocks and style attributes, and keeps glyph strings and `counter()`.

Chosen drawing, question 1:

```text
1a                          1b
design -> BUILD             design+CHECK -> build
          check first               ^ can be skipped
          then build
```

Handoff review, operator 2026-11-10 (door pane t3k), verbatim: "1b"

- The review offered the two leaf contracts as written (1a), the same with designer button and link words allowed to repeat when shorter than 4 words (1b), or no handoff (1c). 1b is taken: text of a button or link in a design package is compared from 4 words, like other package text. Package headings stay compared at any length. This corrects B4 for that one source only. Foreclosed: 1a, 1c.
