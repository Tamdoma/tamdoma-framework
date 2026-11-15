# url-rule implementation report

Base `0c542f22e91c722e74d7af2186880db557153d1a` (origin/main, unchanged at the start and end refresh, so no rebase). Committed head `947f5ef32bc7c7e37d88988f33ca4deb57e0e7ed`. Test commit `dfdc8980be` (planning). Delegated: 5 units in 3 waves, briefs 1-5.

## Grant count lines

Grant: `readiness.yaml` grants[0] (N1, operator 2026-11-12). Bound: at most 3 arch-create-ia `claude -p` sessions (local, national, keyword-intent re-record), no retry, USD 15 cap. Prior use: 0 (plan.md). Delegated to U5 (brief-5). Every session ran `claude -p --output-format json --model claude-opus-5-5 --effort medium <prompt> --allowedTools Skill` with the 19 `env_unset` variables unset, from `.temp/<name>/consumer`, through `akrogon run-check`.

- L1 (before launch): arch-create-ia session `url-rule-local`, bound 3, count so far 0, this launch is 1 of 3, unit U5. Outcome: `check u5-url-rule-local: 0 .../check-u5-url-rule-local-1794627355419-1095459.log`. Session `92b97b90-42ac-4e26-9953-74a91196aa15`, archived revision `639df5220e`, 125.7 s, USD 1.04, child model `claude-opus-5-5` (41 of 41 fields). Used 1 of 3, USD 1.04 of 15.
- L2 (before launch): arch-create-ia session `url-rule-national`, bound 3, count so far 1, this launch is 2 of 3, unit U5. Outcome: `check u5-url-rule-national: 0 .../check-u5-url-rule-national-1794627526104-1100342.log`. Session `57f28dfc-b0fd-4d5a-8d22-66b7301ad9bf`, revision `ba52aaff7f` (tree identical to lane `140a36426f`), 123.8 s, USD 1.02, child `claude-opus-5-5` (35 of 35). Used 2 of 3, USD 2.06 of 15.
- L3 (before launch): arch-create-ia session `keyword-intent` re-record, bound 3, count so far 2, this launch is 3 of 3, unit U5. Outcome: `check u5-keyword-intent: 0 .../check-u5-keyword-intent-1794627727548-1108530.log`. Session `49902658-bbac-474f-ab67-5d6fe60e8be0`, revision `0827a241ce` (tree identical to lane `4e6fa40876`), 168.3 s, USD 1.20, child `claude-opus-5-5` (43 of 43). Used 3 of 3, USD 3.26 of 15.

None of the three child transcripts reads `url-rule.test.ts`, `keyword-intent.test.ts` or the three fixture folders (grep count 0 each, rerun by A on the lane). There were no retries and no cuts.

## Changed files

54 files, +1831/-449 against base (including the planning test commit).

- U1 `906fd1fb36`: `arch-create-ia/kit/contracts.md`. `## URL Rule` replaces `## URL Depth Rules`, covering count, scope, kept URLs, patterns per scope, kept prefixes and three worked examples. It also fixes the registry rows and the slug and navigation examples (D1, D2).
- U2 `4d01738307`: process-local, PLB/SAB templates, quickref, plb-locations, sab-service-areas, location-page-guide, url-design, site-tree-diagram, SKILL.md. Each now points to the URL Rule with root service routes. The uniqueness text has no script (D3-D7, D11).
- U3 `1820f74a3d`: process-national, process-ecommerce, process-ecommerce-addon, b2b and ecommerce templates, solution-hierarchy, content-hub, product-catalog, ecommerce-model, content-hub-guide, ecommerce-ia-guide. These now use one URL strategy and point to the URL Rule (D7-D9). The b2c template had no 3-segment row and is unchanged.
- U4 `639df5220e`: the national-brand and ecommerce blueprints, r1-r7 line 164, and site-architecture-guide URL spellings plus one pointer line. Site Depth rows, thresholds and click-depth text are unchanged (D10, Q7).
- U5 `140a36426f`, `bec2209396`, `4e6fa40876`, `947f5ef32b`: the local and national recordings and the keyword-intent re-record. The re-record uses a dated `log_path` and an updated README Files note (D14-D16). Each commit carries one `Test-Change:` trailer per fixture file.

## Proofs

| Criterion | Command | Head | Result |
|---|---|---|---|
| 1 | `bun test ./.claude/hooks/tests/url-rule.test.ts -t "criterion [1234]"` | `639df5220e` | `check w2-c1234: 0 .../check-w2-c1234-1794627147529-1082813.log`, 16 pass |
| 2 break | old line "All URLs max 2 levels except combo pages (3 levels allowed)." appended to process-local.md, then reverted | `639df5220e` + edit | `check break-c2: 1 .../check-break-c2-1794627150841-1082967.log`, hit names process-local.md:188 |
| 1-6 | `bun test ./.claude/hooks/tests/url-rule.test.ts` | `947f5ef32b` | `check final-ur: 0 .../check-final-ur-1794627773891-1113930.log`, 25 pass |
| 7 + keyword-intent 1, 3 | `bun test --isolate ./.claude/hooks/tests/keyword-intent.test.ts` | `947f5ef32b` | `check final-ki: 0 .../check-final-ki-1794627774055-1114009.log`, 17 pass |
| checks | `cheap` | `639df5220e` | `check cheap: 0 .../check-cheap-1794627193455-1083914.log`, 19 s |
| checks | `akrogon verify` | `947f5ef32b` | `verify leaf 947f5ef32b...: green`, 22 s |

Worker checks: `u1-c1: 0`, `u2-c4: 0`, `u2-c2: 1` (hits only in other units' files), `u3-c2: 1` (same), `u3-ki3: 0`, `u4-c23: 0`, `u5-c5: 0` (5 pass), `u5-c6: 0` (4 pass), `u5-c7: 0` (7 pass). All logs are in this folder.

Wall times: U5 total 9 min 51 s (three sessions 2-3 min each). Every other command took seconds.

## Known limitations

- Each recording's `meta.json` `framework_revision` holds the worker worktree commit that was archived. `639df5220e` is on the lane. `ba52aaff7f` and `0827a241ce` were cherry-picked as `140a36426f` and `4e6fa40876` with identical trees (checked with `git rev-parse <c>^{tree}`).
- The local and national sessions named the IA file after the project (`harrow-lane-physical-therapy.md`, `tallyforge.md`), not `architecture.md`. The file was copied byte for byte as `output/ia.md`, and `meta.json` `deliverable_paths` records the real name. This leaf does not change that behavior.
- The keyword-intent session logged that `write-content/scripts/map-unit-types.ts` accepts SECONDARY rows only at `/contact`, `/privacy` and `/terms`, while the IA also writes `/faq`, `/shipping` and `/returns`. This is outside this leaf and not fixed. It is a candidate for a seed issue.
- The recordings show the rule followed on three synthetic businesses, once each. Nothing blocks a non-conforming route for a different business (Q2: no IA refusal).
- Brief-1 criteria 3-5 (section order, example rewrites, one statement per fact) were checked by reading the file, not by a test.

## Unverified criteria

- Criterion 5 (local default-route recording): unverified on the current head. Review-B F1 (`dcc7c749ab`) changed `mapping/plb-locations`, `mapping/sab-service-areas` and `location-page-guide.md`, which are in the `fixtures/url-rule-local` re-record trigger. Operator decision OA1 (2026-11-14): no 4th paid session, keep the F1 fix, no re-record. The operator checks criterion 5 live. The `url-rule.test.ts` criterion 5 describe is skipped with that reason (`c511720e62`). The committed recording (session `92b97b90-...`, revision `639df5220e`) passed criterion 5 on that revision only.
