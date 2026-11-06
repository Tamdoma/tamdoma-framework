# Territory Map: dossier-row-repeat (Seat D)

## Systems Lens (Lock 1a) & Relation to #558 (Lock 3a)
- **Stocks**: `inputs.dossier` (`00-network/providers.json`: `client`, `geographies[].target_city`, `providers[].{name, city.value}`, `ranking.order`), per-page `ranked_window` (`{start, length}`), committed page bodies (`04-content/pages/<slug>.md`), per-page `exemptNorms` and `CollectedPage.sentences` (`verify-network.ts`), and `00-network/copy-judgment-state.json` (`COPY_CYCLE_ROUNDS_BOUND = 2`).
- **Flows**: `rawPageSentences` parses Markdown via `PROSE_MARKDOWN` (`markdown-it`), collecting every `inline` token inside `paragraph_open`..`paragraph_close` (including tight/loose `<ol>`/`<ul>` items) and splitting with `sentence-splitter`; `collectPageCopy` normalizes via `normalizeSentence` and sets `exempt: exemptNorms.has(norm)`; `repeatFindings` emits `cross_site_sentence_repeat` for any non-exempt `norm` on 2+ sites (affected + peers); `repair-paragraphs` rewrites rows until `COPY_CYCLE_ROUNDS_BOUND` halts at `VERIFY_COPY_BOUND`.
- **Broken loop**: Shared-city rankings and overlapping windows force multiple sites' `topn_list` pages to print the same providers, while `page-kind-topn_list.md` (`Rank-item link rule`) forbids non-client links, numbers, dates, and credentials in rank-item lines (`1. ...`), restricting compliant rows to provider identity + location. Counting shared data rows as authored prose turns the balancing repair loop (`verify -> repair-paragraphs -> verify`) into a goal-seeking loop with an unreachable goal: workers cycle through `Name (City)` -> `Name (Street)` -> `Name, based in City` -> `Name (City)` and exhaust `COPY_CYCLE_ROUNDS_BOUND`.
- **Relation to `ranked-opening-run` (#558)**: Leaf `ranked-window-assignment` is already merged to `main` (`6f4a47a215`). This chart does **not** depend on it and is **not** solved by it: `assignRankedWindows` (`ranked-window.ts`) assigns 3–5 item windows with distinct openings where feasible, so interior ranks (e.g., ranks 2–5 across `1..5` and `2..6`) and short orders still overlap across sites, and existing networks keep fixed/printed windows (`rankedInventory`).

## 1–2. Material Forks, Picks, Costs, and What Each Could Break or Invite

### Fork 1: How does verify distinguish ranked-list dossier data rows from authored copy?
- **1a (Pick — Structural `<ol>` + dossier-record predicate)**: Inside `ordered_list_open`..`ordered_list_close` on a site with a `DossierGeography`, a list-item text (checked on the full `inlineProse(token)` before `sentence-splitter`, and per split sentence) is dossier data — excluded from authored sentences — iff its `normalizeSentence` form equals a geography provider's normalized `name` alone or `${nameNorm} ${connector ? connector + ' ' : ''}${cityNorm}` where `cityNorm` is `normalizeSentence(provider.city.value)` or `normalizeSentence(geography.target_city)` and optional `connector` is in `{'in', 'at', 'of', 'from', 'based in', 'located in'}`.
  - *Reason*: Satisfies Locks 1a, 3a, 7a. Records (`providers.json`) and `<ol>` structure decide together. Because `normalizeSentence` strips `\p{P}+` (`()`, `,`, `—`, `&`, `.`), `${nameNorm} ${cityNorm}` matches `Name (City)`, `Name, City`, and `Name — City` with zero regexes, and `based in` matches #561's round-3 rows. Authored sentences outside `<ol>` (even `"Ward Dean, MD is based in Pensacola."` in a paragraph) and authored blurb sentences inside `<ol>` (`"2. Valley Comfort posts a 4.6 rating..."`, `"1. First step here."`) remain checked.
  - *Cost / breaks / invites*: Carries a small closed set of location connectors; does not strip street qualifiers from `provider.facts` (`"Name (Plantation Rd)"`) if two sites ever write the exact same street qualifier.
- **1b (Drop all `<ol>` items in `rankedListItems(root, order)` on `topn_list` pages unconditionally)**:
  - *Reason*: No connector set; also ignores street-qualified rows.
  - *Breaks / invites*: Violates Lock 3a whenever writers put full prose blurbs inside `<ol>` items (as `best-tucson-hvac.body.md`, `topn_list.body.md`, `one-client-link-e2e-runner.ts`, and `verify-network.test.ts` do); invites writers to hide repeated multi-sentence claims inside `<ol>` items unchecked.
- **1c (Add provider name/city permutations to `exemptNorms` in `collectPageCopy`)**:
  - *Breaks / invites*: Violates Lock 1a (new exemption list) and Lock 3a (exempts matches in body paragraphs outside `<ol>`). Also mutates `page.exempt_sentences` in `00-network/copy-evidence.json` and `judgedEntryOf(page)`, changing `evidence_sha256` (`HALT: COPY_VERDICT_STALE`) and voiding bound `accept` decisions in `copy-judgment-state.json` via `copyBindingMatches` (breaking Lock 7a).
- **1d (Minimum word/token length floor in `rawPageSentences`)**:
  - *Breaks / invites*: Rejected by Lock 1a and #428 (`prose-sentence-split`); fails on #561 (`"Living Waters Regenerative Medicine Center (Gulf Breeze)"` is 7 words) while blinding the gate to short repeated prose sentences.

### Fork 2: Where in `collectPageCopy` are dossier rows excluded (`copy-evidence.json` stability under Lock 7a)?
- **2a (Pick — Exclude dossier rows from `CollectedPage.sentences` fed to `repeatFindings`, keeping `pageSentences(body)`, `client_mentions`, and `exempt_sentences` unchanged)**:
  - *Reason*: `CollectedPage.sentences` is read only by `repeatFindings` (`verify-network.ts`) and is absent from `copy-evidence.json` and `judgedEntryOf(page)`. Keeping `client_mentions` and `exempt_sentences` unchanged keeps `evidence_sha256` and `judged_entry` byte-identical on existing networks, so a stored `copy-verdict.json` and consumed `accept` decisions in `copy-judgment-state.json` pass on the next verify run without `COPY_VERDICT_STALE` or voided accepts (Lock 7a). Preserves `pageSentences` / `aboutSentences` for `[...marks, ...headings].flatMap(pageSentences)` and existing unit tests.
  - *Cost / breaks / invites*: A bare client row in `<ol>` still appears in `client_mentions` in `copy-evidence.json`.
- **2b (Filter dossier rows before `client_mentions` is computed)**:
  - *Reason*: Removes bare client roster rows from `client_mentions`.
  - *Breaks / invites*: On an existing network whose `topn_list` page has a bare client roster item, `client_mentions` changes, mutating `evidence_sha256` (`HALT: COPY_VERDICT_STALE`) and voiding bound `accept` decisions in `copy-judgment-state.json` (breaking Lock 7a).

### Fork 3: How does `collectPeerCopy` get geography records without a second derivation (Lock 1a)?
- **3a (Pick — Pass `inputs.dossier` into `collectCopyEvidence` and share one `siteGeography(config, dossier, siteId)` helper across `loadSite` and `collectPeerCopy`)**:
  - *Reason*: `loadInputs` already loads `inputs.dossier`; `loadSite` already resolves `site.geography`. Passing `inputs.dossier` into `collectCopyEvidence` deletes the redundant `clientName` parameter, shares one lookup with `loadSite`, and filters dossier rows on read-only ledger peers too.
  - *Cost / breaks / invites*: None (internal signature change).
- **3b (Filter only on affected `sites` via `site.geography`, leaving `collectPeerCopy` untouched)**:
  - *Breaks / invites*: When a read-only peer and an affected site share a city ranking, the peer's unfiltered row plus the affected site's row still reaches `group.bySite.size === 2` in `repeatFindings`, flagging the affected site.

## 3. Practitioner Questions, Pitfalls, and External Operations
- **Pitfall 1 — `sentence-splitter` splits dotted credentials before `(City)`**: Verified via `bun -e`: `aboutSentences("2. Ward Dean, M.D. (Pensacola)")` returns `["Ward Dean, M.D", "(Pensacola)"]`. If the dossier-row check runs only *after* `split()`, `"(Pensacola)"` survives as `"pensacola"` and flags across sites. Check the whole `inlineProse(token)` inside `ordered_list_open`..`ordered_list_close` before `split()`, and per split sentence when the item has multiple sentences.
- **Pitfall 2 — `cross-site-copy-rule.test.ts` verbatim lockstep**: `cross-site-copy-rule.test.ts` asserts every `- ` bullet in `subroutines/shared/cross-site-copy-rule.md` (`## Rule` and `## Exempt matches`) appears verbatim in `kit/quickref.md` and `subroutines/phases/verify.md`. Keeping the fix in `verify-network.ts` avoids touching the rule file.
- **External operations**: None. `verify-network.ts` is a pure local Bun script over filesystem artifacts; proofs run via `bun test .claude/skills/write-satellite-content/test/verify-network.test.ts`.

## 4. Evidence (All read 2026-11-05)
- **Operator / Intake**: `issues/chart/dossier-row-repeat/INTAKE.md` (`## Observation`, `## Expected behavior`, `## Source: operator door pane t3k`); `issues/chart/dossier-row-repeat/forks/signposts.md` (`## Taken`).
- **Better-than-training (inspected code & tests)**:
  - `.claude/skills/write-satellite-content/scripts/verify-network.ts`: `loadInputs`, `loadSite`, `rankedInventory`, `checkPage`, `inlineProse`, `rawPageSentences`, `pageSentences`, `collectPageCopy`, `collectAffectedCopy`, `collectPeerCopy`, `collectCopyEvidence`, `repeatFindings`, `judgedEntryOf`, `copyBindingMatches`, `applyCopyDecisions`, `main`.
  - `.claude/skills/_shared/libraries/sentence-normalize.ts`: `normalizeSentence`.
  - `.claude/skills/_shared/libraries/ranked-list.ts` (`itemProvider`, `rankedListItems`) & `ranked-window.ts` (`assignRankedWindows`, `checkRankedList`).
  - `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` (`DossierGeography`, `rankItems`, `assertClaimBindings`, `maskProviderNames`, `assertPageLinks`, `buildReviewProperNounAllowlist`) & `assemble-page.ts` (`assemble`).
  - `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-topn_list.md` (`## LLM Template`), `repair-paragraphs.md` (`## Item resolutions`), `subroutines/phases/verify.md` (`### 1. Collect`, `### 2. Judge`), `subroutines/shared/cross-site-copy-rule.md`, `test/cross-site-copy-rule.test.ts`, `test/verify-network.test.ts`.
  - `issues/closed/ranked-opening-run/ranked-window-assignment/design.md` & `state.yaml`; `issues/closed/local-verify-parsers/prose-sentence-split/design.md`.

## 5. Fog
- Whether `dr-v-wellness-2026-11` on disk currently carries any round-2 street-qualified row (`"Ward Dean, MD (Plantation Rd)"`) on two sites simultaneously (requiring repair or fact-noun matching) or only on one site (`bySite.size === 1`, no repeat finding) while the multi-site collisions are `Name (City)` and `Name, based in City`.
