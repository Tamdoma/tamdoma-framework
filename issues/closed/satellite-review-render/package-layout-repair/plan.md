# Plan: package-layout-repair

`kind: design` findings carry `{url_path, failure}` (no `heading`), cite a package file or selector per the rubric's new ownership rule, and route to the design-request merge at any site count. A one-site verify accepts the comparison's `skipped` status (below `network_comparison_min_sites` there is nothing pairwise to check) and runs the same merge with no judged pairs. `page_content`/`photo` halts still run before any merge write; `source: "network-variety"`, halt order, and pair behavior stay.

## Read-first

- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` — owned. `rerunComparison` :148 (non-`pass` halts before reviews are read); `designFindings` reason text :667; `mergeVarietyFindings` :470 (pair + finding merge); the `siteIds.length >= 2` block :686-815 (variety file gate, merge call, request/blocked writes, p2_coverage); `designRepairs`/`designedSiteIds`/`sameDesignNamed` :680-684; acceptance loop :846.
- `.claude/skills/_shared/libraries/satellite-review-records.ts` — owned. `ReviewFinding` design variant :60; `parseFinding` design branch :352-360 (reads only `url_path`/`heading`/`failure` by name — extra keys already ignored).
- `.claude/skills/_shared/libraries/site-review.schema.json` — owned. Findings `anyOf` design branch requires `url_path`,`heading`,`failure`.
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` — owned. Step 2 heading-leak bullet :66; Step 3 findings-map table :88.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — owned. Fixture boundary: `stageReviewNetwork` :2226, `writeFreshSiteReview` :2124 (P1 per capture → menu-open/measured checks satisfied), `varietyReviewSite`/`varietyCycle`/`varietyFindingsFixture` :5356-5384, `expectVerifyHalt` :2243. Comparison on one site returns `overall_status: skipped` (audit-core :879-890, `INSUFFICIENT_SITES`).
- `.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts` — owned. `mergeReviewFindings` unit halts; rubric-token test :245-268 is the pattern for criterion 5.
- `.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts` — owned. `parseSiteReviewValue` design case :60; `mergeVarietyFindings` routing cases :152-191.
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` — owned doc: step 2 "anything but pass halts", step 5, merge item 4, gate-hold `spec_path` literals, halt list `INSUFFICIENT_SITES`.
- `.claude/skills/test-audit-satellite-network/SKILL.md` :54 — owned doc line (envelope non-empty for named/blocked pairs).
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` :430-463 — read-only: consumes only `reasons` from `design-review-request.json`; existing test `design-prep.test.ts` "a first review request emits a repair unit keeping the cycle with reasons" :231 proves criterion 1's second half (revision+1 repair unit).
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` :875-881 — read-only: `skipped` when `payloads.length < minSites`; never emitted for a failed comparison.

## Decisions

- **D1 — `design` finding is `url_path` + `failure`.** Schema drops `heading` from the design `anyOf` (required and properties); `ReviewFinding`'s design variant drops it; `parseFinding`'s design branch stops requiring it. The parser already reads only named keys, so a committed review file that still carries `heading` parses and normalizes away (design's open question — confirmed in `parseFinding`; no `additionalProperties` at the findings-items level, so no schema gate sees stale files). `writeSiteReview` emits only the new shape.
- **D2 — Request reason text is `${url_path}: ${failure}`.** `designFindings` in verify maps a finding to `${finding.url_path}: ${finding.failure}` (locked reason form).
- **D3 — `rerunComparison` accepts `pass` and `skipped`.** `skipped` means `payloads.length < network_comparison_min_sites`: the comparison completed with nothing pairwise to judge (audit-core :879). `blocked`/`fail` still halt with the comparison's own `halt_code`. This is required for criterion 2 — a one-site network reaches the merge only if the rerun's skipped status does not halt. Design names no comparison change; this is the minimum change that admits the locked one-site behavior.
- **D4 — The merge and its request/blocked writes run at any site count; only the variety-file legs stay gated at two or more.** `mergeVarietyFindings(findings: VarietyFindings | null, sites, designFindings)`: `null` means no judged pairs (design's open question — one merge, no second rule). Inside `siteIds.length >= 2`: findings file existence/parse/coverage/staleness, the `sameDesignNamed` additions from pairs, the `p2_coverage` synthesis. Outside: `designedSiteIds`, `mergeSites`, the merge call, `writeJsonAtomic` of `design-review-request.json` + the `homepage-design-blocked.json` keyed merge, `designRepairs`, and `designFindings` keys seeding `sameDesignNamed`. `mergeReviewFindings` still runs first (halt order locked).
- **D5 — `spec_path` names the record that owns the reasons.** `mergeVarietyFindings` outputs carry `spec_path`: a request/blocked row created by a design finding names `<site>/08-review/site-review.json`; a row created by a pair names `08-review/variety-findings.json` (unchanged for every existing case). A request folded by later pairs keeps the spec of the pass that created it; a blocked row appends reasons under its creator's spec. The disk `homepage-design-blocked.json` row keeps `{site, revision, reasons, at}` — `spec_path` is stripped before the file write.
- **D6 — The rubric states the ownership rule verbatim per Q2.** `rendered-satellite-review.md` Step 2's heading-leak bullet is replaced by the locked rule: `design` when the finding's evidence names the package file or selector (template, `chrome.html`, `site.css`) causing a P1 failure on a package site; wrong words stay `page_content` or `chrome`; a bad photo entry stays `photo`; a defect owned by anything else (renderer menu script, measurement) or with no identified owner stays `page_content`, the operator stop. Step 3's design row fields become `url_path`, `failure` (names the package file or selector plus page kind, state, and capture evidence) — `heading` removed.
- **D7 — Docs updated one line each.** `rendered-review-verify.md`: step 2 names `pass`/`skipped`; step 5 and merge item 4 state the merge runs at any site count with the variety file consumed only at two or more; gate-hold `spec_path` literals name the two values; the halt list drops `INSUFFICIENT_SITES` (the rerun accepts it). `test-audit-satellite-network/SKILL.md` :54 names design findings beside named/blocked pairs. `design-satellite-homepage` docs need no line (request shape unchanged).
- **D8 — Conflict noted, no action:** B's locked dissent wanted design requests written before the content/photo stop; the design keeps the stop first. `mergeReviewFindings` runs before the merge writes, so a `page_content`/`photo` halt leaves no request file — T-e2e-5 pins this.

## Interface changes

- `site-review.schema.json`: design `anyOf` requires `url_path`,`failure`; `heading` property removed.
- `satellite-review-records.ts`: `ReviewFinding` design variant `{kind:'design', url_path, failure}`; `parseFinding` drops the `heading` require.
- `verify-rendered-review.ts`: `mergeVarietyFindings` first parameter `VarietyFindings | null`; its return adds `spec_path` on request values and blocked rows; `rerunComparison` accepts `skipped`.
- `run-fixtures.ts` / test files: `ReviewSpec`/`ReviewFinding` fixtures use the heading-less design shape.

## Condition check (decisions vs done-criteria)

- C1 "a design finding without `heading`": D1's schema write gate could still reject the new shape — T-parse-1 (parser) and the e2e staging (real `writeSiteReview`) both show red pre-change.
- C1 "instead of halting": the only halt paths on a design-only failed review are `mergeReviewFindings`' page_content/photo/REVIEW_FINDINGS_MISSING legs — design findings pass all three and reach the merge; T-e2e-1 asserts the request and envelope entry, and `spec_path` names the site review (D5) since no pair file exists for the finding's evidence.
- C2 "one-site network": D3 could wrongly accept a real comparison failure — traced: `skipped` is emitted only when `payloads.length < minSites`, never for a failed pairwise result. T-e2e-2 proves the full path; T-merge-null proves the merge's own leg.
- C3 "one request carrying both reasons": `mergeVarietyFindings` iterates `designFindings` before `findings.pairs` — the pair folds into the finding-created request; T-e2e-3 asserts reasons order (finding first) and one pair. Blocked: `blockSite` appends pair reasons to the finding-created row; T-e2e-4 asserts both rows and spec_path.
- C4 "still halts": D4 moves request writes after `mergeReviewFindings` unchanged; a reorder is the only break D4 could cause — T-e2e-5 asserts no request file exists after the photo halt, shown red via temporary reorder.
- C5 "instructions state the rule": D6's token test checks the rubric file, not a copy — the reviewer reads the same file verify's test checks.
- Freshness/staleness conditions: unchanged — a finding-shaped review keeps the same hash bindings; legacy `heading` files parse (D1) so a stale-shaped review never upgrades to `SITE_REVIEW_INVALID`.

## Waves

- **W1-U1 (records + schema)**: `site-review.schema.json`, `satellite-review-records.ts`, `all-kind-review.test.ts`. Owns D1 + the parse cases (T-parse-1..3). Disjoint paths, no shared resource → W1.
- **W1-U2 (docs)**: `rendered-satellite-review.md`, `rendered-review-verify.md`, `test-audit-satellite-network/SKILL.md`. Owns D6 + D7. Doc-only, disjoint → shares W1 with U1.
- **W2-U1 (verify)**: `verify-rendered-review.ts`, `verify-rendered-review.test.ts`, `run-fixtures.ts`. Owns D2-D5 + T-merge-null + T-rubric + T-e2e-1..5. Depends on U1's type/parser surface and U2's rubric → W2.
- 3 units, 2 waves; W1 holds 2 units (disjoint paths, no dependency) → not serial-solo.

## Tests (all new/changed cases committed before product code)

### all-kind-review.test.ts (extends; `Test-Change:` trailer cites the design-finding cases)

- **T-parse-1** — criterion 1 shape: `design` finding `{url_path, failure}` parses to `{kind:'design', url_path, failure}`.
- **T-parse-2** — legacy tolerance: `{url_path, heading, failure}` parses to `{kind:'design', url_path, failure}` (extra key normalized away).
- **T-parse-3** — `design` finding missing `failure` halts `findings[0].failure`.
- Update the existing "kind design parses" case to the new shape (it names the heading route; the heading-only description is replaced, not deleted silently).

### verify-rendered-review.test.ts (extends; `Test-Change:` trailer cites added cases + fixture shape)

- **T-merge-null** — criteria 2/3 merge leg: `mergeVarietyFindings(null, designed, findingsMap)` routes a finding reason to a request `{reasons, pairs: [], spec_path: <site>/08-review/site-review.json}`; a spent site blocks with `spec_path` naming the site review.
- **T-rubric** — criterion 5: the rubric file names the package file or selector rule (`site.css`, `chrome.html`, `template`), the `no identified owner` stays-`page_content` clause, and the `url_path`, `failure` design fields.
- Update the design-only `mergeReviewFindings` fixture to the heading-less shape.

### run-fixtures.ts (extends; `Test-Change:` trailer cites the new verify cases)

- **T-e2e-1** — criterion 1: two-site network; site-1 designed, failed review carries `{kind:'design', url_path:'/', failure:'site.css …'}`. Verify writes `site-1/05-design-system/design-review-request.json` `{reasons:['/: site.css …'], pairs:[], source:'network-variety'}`; no request for site-2; envelope one `design` entry (`producer: operator`, `judgment: design-repair`, `spec_path: site-1/08-review/site-review.json`). Criterion 1's design-prep half is proven by `design-prep.test.ts` "a first review request emits a repair unit keeping the cycle with reasons" (cited; request file shape consumed is identical).
- **T-e2e-2** — criterion 2: one-site network (`[varietyReviewSite('site-1', true)]`, no updateCycles → all sites affected; `stageReviewNetwork` skips variety findings). Same design finding → same request file, one envelope entry, no `variety-findings.json` read.
- **T-e2e-3** — criterion 3 request half: two designed sites; site-1 fails with a design finding; a `same_design` pair `['site-1','site-2']` is judged. One request at site-1: `reasons.length === 5`, `reasons[0]` the finding text `<url_path>: <failure>`, `pairs` contains `['site-1','site-2']`, `spec_path` `08-review/variety-findings.json`; no request for site-2.
- **T-e2e-4** — criterion 3 blocked half: two designed sites both `repairs_used: 1`; site-1 fails with a design finding + the same pair. No requests; `00-network/homepage-design-blocked.json` holds a site-1 row (finding reason + 4 pair reasons) and a site-2 row (4 pair reasons); envelope two `design-blocked` entries; site-1's `spec_path` names `site-1/08-review/site-review.json`.
- **T-e2e-5** — criterion 4: two-site network; site-1 fails with a `photo` finding; a `same_design` pair names both sites. Verify halts `PHOTO_REPAIR_REQUIRED`; no `design-review-request.json` exists for either site and no envelope. (The `page_content` half is already proven by the existing case "page_content finding leaves no envelope" :3959 and the unit halts in verify-rendered-review.test.ts.)

## Criterion → observation

| # | Boundary | Before → after | Failure it catches | Proof command | Size / rerun |
|---|----------|----------------|--------------------|----------------|--------------|
| 1 | `parseSiteReviewValue` + `verifyRenderedReview` over a temp network with a hand-written review carrying a heading-less design finding; request file + envelope read back | review schema rejects the finding (no route) → request written with `<url_path>: <failure>` reason + operator design entry | #437 regression: package CSS defect halts PAGE_CONTENT with no route; reason carrying a stale `heading` field | `akrogon run-check --name c1-parse -- bun test ./.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts`; `akrogon run-check --name c1-e2e -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'design finding'` | minutes (fixture runner); rerun on verify/records/rubric change |
| 2 | same boundary, `sites` list length 1 | rerun halts `INSUFFICIENT_SITES` before any review is read → skipped comparison accepted, merge runs with null pairs, request written | one-site networks never merge design findings (brief "Why") | `akrogon run-check --name c2-e2e -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'one-site'` | minutes |
| 3 | same boundary, two sites + same_design pair + design finding | pair-only request (finding ignored or unparseable) → one request, finding reason first, pair folded; spent allowance → blocked rows, no request | finding and pair producing two requests or the finding dropped; spent sites silently re-repaired | `akrogon run-check --name c3-e2e -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'same_design pair'` | minutes |
| 4 | same boundary, photo finding + same_design pair | merge writes a request before halting → halt first, no request file, no envelope | the restructure inverting halt order and leaking a request write | `akrogon run-check --name c4-e2e -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'photo finding halts'` (+ existing page_content case) | minutes |
| 5 | `rendered-satellite-review.md` read by the rubric-token test | old heading-leak rule → ownership rule + `url_path`/`failure` fields stated | reviewer files package defects as page_content (the original bug's producer side) | `akrogon run-check --name c5-rubric -- bun test ./.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts` | seconds |

`checks` commands (`cheap`/`verify`) run at implement end and merge per the command's own flow; no criterion names a whole-suite requirement, so none is added. No model or paid stage runs in any proof — the criteria are proven at the verify-script boundary over fixture networks, so no rerun trigger names recordings or model inputs.

## Docs

- `rendered-satellite-review.md` — the reviewer instruction itself (D6).
- `rendered-review-verify.md` — pass/skipped rerun, any-count merge, `spec_path` values, halt list (D7).
- `test-audit-satellite-network/SKILL.md` :54 — envelope non-empty for named/blocked pairs or design findings (D7).

## Gap noted (not fixed here)

`.claude/skills/_shared/libraries/satellite-review-records.test.ts` is stale on this branch (23 fails: `p2` fixtures, removed `assignment` profile shape) and is wired into no `package.json` script. Out of scope; reported, not repaired.

## Deliberate-break record

- T-e2e-5 (criterion 4, halt-order condition): shown red at planning by a temporary edit that moved `mergeReviewFindings` after the design-request merge writes in `verifyRenderedReview` — `request written before the photo halt: site-1`. Discarded before the test commit (`check c4-e2e: 1`). Without the break the case is a regression guard: `check c4-e2e-reg: 0` PASS.

## Planning red record

- `check c1-parse: 1` — `implementation/check-c1-parse-1793132399270-998774.log`: 3 fails — heading-less design finding throws `findings[0].heading` (T-parse-1), legacy finding fails the `toEqual` shape (T-parse-2), missing `failure` reports `findings[0].heading` not `.failure` (T-parse-3).
- `check c5-rubric: 1` — `implementation/check-c5-rubric-1793132406603-999017.log`: 3 fails — `mergeVarietyFindings` throws `findings.pairs` on `null` (T-merge-null ×2) and the rubric lacks the ownership-rule tokens (T-rubric).
- `check c1-e2e: 1` — `implementation/check-c1-e2e-1793132409079-999196.log`: staging `writeSiteReview` rejects the heading-less design finding — `must have required property 'heading'` (T-e2e-1).
- `check c2-e2e: 1` — `implementation/check-c2-e2e-1793132487071-1001170.log`: `HALT: INSUFFICIENT_SITES: network-comparison skipped` — the rerun gates the one-site network before any review is read (T-e2e-2; finding staged through the legacy heading shape, `heading` stripped post-write).
- `check c3-e2e: 1` — `implementation/check-c3-e2e-1793132491113-1001329.log`: finding reason lands as `"/ h1: site.css hides the h1 under .nav-menu"` instead of `"/: site.css hides the h1 under .nav-menu"` (T-e2e-3; the pair+reason fold already passes).
- `check c3-e2e-blocked: 1` — `implementation/check-c3-e2e-blocked-1793132493826-1001450.log`: site-1's blocked row carries `"/ h1: site.css wraps the Menu label"` (T-e2e-4; rows, counts and no-request all pass).
- `check c4-e2e: 1` — `implementation/check-c4-e2e-1793132509923-1002023.log`: deliberate break above: `request written before the photo halt: site-1` (T-e2e-5 condition red). `check c4-e2e-reg: 0` — `implementation/check-c4-e2e-reg-1793132522713-1003196.log` PASS without the break.
