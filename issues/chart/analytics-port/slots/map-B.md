# Map B: analytics-port (slot B, 2026-11-22)

Written blind. Evidence is from framework main `79ddb36cf2` and Buffalo `f772a0b07..12d61837f` (R0..R1). FB = `1533d719d7`. SK = `.claude/skills/arch-create-analytics-config`. No `.env` was read. Method: for all 182 range files I compared four blobs (Buffalo R0, Buffalo R1, framework FB, framework HEAD) and ran a trial `git merge-file` on every drifted file.

## 1. Port mechanics

- F1. Base check: Buffalo R0 equals framework FB for 178 of 182 paths. The 4 exceptions carry a Buffalo-local edit made before the range: the three website blueprints (`after_phase: development-page-assembly-finalize`, one line each) and `.claude/hooks/tests/context-loading-coverage.md` (a `meta-batch-slot-11` row). For these, apply the range hunks only, never the whole file.
- F2. 166 of 182 files have no framework drift and port by whole copy or delete: all 31 added files, all 9 deletions, all 128 fixture files (`git diff FB..HEAD -- SK/scripts/fixtures` is empty), and these changed files: the five SK scripts (`gtm-import-rules.js`, `serialize-gtm-import.js`, `verify-gtm-import.js`, `prepare-offer-import.js`, `verify-analytics-apply.js`), `run-execute-branch-live.ts`, `SK/test/declined-import.test.ts`, `SK/test/click-selector.test.ts`, `analytics-preflight-election.test.ts`, `goal-to-gtm.md`, `goals-schema.yaml`, `spa-tracking.md`, `generate-desired-state.md`, `plan-summary.md`, `execute-run.md`, `declined-import.md`, `check-credentials.md`, `kit/templates/README.md`, `api-log.md.j2`, `google-oauth.md`, `_shared/subroutines/README.md`, `connectors/_principles.md`, `status-lead.js`, `thank-you.astro`.
- F3. 16 files drifted and need a hunk merge. 14 merge clean in the trial (framework commit in brackets): `.claude/docs/analytics-tracking.md` [6d2f1f9286, a3d593530a], `analytics-config-contracts.test.ts` [82c1f45eb9], `validate-handoff-schema.test.ts` [9 commits], `SK/kit/config-schema.yaml` [6d2f1f9286, 9d7cd87357], `SK/kit/contracts.md` and `quickref.md` [9d7cd87357], `implementation-guide.md.j2`, `goal-event-mapping.md` [6d2f1f9286], `write-deliverables.md` [6d2f1f9286, 9d7cd87357], `dev-build-astro/subroutines/analytics/gtm.md` [4de1eab908, 73812b9217, a3d593530a], the three blueprints [a6d78a8391, 570559518d, d4a8fbf2d0, 32cc3128d9], `.env.example` [470cad4dae].
- F4. Two real conflicts:
  - `SK/SKILL.md`, the subroutine catalog table. Framework `e52c065536` dropped the `key inputs` and `key outputs` columns from every row. Buffalo removed three rows (`api/resolve-target`, `api/workspace-resolver`, `apply/execute-api-sequence`) and reworded three (`api/check-credentials`, `apply/declined-import`, `apply/execute-run`). Resolution: keep the 4-column rows, drop the three rows, take Buffalo's purpose and use-when text.
  - `.claude/hooks/tests/context-loading-coverage.md`, the SK row (target count 22 to 19). Framework `b0014b809f` regenerated it. It is generated output: rerun `bun .claude/hooks/tests/scan-context-loading.ts` (writes at `scan-context-loading.ts:241`), never hand-merge. `hooks:verify-libraries` byte-compares it.
- F5. Commands on main: `skills:typecheck`, `hooks:typecheck`, `hooks:verify` exist in `package.json`. All four scripts carry `--self-test`. The three hooks test files exist. `SK/test/apply-gtm-api.test.ts` is new. `test:analytics-selftest-aggregation` is absent, as the seed says. The seed's pass counts (353, 43, 298, 5503) will not match main: main adds `SK/test/open-event-items.test.ts` and 987 commits. Criteria must use exit codes, not counts.
- F6. `apply-gtm-api.ts` imports `zod` and calls `z.json()` (zod 4). `zod` is declared in neither repo's `package.json`. It resolves only through other packages (`bun.lock`: `@astrojs/sitemap`, `emdash`), and `chromium-bidi` pulls zod 3. Consequence if built as written: a dependency update can break the apply script at import. The port must declare `zod` in `package.json`. This is one edit beyond "paths differ".
- F7. No `package.json` script names `SK/test/declined-import.test.ts` or `click-selector.test.ts`. Only `test:open-event-items` names one SK test. So the new 29-test fake would not run inside `framework:verify` unless the port adds a script line. Low confidence: I did not read `run-verify-stages.ts`.
- F8. New code depends on `_shared/libraries/secret-env` (`redact`, `registerSecret`, `resolveSecret`, `readSecret`). It exists on main with one added line since FB. The API is intact.

## 2. Scope

- F9. "Ships the reference code below" has to mean the whole range. Code and prose are bound by tests: `analytics-preflight-election.test.ts` on main asserts "each website blueprint instructs the orchestrator ask before preflight dispatch", and the ported test asserts the bound election instead. `analytics-config-contracts.test.ts` reads `goal-to-gtm.md` text. `validate-handoff-schema.test.ts` lists the subroutines. Also the model still writes `gtm-desired-state.json` from `goal-to-gtm.md`, and the ported `verify-gtm-import.js` `measurementFindings` rejects `gaawc` and `eventParameters`. A code-only port halts every walk at the import gate.
- F10. Drift the reference never saw, and whether ported code must accept it:
  - open-event-items and GA4 click bindings (6d2f1f9286, 9f17d681a8, d5898a9a53, 02f43369cb, b7ba8ff103, 49881652c5, 61d609e090, 593e3dd820): `SK/scripts/open-event-items.ts` reads `analytics-config.yaml` and only `customEvent` triggers (`customEventNames`). The port changes tags and the form lead trigger (page view to `domReady`), not custom event triggers. Its fixtures hold no `gaawc` or `eventParameters`. No code change needed. Proof: `test:open-event-items` stays green.
  - 6d2f1f9286 also deleted prose in six files Buffalo edits (`goal-event-mapping.md` minus 89 lines, `analytics-tracking.md` minus 84). A whole copy of those files restores the deleted prose.
  - Consent ad-signals (9d7cd87357, fc2cdf359d, a3d593530a): `consent-mode-tag.json`, consent fixtures, `test/run-fixtures.ts`. Outside the Buffalo set. Kept as is.
  - `bfa99cc5bd` changed `SK/verification-gates.json`. The seed's stale-text pointer `verification-gates.json:13` has moved to the gate description at line 17.

## 3. The live Done-when clause

- F11. Buffalo's saved run is at `.spec/workspaces/website/deliverables/architecture/analytics-config/buffalo-exterminators/outputs.json` in the Buffalo repo: `run: built`, published 10, previous 9, `matched: true`, container GTM-WM22RG2N.
- F12. Converge rule, `runApply` in `apply-gtm-api.ts`: if the live version's description equals `SIGNATURE` and `contentDiff` is empty, the plan is `readback-only`. Then `publish` is skipped and `ensureKeyEvents` posts only missing key events. A rerun of identical content on Buffalo's container makes zero writes and no `:publish` call. `outputs.json` records `run: readback-only`, `previous_version: null`. The console line still prints "published version 10". `verify-analytics-apply.js` never reads `run`, so the gate passes.
- F13. A readback-only run does not publish. What it proves on framework paths: `.env` loading, token refresh, target lookup (`resolveTargets`), and the content check against real Google storage. The publish path would be proven only by the reference run, plus blob identity of the copied files with R1.
- F14. The same command is not safe by construction. If live is no longer version 10 as this skill made it, `runApply` falls to `build` and publishes. There is no dry-run flag.
- F15. Who runs it: a leaf seat, no model. From the framework root (Bun loads `.env` from the working directory, `secret-env` `readSecret` reads `process.env`): `bun SK/scripts/check-google-access.ts --gtm-container … --ga4-property … --ga4-measurement …`, then `bun SK/scripts/apply-gtm-api.ts --deliverable-dir <temp copy of Buffalo's deliverable dir>`. The script writes `outputs.json` and `api-log.md` into that dir, so it must be a copy. Identity: the Google account behind the refresh token in the framework `.env` (N1).
- F16. Signpost 6a: a readback-only run changes nothing, so 6a is untouched. Any build on Buffalo's container publishes a new live version that the Buffalo site loads. That is a change to the Buffalo site's behavior even with the repo untouched.

## 4. The seed's open items

Inside this chart's outcome (the decision says the scripts prove the run worked):
- I1. Stale `outputs.json`. `runApply` writes it only at the end. Every earlier halt leaves the previous file. `verify-analytics-apply.js` checks targets, `matched`, and live equals published. It does not tie the file to this run or this import file. A failed rerun after a plan change passes the gate on the old file. Fix that removes the state: delete `outputs.json` as the first step of `runApply`.
- I2. Readback proves storage, not firing (version 7). See fork K8-3.
- I3. Stale text: the `verification-gates.json` description, "GA4 Configuration tag" at `analytics-config-contracts.test.ts:387`, `spa-tracking.md` telling the operator to remove the destination tag's trigger, the `Analytics.astro` comment, `outputs.json` `property_name` holding a resource path, and the "published version" console line on a readback-only run (F12, my finding).
- I4. The `dest_ga` import file has never been imported in the Tag Manager console. The outcome says the JSON import stays the opt-out, and its new shape is unmeasured. See N5.

Separate destinations: #745 (ecommerce storefront events). The offer and declined paths emitting a second config tag (only `build` in `apply-gtm-api.ts` has `DUPLICATE_GOOGLE_TAG`): new seed. A `form_name` custom dimension: new seed. `connectors/gsc-api`: out by lock.

Recorded only: `form_location` by design. GA4 receipt not observed. The GA4 account link unverified. No rollback before a halt (the converge rule covers reruns). Blueprints bind `analytics_election: apply`: this is the lock. Its consequence is that a walk with no keys halts `MISSING_CREDENTIALS` at preflight (`check-credentials.md`) until keys are added or the operator asks for `decline`. There is no silent fallback.

## 5. Open forks

- K8-1. What is the port unit? O1 (recommended): the whole range in one leaf. O2: code tables only. O3: code and fixtures first, prose second. O1 removes the markdown API arm in one step. O2 and O3 cannot pass the gates (F9), so they invite a leaf that never merges.
- K8-2. What satisfies the live clause for the framework? O1 (recommended): Buffalo's container, expected `readback-only` on version 10 and `matched`, plus blob identity of the new files with R1 as proof that the bytes that published version 10 are the bytes shipped. Zero client writes, 6a untouched. It leaves "a `:publish` call from framework paths" unproven until the first new walk. O2: the operator names a second real container, with a full build and publish there. It needs a deliverable dir for that container, which only a real walk produces, so the proof waits on a client. O3: force a rebuild on Buffalo's container. It needs a flag the reference lacks, writes to a client container for no content change, and touches 6a.
- K8-3. Does a headless hit check join the apply's proof? O1: no, record what stays unproven. O2 (recommended): its own leaf after the port, reusing the capture in `SK/scripts/verify-offer-tracking.ts` (Playwright, `ctx.route(/\/g\/collect/)`, hits blocked) for the base goals, run when a live URL exists. It catches the version 7 class: a stored trigger that never matches the built site. It could break on sites not yet live or on opt-in consent, and it adds a browser run to the phase. O3: a static check of the trigger pattern against `dist`. Cheaper, but it misses ordering faults like run 4. By the signpost's reading of "simplify" O2 is an addition, not a simplification, so it must not hold the port.
- K8-4. Where do the open-item fixes (I1, I3) land? O1 (recommended): a follow-on leaf on top of the port, with a fail-first test in the stateful fake. O2: inside the port leaf. That breaks blob identity with R1 and the lock's "adapted only where paths differ". O3: record only. That leaves a gate that passes on a failed run.
- K8-5. What happens to `run-execute-branch-live.ts` and its recordings (`.claude/workflow/scripts/fixtures/execute-branch/{apply,declined}`, recorded 2026-10-17, two paid `claude -p` sessions)? The port changes their model-facing inputs: the `CASES` prompt text, `execute-run.md`, `declined-import.md`. The reference kept them "as captured" (`12d61837f`). Nothing replays them: no `package.json` script names the runner. O1: re-record both, cut into its own leaf under 5a (2 paid sessions, covered by N2). O2: keep as is. They then show `api/resolve-target`, an arm that no longer exists. O3 (recommended, low confidence): move the `DESIRED_STATE_MISMATCH` guard from `execute-run.md` Step 3a into the script and delete the runner and both recordings. No script holds that guard today. `runApply` would catch a wrong ID only at the content check, after the workspace writes.

## 6. Removals

- R9a. The five subroutines (`connectors/gtm-api.md`, `connectors/ga4-admin-api.md`, `api/resolve-target.md`, `api/workspace-resolver.md`, `apply/execute-api-sequence.md`) and four kit files (`ga4-config-tag.json`, `ga4-event-tag.json`, `gtm-desired-state.json.j2`, `outputs.json.j2`). Evidence: on main, a grep for these names outside the 20 files the port rewrites hits only recordings (`fixtures/execute-branch/*/{receipt.json,session.jsonl}` and the `csp-spine` and `client-voice-spine` transcripts). At R1 the same grep over `.claude`, recordings excluded, returns nothing. The two mechanical readers, `validate-handoff-schema.test.ts` and `context-loading-coverage.md`, are in the port set. `kit/gtm-templates` has readers only for `clarity-tag.json`.
- R9b. Prose the scripts own (trim commit `bebb975bc`): step lists, halt-code copies, rerun text, and the `api-log.md.j2` call tables. `appendApiLog` writes the log now.
- R9c. The orchestrator's apply or decline question in the three blueprints (replaced by the bound election, per lock).
- R9d. Candidate: `run-execute-branch-live.ts` and its two recordings (K8-5 O3).

## 7. Proof

- Pure script: the four self-tests, `bun test` on `SK/test/` (stateful fake: reruns, failed publish, foreign version ahead, retries, pacing), the three hooks tests, `skills:typecheck`, `hooks:typecheck`, `hooks:verify`, `test:open-event-items`. Add: blob identity of the copied new files with R1, a zero-hit grep for the removed names, and a check that no framework-deleted line returns in the 14 merged files.
- Live: `check-google-access.ts` (read-only) and the apply on a copy of Buffalo's deliverable dir (K8-2).
- Paid model: none for the port. Only K8-5 O1 buys two sessions.
- Investigate, do not silently reuse: `.claude/hooks/tests/fixtures/csp-spine/recordings/stage-1` is a recorded run of this skill, and the port changes that stage's instructions. The changed files do not feed the CSP output (`output/security-hints` is untouched), so reuse looks justified. Low confidence.

## 8. Pitfalls

- P1. A merge drops framework drift. Removed by a script rule: whole copy only when `git diff FB..HEAD -- <path>` is empty, else `git merge-file` with Buffalo R0 and R1. The conflict set is fixed at two (F4).
- P2. A publish overwrites client hand edits. `build` changes only resources whose note is `SIGNATURE`, and halts `RESOURCE_NAME_CONFLICT`, `DUPLICATE_GOOGLE_TAG` and `UNPUBLISHED_VERSION_AHEAD`. What remains is F14.
- P3. A retried POST makes a duplicate. `exchange` retries network failures and 5xx for POST. A second create of the same name is refused by Tag Manager (low confidence) and the next run replaces this skill's own resources. A retried `create_version` hits a consumed workspace, and the next run takes `published-existing`. Key events accept 409. The converge rule already covers it. Add nothing.
- P4. A fixture regenerated against the wrong shape. Removed by copying fixture directories and never regenerating on main. A failing self-test after the copy is investigated, not regenerated to green.
- P5. Keys in logs. `GoogleApiHalt` passes message and body through `redact`, `refreshAccessToken` registers the access token, `check-google-access.ts` prints names only, and the token rides in a header, not the URL. The leaf must never print `.env`.
- P6. Undeclared `zod` (F6). P7. Pinned pass counts (F5). P8. A stale `outputs.json` passing the gate (I1).
- P9. Open leaves with branches on the same files: `runner-names-unbound-route` (`SK/SKILL.md`, one line outside the catalog table), `record-amend-skill` (coverage file, adds a row), `handoff-inputs-checked` (`validate-handoff-schema.test.ts`, appends at the end), `csp-finds-fonts-and-outputs` (the three blueprints, one deleted line each), `inline-markdown-refuses-blocks` (`package.json`). None overlaps the port's hunks except the coverage file, which is regenerated at rebase.

## 9. Leaf split

- L1 `analytics-port`: the whole range (K8-1 O1), `zod` declared, the new test wired into verify. Proof is script only. Waits on nothing. It rebases over the P9 leaves.
- L2 `analytics-live-proof`: the access check and the apply on a copy of Buffalo's deliverable dir. No code. Waits on L1 and N1.
- L3 `apply-outputs-per-run` (K8-4 O1): `outputs.json` deleted at run start, the console line names the run kind, stale text fixed. Waits on L1.
- L4 `base-goal-hit-check` (K8-3 O2, if taken): waits on L1. Its live proof waits on N1.
- L5 (K8-5): either a re-record leaf (O1) or the guard-in-script leaf that deletes the runner (O3). Waits on L1.

No leaf waits on another chart's leaf.

## 10. Operator-only needs beyond N1

- N4. The N1 grant should say whether a build and publish on Buffalo's container is allowed if live is no longer version 10 (F14). Without it, L2 stops at the first sign of drift.
- N5. One console import of a `dest_ga` import file in the Tag Manager UI (I4). The import is a UI action (low confidence that the API has no import call). Or the operator accepts it as unproven.
- N6. Only for K8-2 O2: a second real container and property.

## Bottom line

The port is a mechanical script job: 166 files copy clean, 14 merge clean, 2 conflicts have fixed resolutions, plus a `zod` declaration and one test wiring line. The live clause is the real decision: an identical rerun on Buffalo's container is `readback-only` and publishes nothing (K8-2).
