# Implementation report: wireframe-evidence

Mode: serial-solo (every wave in plan.md holds one unit); A implemented with no workers.

## Grant use

grants[0] (readiness.yaml): content-parsing only, at most $0.60 and 600 requests for this leaf. Prior use from earlier leaf artifacts (brief, design, readiness, state, plan.md): 0 requests, $0 (plan.md "Grant count at planning").

Recording commands run from the worktree on committed head a99fe9829b, credentials read only inside the run process through `--env-file`.

- Launch 1 Buffalo: `grants[0] | bound $0.60 / 600 requests | so far 0 requests $0 | unit request | this launch 65 tasks, --max-cost 0.05`. Result: exit 0, 65 answered, 68 requests (3 tasks retried once after vendor status 50402), $0.00975 exact, manifest `manifest-20261117T070553.586-6d1067b5.json`, wall time 5m49s. Log `implementation/check-rec-buffalo-1794899502207-3688274.log`.
- Launch 2 national: `grants[0] | bound $0.60 / 600 requests | so far 68 requests $0.00975 | unit request | this launch 11 tasks, --max-cost 0.05`. A first attempt of launches 2 and 3 never started (the wrapper named `/usr/bin/time`, absent on this host; no manifest, no request). Result: exit 1, 10 answered, 1 failed (`https://quickbooks.intuit.com/payroll/`, vendor task 50402 "Target page took too long to respond" after 4 attempts, cost 0), 14 requests, $0.0015 exact, manifest `manifest-20261117T071210.866-0cb804ff.json`, wall time 5m25s. Log `implementation/check-rec-national-1794899856136-3693087.log`. Not re-recorded: the page is a real vendor fetch failure, which plan D9 digests as `usable: false`, and criterion 6 needs one recorded batch.
- Launch 3 e-commerce: `grants[0] | bound $0.60 / 600 requests | so far 82 requests $0.01125 | unit request | this launch 11 tasks, --max-cost 0.05`. Result: exit 0, 11 answered, 13 requests, $0.00165 exact, manifest `manifest-20261117T071736.308-56b94977.json`, wall time 3m41s. Log `implementation/check-rec-ecommerce-1794900077101-3700164.log`.
- Total: 95 requests, $0.0129 of $0.60 / 600.
- Grant count after the last launch: `grants[0] | bound $0.60 / 600 requests | used 95 requests $0.0129 | no further paid launch`. The deliberate breaks, proofs and verify made no paid request: [we-c3] replays at $0 with dummy credentials.

## Base and head

- Base: `AKROGON_BASE` ca2bd08a5d (unchanged by the end refresh: `git fetch origin`, origin/main = merge base = ca2bd08a5d, so no rebase was needed).
- Committed head: 11a141f1db.
- Commits: 6074fd8f55 (planning tests and cut-scope), a99fe9829b (scripts, defaults, scopes), 4c172aef80 (recordings, digests, counts, topic maps, meta, thin source), 11a141f1db (stage row, README, test header).

## Changed files

1. `.claude/skills/arch-create-wireframe/scripts/wireframe-evidence.ts` (new): the library from D1. Shapes, defaults reader, parse list, digests, read counts, topic counts and the error codes.
2. `build-parse-list.ts`, `build-digests.ts`, `count-topics.ts`, `check-evidence.ts` in the same folder (new): the thin CLIs from D1 and D14.
3. `.claude/skills/arch-create-wireframe/data/wireframe-defaults.json` (new): the six D13 settings, each with a source. The `thin_min_usable_page1` source names the IA thin bar (3) and each Buffalo read's recorded usable page-1 count.
4. `.claude/skills/arch-create-ia/scripts/ia-plan.ts` and `.claude/skills/arch-research-keywords/scripts/keyword-research.ts`: one `export` word each (D2). Behavior is unchanged.
5. `.claude/hooks/tests/fixtures/ia-spine/evidence/<case>/` for buffalo, national and ecommerce (new, 113 files):
   - scope.yaml (D7)
   - parse list and tasks
   - the vendor responses and manifests as saved
   - digests.yaml, reads.yaml and counts.yaml from the scripts
   - hand topic maps
   - meta.json
6. `stages.json` stage 5 row, the README stage 5 section and the `ia-spine.test.ts` header bullet: the docs the plan names. Each carries a `Test-Change:` trailer.
7. Planning commit 6074fd8f55: the stage 5 tests in `ia-spine.test.ts` and `fixtures/ia-spine/scripts/cut-scope.ts`. Implementation edited no test case.

## Criteria and proof

All on committed head 11a141f1db unless stated.

| Criterion | Test | Result |
| --- | --- | --- |
| 1 parse list | [we-c1] | pass |
| 2 unmarked refused, nothing written | [we-c2] | pass |
| 3 replay at $0, digests | [we-c3], [we-c3a] | pass (reused 65, answered 0, spent 0) |
| 4 punished, inconclusive, not_offered | [we-c4] | pass |
| 5 defaults with sources | [we-c5] | pass |
| 6 national and e-commerce real | [we-c6] | pass |
| 6a Buffalo scope | [we-c6a] | pass |
| 7 stage listed real, replays | [we-c7] | pass |
| 8 paths, strict keys, vendor extra keys | [we-c8] | pass |

The real recordings show the conditions on live data:

- sencha "country of origin" is `punished: true` (0 of 5 winners, 4 of 5 page-2 pages).
- Buffalo termites is `not_offered: true` because there is no termite record.
- The national payroll read is 4/4.
- The national quickbooks page failed at the vendor and is `usable: false`.
- Buffalo bed-bug is thin at 2.

Commands:

- `akrogon run-check --name we-proof -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t 'we-c|stage table'`: 11 pass, 0 fail, exit 0, 1.4s. Log `implementation/check-we-proof-1794900385625-3712744.log`.
- `akrogon run-check --name spine-full -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts`: 92 pass, 0 fail, exit 0, 10.1s. Log `implementation/check-spine-full-1794900395714-3713394.log`.
- `akrogon verify`: `verify leaf 11a141f1db77b5646006bf88af1947560c833b3c: green`, 21.4s.
- `bun run hooks:typecheck`: clean (working tree that became 11a141f1db).

Earlier runs on the working tree during the units:

- `check-u1-we-c1-c2-...`: c2 passed. c1 and c6a were red only because the parse lists were not recorded yet.
- `check-u2-u3-we-1794900228933-3705600.log`: 9 pass, 1 fail. c7 was red until the stage row landed.
- `check-u4-we-1794900306364-3708561.log`: 11 pass.

## Deliberate breaks

Each break is a temporary product edit, run through `akrogon run-check`, then restored with `git checkout`. The tree was clean after each. Every one turned its test red (exit 1, 1 fail).

| Code | Break | Test | First error |
| --- | --- | --- | --- |
| B1 | URL dedup removed | we-c1 | each URL once |
| B2 | one cap per read, not per side | we-c1 | each URL once |
| B3 | no OMITTED line | we-c1 | run log names the omitted ranks |
| B4 | write before marks are checked | we-c2 | no file written |
| B5 | rank added to a digest | we-c3 | toEqual mismatch |
| B6 | a recorded response deleted | we-c3 | missing response |
| B7 | usable from status only | we-c3a | no main content |
| B8 | every missing response digested as unusable | we-c3a | toBe mismatch |
| B9 | vendor-failed page refused | we-c3a | RESPONSE_MISSING |
| B10 | unusable pages counted | we-c4 | boundary 3/5 |
| B11 | side taken from the first index entry | we-c4 | b1 counts on its own page 1 |
| B12 | denominators across reads | we-c4 | boundary 3/5 |
| B13 | share uses `>` | we-c4 | boundary 3/5 |
| B14 | page-2 cap hard-coded | we-c5 | toEqual mismatch |
| B15 | counts.yaml accepts unknown keys | we-c8 | extra_key |

Logs: `implementation/check-brk-B1-1794900350628-3709975.log` through `check-brk-B15-1794900353873-3711595.log`.

## Limitations

1. L1: usable means `main_topic` holds a heading with words. This leaves out 6 of 65 Buffalo pages, 3 of 11 national pages (including the vendor-failed one) and 1 of 11 e-commerce pages. Pages with only `secondary_topic` content, such as kettl.co and orchardparkpestcontrol.com, count as not usable even when a person would see content.
2. L2: the topic maps are hand-written. The page unit's model mapping lands in the wireframe skill leaf, so counts.yaml shows the counting rules on real digests, not a model's topic choice.
3. L3: the national batch keeps one vendor fetch failure (quickbooks, task 50402). The national read stays inconclusive at 4/4 either way.
4. L4: the offered match is by slug only (plan implementation note 2). A topic service spelled differently from every record and seed counts as not offered.

No criterion is unverified.

## check.fix after red merge attempt 1107f942-9262-4c41-bc9a-ee0e557baa74 (2026-11-17)

Input: the newest review-B.md entry, which handed the rejected merge to A. There were no review Fixes. Both review verdicts were ready/nits.

- Rejected run: base ca2bd08a5d, applied and tested head 11a141f1db.
- Recorded command: `bun run framework:verify` (merge_checks).
  - Attempt receipt eba14e0e: exit 1 with M1 and M2.
  - Retry receipt b8efcdc3: exit 1 with M1, M3, M4, M5 and M6. M2 passed on the retry.
  - Base receipt f8e8bbb6: exit 1 with M1 only.
  - Logs: `implementation/check-verify-1794901653950-3744874.log`, `check-verify-1794902311117-4057596.log` and `check-verify-1794902936078-173079.log`.
- Recorded failing output (titles from review-B.md):
  - M1: `the fixed-list lesson is retired and its history records Applied`. Expected false, received true.
  - M2: `c2: a submit still working after the deadline without a POST is a submit_timeout finding`
  - M3, M5 and M6: playback-probe cases. Blepsis navigate gave no response within 30000 ms.
  - M4: `startLocalEmDash resolves after listen on 127.0.0.1 and localhost`. `astro dev` exited 1 before listening.

Refresh: `git fetch origin` gave origin/main ca2bd08a5d, which equals the merge base. There was no rebase, and AKROGON_BASE is unchanged. Base and head are still ca2bd08a5d and 11a141f1db.

Leaf cause: none. `git diff --name-only ca2bd08a5d...HEAD` touches only the wireframe-evidence scripts and defaults, the two one-word exports, and the ia-spine fixtures, test and README. None of the failing tests or their helpers is in it.

Reproducing commands, run on head 11a141f1db:

1. M3, M5, M6: `akrogon run-check --name repro-m3-m5-m6 -- bun test --isolate --timeout=150000 ./.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts`. 4 pass, 0 fail, exit 0, 35s. Log `implementation/check-repro-m3-m5-m6-1794903109833-485555.log`.
2. M4: `akrogon run-check --name repro-m4 -- bun test --isolate ./.claude/skills/dev-build-astro/test/emdash-kit/local-dev.test.ts`. 9 pass, 0 fail, exit 0, 59s. Log `implementation/check-repro-m4-1794903070034-483486.log`.
3. M1: `akrogon run-check --name repro-m1 -- bun test --isolate ./.claude/hooks/tests/skills-typecheck-switch.test.ts`. 3 pass, 1 fail (the M1 title), exit 1. Log `implementation/check-repro-m1-1794903010817-483416.log`.
   - Retry `repro-m1-retry`: the same title failed, exit 1. Log `implementation/check-repro-m1-retry-1794903120117-487065.log`.
   - Base run of the same command in a temporary detached worktree at ca2bd08a5d, after the configured setup under the install lock (`base-m1-deps`): 3 pass, 1 fail, the same title with the same assertion, exit 1. Log `implementation/check-base-m1-deps-1794903145107-488084.log`.
   - An earlier base attempt (`check-base-m1-1794903130404-487611.log`) ended with a load error, `Cannot find package 'js-yaml'`, because setup had not run. It is not evidence.

Judgment:

- M2 to M6 are inconsistent. Each passes on the same head (M2 already passed in the merge retry), so no repair is needed.
- M1 is a base red. It is a real test title that fails on both head and base with the same assertion, in a lesson file this leaf does not touch. It is already filed as https://github.com/Tamdoma/tamdoma-framework/issues/640 (found, so no new filing).
- No product, test, runner or plan change was made, and there were no commits. The head stays 11a141f1db.
- The leaf's own proofs stay green on this head: we-proof 11/11, spine-full 92/92, and verify receipt 775471d7 (configured cheap checks green). The merge logs also show every stage 5 case passing.
- Before: 11a141f1db. After: 11a141f1db, with no repair commits. Handed off with base ca2bd08a5d and head 11a141f1db, the same as the prior reviewed base and head.

No paid or covered operation was launched in this pass. Grant use is unchanged at 95 requests and $0.0129.
