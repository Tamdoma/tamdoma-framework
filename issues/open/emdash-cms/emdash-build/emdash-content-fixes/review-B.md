# Review B: emdash-content-fixes

Verdict: **fix**

Base: `27827b928e2781cbdd8afd4a8c354464123a72a9`
Reviewed head: `f0d5023ad6cfd22ebf9fb978dc67c34f1c929275`
Date: 2026-10-01
Phase: initial `check.review`, slot B. Debate is off. No positions/rebuttal artifacts exist. Review was blind.

## Findings

### F1: Failed served-page proofs become passing receipts

Fix. `.claude/skills/dev-build-emdash/scripts/run-content-fix-apply.ts:149-164` ignores `proof.ok`, labels the item `applied`, and copies expected strings into `servedPageCheck` without recording whether they were found. `verify-content-fix-receipt.ts:162-194` accepts that record based on shape alone.

Actual source: an approved heading edit on the real L7 fixture through the documented apply CLI. I planned `src/data/pages/home.json`, section `intro`, field `heading`, new value `Review & Proof`. Astro serves that value as `Review &amp; Proof`. The library's raw-string proof fails, exercising the CLI's actual timeout path. This also reaches the same branch as a canonical page that stays stale after a write.

Observed after the CLI's 30-second proof attempt:

```json
{"case":"failed-proof-receipt","exit":0,"output":"content-fix-apply: ok applied=1 returned=0","status":"applied","verifier":"accepted","actualProof":false,"missingPresent":["Review & Proof"],"rawPresent":false,"encodedPresent":true}
```

Consequence today: remediation coverage accepts a receipt even though its served-page proof failed. In this reproduction the visible content changed, but the claimed proof still did not pass. A stale page is equally accepted by this unconditional branch.

Hits design content-authority's requirement to prove each fix on the served page, the shared writer/checker receipt rule, and criteria 3-5. The existing negative proof tests only inspect the library result. The CLI flow test covers a successful proof and does not catch this failure.

Required repair: preserve the actual proof outcome and prevent a failed proof from becoming an applied, passing receipt. Cover the failed-proof CLI-to-verifier flow.

### F2: Stored hero fields are classified as code

Fix. `content-update.ts:480-483` requires every data fix to have a block in `record.blocks`, then assigns `owner: code` when none exists.

Actual source: the existing fixture's `src/data/pages/home.json` contains `sections.hero.heading = "Home hero heading"`. L7's `build-seed.ts:421-460` stores hero fields directly on the EmDash entry's `data`, outside `blocks`. `fill-local.ts:244-265` deliberately excludes hero from the map's block list. The page itself is mapped to EmDash.

Against a fresh, unmodified L7 fixture, planning this existing stored value produced:

```json
{"owner":"code","dataPath":"src/data/pages/home.json","field":"heading","newValue":"Updated home hero","sectionId":"hero","reason":"section not in entry map"}
```

Consequence today: a normal post-import hero copy edit never reaches REST. It is returned as code-owned even though visitors read the value from EmDash. Following the documented owner split sends it to the file path, which cannot update the imported content.

Hits the binding content-authority decision, design owner split, and criterion 6's stored-value routing. Existing tests cover a block heading and an unmapped product path, not mapped page fields outside blocks.

Required repair: resolve existing stored page fields using the live L7 model and keep them EmDash-owned. Prove a hero edit on the real fixture without changing L7's committed fixture or routing stored content into source edits.

### F3: Receipt identity loses the section/block

Fix. `verify-content-fix-receipt.ts:102-116` identifies items using only `dataPath|field`. The apply CLI also drops section/block identity from its receipt rows.

Actual source: the existing fixture has separate `intro.heading` and `story.heading` values in the same home data file. One approved content request can fix both. The real planner resolves distinct field paths, but the verifier rejects the resulting plan as a duplicate.

I planned both headings against the real map, ran the actual apply CLI, then passed its untouched receipt to the shared verifier:

```json
{"case":"two-section-headings","sections":["blocks.section_intro-home-1.heading","blocks.body_prose-home-2.heading"],"statuses":[{"status":"applied"},{"status":"returned_for_review","reason":"conflict"}],"verify":"RECEIPT_PLAN_INVALID: plan has duplicate dataPath|field"}
```

The second item's stale-revision conflict is expected under the no-retry rule and is not itself a finding. Both distinct items must still be representable in the receipt, including that returned item.

Consequence today: verification blocks a valid multi-section plan after it has already partially mutated the site. It cannot account for each approved stored value or each return independently.

Hits criterion 4's per-approved-item receipt rule and the design's field-path-by-block-key identity. Current self-tests and CLI tests never put the same field name in two sections of one page.

Required repair: preserve section/block or full field-path identity through planning, result, receipt, and verification. Check a real two-section plan whose second item returns a conflict.

### F4: Homepage canonicals on other pages are hidden from the audit

Fix. `content-update.ts:928` exempts `base + "/"` for every route, rather than only the home route.

Actual source: agency/editor SEO controls can save an existing page's canonical as the site's home URL. On the real fixture I used the supported SEO PUT to set `/about`'s canonical to the fixture origin plus `/`, read it back, then called `listSeoOverrides` with L7's real entry map.

```json
{"case":"about-canonical-home","route":"/about","canonical":"http://127.0.0.1:39601/","listed":false}
```

Consequence today: the audit omits an incorrect canonical on a non-home page. The operator receives no review row for that override.

Hits criterion 1's canonical-differs listing and the binding SEO audit rule. The existing canonical test uses a foreign URL and does not catch this same-origin homepage case.

Required repair: limit home-URL equivalence to the home route and test a non-home entry pointing at home.

## Verification evidence

- V1: `bun run test:emdash-content-fixes` passed at reviewed head. 20 tests, 0 failures, 275 assertions, 115.20 seconds. Receipt self-test passed.
- V2: `bun run hooks:parity` passed, 17 tests. `bun run contracts:verify` passed with existing backlink-skill warnings. `bun run hooks:typecheck` passed.
- V3: `bun run skills:scan --json` passed with empty violations, shape findings, regressions, tracker orphans, and scanner errors. `git diff --check 27827b928 HEAD` passed.
- V4: A temporary probe called `setupContentFixture()` with no seed patch, consuming the real write-profile/build-seed/fill-local path and generated entry map. It ran the F1-F4 operations above, including the real apply subprocesses and shared verifier. The fixture, scratch plans/receipts, servers, and temporary probe were removed after completion. No env files were opened, printed, or modified. Tokens were held in memory and not printed.
- V5: Inspected the complete changed library, CLIs, verifier, tests, spine stage, and affected skill/blueprint instructions against the plan, design, brief, and report. No changed `AREA.md` files exist. The declared new route docs and scripts exist in the worktree. No new lesson claim was made in the diff.

The report discloses its revisions-enabled pending-draft fixture variant. The unmodified L7 fixture does not support draft revisions, so that variant is useful evidence for the guard, not a claim that L7's current collections stage drafts. No additional defect is asserted for this disclosed limitation.

Spine's passing worker evidence was inspected in the report and changed test. I did not repeat the reported browser-profile contention or whole-directory environmental failures. `framework:verify` remains unrun as disclosed in the implementation report, which attributes that omission to operator scope instructions. This review does not claim a fresh pass for those commands.

## Nits and disposition

No additional nits. The four reproduced defects require repair. Request `check.fix` with verdict `fix`.
