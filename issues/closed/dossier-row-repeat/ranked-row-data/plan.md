# Plan: ranked-row-data

Design is locked (leaf A corrections accepted). Plan never reopens scope; it
names the mechanics, the proof tests and their red evidence.

## Read-first

- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — `rawPageSentences` (~L1290), `collectPageCopy`/`collectAffectedCopy`/`collectPeerCopy`/`collectCopyEvidence` (~L1376–1519), `repeatFindings` (~L1522), `loadSite` geography line (L416), `main` call site (~L2624)
- `.claude/skills/_shared/libraries/ranked-list.ts` — `rankedListItems`, `itemProvider` (finder semantics: exactly one non-`li`-nested `<ol>` whose items name ≥1 order name; provider null otherwise)
- `.claude/skills/_shared/libraries/ranked-window.ts` — `parse(new MarkdownIt({html:true}).render(body))` render recipe shared with `checkRankedList`/`printedRankedWindow`
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — `DossierGeography`/`DossierProvider` (`provider.city.value`), `parseRanking`
- `.claude/skills/_shared/libraries/sentence-normalize.ts` — `normalizeSentence`
- `.claude/skills/write-satellite-content/test/verify-network.test.ts` — fixture harness: `writeConfig`, `writeLedger`/`cycleSite`, `writeProviders`, `writeSitemap`, `writePage`, `writeLinkPlan`, `writeBriefWith`, `writeEvidence`, `writeWeaveManifest`, `writeChrome`, `writeVerdict`, `writeGateHandoff`, `runVerify`/`runVerifyOnce`, `readRepairs`; `geo8()`/`ORDER8`/`listRun` precedents at ~L6274

## Decisions

- D1. Sentence → ranked-item mapping is structural, not textual: a second `rawPageSentences`-parallel walk over the same markdown-it token stream tags every emitted sentence with `(topOlOrd, liOrd)` — ordinal of the enclosing top-level `<ol>` and the direct `li` index inside it. `topOlOrd` counts every top-level `<ol>` as the DOM `root.querySelectorAll('ol')` does: `ordered_list_open` tokens at depth 0 plus `html_block` tokens containing a root `<ol`. "Not inside `li`" mirrors `ol.closest('li ol') === null` exactly. A sentence inside a nested list maps to the enclosing outermost `liOrd`, so nested and loose items attach to their outer row.
- D2. The ranked list is found by `rankedListItems` on `parse(new MarkdownIt({html:true}).render(body))` with the site's `ranking.order` — the same finder `checkRankedList` trusts (design 2a). Its `<ol>` ordinal among top-level `<ol>`s (`found.items[0].el.closest('ol')` vs `querySelectorAll`) gives the token-side `topOlOrd`. Zero/several candidate lists ⇒ `rankedListItems` null ⇒ no exclusion. An item with `provider === null` gets no exclusion.
- D3. A sentence occurrence from a ranked item is dropped only when, for its own `liOrd`'s provider `p` and that provider's dossier `city.value` `c`, the occurrence's `normalizeSentence` equals one of `norm(p)`, `norm(p + ' ' + c)`, `norm(p + ' based in ' + c)`; or when the whole item's joined text normalizes to one of those (every split fragment then drops). `c` is the provider's own record, never `geography.target_city`.
- D4. Geography lookup is one path shared with `loadSite`: affected sites take `site.geography`; peers take `dossier.geographies.find(g => g.target_city === siteCity(config, siteId))`. Null geography ⇒ today's behavior. Exclusion runs whenever a list exists on the page, not only for `topn_list` kind (design 2a finds the list, page kind is not the gate).
- D5. `collectPageCopy` derives `client_mentions` and `exempt_sentences` from the full sentence list exactly as today, then filters data occurrences out of `sentences`. `evidence_sha256` never sees `sentences`, so a stored verdict stays valid (design 3a → done-criterion 6). `rawPageSentences` keeps its signature; the new tagged walk lives beside it.
- D6. Wiring: `main` passes `inputs.dossier` into `collectCopyEvidence`; it flows to `collectAffectedCopy` (`site.geography`) and `collectPeerCopy` (siteCity lookup). Affected and peer rows classify identically — same code path.

## Interfaces touched

- `verify-network.ts` only: new tagged sentence walk + item-exclusion helper inside the file; `collectPageCopy` gains a `geography: DossierGeography | null` parameter; `collectAffectedCopy`/`collectPeerCopy`/`collectCopyEvidence`/`main` pass it through.

## Units / waves

Serial-solo: one unit, wave 1 — all edits land in one file and one test file.

- U1 (wave 1): `verify-network.ts` product code + `verify-network.test.ts` new `describe('ranked row data exclusion')` (~6 tests). No shared test resource; `bun test` is local.

## Doc impact

- No agent/human doc affected: `subroutines/shared/cross-site-copy-rule.md` is explicitly excluded by the design; verify-network's SKILL.md describes behavior classes this change narrows, not commands.

## Criterion → observation

| # | Done-criterion | Test | Proof command | Red trigger (decision the case fails on) |
|---|---|---|---|---|
| 1 | Identical "Name (City)" / "based in" rows on two sites → no repeat finding | `identical data rows on two sites produce no repeat finding` — site-1/site-2 both affected, same ranked list body, `Name (Tucson)` forms; `runVerify` → `readRepairs` empty of `cross_site_sentence_repeat` | `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t "ranked row data"` | D3: broken if exclusion matches on text alone (a control site carries the same sentence in prose and must still flag) |
| 2 | "Ward Dean, M.D. (Pensacola)"-style dotted name judged as one data row | same test family, provider name `Delta Air, M.D.` — row `Delta Air, M.D. (Tucson)` on both sites → no finding | same | D1/D3: name normalization through `normalizeSentence` only, no pre-strip |
| 3 | Authored/wrong-city/blurb/prose/other-list/elsewhere-sentence still flag | one test matrix case per form: (a) `Rival Air leads in Tucson`, (b) row with city `Phoenix`, (c) extra authored sentence inside a ranked `li`, (d) same words in a paragraph, (e) item in a second non-ranked `<ol>`, (f) sentence on a non-ranked page | same | D2: any case that excludes outside the ranked list or the row's own provider is broken |
| 4 | No findable ranked list / no geography → today | two cases: page with no qualifying `<ol>` still collects sentences; `writeProviders(repo, [])` site keeps repeats | same | D4: exclusion without a geography is broken |
| 5 | Affected and read-only peer classify alike | ledger cycle open on site-1 only, site-2 is read-only peer; identical data rows → no finding, peer dir untouched | same | D6: peer path missing geography is broken |
| 6 | Stored verdict survives next run | test 1's rerun writes `writeVerdict` bound to the emitted `copy-evidence.json` SHA → next `runVerifyOnce` passes, no `COPY_VERDICT_STALE`, `exempt_sentences`/`client_mentions` in evidence unchanged vs a run with exclusion disabled | same | D5: any evidence-doc mutation is broken |

Observations run the real `verify-network.ts` collection + `repeatFindings`
over local fixtures — the smallest real boundary (standing design). Sizes:
seconds each; rerun trigger = edits to `verify-network.ts` or the ranked-list
libraries (model-facing inputs: none; no external operation; the fixture is
the recording replayed by the code path itself, no paid stage involved).

## Proofs at planning — red recorded

`bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t "ranked row data"` before product code:

- `identical dossier rows …` FAIL — Expected 2, Received 12: the five data rows flag like authored copy plus the Methodology heading (correct red: exclusion absent).
- `a dotted-credential provider name …` FAIL — run exits 1 with repeat findings for `Delta Air, M.D. (Tucson)` (red: dotted name flagged as copy).
- `affected and read-only peer …` FAIL — `Expected: false, Received: true` on `Rival Air (Tucson)` (red: peer data rows flag).
- `authored rows, wrong city …` and `no list / no geography …` PASS already — they assert today's behavior stays; green must hold after the change.

Per-condition cases (D2–D5): wrong-city row, provider-less item, sentence elsewhere, second non-ranked list, peer without geography — all embedded as assertions in the tests above; each fails on its decision's violation, not on a count of passing cases.

## Implemented (A, same pass — serial-solo, one unit)

- Commits: `192802daac` tests red → `68f78664dc` product fix → `9ba9c91721` test-expectation alignment (verbatim prose legitimately flags; dossier moved out of the shared helper so custom geographies stick).
- Mechanism landed exactly as D1–D6: `positionedPageSentences` tags each sentence `(olOrd, liOrd)`; `rankedDataRows` finds the list via `rankedListItems` and maps the DOM `<ol>` ordinal; `isDossierRow` excludes only occurrences inside the ranked items whose norm or whole-item norm is a dossier form for that row's provider; mentions/exempt derive before exclusion; peers get the dossier through the same `siteCity` path; `main` passes `inputs.dossier`.
- Fix during red→green: the token-side `<ol>` counter was 1-based vs DOM's 0-based `indexOf` — one-line alignment; and the list-close reset ran before `pop`, leaving a stale tag on the paragraph after the list.
- Verified: `check ranked-row-data-tests: 0` (5/5 new tests), `check skills-typecheck: 0`, full `test:satellite-content` run 740 pass / 0 fail — no regressions in the surrounding copy-floor and ranked-window suites.
- Known limit noted in code: raw HTML `<ol>` inside `html_block` advances the token counter per `<ol` tag; ambiguity falls back to keeping sentences checked.

## Implementation notes

- 2026-11-05, check.repair B, F1: restrict dossier-row exclusion in the shared `collectPageCopy` path to `entry.kind === 'topn_list'`, as locked design decision 2a requires; this supplies the page-kind boundary omitted by D4 and preserves repeat checking on other pages for affected sites and peers.
- 2026-11-05, check.fix A, F2: criterion 6 gains a dedicated case — a fixture page carrying a client data row (inside `client_mentions`) and a quotation-exempt data row (inside `exempt_sentences`), a verdict bound to the baseline `evidence_sha256`, then `runVerifyOnce` rerun asserting unchanged serialized evidence and no rebind. Red under a deliberate break that drops data rows from `client_mentions` before serialization.
