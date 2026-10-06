# Review B — check.review

Date: 2026-10-05. Verdict: **fix**.

Base: `e612d10ee07104ad28aa51abe8a1a6520b4dad76`.
Reviewed head: `52202e30ffb8b0ed6bbd395e5b26fe5433fc3e3b`.
Target: `origin/main`. Worktree was clean. Initial blind review, no peer review read. Debate is disabled, so no positions/rebuttal artifacts are expected.

## Fixes

### F1 — Row 1 deletes valid cyan reference data beyond its replacement

`9ceef3b64` removes the entire Cyan/Sky palette, including all eleven hexadecimal shades, from `libraries/tailwind-colors.md` (base lines 89–97). The row's approved fix scope in `implementation/rows.md` is the Info header label and semantic table mapping, not the independent palette values. Those values are not false when Info changes to blue.

Real source: a design-system invocation with client cyan brand colors. `SKILL.md:34,45` maps this library into the full/color-system routes, and `subroutines/tokens/color-system.md:22–25,71` requires full brand scales. Today that route loses its existing cyan scale reference unnecessarily. The `git diff e612d10ee...HEAD` deletion is the trace. This violates plan D5's row replacement scope and the design's prohibition on changes beyond the replacement named in the row.

Restore the cyan shades under a header without the Info assignment. Keep the blue Info header/table correction.

### F2 — Row 6 leaves the same unqualified input reference in the quickref

`kit/quickref.md:36` still says `system entry when typography_class: "system-fonts-operator-tooling"`. The template now uses `discovery_answers.typography_class`, and `SKILL.md:263` and `subroutines/tokens/typography-scale.md:44` identify that nested field as the actual input. The report explicitly acknowledges this remaining occurrence but calls it outside the row's named locations.

Real source: the ordinary design-system route receives `discovery_answers` and the kit quickref (`SKILL.md:19,79`, shared injector's documented kit inclusion). Its process summary retains the same ambiguous field reference that row 6 was accepted to fix. Brief done-criterion 2 and plan D5 require the chosen side at every occurrence, so narrowing the row to two template lines cannot exempt this occurrence.

Qualify the quickref reference as `discovery_answers.typography_class`. No prose-wording test is needed.

### F3 — The changed fenced CSS example lacks the required K4 proof

`213bbeff1` changes the fenced CSS output example at `libraries/tailwind-colors.md:169` from `var(--color-brand-600)` to `var(--color-brand-700)` and replaces its contrast comment. This is executable output text (`/* In global.css with Tailwind v4 */`, `/* Semantic tokens (USE THESE IN COMPONENTS) */`), which the design explicitly includes in byte-stable client text as “fenced output examples.” `implementation/report.md` and `implementation/fixes.md` instead claim no byte-stable text changed because losing strings were absent from hook/workflow/test/script files. That search does not establish whether an output example is byte-stable.

Real source: the loaded library's Teal Brand example used to populate global.css. The new shade is correct, but the required proof for changing that output is absent. This hits the plan's Test/fixture rows verification criterion and design K4 requirement to record old/new expectations, readers, retained coverage, both failing directions with commands/results, and counts. The existing token-contrast runner test exercises seeded token cases rather than this CSS example.

Correct the artifact classification and supply the required functional proof and reader/count record for this output change. Do not add prose-wording assertions. The mathematical fix itself should stay.

## Verification

- Read brief, plan including implementation notes, design, ponytail, and implementation report/scan/judge/rows/fixes. Reviewed every changed file and all five commits against exclusions and row scope. Opened the unchanged skill, quickref, color-system subroutine, skills AREA and reference index describing the affected behavior. No AREA file changed, so no changed-AREA path inventory is required.
- `git diff e612d10ee...HEAD`: only the three reported in-scope files. No description change, excluded contrast-table edit, code change, or test-file change. Five commits each name one row. No `Test-Change:` trailers in `origin/main..HEAD`; no changed path matches `/home/ivan/Work/infra/akrogon/src/test-files.ts`.
- Inspected recorded base/head logs at `/tmp/akrogon-1000/design-system-contra-82830c322873/dsc/{base,head}-{parity,contracts,selftest,token-contrast}.log`: parity 17 pass, selftest 2196 pass, token-contrast 1 pass and self-test PASS, contracts ok in both. Existing contracts warnings are unchanged. No code change or missing check evidence warrants rerunning the complete suite.
- Independently ran `bun -e` importing the live `contrastRatio`/`parseColor` functions from `test-audit-satellite-network/scripts/contrast-core.ts`. White contrast: teal-600 `#0d9488` = 3.7442568195065666, teal-700 `#0f766e` = 5.473250081210842, green-700 = 5.0155974781114745, amber-700 = 5.02163257594014, cyan-700 = 5.3577549124490425, emerald-700 = 5.483924052498799. Row 5's correction and row 8's named -700 recommendations are supported.
- Cross-boundary seeds and sibling-owned contrast tables remain untouched, as required. No stale external fact needs browsing or a live service probe. No operator action is required.

## Nits

None.


## check.repair — 2026-10-05

Reviewed repair range: `52202e30ffb8b0ed6bbd395e5b26fe5433fc3e3b..e8b0a8b8d2f7b52457b7f39f1f17fdded5ff1313`.

- **F1 repaired — `f8c3d5db2`**. Before: cyan palette absent. After: original eleven shades restored under `### Cyan/Sky` without assigning it to Info. Extracted fenced cyan data equals the base byte-for-byte. The blue Info header/table stay intact.
- **F2 repaired — `524420f60`**. Before: quickref `typography_class: "system-fonts-operator-tooling"`. After: `discovery_answers.typography_class: "system-fonts-operator-tooling"`. Live PCRE search for unqualified field names returns no matches across the skill. This is a prose correction with no wording test added.
- **F3 repaired — `e8b0a8b8d`**. Evidence-only commit for the existing row 5 CSS fix, with no additional repository content required. Corrected the report/fixes artifact classification and recorded readers, retained coverage, old/new outputs, commands, numeric expectations and all four results. The retained `implementation/teal-example-proof.ts` parses the actual CSS via installed PostCSS, resolves its variables, and computes contrast via the existing contrast-core. Old numeric expectation on new output fails (exit 1), new numeric expectation on old output fails (exit 1), both matching directions pass (exit 0). Each expectation has one case/one assertion; no existing test or fixture changes. Failing logs are retained in `implementation/teal-old-on-new.log` and `implementation/teal-new-on-old.log`. The new value is 5.473250081210842 and meets the existing ≥4.5 contract. Full commands and expectations are in implementation/report.md.

### Verification results

`bun install` succeeded without dependency changes. Every configured checks command passed: parity 17 pass, contracts ok, selftest 2196 pass, plus the combined test/test_changed commands. Plan's token-contrast self-test and runner test pass (1 runner case). Logs: `/tmp/akrogon-1000/design-system-contra-82830c322873/tmp.JZBwgiYboH`. No merge_checks run during repair.

Every plan done-criterion rechecked: scan records complete; all initial commits name one row; repair commits each concern one finding; losing-side search empty; cyan data preserved; four in-scope files only, no description/table/test/fixture/code edit. Byte-stable row 5 proof is now recorded. Worktree is clean. No Handed to A items and no operator actions remain.

Disposition: request merge.


## merge — 2026-10-05

Prior reviewed head: `e8b0a8b8d2f7b52457b7f39f1f17fdded5ff1313`. Old base: `e612d10ee07104ad28aa51abe8a1a6520b4dad76`. Rebase target/refreshed AKROGON_BASE: `33d21cb7ba508dba3bb2bd5a0ce36d991ce7a583` (`origin/main`). Resolved head: `988f1eee26bafb5bb7d4f748f27617ecd9e4b6c8`.

Conflict: wcag-contrast.md light-mode guidance. Kept upstream background verification and this leaf's white-background shade examples. No table, test or fixture changed in resolution. Range-diff recorded before merge checks:

```text
1:  9ceef3b64 = 1:  aed6faf9d k4-policy(design-system-row-1): Info is blue family, not cyan
2:  89ac9068d = 2:  c5055c771 k4-policy(design-system-row-2): drop Google Font mandate, any source valid
3:  213bbeff1 = 3:  8892d37d6 k4-policy(design-system-row-5): teal-600 fails AA, accent example deepened to brand-700
4:  fab0bb564 = 4:  83fee4de7 k4-policy(design-system-row-6): qualify exception field as discovery_answers.typography_class
5:  52202e30f ! 5:  41140e2c7 k4-policy(design-system-row-8): -600 fails AA for green/amber/cyan/teal/emerald, restrict claim
    @@ .claude/skills/design-create-design-system/libraries/wcag-contrast.md: Use **neu
      Use **neutral-400 or lighter** for body text to guarantee AA compliance.
      
      ### Brand Colors for Text
    --- Light mode: Use **-600** or darker shade
    -+- Light mode: `-600` is not always AA — `blue-600` and `red-600` pass; `green`, `amber`, `cyan`, `teal`, and `emerald` need `-700` or darker
    +-- Light mode: Verify the selected shade against its background for the text's required contrast ratio
    ++- Light mode: Verify the selected shade against its background for the text's required contrast ratio. On white, `-600` is not always AA — `blue-600` and `red-600` pass; `green`, `amber`, `cyan`, `teal`, and `emerald` need `-700` or darker
      - Dark mode: Use **-400** or lighter shade
      
      ### Placeholder Text
6:  f8c3d5db2 = 6:  7e4f57c6d fix(design-system-row-1): retain cyan palette without Info assignment
7:  524420f60 = 7:  3c0abe9a7 fix(design-system-row-6): qualify quickref discovery input
8:  e8b0a8b8d = 8:  988f1eee2 docs(design-system-row-5): record fenced CSS contrast proof
```

### Merge verification failed

Rebase target: `33d21cb7ba508dba3bb2bd5a0ce36d991ce7a583`. Rebased head: `988f1eee26bafb5bb7d4f748f27617ecd9e4b6c8`.

`bun install` succeeded with no dependency changes. All configured checks passed: parity 17, contracts ok, both combined test commands exit 0, standalone selftest 2206 pass/0 fail (128.56s). The rebased fenced CSS functional probe passes with 5.473250081210842.

`bun run framework:verify` exited 1. Its nested hooks:selftest had 2205 pass and 1 fail: `spawned Bash hook blocks compact, option-addressed, path-qualified, assignment-prefixed, multi-target, and node-e bypasses`, at write-lane-reachability.test.ts:912. The log explicitly records the 5000ms timeout and killed dangling process, then the assertion that the spawned hook should return status 2 for `sh -cx "printf x > .spec/workspaces/website/orchestrator/foo.md"`. This same test passed in the preceding standalone checks run. No hook or test file changed in this leaf. A timeout is observed, but its cause is not established.

Logs: `/tmp/akrogon-1000/design-system-contra-82830c322873/tmp.gtlsQlxRiR/{parity,contracts,test,test_changed,selftest,verify}.log`. Failing terminal context:

```text
framework:verify:fast | hooks:selftest                     | killed 1 dangling process
framework:verify:fast | hooks:selftest                     | 907 |       cwd: sourceRoot,
framework:verify:fast | hooks:selftest                     | 908 |       input: JSON.stringify({ tool_name: 'Bash', tool_input: { command } }),
framework:verify:fast | hooks:selftest                     | 909 |       encoding: 'utf8',
framework:verify:fast | hooks:selftest                     | 910 |       env: { ...process.env, CLAUDE_PROJECT_DIR: tempRoot, TAMDOMA_TEST_MODE: 'true' }
framework:verify:fast | hooks:selftest                     | 911 |     });
framework:verify:fast | hooks:selftest                     | 912 |     expect(result.status === 2, `Expected spawned Bash hook to block: ${command}`).toBe(true);
framework:verify:fast | hooks:selftest                     |                                                                                          ^
framework:verify:fast | hooks:selftest                     | error: Expected spawned Bash hook to block: sh -cx "printf x > .spec/workspaces/website/orchestrator/foo.md"
framework:verify:fast | hooks:selftest                     | 
framework:verify:fast | hooks:selftest                     | Expected: true
framework:verify:fast | hooks:selftest                     | Received: false
framework:verify:fast | hooks:selftest                     | 
framework:verify:fast | hooks:selftest                     |       at <anonymous> (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/design-system-contradictions/.claude/hooks/tests/write-lane-reachability.test.ts:912:84)
framework:verify:fast | hooks:selftest                     | (fail) spawned Bash hook blocks compact, option-addressed, path-qualified, assignment-prefixed, multi-target, and node-e bypasses [5000.51ms]
framework:verify:fast | hooks:selftest                     |   ^ this test timed out after 5000ms.
framework:verify:fast | hooks:selftest                     | (pass) spawned Bash hook blocks guarded log writes [183.18ms]
framework:verify:fast | hooks:selftest                     | (pass) spawned Bash hook blocks relative writes under a guarded cwd [100.79ms]
framework:verify:fast | hooks:selftest                     | (pass) Bash classifier leaves ordinary and non-mutating mentions unchanged [2.35ms]
framework:verify:fast | hooks:selftest                     | (pass) T-IMPORT has no import side effects and exported renderers work [5.97ms]
framework:verify:fast | hooks:selftest                     | 
framework:verify:fast | hooks:selftest                     | 1 tests failed:
framework:verify:fast | hooks:selftest                     | (fail) spawned Bash hook blocks compact, option-addressed, path-qualified, assignment-prefixed, multi-target, and node-e bypasses [5000.51ms]
framework:verify:fast | hooks:selftest                     |   ^ this test timed out after 5000ms.
framework:verify:fast | hooks:selftest                     | 
framework:verify:fast | hooks:selftest                     |  2205 pass
framework:verify:fast | hooks:selftest                     |  1 fail
framework:verify:fast | hooks:selftest                     |  17884 expect() calls
framework:verify:fast | hooks:selftest                     | Ran 2206 tests across 146 files. [129.61s]
framework:verify:fast | hooks:selftest                     | Exited with code 1
```

The full core verification continued and completed (1791.66s). The overall framework command remains red because of the nested hook test. No retry, push or merged preflight was attempted after this failure. Removed the newly generated untracked Python bytecode file and its otherwise empty __pycache__ directory. Worktree is clean. Route to check.fix under the merge skill's red-check rule.


## Re-check B after check.fix — 2026-10-05

Verdict: **ready**.

Prior merge-reviewed head and current head are both `988f1eee26bafb5bb7d4f748f27617ecd9e4b6c8`. Rebased base remains `33d21cb7ba508dba3bb2bd5a0ce36d991ce7a583`. `git diff 988f1eee26bafb5bb7d4f748f27617ecd9e4b6c8..HEAD` and the corresponding commit log are empty. Worktree is clean. No repair-introduced behavior, assertion or fixture change exists. No Test-Change trailers in origin/main..HEAD, and no test-file edit since the prior review.

Read the appended check.fix report and inspected `/tmp/akrogon-1000/design-system-contra-82830c322873/tmp.bSKhrYeXFB/head-verify.log`. It records the previously failing spawned Bash hook test passing in 2667.05ms (line 3772), the fast suite completing in 164.44s, and core completing in 1875.83s. Search found no failed Bun cases, non-zero child exits or framework script failure in the completed head log. Report records the complete framework rerun as green. Earlier standalone configured checks at the identical head were already green, so no unchanged checks were repeated.

F1–F3 remain resolved as documented in the repair entry. The merge-stage red check is cleared by a complete green run at the unchanged rebased head. The interrupted base run is incomplete and establishes no base-defect comparison. Concurrent load is a plausible explanation for the observed timeout, not a demonstrated root cause. No current blocking defect follows from that uncertainty or from the empty repair diff.

No new Fixes, Nits or operator actions. Request merge. A future rebase requires checks on that new integration state.


## merge resumed — 2026-10-05

Prior reviewed head `988f1eee26bafb5bb7d4f748f27617ecd9e4b6c8` rebased without conflicts onto fetched origin/main `c3139e93a5ec36f8ecd6330bb3a768f630472c5c`. New head `f8ba566bdc31df8e8ae58d0e482d6674ece8cb28`. AKROGON_BASE refreshed from akrogon config. Integration changed, so prior green full verification is not reused. bun install completed with no dependency changes. Four scoped Markdown/YAML files differ from target. Range-diff:

```text
1:  aed6faf9d = 1:  b9a8100b0 k4-policy(design-system-row-1): Info is blue family, not cyan
2:  c5055c771 = 2:  77d83e0c7 k4-policy(design-system-row-2): drop Google Font mandate, any source valid
3:  8892d37d6 = 3:  f0b7a71bd k4-policy(design-system-row-5): teal-600 fails AA, accent example deepened to brand-700
4:  83fee4de7 = 4:  e68cf26d7 k4-policy(design-system-row-6): qualify exception field as discovery_answers.typography_class
5:  41140e2c7 = 5:  5d34dc237 k4-policy(design-system-row-8): -600 fails AA for green/amber/cyan/teal/emerald, restrict claim
6:  7e4f57c6d = 6:  837615240 fix(design-system-row-1): retain cyan palette without Info assignment
7:  3c0abe9a7 = 7:  6378e3cb5 fix(design-system-row-6): qualify quickref discovery input
8:  988f1eee2 = 8:  f8ba566bd docs(design-system-row-5): record fenced CSS contrast proof
```

### Resumed merge checks green

Target `c3139e93a5ec36f8ecd6330bb3a768f630472c5c`, tested head `f8ba566bdc31df8e8ae58d0e482d6674ece8cb28`. All configured checks exited 0: parity (17 pass), contracts, combined test and test_changed, selftest (2206 pass, 148.86s). `bun run framework:verify` exited 0, core 1858.77s. The previously failing hook test passed within framework verification (2677.66ms). The ten-site navigation run passed all checks. Rebased CSS probe remained 5.473250081210842. Logs: `/tmp/akrogon-1000/design-system-contra-82830c322873/tmp.ZHWv4Tc9yd/{parity,contracts,test,test_changed,selftest,verify}.log`. No advisory commands configured.

First merged --check refused solely because verification generated an untracked Python bytecode cache. Removed only that generated file and its otherwise empty directory. No source or integration changed, so green checks remain applicable. Completion-owner briefs for all eleven issue leaves were gathered earlier in this session and retained as context.


### Non-fast-forward retry

Merged --check passed after generated-cache cleanup. Fast-forward push of `f8ba566bdc31df8e8ae58d0e482d6674ece8cb28` was rejected because origin/main advanced. Fetched and rebased without conflicts onto `d0187e139f8248e00233a5a1f8565612e4e16a9c`. New tested candidate `62c129206b077f47b19eddd4ecb91600fba72103`. AKROGON_BASE refreshed from config. Repeat configured checks and full merge verification on the new integration. No force push.

### Non-fast-forward retry checks green

Base `d0187e139f8248e00233a5a1f8565612e4e16a9c`, tested head `62c129206b077f47b19eddd4ecb91600fba72103`. All configured checks exited 0: parity (17 pass), contracts, both combined test commands, selftest (2206 pass, 146.12s). Full `bun run framework:verify` exited 0, core 1861.67s. Ten-site navigation run passed all checks. Logs: `/tmp/akrogon-1000/design-system-contra-82830c322873/tmp.ECkxNcB1cl/{parity,contracts,test,test_changed,selftest,verify}.log`. Removed only regenerated untracked Python bytecode and its empty directory before preflight. No code or integration changed after verification.


### Second non-fast-forward retry

Merged --check passed at `62c129206b077f47b19eddd4ecb91600fba72103`; push rejected because origin/main advanced again. Fetched and rebased without conflicts onto `5a5000dd14201306b67f2e4abe8238aa7839aa54`. New candidate `a989ded64c00704667470677916317a9b3ce224f`. AKROGON_BASE refreshed from config. Repeat all checks on the new integration.

### Second retry checks green — 2026-10-06

Base `5a5000dd14201306b67f2e4abe8238aa7839aa54`, tested head `a989ded64c00704667470677916317a9b3ce224f`. All configured checks exited 0: parity (17 pass), contracts, both combined test commands, selftest (2206 pass, 157.94s). Full `bun run framework:verify` exited 0, core 1833.56s. Ten-site navigation run passed all checks. Logs: `/tmp/akrogon-1000/design-system-contra-82830c322873/tmp.hNFYMofGpl/{parity,contracts,test,test_changed,selftest,verify}.log`. Removed only regenerated untracked Python bytecode and its empty directory before preflight. No code or integration changed after verification.


### Third non-fast-forward retry — 2026-10-06

Merged --check passed at `a989ded64c00704667470677916317a9b3ce224f`; push rejected because origin/main advanced again. Fetched and rebased without conflicts onto `fc6e3fe378165348668c69e05529560e3385134f`. New candidate `7fa54fc1ea4dc709af2dbd63323e8b5cf3f6aafa`. AKROGON_BASE refreshed from config. Repeat all checks on the new integration.

### Third retry checks green — 2026-10-06

Base `fc6e3fe378165348668c69e05529560e3385134f`, tested head `7fa54fc1ea4dc709af2dbd63323e8b5cf3f6aafa`. All configured checks exited 0: parity (17 pass), contracts, both combined test commands, selftest (2206 pass, 150.63s). Full `bun run framework:verify` exited 0, core 1846.36s. Ten-site navigation passed all checks. Logs: `/tmp/akrogon-1000/design-system-contra-82830c322873/tmp.CCiq7q2gqS/{parity,contracts,test,test_changed,selftest,verify}.log`. Removed only regenerated Python bytecode and its empty directory. No code or integration changed after verification.

### Fourth non-fast-forward retry — 2026-10-06

Merged --check passed at `7fa54fc1ea4dc709af2dbd63323e8b5cf3f6aafa`; push rejected because origin/main advanced. Fetched and rebased without conflicts onto `35b41a05649904861e0d9d4198675de5889c0e7f`. Candidate `360e04e465a56b7837a496e555d7e2f682ff5a58`. AKROGON_BASE refreshed from config. Repeat every configured check.

### Fourth retry checks green — 2026-10-06

Base `35b41a05649904861e0d9d4198675de5889c0e7f`, tested head `360e04e465a56b7837a496e555d7e2f682ff5a58`. Every configured check exited 0: parity (17 pass), contracts, both combined test commands, selftest (2206 pass, 146.90s). Full framework verification exited 0, core 1815.88s. Ten-site navigation passed. Logs: `/tmp/akrogon-1000/design-system-contra-82830c322873/tmp.bE0osZ998v/{parity,contracts,test,test_changed,selftest,verify}.log`. Removed only regenerated Python bytecode and its empty directory. No code or integration changed after verification.

Merge preflight passed. Fast-forward push confirmed: origin/main advanced from `35b41a05649904861e0d9d4198675de5889c0e7f` to tested head `360e04e465a56b7837a496e555d7e2f682ff5a58`. Completion-owner briefs for all eleven leaves were gathered before completion.
