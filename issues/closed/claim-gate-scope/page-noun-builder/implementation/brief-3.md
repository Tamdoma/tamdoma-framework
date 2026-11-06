# U3 assemble-page

## 1. Goal

Assembly uses the shared noun scan and shared builder: `unknownProperNoun` and its local helpers are deleted from `assemble-page.ts`, heading lines are no longer downcased into the scan, and the page allowlist gains dilutor/citation/region inputs from records beside the site ancestor. Plan decisions D1, D6, D7.

## 2. Numbered acceptance criteria

1. `unknownProperNoun` is imported from `./content-weaver-contract` (U1 exports it with `skipHeadings` default true). The local copies of `unknownProperNoun`, `escapeRegExp`, `stripLinks`, and the downcased-heading workaround (the `headingLines` set + `line.toLowerCase()` mapping in `assemble`, ~lines 385-390) are deleted. `findBodyHeadings` import stays only if still used — `findBodyH1s` is used for the `body_h1` finding; check imports after the deletion.
2. `properNounAllowlist` in `assemble` becomes `brief.proper_noun_allowlist` ∪ `buildReviewProperNounAllowlist(brief.provider_context, {})` (existing) ∪ topic-fact publishers (existing) ∪ `buildPageProperNounAllowlist(brief.proper_noun_allowlist, brief.title, {}, topicPublishers, { dilutors, citations, regions })` — i.e. the old union extended with the rebuilt names so a stale baked brief still passes (dedup by Set).
3. `dilutors` = `brief.dilutors` (type `{ url: string; title: string }[]`, already on the brief). `citations` = `readPlanCitations(join(networkArtifactRoot, '00-network', 'citations.json'))` guarded by `existsSync` — absent contributes `[]`. `regions` = `siteRegionNames(config, siteId)` where config is read from `networkConfigPath(networkId)` guarded by `existsSync` — absent contributes `[]` as `regions`.
4. `networkArtifactRoot`/`networkId`: after the existing `04-content` ancestor walk, `siteRoot = dirname(contentDir)` and `networkId = basename(dirname(siteRoot))` — the artifact root is the parent dir of the site dir. `networkConfigPath(networkId)` from `workspaces/seo/satellite-network/lib/network-paths` resolves under the spec root; in tests `runMain` binds it to the fixture. Config JSON parse: `JSON.parse(readFileSync(...))` as `SatelliteNetworkConfig`; absent file → regions `[]`. Wrap nothing extra: a present-but-invalid config throws through the existing `assemble` try/catch into stderr exit 1 — acceptable (the same as any other corrupt artifact) but do not add a targeted error.
5. `bun test --isolate ./.claude/skills/write-satellite-content/test/assemble-page.test.ts` green, including the new `page-noun-builder allowlist inputs` describe (~line 270): the first test writes `00-network/citations.json` and a `satellite-network-config.json` under `<root>/.spec/workspaces/seo/satellite-network/<networkId>/` where `networkId` is `basename(root)` — the layout section 4 describes must read exactly that.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` — `unknownProperNoun`/helpers (217-238), allowlist union (320-330), `04-content` ancestor walk (333-341), per-paragraph scan (383-396), imports.
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — `unknownProperNoun`, `buildPageProperNounAllowlist` named arg (U1).
- `.claude/workspaces/seo/satellite-network/lib/network-paths.ts` — `networkConfigPath`.
- `.claude/skills/_shared/scripts/site-draws.ts` — `readPlanCitations`.
- `.claude/skills/write-satellite-content/test/assemble-page.test.ts` — `writeNetworkRecords` (~277) and the three new tests (~270-345); `runMain` binds `repoRoot` so `networkConfigPath` resolves into the fixture `.spec`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

File: `.claude/skills/write-satellite-content/scripts/assemble-page.ts` only.

- Imports: `unknownProperNoun`, `buildPageProperNounAllowlist`, `buildReviewProperNounAllowlist` from `./content-weaver-contract`; `readPlanCitations` from `../../_shared/scripts/site-draws`; `networkConfigPath` from `../../../workspaces/seo/satellite-network/lib/network-paths`; `siteRegionNames` from `../../../workspaces/seo/satellite-network/lib/pool-paths`; `type SatelliteNetworkConfig` from `../../../workspaces/seo/satellite-network/scripts/satellite-ledger`. Remove now-unused imports/helpers.
- Inside `assemble`: after `contentDir` resolves, derive `siteRoot`, `networkId`, then `citations` and `regions` per criteria 3-4, then compute `properNounAllowlist` per criterion 2 (topicPublishers = `(brief.topic_facts ?? []).map((f) => f.publisher)` — reuse the existing expression).
- Paragraph loop: call `unknownProperNoun(para, properNounAllowlist)` unchanged; delete the heading-downcase mapping so `sessionParas = paragraphs(sessionBody)`.
- Keep `EMPTY_GEOGRAPHY` and `paragraphs` exports (verify-network and home-display import them).

Chunks that must land first: U1. Owned path: `assemble-page.ts`. Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not edit tests; red/wrong returns a mismatch. Reason: planned tests are A's. Exception: none.
- Do not keep the downcase-heading hack — the shared scan owns heading judgment. Reason: criterion 4 of the leaf; keeping it makes heading names flag. Exception: none.
- Do not make absent `citations.json` or config an error; design 8a: absent file contributes nothing. Reason: a fixture or real site without a spec config must still assemble. Exception: none.
- Do not pass `skipHeadings` at assembly call sites — default true is assembly policy. Exception: none.
- Do not remove `EMPTY_GEOGRAPHY`/`paragraphs` — imported by siblings. Reason: compile. Exception: revised brief.
- Restating: mismatch over test edits; shared scan owns headings; absent records contribute nothing; keep sibling-needed exports — exceptions only via revised brief.

## 6. Ordered steps

1. Delete local `unknownProperNoun`, `escapeRegExp`, `stripLinks`; retarget imports (criterion 1).
2. Record loading + `properNounAllowlist` union (criteria 2-4).
3. Paragraph loop: drop heading downcase (criterion 1).
4. Run the targeted test file (criterion 5). If `page-noun-builder` cases fail on record lookup, recheck the `networkId`/`networkConfigPath` derivation against `writeNetworkRecords` in the test.

Advisory: 1 file, under 20 turns.

## 7. Commands

- `akrogon run-check --name u3-assemble -- bun test --isolate ./.claude/skills/write-satellite-content/test/assemble-page.test.ts`

## 8. Done-when, evidence and report

All section-2 criteria met and the command green (cite `check <label>: <exit> <path>`). Commit `assemble-page.ts` on the detached HEAD, e.g. `feat(page-noun-builder): assembly uses shared scan and record inputs`; no test file → no Test-Change trailer.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
