# Opening map, slot C

Scope: #957-#1001 (45 reports). Framework HEAD `0981e43e83`, blepsis HEAD `75f1c16`, local bun 1.4.5.

How checked: I read the gate and runner code myself (#957, #975, #995, #996, #1000, #974, #988, #997) and ran one bun probe. Four Haiku readers opened the cited code for the other 37 reports and ran three small repros (#960, #962, #991). Lines marked (reader) are theirs and not re-opened by me. Not run: any test suite, any lint, any consumer repo state.

Result: 21 keep, 2 ride along with #997, 22 close.

## 1. Loops

### L1. Lesson to check to block (reinforcing)

A failure becomes a lesson, the lesson becomes a report, the report's natural fix is a new check, and the check later refuses legal work, which is a new failure.

- Evidence: #996 (source-text pins refused a behavior-preserving repair), #995 and #957 (the same `log-collision` guard, `.claude/hooks/pretool/pretool-skill.ts:401-450`, blocked a re-dispatch in #995 and the documented recovery rerun in #957), plus 14 reports that ask for a guard with no failing site today (#963, #964, #965, #969, #970, #972, #973, #977, #981, #982, #983, #986, #989, #992).
- Cut: signpost 1a closes the guard-only reports now. The source cut (learn-issues filing bar) is akrogon's and stays recorded for the operator.

### L2. Frozen evidence binding against a moving tree (reinforcing)

A human acceptance is bound to byte hashes of files that legitimately change. Each change voids the acceptance, the recovery path is itself gated, so the operator answers again and nothing moves.

- Evidence: #957 (`.claude/hooks/infrastructure/residue-triage.ts:576-584` `manifestCurrent`, read at `:595-603` and `:643`). Closed #492, #339, #792 are the same class per the seed. #995 is the same shape for unit revisions.
- Cut: an acceptance is bound to the complaint identity only. One cut removes #957 and the class behind three closed reports.

### L3. Model-judged repair loop with no bound (reinforcing)

A model compares about 260 site pairs per round. Each redesign is made without the other nine sites in view, so it creates new pairs. The allowance (`.claude/skills/_shared/libraries/homepage-design.ts:16`, `DESIGN_REPAIR_ALLOWANCE = 1`) turns repeats into blocked rows that need the operator.

- Evidence: #1000 (4 rounds, 1.5 to 2 hours each, never reached the human gate).
- Cut: after the one repair round, remaining pairs go to `network-human-gate` as findings. The balancing loop that already exists (the human gate) gets the decision.

### L4. Missing means none (broken balancing loop)

A check reads an absent file or field as a clean result, so the balancing loop that should stop the walk never fires.

- Evidence: #975 (missing `photos.json` reads as no photos, `dev-render-satellite/scripts/photos-file.ts` `loadPhotosFile`), #994 (missing `trap.log` passes), #990 (absent TTL gives NaN, refusal never fires), #960 (zero cases exits 0), #968 (error counted but not printed).
- Cut: per site, absent evidence is a halt. Each fix is one to three lines. No shared abstraction is justified.

### L5. Shared process, shared state (reinforcing, mostly already cut)

One bun process runs several test files, state leaks, a red appears with no cause in the diff, a seat files it, and each leak becomes its own report.

- Evidence: #974, #988, #997.
- Finding that changes the chart: all 88 `bun test` scripts in `package.json` already isolate. 87 carry `--isolate` (reader). The 88th, `package.json:231`, uses `--parallel=4`, and my probe on bun 1.4.5 shows `--parallel` isolates. A `bunfig.toml` `[test] isolate = true` key is not honored on 1.4.5 (probe). The loop is alive only in ad-hoc commands that seats type.
- Cut: one documented entry for ad-hoc runs.

### L6. One fact, several comparers (reinforcing)

The same question ("is this URL on that provider's site") is answered by separate inline code in each skill, so a fix in one place leaves the others wrong.

- Evidence: #998 (dilutor-fit has no provider check at all), #999 (`content-weaver-contract.ts:680` strips only `www.`). The reader found a second `urlHost` with different behavior at `verify-network.ts:831-834` and four more inline host-or-subdomain comparisons.
- Cut: one exported same-site function, used at both points.

## 2. Charts

Order follows signpost 4a.

### C1. `gate-authority` (framework)

- Outcome: a legal action (accepted complaint after a content edit, re-dispatch of drifted units, behavior-preserving refactor, a network after one design repair round, a build after the photo reply) is never refused, and an unanswered photo gate is never read as "no photos".
- Reports: #957, #995, #996, #1000, #975.
- Design:
  - #957: remove the manifest binding from acceptance currency (`residue-triage.ts:576-584` and its use at `:599`). The complaint id already names what was accepted.
  - #995 and the #957 rerun refusal: delete the `log-collision` guard (`pretool-skill.ts:401-450`).
  - #996: delete the source-text tests the seed names (`hook-runtime-overhead.test.ts:78-95`, `verification-gates.test.ts:582-763` where they read source). Runtime tests in `posttool-skill.test.ts` and `promotion-recheck.test.ts` already cover behavior per the seed.
  - #1000: `verify-rendered-review.ts` stops writing `homepage-design-blocked.json` holds. A pair that survives the one repair is a finding on the human gate.
  - #975: `loadPhotosFile` halts on a missing file. The gate already writes an empty `photos.json` on "skip" or "done" (`photo-gate.ts:20` header), so missing can only mean unanswered.
- Code: reduces. Four of five fixes are deletions. #975 swaps one early return for a halt.

### C2. `test-isolation` (framework)

- Outcome: a multi-file ad-hoc test run gives the same result in any file order.
- Reports: #997 (root), #974 and #988 (ride along), #984, #987.
- Design:
  - Add `"test": "bun test --isolate"` to `package.json` and one line in `CLAUDE.md` Development Workflow: run test files with `bun run test <paths>`. Add `--isolate` to `package.json:231` so it does not depend on the bun version.
  - #984: set `GIT_CEILING_DIRECTORIES` in the `step-commit.test.ts:344-365` fixture.
  - #987: delete the dead `process.on('exit')` net in `fixture-install/index.mjs:64-66` and move the two root creations in `emdash-build-site.test.ts:122-125` inside the `try`.
- Code: adds about four lines, deletes about three. Complexity is not the cause here. The cause is a missing default.
- Dissent from signpost 3a's second half: I would not build "one shared fixture/temp/cleanup primitive". Three helpers already exist with 130, 27 and 16 users, next to 991 ad-hoc `mkdtemp` calls in 525 files (reader). No kept report needs a fourth helper or that migration.

### C3. `satellite-truth` (framework)

- Outcome: no satellite page links a ranked provider's site or subdomain, a stale audit is refused when the TTL is omitted, and a replay cannot pass with an unarmed fetch trap.
- Reports: #998, #999, #990, #994.
- Design:
  - #998 and #999: one exported same-site function (host equals, or ends with `.` plus provider host). `dilutor-fit.ts:135-140` drops provider-site citations before the model sees them. `content-weaver-contract.ts:1305-1307` uses it instead of exact `Map.has`.
  - #990: `resolve-gate.ts:195` reads the TTL through the existing `satelliteConfigSchemaDefault` (`audit-core.ts:1258-1261`).
  - #994: the trap writes one "armed" line at load (`satellite-replay-fetch-trap.ts`), and `checkTrap` (`check-satellite-live-replay.ts:444-445`) and `readTrapHits` (`satellite-replay-consumer.ts:397`) fail on a missing file.
- Code: adds a little. The cause is a missing rule, not complexity. Folding the duplicate host comparers into the new function can make it net neutral.

### C4. `browser-owner-truth` (blepsis)

- Outcome: a `browser_already_running` refusal tells an idle browser from a busy one, so a caller can act without the operator.
- Reports: #959.
- Design: the refusal context adds what blepsis already records per tab daemon (`browser-core-<targetId>.owner.json` with `pid` and `started_at`, `cdp-core.mjs:2936`): live daemon count and newest activity. Zero live daemons means idle. The framework step text in `search-providers.md:13` then gets a rule for the idle case.
- Code: adds a few lines in blepsis. No framework wrapper (signpost 5a).

### C5. `small-truths` (framework)

- Outcome: each named file states or does what the live path does.
- Reports: #960, #968, #971, #976, #979, #980, #985, #993.
- Design: one small change each, listed in section 3.
- Code: net reduce. #979, #976 and #971 delete. #960, #968, #980 are one-line edits. #993 adds a field and one walker.

## 3. Per report

| # | Verdict | Change or closing reason |
|---|---|---|
| 957 | keep C1 | Drop the manifest sha from acceptance currency. |
| 958 | close | Named instance fixed (`offer-hub-publish.ts:142`). 12 other build spawns pass no override (reader), none shown to compare against production bytes. Reopen with a failing compare. |
| 959 | keep C4 | Refusal context names live daemons and last activity. |
| 960 | keep C5 | `render-paragraph-coverage/scripts/verify-fixtures.ts:170-173` exits non-zero on zero cases. Reproduced by the reader. The image runner already fails loudly, which contradicts the seed. |
| 961 | close | Bash is ungated since `79465165dc`, so Bash can write the original directly. A hard-link check adds no protection. Flag for the operator: from-client protection now covers Write and Edit only. |
| 962 | close | Reproduced, but the run already exits 1 with `ENOTDIR` and the path. Wording only, and no caller passes a file. |
| 963 | close | No live site: 780 `!` lines, all inject-context, none braced (reader). |
| 964 | close | The pid 0 source was removed in `9304fb5044`. What is left is a guard for code nobody wrote. |
| 965 | close | No live site: zero `.dispatchFetch(` calls. |
| 966 | close | The three shapes were patched and the seed has no current repro. The one live shape is #991. |
| 967 | close | Fix belongs to akrogon (plan and implement skills resolve into `~/.akrogon`). |
| 968 | keep C5 | `package.json:18` lint adds `--diagnostic-level=error`, so an error is always printed. |
| 969 | close | Case fixed in `c5f5c71a69`, no failure today. The only fix is a new schema gate. |
| 970 | close | Test harness only, no fixture with such a family, no production detector in the repo. |
| 971 | keep C5 | `release-publisher.ts:14` builds from `HEAD`, then delete the `update-ref` workaround in `wrangler-removed.fixtures.ts:61-68`. |
| 972 | close | No drift failure observed. The only fix is a new lint rule over 269 casts. |
| 973 | close | No dead `when` key today. Guard only. |
| 974 | rides #997 | Duplicate of #997. Closes with its leaf. |
| 975 | keep C1 | Missing `photos.json` halts the build. |
| 976 | keep C5 | Delete the never-running case at `check-context-acceptance.test.ts:102,181-183` (its folder does not exist). `capture-analysis-validation.ts:49-50` takes the consumer path as an argument. |
| 977 | close | No live site: AST scan of 1,024 test files found zero (reader). |
| 978 | close | Bun runtime behavior. 29 candidate calls, none shown failing. |
| 979 | keep C5 | Delete `dev-build-astro/kit/thank-you.astro` (no copier found), repoint `open-event-items.test.ts:163` to `kit/status-lead.js`, fix `ga4-direct.md:247` and `gtm.md:332`. |
| 980 | keep C5 | `design-create-mockup/kit/video-playback.md:44,57,94`: offer manual playback only on `NotAllowedError`. |
| 981 | close | Contradicted: both generated files have freshness checks (`contracts-verify.ts:987-990`, both `deploy-core.test.ts`). |
| 982 | close | No live site: nothing reads `(pass)` or `(fail)` from a child run. |
| 983 | close | No live site: the emitter is gone and no same-bound pair exists in the repo. |
| 984 | keep C2 | Git ceiling in the one fixture. |
| 985 | keep C5, after proof | If a direct fork with `allowed-tools: [Read, Write]` fails its `!` line, fix `_template/SKILL.md:134-137`, `parallel.md:340` and the four skills' line 9. If it starts (settings allow `Bash(bun:*)`), close as not reproduced. |
| 986 | close | No failing input: ids are server-issued or operator-typed. Guard only. |
| 987 | keep C2 | Delete the exit handler that never runs under `bun test`. |
| 988 | rides #997 | Duplicate of #997. Its `test:render-satellite` claim is contradicted on bun 1.4.5. |
| 989 | close | Gate still fails closed. The one writer takes `base` from Astro's resolved config. Diagnostic wording only. |
| 990 | keep C3 | Read the TTL with its schema default. |
| 991 | close | Reproduced at the classifier (reader), but migration runs on a temp copy and halts on the candidate build. Under 6a the fix is more scanner code, not less. See fork F5.1. |
| 992 | close | No failure. The threat needs a hostile local process on a single-operator host. |
| 993 | keep C5 | `ManifestVariant` (`contracts.ts:25-28`) gains `optional`, and the validator walks it where it walks `required`. Five live SKILL.md variants declare it (reader). |
| 994 | keep C3 | Trap writes an armed line. Missing log fails. |
| 995 | keep C1 | Delete the `log-collision` guard. |
| 996 | keep C1 | Delete the source-text pins. |
| 997 | keep C2 | One isolated entry for ad-hoc runs. |
| 998 | keep C3 | Provider-site citations never reach dilutor fit. |
| 999 | keep C3 | Subdomains count as the provider's site. |
| 1000 | keep C1 | Variety pairs end at the human gate after one repair. |
| 1001 | close | Not reproduced. The seed says no failure was ever observed. |

## 4. Material forks

### C1 gate-authority

- F1.1 What voids an acceptance (#957)?
  - a. Nothing but a changed complaint id. Could invite: a stale acceptance covering changed content. The checker's next run gives changed content a new id, so the exposure is one run.
  - b. Keep the manifest binding and re-stamp it on re-answer. Could invite: the operator answers again after every content edit.
  - c. Bind to the units the complaint names, not the whole file. Adds code and a new partial-hash surface.
  - Pick a. Chart proof needed: `evaluatorCurrent`, `attemptCurrent` and `buildCurrent` (`residue-triage.ts:561-603`) have the same shape. Decide whether they go too or stay because #492 was closed against them.
- F1.2 Does a gate rerun retire old complaints (#957)?
  - a. A completed rerun of the complained skill retires every complaint it no longer reports. Retire sites exist (`hook-state-tracking.ts:2445-2458`).
  - b. Leave reruns alone and rely on F1.1a.
  - Pick a if the retire path already runs and was only cut off by `log-collision`. The seed did not establish why the rerun recorded nothing, so the chart must trace `skill-completion.ts` first.
- F1.3 Delete or narrow `log-collision` (#995)?
  - a. Delete. Could break: a duplicate dispatch overwrites a finished log and posttool completes twice.
  - b. Narrow: admit when the unit store shows drifted units. Adds a second reader of the unit store inside admission.
  - Pick a. Three reports (#433, #496, #995) plus the #957 rerun hit this one guard. Chart proof: what posttool does when a second run completes on the same `log_path`.
- F1.4 Where does #1000's bound sit?
  - a. After the existing one repair per site, leftover pairs are findings at the human gate. Deletes the blocked-row path.
  - b. Add an operator accept for a pair. Adds a record type and keeps the loop.
  - c. Make network-plan assign a distinct header and menu pattern per site up front. Removes pairs at the source but adds planning code, and contact or thank-you pairs still appear.
  - Pick a. Offer c as a later chart only if the human gate keeps rejecting networks.
- F1.5 Missing `photos.json` on networks built before the photo gate (#975)?
  - a. Halt always. Could break: updates and review reads of old networks (`satellite-review-records.ts:492,566,637,1658` also call `loadPhotosFile`).
  - b. Halt only in network-build.
  - c. Set the phase `checkpoint: true`. Adds an operator stop on every walk.
  - Pick b. Chart proof: whether network-build reads photos through a frozen renderer bundle, which would need a new renderer version.

### C2 test-isolation

- F2.1 Where does the ad-hoc rule live?
  - a. `package.json` `test` script plus one `CLAUDE.md` line. Seats read `CLAUDE.md`.
  - b. Remove the 35 module-top `CLAUDE_PROJECT_DIR` assignments. That is signpost 3b, rejected.
  - c. Ask akrogon to write `--isolate` in plans. Out of repo.
  - Pick a.
- F2.2 Shared temp primitive (signpost 3a)? Pick: none. See the dissent in C2.

### C3 satellite-truth

- F3.1 What counts as the provider's site?
  - a. Host equal or any subdomain. Could over-block shared hosts where the provider's "website" is a platform page (for example a `facebook.com` URL blocks all of facebook).
  - b. Registrable domain through a public-suffix library. New dependency.
  - c. Exact host plus a per-provider list.
  - Pick a, with one rule for the platform case to settle in the chart: a provider website on a shared platform is compared by full URL prefix, not host.
- F3.2 Where to stop provider citations (#998)?
  - a. Before fit input, so the model never judges them.
  - b. At freeze only.
  - Pick a. Keep the assembly check as the single backstop.
- F3.3 Defaults (#990)?
  - a. Reuse `satelliteConfigSchemaDefault` at the one raw read.
  - b. Turn on Ajv `useDefaults` in `satellite-ledger.ts:351` and delete about 20 `??` fallbacks. Could break: `lighthouse_sample_size_per_site` reads `|| 0` today against a schema default of 5, and `lighthouse_floors` reads `|| {}` (reader), so behavior changes silently.
  - Pick a now. b is the cleaner end state and deserves its own leaf with those two fields decided first.

### C4 browser-owner-truth

- F4.1 Report or act?
  - a. Report only: refusal names live daemons and last activity.
  - b. Also close the browser when the last tab daemon idles out (the 20-minute timer at `cdp-core.mjs:53` exits the daemon, not the browser). Could break: an operator's open headed session with logins in progress.
  - c. Per-session browsers. Large change, and logins stop being shared.
  - Pick a. b only for browsers launched headless.

### C5 small-truths

- F5.1 Is `migrate-to-baseline.js` (1,283 lines plus 663 test lines) still needed (#966, #991)?
  - a. Close both, keep the file.
  - b. Delete migration if no client project is still pre-baseline. Only the operator knows that.
  - c. Replace the scanners with a parser.
  - Pick a now and record b as an operator question. It is the largest possible deletion in this pull.
- F5.2 #993: model `optional` or remove it from manifests?
  - a. Add the field and validate it.
  - b. Remove `variants[].optional` from the five SKILL.md files. Loses declared inputs.
  - Pick a.
- F5.3 #979: is the kit file handed to workers by prose? The reader's filename grep found no copier, with low confidence on prose references. Chart proof before deleting.

## 5. Pitfalls

- P1. Deleting `log-collision` re-opens whatever #433 and #496 were first guarding. Removed by: the F1.3 proof, and a runtime test of a second completion on one log path.
- P2. Removing the manifest binding re-opens the #492 argument. Removed by: stating in the chart that the complaint id is the single identity, and deleting the sibling bindings together or naming why each stays.
- P3. Source-text pins come back the next time a lesson asks for a "shape check". Removed by: the #996 leaf deleting them without a replacement, and signpost 2a quoted in the chart.
- P4. Variety findings at the human gate get ignored, and look-alike sites ship. Removed by: the gate summary listing the pairs with their captures.
- P5. CI pins bun 1.4.4 (`.github/workflows/release-branch.yml:23`, reader) while seats run 1.4.5. Runner behavior proven on one may differ on the other. Removed by: the explicit `--isolate` flag on every script, and one bun version for both.
- P6. `bun run test` is skipped by seats who type `bun test` from habit. Removed by: nothing in this repo. The durable fix is akrogon's plan text, which is the same out-of-repo route as #967.
- P7. Host-suffix matching blocks a whole platform. Removed by: F3.1's platform rule and a fixture with a platform-hosted provider.
- P8. Closing 22 reports invites the same lessons to be refiled at the next /learn-issues run. Removed by: the closing comment naming signpost 1a, and the recorded filing-bar change.
- P9. Reader facts carry line drift (several seeds were off by 2 to 18 lines). Removed by: each leaf re-opening its lines at plan time, never copying numbers from this map.

## 6. External operations needing a charting proof

- E1. `bun test --isolate` and `--parallel` on bun 1.4.4: does `--parallel` isolate there too. Proven only on 1.4.5.
- E2. `bun run test <paths>`: confirm extra arguments pass through to the script.
- E3. `biome lint --diagnostic-level=error` (biome 2.5.13): the error prints, and the exit code and error count are unchanged.
- E4. Claude Code CLI: a directly invoked `context: fork` skill with `allowed-tools: [Read, Write]` and a `!` bun line, under `.claude/settings.json:13` `Bash(bun:*)`. Decides #985. One paid launch.
- E5. `GIT_CEILING_DIRECTORIES` stops discovery for the `git status` call in `step-commit.test.ts` when `TMPDIR` is inside a worktree.
- E6. `buildReleaseCommit` with `ref: "HEAD"` on a detached checkout (`release-build.ts:52-65`), by running the factory-update fixtures.
- E7. blepsis `launch --headed` refusal with zero and with one live tab daemon, to confirm the owner files give a true idle signal.
- E8. Ajv2020 `useDefaults`, only if F3.3b is taken.
