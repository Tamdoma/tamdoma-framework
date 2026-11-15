# review-B: url-rule (check.review, initial)

- Base: `0c542f22e91c722e74d7af2186880db557153d1a` (equals origin/main, merge-base unchanged)
- Reviewed head: `947f5ef32bc7c7e37d88988f33ca4deb57e0e7ed`
- Verdict: **fix**

## Verification evidence

- `check review-b-url-rule: 0 .../implementation/check-review-b-url-rule-1794627918612-1129000.log` (plan command `bun test ./.claude/hooks/tests/url-rule.test.ts`, 25 pass, criteria 1-6).
- `check review-b-keyword-intent: 0 .../implementation/check-review-b-keyword-intent-1794627918750-1129282.log` (plan command `bun test ./.claude/hooks/tests/keyword-intent.test.ts`, 15 pass, 2 skip, criterion 7 and keyword-intent 1, 3).
- `akrogon verify` green on `947f5ef32b` per report; no code change since, so not rerun.
- Deliberate break: `check-break-c2-1794627150841-1082967.log` exit 1, names `process-local.md:188`.
- Recordings read: local IA keeps all 5 live URLs unchanged, each named in Handoff Notes Decisions; new services at root nested under `/services`; `/sports-injury-rehab/westlake` exists; kept `/services/dry-needling/brookfield` nested under `/dry-needling`. National: every route ≤ 2 segments, feature `/solutions/scheduling-route-optimization`, articles at `/resources/<slug>`. Keyword-intent: products `/products/<slug>`, taxonomy `/shop/<slug>`.
- Child transcripts load `## URL Rule`, not `URL Depth Rules` (asserted by the replay tests). Local transcript loads `mapping/plb-locations` and `location-page-guide`.

## Test-Change trailers in `0c542f22e9..HEAD`

- `dfdc8980be` `keyword-intent.test.ts`: head-term case compares slash-free route keys. Cited source UR-3 and commit 61ddac07be (kit URL policy writes slash-free routes). The re-recorded IA writes `/shop` with no slash, so the old `'/shop/'` expectation contradicts real output. Accepted.
- `140a36426f`, `bec2209396`, `947f5ef32b`: each fixture file cites its real capture session id, matching report L1-L3 and `meta.json`. Accepted.
- `4e6fa40876` `keyword-intent/handoff.json`, `README.md`: dated `log_path` per D16, README Files note matches. Accepted.

## Grant count audit

Three launches, bound 3, USD 3.26 of 15. Three `check-u5-url-rule-local`, `check-u5-url-rule-national`, `check-u5-keyword-intent` logs match L1-L3. No unwarned overrun, no unexplained paid activity.

## Docs

No `AREA.md` in the diff. The changed agent docs are the product. No other documented behavior changed. Remaining `/services/[service-slug]` lines in `test-audit-technical-seo/kit/schema-recommendations-template.md` are excluded (leaf schema-route-examples).

## Fixes

### F1. Four files that stated an old form on base have no pointer to the URL Rule, and two restate a rule that drops the kept-URL exception

- Files: `subroutines/mapping/plb-locations.md`, `subroutines/mapping/sab-service-areas.md`, `libraries/location-page-guide.md`, `kit/process-ecommerce-addon.md` (all under `.claude/skills/arch-create-ia/`). `grep -c 'URL Rule'` returns 0 for each on the head.
- Base forms they stated: plb/sab "3-level URL allowed for these combo pages" and `/services/[service-slug]`; location-page-guide "create a 3-level SERVICE-LOCATION page" and `/services/{service}/{city}`; addon `/shop/[category]/[product]`. Each is a criterion 2 listed form.
- Realistic source: every default-route arch-create-ia run. The committed local recording's child transcript loads `mapping/plb-locations` and `location-page-guide` (session `92b97b90-...`).
- Consequence today: plb-locations and sab-service-areas now say "**Anti-pattern:** Do not nest a service URL under a category or under `/services/`." with no kept-URL exception and no pointer. That is a second, disagreeing copy of the rule, which is the defect the brief's Why names. It tells the writer to move a live `/services/<service>/<town>` URL the URL Rule says to keep. location-page-guide gives `/{service}/{city}` as the only spelling, without the hyphen case for a hub child's town page or the kept case. The addon names `/products/[slug]` and `/shop/[category]` with no pointer to the unique-slug rule.
- Criterion hit: criterion 2 pointer clause ("Each owned file that stated one of these forms on the base now points to the `URL Rule` section where the reader needs it") and D3 ("A pointer replaces the old line where the reader needs the rule").
- Repair: replace the deleted depth line in each file with the D3 pointer, and qualify the plb/sab anti-pattern as "new service URLs" or point it to the URL Rule's Kept URLs. Templates and `site-tree-diagram.md` need no pointer, since they are copyable output and build-routes Q4 keeps rule prose out of them.
- Test: judged by reading the diff (plan, criterion 2 pointer clause). No new test needed.

## Nits

- N1. The report's proof table says "17 pass" for `keyword-intent.test.ts`. Every run, including `check-final-ki`, shows 15 pass and 2 skip. The 2 skips are `test.skipIf(preLeafRecording)` from `a6f4f7379a` on base, not this leaf. The report also ran `--isolate`, which the plan command does not use. The plan-command run above is green. Deferred because the result holds. Promote if a skip came from this leaf's diff.
- N2. The national worked example in `contracts.md` spells the feature page `/solutions/payroll-tax-filing` under `/solutions/payroll`. It fits `<s>-<feature>`, but "payroll tax filing" also reads as its own solution, so it shows the spelling less clearly than `/solutions/scheduling-route-optimization` in the recording. Deferred because no criterion or test fails. Promote if a recording shows the writer reading it as a separate solution.

## Operator actions

None.

## check.repair (2026-11-14, B)

Fixes read: review-A has none. review-B has F1.

### F1 repaired: commit `dcc7c749ab`

Before (head `947f5ef32b`): `grep -c 'URL Rule'` returned 0 for all four files. plb-locations and sab-service-areas said "**Anti-pattern:** Do not nest a service URL under a category or under `/services/`."

After (`dcc7c749ab`):
- plb-locations.md, sab-service-areas.md: "**Anti-pattern:** Do not nest a new service URL under a category or under `/services/`. A kept live URL stays as the URL Rule in `kit/contracts.md` says." The PLB-3 and SAB-4 combo lines now end "URLs follow the URL Rule in `kit/contracts.md`:". Each file has 2 pointers.
- location-page-guide.md: "create a SERVICE-LOCATION page. Its URL follows the URL Rule in `kit/contracts.md`, usually:" (1 pointer).
- process-ecommerce-addon.md: "Shop URLs follow the URL Rule in `kit/contracts.md`." added after the What Gets Added list (1 pointer).
- Criteria 1-4: `check repair-b-c1234: 0 .../implementation/check-repair-b-c1234-1794627988663-1134445.log` (16 pass). Full url-rule test on `dcc7c749ab`: `check repair-b-url-rule: 0 .../implementation/check-repair-b-url-rule-1794628019798-1135458.log` (25 pass).

### Proof rerun needed: criterion 5 local recording

The F1 edit changes three files the default route loads and the local recording read: `mapping/plb-locations`, `mapping/sab-service-areas` and `location-page-guide.md`. All three are in `fixtures/url-rule-local/README.md` Re-record trigger. Standing design's recorded-output rule requires a fresh call when instructions change. So the criterion 5 recording (session `92b97b90-...`, revision `639df5220e`) no longer proves the head. The national and keyword-intent recordings are unaffected. Their triggers name none of the four files, and `process-ecommerce-addon.md` is not on the e-commerce route.

Count line: grant `readiness.yaml grants[0]`, bound "at most 3 arch-create-ia sessions in total ... no retry". Count so far: 3 (report L1-L3). The next launch would be number 4. The grant's `stop_line` says "an invocation past the bound needs new operator approval". This is a stop-type bound, so the session was not launched.

No Fix is handed to A.

## Operator actions

- OA1. Approve one more arch-create-ia `claude -p` session to re-record `.claude/hooks/tests/fixtures/url-rule-local/` on head `dcc7c749ab` (4th session past the bound of 3, about USD 1.05, inside the N1 USD 15 cap, USD 3.26 used). Command: the fixture README Capture steps 1-5, `claude -p --output-format json --model claude-opus-5-5 --effort medium "Invoke the Skill tool with skill \"arch-create-ia\" and args \"/.spec/workspaces/website/orchestrator/handoffs/url-rule-local.json\". Then stop." --allowedTools Skill` from `.temp/url-rule-local/consumer`. Tried: nothing launched. Identity: the operator's local Claude Code login. Observed: grant bound exhausted, and `stop_line` requires new approval. This gates criterion 5, so merge waits. Alternative for the operator: decide that the F1 pointer edit does not need a re-record and record that decision.

## check.repair, second visit (2026-11-14, B)

Operator decision OA1 (herdr message, 2026-11-14): no 4th paid arch-create-ia session. Keep the F1 fix and do not re-record `fixtures/url-rule-local`. Skip any replay test that depends on that recording, with the reason. Record criterion 5 as unverified and prove the rest locally. OA1 is resolved by that decision.

- `c511720e62`: `url-rule.test.ts` `describe.skip` on criterion 5, with a comment giving the reason. `Test-Change` trailer cites OA1. This is the only test change, made on the operator's instruction.
- Criterion 5: **unverified** on head `c511720e62`. It is recorded in `implementation/report.md` Unverified criteria, and the operator checks it live.
- `check repair-b-url-rule-final: 0 .../implementation/check-repair-b-url-rule-final-1794628145602-1139801.log`: 20 pass, 5 skip (criterion 5), 0 fail. Criteria 1-4 run on the F1 head. Criterion 6 replay inputs are unchanged.
- `check repair-b-keyword-intent-final: 0 .../implementation/check-repair-b-keyword-intent-final-1794628145736-1139914.log`: 15 pass, 2 skip (base skips from `a6f4f7379a`), criterion 7 green.
- Count lines: no launch this pass. Grant use stays 3 of 3, USD 3.26.
- Nits N1 and N2 are leaf-specific, not reusable, so no lesson is written.
- Nothing is handed to A, and no operator action is open.
