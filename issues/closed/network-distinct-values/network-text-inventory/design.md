# Design: network-text-inventory

## Binding decisions, verbatim

Source forks: issues/chart/network-distinct-values/forks/scope.md, forks/text-check.md and forks/closing-pass.md. Operator answers are the operator's words. Lines B1 to B9 and C1 to C12 are the bindings of the chosen options as the fork files record them. Lines tagged (A) are slot A's decisions that the operator did not pick.

- Scope, operator 2026-11-10, verbatim: "1a, 2a, 3a, 4 - i dont want to run any paid tests fir this. Maybe just one,". Q1 = 1a: the draws and their refusals stay, nothing new on the planning side. Foreclosed: 1b, 1c. Q2 = 2a: one collection rule for all authored text with its source, exact repeats across sites fail, the repair goes to the source, the existing role rules apply to the complete inventory. Foreclosed: 2b, 2c. Q3 = 3a: sameness of structure in different words stays with the editorial pass and the model copy review. Foreclosed: 3b. Q4 = 4a (answered in the text-check round): each leaf adds its own slim 10-site case inside a suite the merge check runs. Foreclosed: 4b, 4c. Paid tests for this chart: none.
- Text check, operator 2026-11-10, verbatim: "1a | 2a | 3a | 4a | 5a | 6a | 7a".
  - Q1 = 1a. The rule reads source files. It runs when the page text is done and once more in a closing pass before the build, when every source exists. The repair goes to the owner of the string. Foreclosed: 1b (built pages, owner guessed), 1c (two readers that can disagree).
  - Q2 = 2a. Everything a visitor, a screen reader or a search result can show. Foreclosed: 2b.
  - Q3 = 3a. Newly covered places take the nearest existing rule. Foreclosed: 3b, 3c.
  - Q4 = 4a. On a network still being built the rule applies in full and old repeats go through the normal repair. Foreclosed: 4b, 4c.
  - Q5 = 5a. An unreadable peer surface fails the comparison. Foreclosed: 5b.
  - Q6 = 6a. Plan-made text is read and never fails by itself. Foreclosed: 6b.
- B1. Only the closing pass may report the network clean. Each run point names the sources it expects (1a).
- B2. One authored field shown in several places is one string, compared by its source field (2a).
- B3. Out of the inventory: text inside photo pixels, ids, file paths, prompts and briefs. Decorative empty alt stays valid (2a).
- B4. Roles are set in the source entry, never chosen after a collision. Heading or label: any length. Prose: from 4 words. The body sentence rule and the chrome rule (`chrome-repeat.ts`, including `not_found.heading` as a 4-word field) do not change (3a).
- B5. Live sites are read-only comparison input and never receive a repair (4a, 5a).
- B7. Peers are every ledger site not being worked on, except states `archived` and `aborted`. A required peer surface that cannot be read is an input failure naming site and surface, never a repair on the peer. A cycle that accepts no new output still stands down. Required surfaces come from the accepted page set, the phase and the renderer contract, not from which files exist (5a).
- B8. The missing-peer tests change their exit expectation. Their no-peer-write and no-peer-repair assertions stay (5a).
- B9. Three owner kinds per source entry. Writer-owned: a repeat fails and the repair goes to the owner. Plan-owned: comparison input only. A writer-owned string equal to another site's plan-owned string fails on the writer's side under today's fact and proper-noun exemptions. Renderer-fixed: never a finding. Distinct plan values stay with the draws and the pool build (`build-pools.ts` duplicate record title refusal) (6a).
- Closing pass, operator 2026-11-10, verbatim: "1a | 2a | 3a | 4a | 5a | 6a | 7b". The questions this leaf carries:
  - Q3 = 3a. Every writable carrier gets the finding, as today. Foreclosed: 3b.
  - Q4 = 4a. Existing fact marks only. A source without marks gets no exemption. Foreclosed: 4b.
  - Q5 = 5a. A live site with no update cycle is a read-only peer. Foreclosed: 5b.
  - Q6 = 6a. On a live site inside an open update cycle only the pages the update writes or changes can receive a repair. Foreclosed: 6b, 6c. B's standing dissent: B read B5 strictly and leaned to 6c.
- Handoff review, operator 2026-11-10, verbatim: "1b". The review offered the contracts as written (1a), the same with designer button and link words allowed to repeat when shorter than 4 words (1b), or no handoff (1c). 1b: text of a button or link in a design package is compared from 4 words, like other package text. Package headings stay compared at any length. This changes B4 for that one source only. Foreclosed: 1a, 1c.
- C2. No stored "clean" result. Every caller collects again (1a).
- C5. The early check at content verify compares every registered source that exists and that the site's renderer consumes. Required sources decide what fails when missing (2a).
- C8. A mark exempts only the exact unit it marks, in its own source and field. Invalid evidence is a failure, never an exemption (4a).
- C9. Site states: read-only peers are `live`, `handed_off` and `tearing_down`. Left out are `archived` and `aborted`. Every other state follows `affectedSites`. The decision is local to this rule and does not change `affectedSites` (5a).
- C10. On a read-only site that is open in an update cycle, the writable set is the pages named by the cycle's ideas. Every other page and every site-level field of that site is input only (6a).
- C12, first sentence. The collector reads the text inside raw HTML tags and inline code itself and does not rely on the render refusal, which stays.
- Signposts, operator 2026-11-09 and 2026-11-10 (forks/signposts.md): remove a whole class of repeat failures first, then run time, then tokens. A fragile part may be replaced by a simpler one when its existing proofs still pass. A guard goes with the part it guarded, and the leaf names what still catches the failure. This repo only. A live network stays as it is, and a network still being built must be able to receive fixes.
- Earlier locks that stand: nav labels differ across sites at any length and other chrome strings from 4 words (chrome-copy-collisions). Dossier rows inside their ranked list are data (dossier-row-repeat). Recorded plan values never move (`PLAN_DRIFT`). Ranked windows may repeat honestly when choices run out (ranked-opening-run). Deterministic proofs only for sameness.

Excluded binding decisions, with their owner:

- C1, C3, C4, C6, C7, C11 and the second sentence of C12 (the build and review-prep refusals, their report, the design step's network check, the design-review request, the CSS `content` refusal): leaf `network-text-gates`.
- B6 (a spent package repair allowance keeps today's stop): leaf `network-text-gates`. This leaf sends no design repair.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md, as it applies here:

- Proofs are this leaf's own tests at the real boundary: content verify run as a command on a temporary network folder, the way the existing cases in `write-satellite-content/test/verify-network.test.ts` build theirs. They sit in the suite `test:satellite-content`, which the merge check runs. One slim case holds 10 sites (scope 4a). No runner, pool or fixture factory is built. No model call and no outside call.
- Criteria 2, 3, 6 and 7 are bug fixes: each is shown red on the base first. Criterion 2 includes the pair of one sentence in inline code and the same sentence in plain text. (A,B) Criteria 4, 5, 8, 9 and 10 each show one deliberate break turning the proof red. For criterion 8 the break is a field added to a typed input without a declaration, and the red is `skills:typecheck`.
- Criterion 1 is guarded by the existing sentence, heading and chrome cases, which pass on the base (forks/closing-pass.md, observation O4). The 10-site heading case and the chrome gate cases keep their expected results.
- An existing expectation changes only with its reason. The two missing-peer cases change their exit expectation and keep their no-peer-write assertions (B8). A deleted test names the test that still catches the same bug.
- No test keeps a hand-copied list of source families. The completeness guard is the type check (criterion 8), which reads the renderer's own types.
- Writer and checker: this leaf changes no writer instruction. The rule a writer sees stays the one it has, and a repair brief quotes the finding.
- Signpost 4a: the three repeat readers in content verify go, with their per-reader peer handling. What still catches their failures is the one comparison, proven by their existing cases.

## Leaf architecture

Owned surfaces:

- One new collector module under `.claude/skills/_shared/libraries/`, its path chosen in the plan, with its test. It is added to the file list of `skills:typecheck` in `package.json`, so the type check reads it before any typechecked script imports it.
- `.claude/skills/write-satellite-content/scripts/verify-network.ts`: `repeatFindings`, `headingRepeatFindings` and `chromeRepeatFindings` go. `collectPeerCopy` and the peer id selection in `main` stop deciding what the repeat comparison reads. `ITEM_KIND` gains the new finding codes. `repairBrief` receives the new findings.
- `.claude/skills/write-satellite-content/test/verify-network.test.ts`: the new cases, and the two missing-peer cases whose exit expectation changes (B8).
- The content verify part of `.claude/skills/write-satellite-content/SKILL.md` and its subroutines only where they describe the repeat check or name its finding codes.

The leaf touches nothing under `issues/`. It does not touch `render-sites.ts`, `prepare-rendered-review.ts`, `check-site-design.ts` or `site-design.ts` `checkNetworkPackageSentences`: those are `network-text-gates`.

Literal interface. Names may change in the plan. The fields may not.

```ts
type OwnerKind = 'writer' | 'plan' | 'renderer';
type Role = 'body-sentence' | 'heading' | 'label' | 'prose' | 'chrome';
type Lane = 'content' | 'design' | 'photo';      // who can rewrite a writer-owned entry
type SiteMode = 'writable' | 'cycle-pages' | 'read-only';

interface TextEntry {
  siteId: string;
  file: string;        // path under the site root, as the owner edits it
  field: string;       // locator inside the file: page slug and unit, chrome field, photos.json entry, package file and element
  page: string | null; // slug for page-level text, null for site-level text
  text: string;        // as authored
  norm: string;        // comparison key
  role: Role;
  owner: OwnerKind;
  lane: Lane | null;   // null unless owner is 'writer'
  exempt: boolean;     // a mark of its own source and field covers this unit (C8)
}

interface RepeatGroup {
  norm: string;
  entries: TextEntry[];   // every joined entry, at least two sites
  carriers: TextEntry[];  // the entries that can be told to change
}

interface InputFailure { siteId: string; file: string; reason: string }
```

The module gives its callers four things: the site modes for a network (C9, C10), the entries of the compared sites, the input failures, and the repeat groups. `network-text-gates` calls the same four. Nothing is stored between calls (C2).

Rules:

- R1, one string per authored field (B2). An entry is keyed by site, file and field. Places where the renderer shows that field again add no entry.
- R2, what joins the comparison. An entry joins when it is not exempt and its role's length rule holds: `heading` and `label` at any length, `prose` from 4 words counted on `norm`, `body-sentence` as today with no minimum. A unit that does not join is not comparison input either, which is today's behavior for an exempt sentence.
- R2a, chrome (A,B). Chrome against chrome keeps the pair rule of `compareChromeStrings` in `chrome-repeat.ts`: two equal chrome fields on two sites are a repeat when `isRepeatable` holds for either one, and both writable fields are reported, the short one included. No chrome field is dropped before that pair rule has run. Against every other source, a chrome field joins when `isRepeatable` holds for it (B4).
- R3, what a group is. Joined entries with the same `norm` on two or more sites, across all source families.
- R4, who carries (A,B). An entry of a group is a carrier when its owner is `writer` and either its site is `writable`, or its site is `cycle-pages` and its `page` is one the cycle's ideas write. A plan-owned or renderer-fixed entry never carries, on any site. A group with no carrier is no finding. So plan-owned and renderer-fixed text never fail by themselves (B9), and a read-only site never receives anything (B5, C9, C10).
- R5, what content verify does with a group (A). It writes a finding and today's repair for each carrier whose lane is `content`. It names the other sites in the finding as today. A carrier in lane `design` or `photo` gets nothing from content verify: its finding comes from the design step's check or the build (`network-text-gates`). A group with no `content` carrier is not a content verify finding. Reason: content verify can only send repairs its own lane can make, and a finding nobody in the lane can repair never converges.
- R6, roles and owners per source family. Roles are fixed here, never chosen after a collision (B4).

| Source | Unit | Role | Owner, lane |
|---|---|---|---|
| Page body, sentences and list items (A,B) | the complete text a visitor reads: split as today, with the text of inline code kept inside its sentence, and the text of a raw HTML block read as paragraph text (C12). Dossier rows left out as today | body-sentence | writer, content |
| Page body, h2 to h6 | each heading once per page | heading | writer, content |
| Page body, table cells (A,B) | each cell | prose | writer, content |
| Meta description | the field | prose | writer, content |
| Chrome fields from `chromeStrings` | each field | chrome | writer, content |
| Home display headline | the field | heading | writer, content |
| Home display lines | each line | prose | writer, content |
| Photo alt text of a non-decorative entry | the field | prose | writer, photo |
| Design package: headings in templates and chrome | each element | heading | writer, design |
| Design package: every other element text, button and link text included (handoff review 1b), shown or spoken attributes (`alt`, `title`, `aria-label`, `placeholder`), text in the logo | each sentence, and a trailing part with no sentence end as its own unit | prose | writer, design |
| Page titles from the sitemap, business name, contact field labels, provider names, anchor text | the value | heading or label | plan |
| Text the renderer writes itself | not collected | | renderer |

- R7, plan-made text inside a package (A,B). Text a binding puts into a template is not a package literal and is never a package entry. A contact form label is plan-owned when it sits in a slot the plan's contact field profile fixes, as `checkContactForm` identifies it. Equality with a plan value alone changes nothing: a designer heading "Contact" is writer-owned even when the site has a page titled "Contact".
- R8, marks (C8, 4a) (A,B). A mark applies by role as well as by source and field. A body sentence is exempt, as today, when it equals a mark of its own page: a section-root title, the page's own title, a supplied fact, an evidence quotation, a topic-binding passage, a claim-binding claim, one of the page's own headings. A dossier row in a ranked list is left out as today. A body heading is exempt only when it equals a section-root title of its own site, as today. The sentence marks are never applied to headings. A home display field is exempt when it equals the `claim` of a binding in its own `claims` that the existing display validation accepted. Meta descriptions, alt text and package text carry no marks and get no exemption. An evidence file that exists and cannot be parsed is an input failure, never an exemption.
- R9, site modes (C9, C10). `archived` and `aborted`: not compared. `live`, `handed_off`, `tearing_down`: `cycle-pages` when `openCycleSite` returns an entry for the site, else `read-only`. Any other state: `writable` when the site is in `affectedSites`, else `read-only`. `affectedSites` does not change.
- R10, required sources (B7, C5). For a `read-only` or `cycle-pages` site in `live`, `handed_off` or `tearing_down`, every source its renderer consumes is required: the site was built from them. For every compared site, a body file of a page in its content manifest is required. A required source that is missing or cannot be parsed gives one `InputFailure`. Content verify then ends as a halt that names each site and file, writes no repair and writes nothing under any peer. A late source (home display, photos, design package) of a site that is not yet built is compared when it exists and is never required here.
- R11, the early result (B1). Content verify's output lists the source families it compared and says the closing comparison is the build's. It never says the network is clean.
- R12, the guard (criterion 8) (A,B). For each typed input the renderer reads text from, the module holds one declaration checked against a recursive type: every field of the input type needs a declaration, and a field that is an object or a list of objects needs one for each of its own fields, down to the plain values. A declaration is a text source of the table above, `not text` with a one-line reason, or `opaque` for a field typed `unknown` or as an open record. The types are `SiteInputs`, `SitemapPage`, `PageSource`, `ChromeJson`, `HomeDisplay` with `HomeDisplayField` and its claims, `PhotoEntry` and `SitePackage`, each with its nested shapes. A field added at any depth without a declaration fails `skills:typecheck`. Observations O3 and O7 showed this on scratch files: a missing top-level field exits 2, and a `subtitle` added inside `HomeDisplay.headline` with no declaration exits 2. Limits: `SiteInputs.persona` is an open record, so a new persona field is not caught, and persona values are plan-owned and never carry. The type check covers typed inputs only. Which HTML elements and attributes of a package are read is the rule in R6, proven by its own cases, not by types.

State the change alters, its consumer and the decision:

- The copy-review evidence document. Consumer: `collectCopyEvidence` in `verify-network.ts`, whose `evidence_sha256` binds an accepted copy review (`bound_evidence_sha256`). It serializes the site list with `read_only`, and per page `headings`, `opening_paragraph`, `client_mentions`, `heading_sequence` and `exempt_sentences`. Decision: this document, its site list and its inputs do not change. `collectPageCopy` and the peer set passed to `collectCopyEvidence` keep today's output, with inline code text dropped as today. The comparison reads its own complete units (R6). The site modes of R9 apply to the repeat comparison only (criterion 10). (A,B)
- Which sites receive repeat findings. Consumer: `main` in `verify-network.ts` checks every manifest page of every affected site today. Decision: R9. A `live` site with no update cycle stops receiving repeat findings. Its other checks (`checkPage`, `checkChrome`, `checkHomeDisplay`) are unchanged.
- A peer with unreadable files. Consumers: `collectPeerCopy` returns null or a smaller surface, and the tests 'cross-site repeat: a peer with a missing content dir is skipped without halt' and 'criterion 2: a peer with missing content contributes no headings and receives no repair' assert exit 0. Decision: R10 and B8.
- Finding codes. Consumer: `ITEM_KIND` maps a code to the repair item kind, and an unmapped code is blocked at emit. Decision: `cross_site_sentence_repeat`, `cross_site_heading_repeat` and `chrome_copy_repeat` stay for the units they cover today. The new body units use `cross_site_sentence_repeat`. Meta description and home display carriers get new codes, each mapped to the item kind that can rewrite that field.
- The chrome repeat record (`ChromeRepeat`, the `chromeRepeats` map). Consumer: `repairBrief`. Decision: the collector's chrome groups fill it as `chromeRepeatFindings` does today.
- The stand-down when no site is affected. Consumer: the `sites.length > 0` block in `main`. Decision: unchanged (B7).

Exclusions, with their owner:

- `checkChromeRepeat` in `test-audit-satellite-network/scripts/chrome-repeat.ts`, the rendered audit's own chrome check: unchanged. `isRepeatable` there stays the one definition of the chrome length rule, and the collector calls it.
- The rendered audit's similarity scores and the model copy review: unchanged (scope 3a).
- The draws, `build-pools.ts` and `PLAN_DRIFT`: unchanged (scope 1a).

`Open for the plan:`

- The module's path and how it avoids an import cycle with `verify-network.ts`, which holds `positionedPageSentences`, `rankedDataRows` and the mark collection today. The body unit rules move or are imported. They are never copied.
- The comparison key. Bodies use `normalizeSentence`. Chrome uses `normalizeChromeString`. Chrome against chrome must group as today, and the existing chrome cases are the guard. Whether one key serves both, or a chrome entry carries both keys, is checked against the two functions.
- How one sentence reader gives both outputs: today's, for the evidence document, and the complete one with inline code and raw HTML text kept, for the comparison. Two separately kept splitters are not allowed. The complete output must still carry the list positions `isDossierRow` needs. (A,B)
- Which result of the existing display validation (`homeDisplayFieldErrors` in `home-display.ts`, `assertFieldClaimCoverage` in `content-weaver-contract.ts`) says a display field's claims were accepted, for R8. (A,B)
- The file and field the renderer reads each page's meta description and title from (`collectSources` in `site-dist.ts`), which the entries must name. Content verify checks `evidence.meta_description` today.
- Whether the collector calls the renderer's own loaders (`loadSiteInputs`, `loadPhotosFile`, `parseSitePackage`) or reads the files itself. `loadSiteInputs` halts on inputs that do not exist yet at content verify, and its preconditions there are unchecked. A site pinned to an older renderer consumes fewer sources (`homeDisplay` is null on a site with no package).
- Which pages a cycle's ideas write (C10). `UpdateIdea` kinds `new_article`, `refresh`, `internal_link` and `outbound_authority` carry `slug`, and `dilutor_refresh` carries optional `slugs`. `internal_link.target_slug` is linked to, not written. An existing helper that lists a cycle's written pages is reused when one exists.
- For a site that is neither writable nor in one of the three read-only states: which record says its content was accepted, so that R10 can require it (candidates: the content manifest, the body binding record in `satellite-network/lib/body-binding.ts`).
- The proper-noun exemption of B9: which existing function supplies a page's proper nouns at content verify. `buildPageProperNounAllowlist` in `assemble-page.ts` is the candidate, and its preconditions at content verify are unchecked.
- The names of the new finding codes and their `ITEM_KIND` item kinds. `meta_description_missing_or_invalid` maps to `review` today.
- Which elements of a package count as a heading, and how package text is read. `packageSentences` in `site-design.ts` returns nothing for a heading with no sentence end, which is the measured gap. It is not reused as is.
