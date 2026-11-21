# Review B — audit-evidence

- Phase: `check.review`
- Base: `2c69e23faa82b2ec4fbcc0d4a3a28ae5d38c86e0` (`origin/main`)
- Reviewed head: `ef7a601791c62e028ef6357a3956374b7f4e4b50`
- Verdict: `fix`

## Fixes

### F1. Published URLs with trailing slashes lose their phrase evidence

`scripts/evidence/pages.ts:173-185` compares the raw requested pathname with the normalized plan route. The audit planner strips one trailing slash from route keys and fetches the original sitemap location (`audit-plan` at `cacd62df628a44f4744a20d5fc09fa106564d38c`, `plan-audit.ts:421-461,484-499`). The framework has built sites with `trailingSlash: 'always'` (`.claude/hooks/tests/fixtures/schema-spine/recordings/worker/output/site/astro.config.mjs:13`). Running the planner on the committed Buffalo IA with `/bed-bugs/buffalo-ny/` in the sitemap writes route `/bed-bugs/buffalo-ny` as live-and-planned and saves the 200 HTML as `pages/0.html`. The evidence row says `not read`, with reason `no saved page for this route`, even though the H1 contains the planned keyword. Criterion 4 and design Taken 3 require the phrase observation for this page using the planner's matching rule. The current evidence tests use matching pathname spelling.

Evidence: `check review-b-planner-handoff: 0` in `implementation/check-review-b-planner-handoff-1795236181818-205423.log`. This diagnostic prints the planner outputs and evidence row.

### F2. Unmanifested pack tasks lose device and depth

`scripts/evidence/answers.ts:99-115` exits before writing either field when a task has no matching manifest row. The planner writes both in `tasks/serp.json` and creates `answers/` empty. The real planner handoff above writes its first request for Buffalo's `pest control` with `device: desktop` and `depth: 10`, while the corresponding evidence row has neither field. A pre-pull or partial run therefore omits the search settings on a valid `task_not_answered` row. Criterion 2 requires phrase, office, location code, device and depth in every state. The existing missing-manifest case checks state, note and time only (`test/evidence-pack.test.ts:165-168`).

Evidence: the first request and first pack row in `implementation/check-review-b-planner-handoff-1795236181818-205423.log`.

### F3. Repeating the business-info pull duplicates each listing fact

`scripts/evidence/answers.ts:201-226` reads both the original answered manifest row and every later reused row for the same fingerprint. A real repeat invocation through the DataForSEO command reuses the same answer file at zero cost (`integrations/dataforseo/shared.ts:394-404`). Replaying the three committed Buffalo listing recordings twice yielded 42 listing rows from 21 facts. Both `listing/buffalo-ny/phone` and `listing/buffalo-ny/phone#2` point to `business-info-08262b91d667fbbb.json`. Distinct IDs let the fix-list writer cite the same observation as separate evidence. This breaks the brief's one-row-per-fact contract and the design rule that a reused fingerprint resolves to its answered row. The unique-ID assertion passes because suffixing masks this duplication.

Evidence: `check review-b-resume: 0` in `implementation/check-review-b-resume-1795236181857-205424.log`. The diagnostic invokes both real pull commands twice with recorded responses and prints the listing count and source files.

### F4. A reused-only pack row carries an answer datetime

`scripts/evidence/answers.ts:120-136` gates `answer_time` on `state === 'answered'` but copies `answer_datetime` from any readable body. An interrupted pull can leave an answer file before the answered manifest state is committed (`integrations/dataforseo/shared.ts:551-560`), so the next pull writes a reused row without a committed answered sibling (`shared.ts:394-404`). The review simulated the missing answered manifest using real pull outputs and the committed SERP recording. Evidence still assigns `answer_datetime: "2026-11-14 21:21:55 +00:00"` to the reused row. Criterion 2 restricts the answer datetime to answered manifest rows. The case at `test/evidence-pack.test.ts:208-230` names this outcome and checks only the different `answer_time` field.

Evidence: the reused-only manifest state and pack row in `implementation/check-review-b-resume-1795236181857-205424.log`.

### F5. Saved non-200 HTML has no body text length

`scripts/evidence/pages.ts:22-32,114-128` uses the 200-only field-reading gate to decide whether to measure the saved HTML body. The actual planner's response reader saves nonempty bodies regardless of status (`plan-audit.ts:127-134,484-499`). Its 403 fixture exercises this source (`audit-plan` `test/plan-audit.test.ts:398-451)). The evidence suite already supplies a comparable 403 HTML body with visible text `forbidden` and expects `body_text_length: null` (`test/evidence-pages.test.ts:61-68,88-96`). An audit therefore loses the body length for a saved error page. Brief criterion 4 puts the length on every fetched page row. The 200-and-HTML condition applies to the additional field and phrase reads. D6 and the current test expectation need to be reconciled with that criterion.

## Verification

- The report's aggregate Bun command ran the same 28 tests across the three planned suites after the test and product commits. The report names the aggregate form rather than the three commands in the plan. I ran each exact planned command on the reviewed head to close that evidence gap. No planned case or runner configuration was skipped or disabled.
- `check review-b-evidence-pack: 0` — 12 pass, `implementation/check-review-b-evidence-pack-1795236127918-197938.log`.
- `check review-b-evidence-pages: 0` — 8 pass, `implementation/check-review-b-evidence-pages-1795236130684-197937.log`.
- `check review-b-evidence-records: 0` — 8 pass, `implementation/check-review-b-evidence-records-1795236128078-197939.log`.
- Read back the plan's red mutation logs and the committed-head green verification receipt `ad0e5b64-9f38-44a7-8741-80ad8cf2207e` in `issues/verify-runs.jsonl`. Its configured `cheap` check exited 0 (`implementation/check-cheap-1795236052634-177609.log`). The report's skill typecheck also passed. `git diff --check` passed.
- No documented behavior changed. Reviewed `docs/reference-index.md`, `.claude/skills/AREA.md`, the DataForSEO integration README and the business record skill's format. No `AREA.md` changed. The diff adds the internal script and its test entry point.
- `grants: []`. The report, leaf logs and timing entries show fixture replay and local verification. Review used the existing stub transports and the planner's injected fetch. No paid or live operation ran.

## Test-Change trailers

All five are on `821a14728d30d8b06d87bf0dfec4d39b4bad5e37`. The product commit carries none.

- `Test-Change: .claude/skills/test-audit-live-site/test/evidence-run.ts new run-folder assembly and stub-transport replay helper for build-evidence done-criteria proofs` — new helper uses the specified run layout, committed fixtures and the existing DataForSEO test seam.
- `Test-Change: .claude/skills/test-audit-live-site/test/evidence-pack.test.ts new suite; audit-evidence criteria 1-3 and 6, pack states, cid matching, timings and charges` — new suite covers the cited criteria, with F2 and F4 gaps.
- `Test-Change: .claude/skills/test-audit-live-site/test/evidence-pages.test.ts new suite; criterion 4 page rows, page fields, JSON-LD states and phrase-on-page reads` — new suite targets criterion 4, with the F1 gap and F5 expectation conflict.
- `Test-Change: .claude/skills/test-audit-live-site/test/evidence-records.test.ts new suite; criterion 5 record/route/office-service rows plus evidence.json id and CLI proofs` — new suite exercises the named record paths, linked service IDs and CLI artifact. Its uniqueness check does not catch F3.
- `Test-Change: package.json test:audit-live-site script wired into framework:verify:rest-d, added while absent from base` — verified against the base and design. The new command runs the complete audit test folder. `package.json` is outside the `src/test-files.ts` path matcher, so this trailer is informational.

## check.repair — 2026-11-21

Started from reviewed head `ef7a601791c62e028ef6357a3956374b7f4e4b50`. Slot A's only finding covers the same missing search settings as F2. Repaired head `0d0e04d2bcb646f4c9547e2d30084c968f899325`.

| Finding | Regression commit | Repair commit | Fail-before and pass-after in `implementation/` |
| --- | --- | --- | --- |
| F1 | `668ad3a3e` | `38a9d555c` | `check repair-b-f1-red: 1`, `check-repair-b-f1-red-1795236431096-405424.log`. The saved Buffalo page was reported as unread. `check repair-b-f1-green: 0`, `check-repair-b-f1-green-1795236444667-426518.log`. The normalized route reads the page and finds the keyword. |
| F2 | `a23888ca8` | `f5ddf6131` | `check repair-b-f2-red: 1`, `check-repair-b-f2-red-1795236452413-440530.log`. The unmanifested row lacked device and depth. `check repair-b-f2-green: 0`, `check-repair-b-f2-green-1795236463156-452410.log`. It carries the design's fixed desktop and depth 10. |
| F3 | `e5c31ce84` | `b366b2cb3` | `check repair-b-f3-red: 1`, `check-repair-b-f3-red-1795236479222-461182.log`. The second pull grew 21 observations to 42. `check repair-b-f3-green: 0`, `check-repair-b-f3-green-1795236498437-468856.log`. The original 21 rows and their answered provenance survive the resume. |
| F4 | `a6e2c9072` | `0d0e04d2b` | `check repair-b-f4-red: 1`, `check-repair-b-f4-red-1795236506500-472627.log`. The reused-only row carried the saved SERP datetime. `check repair-b-f4-green: 0`, `check-repair-b-f4-green-1795236514297-476316.log`. The row still carries the reused pack observation, with no answer datetime. |

Verification on the committed repair head used each exact planned suite. The original cases and the four regressions passed.

- `check repair-b-final-pack: 0` — 13 pass, `implementation/check-repair-b-final-pack-1795236527137-483208.log`.
- `check repair-b-final-pages: 0` — 9 pass, `implementation/check-repair-b-final-pages-1795236530722-483209.log`.
- `check repair-b-final-records: 0` — 8 pass, `implementation/check-repair-b-final-records-1795236527211-483211.log`.
- `check repair-b-final-typecheck: 0` — `bun run skills:typecheck`, `implementation/check-repair-b-final-typecheck-1795236533259-483210.log`.
- `git diff --check ef7a601791..HEAD` passed and the worktree was clean. The tests used local recordings.
- The phase guard required citations for the two frozen source paths. Empty commit `35a85e07cda04c53400ecd92409edcff49f33753` records both and preserves tested tree `0d976d7fff3910e25b60729fea2b17da59e0a08c`.

### Handed to A

- F5 — Correct the existing 403 `body_text_length: null` expectation under brief criterion 4 and reconcile plan D6 with it. The current Bun pages suite already saves a 403 HTML body with visible text. Keep the page-field and phrase-read status gates while measuring the saved body for the page row.

## check.review after check.fix — 2026-11-21

- Verdict: `nits`. F1–F5 are closed.
- Prior base `2c69e23faa82b2ec4fbcc0d4a3a28ae5d38c86e0`, prior handoff `35a85e07cda04c53400ecd92409edcff49f33753`. Handed-off base `4b7d31ea58383e951fe4216288d09770c805d620`, reviewed head `1213b95693d37013079f6dfcb5f06de9de80478a`.
- `git range-diff 2c69e23faa..35a85e07c 4b7d31ea58..1213b95693` matched all 11 earlier patches unchanged. Reviewed the three commits added after equivalent handoff `766fd9c682`: F5 regression `e2c2452fec`, repair `70c0307bd7`, and citation `1213b95693`.
- F5: `pageRows` measures readable saved HTML at any status. The corrected case fails against the pre-fix product with expected length 9 and actual null (`check fix-f5-red: 1`, `implementation/check-fix-f5-red-1795236699946-553398.log`). On the reviewed head the saved 403 body measures 9, extraction emits no page-field rows for it, and the phrase read reports the 403. The case with no saved file still reports a null length.
- `Test-Change: .claude/skills/test-audit-live-site/test/evidence-pages.test.ts expectation corrected per review-B F5; brief criterion 4 carries body_text_length on every fetched page` — `e2c2452fec` correctly cites the required outcome and changes only the 403 assertion.
- `Test-Change: .claude/skills/test-audit-live-site/scripts/evidence/pages.ts frozen source path edited under review-B F5; saved non-200 HTML now contributes body_text_length` — empty commit `1213b95693` cites the frozen source change and preserves the verified tree.
- Each exact planned command passed on the reviewed head: `check recheck-b-pack: 0` (13 tests, `implementation/check-recheck-b-pack-1795236752130-566199.log`), `check recheck-b-pages: 0` (9 tests, `implementation/check-recheck-b-pages-1795236755173-566201.log`), and `check recheck-b-records: 0` (8 tests, `implementation/check-recheck-b-records-1795236752238-566204.log`). These reruns close the proof gap left by the aggregate command in A's report.
- `check recheck-b-typecheck: 0` (`implementation/check-recheck-b-typecheck-1795236757362-566205.log`). The configured `cheap` check passed on the same tree `eb9f288514103845ebfa12efd78d3d6af1f20eb1` under receipt `4af88171-6642-438f-82ae-626a3bf7d863` (`implementation/check-cheap-1795236692062-536419.log`). `git diff --check` passed. No documented behavior changed and no covered operation ran.
- Nit: the F5 implementation note in `plan.md:132` transcribes the 403 body length as 6. The fixture, assertion and red log all use 9. D6 states the correct behavior. Deferred as a note typo because the executable proof covers the actual value. A disagreement in the fixture or executable assertion would be material.
