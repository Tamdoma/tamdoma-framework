# Plan: inline-claim-credit

Slot A synthesis, 2026-11-05, from `brief.md` + `design.md` (1a–5a with 2a/3a precise forms). The design's "Open for the plan" list is empty; the standing dissents (B D1 same-sentence, C citations lane, D/B pools) are recorded, not reopened.

Scope lock (design Leaf architecture): this leaf edits only the number, claim and link functions of `content-weaver-contract.ts` plus `satelliteBody`/`comparePage` in `check-review-edit.ts`. The parallel leaf `page-noun-builder` owns the noun functions (`runEntries` onward); nothing below touches them. No exported signature changes.

## Decisions

- D1 (design 1a) — Printed-number scanner. `assertNumberCoverage`'s `matchAll(/\d+(?:\.\d+)?/g)` keeps its regex; a match is skipped when the char at `index-1` is `[A-Za-z]`, or is `-` and the char at `index-2` is `[A-Za-z]`. Same skip list applies to the dossier-set membership test, so "4.9" in "4.9-star" and "190" in "190-review" (token-leading) still demand bindings while "Spa57" and "GLP-1" never produce a demand. Implemented as `printedNumbers(text): number[]`, reused for the section-credit scan (D3) so a crediting sentence's printed figure is judged by the same digit rule.
- D2 (design 1a) — Provider-name masking. Before sentence splitting, `assertClaimBindings` masks every `geography.providers[].name` and `assertFieldClaimCoverage` masks the same names in its field text, offset-preserving (each char -> space), longest-name-first, word-bounded (`(?<![A-Za-z0-9])name(?![A-Za-z0-9])`, escaped). Same call shape as the existing Source/rank-marker masks in `reviewText`. `dossierNumberSet` is unchanged: name digits never enter it (names aren't scanned there), fact numbers stay.
- D3 (design 2a precise) — Heading sections. Headings come from `findBodyHeadings` (already imported via `body-h1.ts`; ATX + setext, fences excluded) run on `prose`, which is offset-aligned with `reviewText`. A sentence is a heading sentence when its start offset is on a heading line. Its section spans that heading's line to the next heading of equal or higher level (lower-or-equal numeric level? — ATX `#`=1; "equal or higher level" = `nextHeading.level <= level`), or end of text. For a heading sentence's printed figure, `covered(entry, headingSentence)` is true when some non-heading sentence inside the section prints a number in `entry.numbers` (via D1's `printedNumbers`) and meets `sentenceCredit(entry, thatSentence)` (D4). Heading sentences never credit anything, including themselves. Credit then falls back to `sharedProviders` (page-level Source keeps crediting a heading figure, criterion 5).
- D4 (design 3a precise) — Credit form per binding. `googleForm(entry) = (provider.google_business_profile != null) && (kind is google_rating|google_review_count || binding.source_url === provider.google_business_profile.value)`. Google-form: inline anchor to `gbp.value` inside the sentence (existing `proseStart` window). Other bindings: `namesHost(sentence.text, urlHost(binding.source_url))` — printed host accepts optional leading `www.` and any case: `new RegExp(`(?<![A-Za-z0-9.:/-])(?:www\\.)?${escapeRegExp(host)}(?![A-Za-z0-9-])`, "i")`. Sentence-scoped (was body-wide `linkStripped` — deliberate narrowing per "within that sentence's own text"; a trailing `Source: maps.example.` sentence no longer credits the preceding sentence). `|| sharedProviders.has(entry.provider.name)` covers both forms.
- D5 (design 3a) — `urlHost` normalizes once: `match[1].toLowerCase().replace(/^www\./, "")`. Consumers: `websiteHostByName`, `providerByWebsiteHost`, `bindingHost`, and `assertPageLinks`' `targetHost` (now catches `[x](http://WWW.provider.example)` against the provider website). `providerByGbp`/`gbpByName`/allowedTargets keep exact-URL compare (they compare URLs, not hosts).
- D6 (design 4a) — Review-edit set compare. `satelliteBody` records `link_targets` as sorted, deduplicated targets (same key name, before-records already sort). `comparePage`'s `satellite-body` leg dedupes `before.link_targets` at compare time, so old multiset records (`["a","a","b"]`) read correctly against a deduped after. `sentinel_count` and `differ` shape unchanged; losing a target's last occurrence still produces `link_targets_changed`.
- D7 — No writer-instruction, SKILL.md or subprocess changes; 5a keeps `sharedProviders` untouched. No doc/agent file is affected (checked: subroutines' inline-attribution rules describe outcomes, not gate internals).

## Read-first

- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — `dossierNumberSet`, `claimSentences`, `assertNumberCoverage`, `assertClaimBindings`, `assertFieldClaimCoverage`, `urlHost`, `assertPageLinks`, `scanPageLinks`/`pageLinkSpans`, `sharedProviders` block (lines ~680–1140).
- `./.claude/shared/satellite-markdown/body-h1.ts` — `findBodyHeadings` (already imported).
- `.claude/skills/write-review-copy/scripts/check-review-edit.ts` — `satelliteBody`, `comparePage`.
- `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` — `PHOENIX_GEO`, `binding`, `assertCode`, `CLEAN_BODY` helpers (proof cases extend these).
- `.claude/hooks/tests/review-copy-edit.test.ts` — satellite lane CLI harness (proof cases extend).
- `.claude/skills/write-satellite-content/test/home-display.test.ts` — `homeDisplayFieldErrors`, `GEO`, `CTX` (display-field consumer proof).
- `docs/reference-index.md` — satellite fixture spine note: seed bodies are model-replay inputs, never re-run through `verify-network` in tests (checked: no fixture-network test imports it), so the sentence-scoped host rule breaks no committed replay.

## Interfaces

- Internal: `printedNumbers(text)`, `googleForm(entry)`, `namesHost(sentenceText, host)`, heading section map inside `assertClaimBindings`. `assertFieldClaimCoverage` gains the same name mask + `printedNumbers` scan (covered stays `() => true`; fields hold no headings/links).
- `check-review-edit.ts`: `satelliteBody`, `comparePage` (internal); exported `recordLane`/`compareLane` signatures unchanged.
- Callers `assemble-page.ts:661`, `verify-network.ts:693`, `home-display.ts:82` need no change.

## Waves

Every implementation unit edits a distinct product file; test files are committed by this pass before product code.

| Wave | Unit | Owns | Prereq |
|------|------|------|--------|
| 1 | U1 | `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` | — |
| 1 | U2 | `.claude/skills/write-review-copy/scripts/check-review-edit.ts` | — |

Two units, disjoint paths, no shared test resource, no ordering → wave 1 runs both (workers 1–2).

Affected docs/agents: none — writer subroutines and SKILL.mds describe outcomes, not gate internals (design 5a forbids instruction changes); code comments updated only where they describe changed rules.

## Done-criteria proofs

All proofs are existing runners (`bun test` on existing files, `akrogon run-check` wrapper). Sizes: seconds each. Rerun trigger for every row: any diff to `content-weaver-contract.ts`, `check-review-edit.ts`, or the named test file.

| # | Criterion | Observation (boundary / failure it catches) | Proof command | Size |
|---|-----------|----------------------------------------------|---------------|------|
| 1 | Name/code digits exempt; standalone/token-leading figures still fail | `assertClaimBindings` on a dossier with numbers {57,1} and provider "Perfect Med Spa 57": masked text shows no binding demand; deleting the mask or the left-neighbor rule wrongly frees a standalone 57/4.9 demand (still throws) | `akrogon run-check --name crit1-digits -- bun test ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts -t "name and code digits"` | seconds |
| 2 | Heading figure credited in-section, per binding | `assertClaimBindings` on a body whose `##` heading prints 4.9: passes only when a non-heading sentence in that section prints Alpha's rating figure with the GBP link; a 612-review sentence or a fact-sourced 4.9 binding fails the heading figure | `akrogon run-check --name crit2-heading -- bun test ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts -t "heading figure"` | seconds |
| 3 | Non-Google host credit; Google still needs profile link | `assertClaimBindings`: fact bound to `.../fleet` on `www.alphaservices.example` passes with bare/www./uppercase host in-sentence; `google_rating` of a no-GBP provider credits by host; same provider with GBP fails by host name | `akrogon run-check --name crit3-host -- bun test ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts -t "host-name credit"` | seconds |
| 4 | Review-edit compares link-target sets; old records normalize | `check-review-edit.ts` CLI on the satellite lane: moving Source links inline / a second inline link to the same target passes; a dropped target prints `REVIEW_EDIT_FINDING link_targets_changed`, exit 1; a hand-written multiset before.json (old record shape) still checks clean | `akrogon run-check --name crit4-review -- bun test ./.claude/hooks/tests/review-copy-edit.test.ts -t "link-target set"` | seconds |
| 5 | Page-level Source credit still passes; display fields share digit rules | `assertClaimBindings` on `CLEAN_BODY`-style page (Source line + heading figure, no inline credit) passes; `assertFieldClaimCoverage`/`homeDisplayFieldErrors` accept "Sunward Air57"-shaped fields, reject standalone dossier figure | `akrogon run-check --name crit5-source-display -- bun test ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts -t "source-line|display"` and `-- bun test ./.claude/skills/write-satellite-content/test/home-display.test.ts -t "display-field"` | seconds |

## Per-condition check cases (decision × stated condition)

- C1 D1/D2 vs "printing the name or GLP-1 creates no binding demand": case = assertClaimBindings passes (red at base). Red at planning: unimplemented — run recorded below.
- C1 D1 vs "standalone 57 and 4.9-star/190-review still fail": negatives throw `CLAIM_BINDING_MISSING` — green at base under the old rule only by accident (old rule also counts them); violation shown red at planning by temporary edit masking all digit runs inside names *and* dropping the dossier-set check — recorded below; edit discarded.
- C1 D2 vs "unbound standalone figure still fails": same temporary-edit red; a name-only mask can't be shown to free 57.
- C2 D3 vs "credited by same binding within that section": pass case red at base (heading figure needs same-sentence link). Negatives ("different binding of the same provider", "credit outside the section", "crediting sentence that itself lacks the credit form") are green-at-base throws; red shown via temporary edit making `covered` return true for heading sentences — recorded below, discarded.
- C3 D4 vs "within that sentence's own text": new pass cases red at base (host-in-sentence already passes at base, so the www./case variants are the discriminating cases: `WWW.`/`ALPHASERVICES.EXAMPLE` fail at base because raw `urlHost` keeps `www.`); a host named only in a *later* sentence is the narrowing regression — checked green at base, recorded.
- C3 D4 vs "Google rating still needs the profile link": host-name variant on a GBP provider throws — green at base via websiteForm host check? No: at base, host-name *passes* when host is in the body; so the negative "Google-form fails by naming host" is base-green-by-old-rule (passes, not throws) → shown red via temporary edit deleting the `websiteForm` branch (all bindings need inline link) — recorded below, discarded.
- C4 D6 vs "set instead of multiset": inline-move/duplicate-add pass cases are red at base (old record multiset mismatches). "Removes last link fails" is a green-at-base throw; red shown via temporary edit making `comparePage` skip `link_targets` — recorded, discarded. Old-record normalization: the hand-written multiset before.json + deduped after is red at base.
- C5 D2/D3 vs "page-level Source passes as before": pass case green at base already (Source crediting) — the planned regression surface is headings losing heading-internal links; the criterion-5 body covers `sharedProviders` crediting a *heading* figure; red at planning shown only for the new heading-mask interplay by the unimplemented section logic (same run as C2). Display-field cases share C1's red.

Red-run records (added after runs, citing `check <label>: <exit> <path>`):

- `check crit123-base-red: 1 .../check-crit123-base-red-1793870113117-1712084.log` — all 7 contract cases red at base (unimplemented rules; green-at-base negatives pass inside failed tests only because earlier positive asserts threw first — each is additionally violation-shown below).
- `check crit4-base-red: 1 .../check-crit4-base-red-1793870139613-1713106.log` — `before=[hollowbrook] after=[hollowbrook,hollowbrook]` multiset diff (red), multiset before-record normalization (red), Source-move (green at base, no discriminator).
- `check crit5-display-base-red: 1 .../check-crit5-display-base-red-1793870119099-1712480.log` — display digit cases red at base.
- `check viol1-no-digits: 1 .../check-viol1-no-digits-1793870165022-1713806.log` + `check viol1-display: 1 .../check-viol1-display-1793870171221-1716159.log` — TEMP edit `continue` skipping every scanned figure: every still-fail negative (standalone 57/1/190, 4.9-star, 190-review, in-section negatives, host negatives, standalone field 15) went green, showing each negative's guard (edit discarded).
- `check viol2-all-covered: 1 .../check-viol2-all-covered-1793870176878-1722752.log` — TEMP `covered = () => true`: heading negatives (different binding, outside section, formless sentence), host-name negatives (wrong host, host in later sentence), Google-form-by-host and profile-fact-by-host all went green, showing the per-binding section/identity guards (edit discarded).
- `check viol3-no-target-compare: 1 .../check-viol3-no-target-compare-1793870181252-1724129.log` — TEMP dropping the `link_targets_changed` differ: the retarget/last-link-loss case went green, showing the set-loss guard (edit discarded).

## Known limitations

- `verify-network.ts` has its own `urlHost` (already lowercases, no `www.` strip) — separate module, out of scope; it does not feed claim credit.
- Trailing `Source: host, date` prose no longer credits a prior sentence's non-Google figure (design's sentence-scope); shipped bodies using only the linked `Source: [Name](gbp)` form keep passing via `sharedProviders`.
- `namesHost` boundary lookbehind keeps `.`/`:`/`/`/`-` excluded on the left, so `sub.alphaservices.example` printed does not credit `alphaservices.example` — matching the old regex's left boundary, extended only for the `www.` option and case.
