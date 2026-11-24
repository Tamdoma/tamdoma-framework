# Design: buffalo-live-readback

## Binding decisions, verbatim

### Seed decision #795 (issues/chart/analytics-port/forks/seed-795.md, whole file)

#### Question

Tamdoma/tamdoma-framework#795: Analytics apply arm was agent-run curl markdown with no proof step: its googtag/gaawc shapes never compiled on a real container, and the thank-you lead trigger missed the page and fired before form_name

Heading: `## Operator decision (Ivan Juras, 2026-11-20)`

#### Findings

Account check 2026-11-22: author `ivanjuras`, `permission` admin (`gh api repos/Tamdoma/tamdoma-framework/collaborators/ivanjuras/permission --jq .permission`); `lastEditedAt` null, `userContentEdits.totalCount` 0 (graphql issue read); pull time 2026-11-22T09:20:08Z. Section not inside a fenced block.

Finding, 2026-11-22 (A, B, C; non-blocking, the decision stands): a framework run on Buffalo's container GTM-WM22RG2N with Buffalo's saved import file converges to `readback-only` and publishes nothing, because live version 10 was made by byte-identical code (`apply-gtm-api.ts` `runApply` `ours`). The Done-when's "a live apply on a real container publishes and reads back clean" therefore supports two readings for the leaf: R2, the 2026-11-20 reference publish counts and the framework copy reads back clean (A's reading under autopilot, forks/live-clause.md), and R1, the framework copy itself publishes on a real container. Named for the operator.

#### Taken

#### Operator decision (Ivan Juras, 2026-11-20)

- The Google API path is the default for the website analytics apply (`analytics-apply-preflight` / `analytics-apply-execute`). The operator only adds three keys to the project-root `.env`: `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`, `GOOGLE_OAUTH_REFRESH_TOKEN`. The JSON container import stays as the opt-out (declined) path.
- The phase, the skill and its subroutines prove in code that the run worked: scripts do the API calls, publish, and read the live version back. No agent-written API calls from markdown.
- The GA4 config tag moves off the legacy GA4 Configuration tag (`gaawc`), and the first live run goes to the client's real container, not a scratch container.
- Buffalo Exterminators is the first live test. Its repo, Tamdoma/buffalo-exterminators, is the reference implementation: copy or read its code instead of writing it again, so the framework does not do the same work twice.

Not in scope: the Search Console connector (`connectors/gsc-api`) still reads the keys as shell variables with curl.

Done when: the framework ships the reference code below (adapted only where framework paths differ), its tests and gates pass, and a live apply on a real container publishes and reads back clean.

seed decision from Tamdoma/tamdoma-framework#795, taken at import on 2026-11-22, not asked, decided by ivanjuras

### Live clause and completion owner (issues/chart/analytics-port/forks/live-clause.md, whole file)

#### Question

1. What satisfies "a live apply on a real container publishes and reads back clean"? (1a) Reading R2: the reference apply on Buffalo's real container GTM-WM22RG2N (2026-11-20, `outputs.json` `run: built`, published 10, previous 9, `matched: true`) is the publish; the framework ships byte-identical scripts; a live leaf runs the framework copy's `check-google-access.ts` and `apply-gtm-api.ts` on a copy of Buffalo's saved deliverable dir and it converges to `readback-only` with readback matched, zero writes. (1b) Reading R1: the framework copy itself publishes, on an operator-named non-Buffalo real container fed a script-built import file (C) or on a new client's walk (B). (1c) Force a rebuild on Buffalo's container.
2. Who owns #795's completion? (2a) Two issues: `analytics-apply-port` (port and follow-on, `sources: []`) and `analytics-live-readback` (live leaf, blocked-by the port leaf, `sources: [Tamdoma/tamdoma-framework#795]`), so #795 closes only when the live readback lands. (2b) One issue holding all leaves with #795 on each; the live leaf is written later.

##### Carries

- Lock: seed-795.md `## Taken`: "the first live run goes to the client's real container, not a scratch container"; "Buffalo Exterminators is the first live test"; "copy or read its code instead of writing it again, so the framework does not do the same work twice"; Done when.
- Signpost 6a: no change to the Buffalo site. N1 (signposts.md `## Needs`).
- slots/map-merged.md "Live Done-when"; map-rebuttal-B.md B1, B4; map-rebuttal-C.md K8-2.

#### Findings

Research: better-than-training · Buffalo R1 `SK/scripts/apply-gtm-api.ts` `runApply` (`plan`, `ours`), read 2026-11-22 (A, B, C) · live version with `SIGNATURE` and empty `contentDiff` gives `readback-only` and skips `publish`; Buffalo's live version 10 was made by this code · a framework run on Buffalo's saved import file publishes nothing.

Research: better-than-training · Buffalo `.spec/workspaces/website/deliverables/architecture/analytics-config/buffalo-exterminators/outputs.json` (B, 2026-11-22) · `run: built`, published 10, `matched: true` · the publish and clean readback on a real client container are recorded.

Research: better-than-training · R1 `serialize-gtm-import.js` `parseArgs` (C) · a seeded desired state compiles to an import file by script · 1b is mechanically possible, but it pushes fixture goals into a real container: a client's container gets goals it never chose, and an agency container fed fixture goals is a scratch run in all but name, against the lock's "not a scratch container". A new client's walk (B) makes the live leaf wait on a client, not on N1.

- Two readings: the Done-when lists "a live apply on a real container publishes and reads back clean" after "ships"; the text does not say the publish comes from the framework copy, and the decision names Buffalo as the first live test and asks the framework not to repeat work (B B4). The leaf differs between readings. A's reading, labelled: R2. Other reading named: R1.
- L2 must take Buffalo's saved `gtm-container-import.json` by path and never re-plan: a re-plan is a model session on main's instructions and its file can differ, which turns the run into `build` and publishes version 11 (B B1).
- `runApply` has no dry-run flag; if live drifted from version 10 it builds and publishes (B F14). Readback-only still posts missing key events (`ensureKeyEvents`, B F12).
- Completion: with one issue, the port and follow-on can finish before the live leaf is written, and issue completion would close #795 before any framework live run (A).

Pitfalls avoided: a publish on Buffalo's container is removed by the grant's stop line: the seat reads `versions:live` first and runs apply only when it is version 10 with this skill's description, else stops for the operator; a re-planned file is removed by naming the saved file as the only input; output written into Buffalo's real deliverable dir is removed by running on a copy; early close of #795 is removed by 2a.

```text
1a (R2)                                1b (R1)
reference run 2026-11-20               framework copy
  Buffalo GTM: built, v10 published      other real container
framework copy, byte-identical           fixture goals or new walk
  live leaf on Buffalo GTM:              built -> publish -> readback
  readback-only, matched, 0 writes
```

#### Taken

A's picks under full autopilot, 2026-11-22: 1a, 2a.

1a, reading R2 (A's, labelled; the other reading R1, "the framework copy itself publishes", is named for the operator): the reference publish on GTM-WM22RG2N (2026-11-20, version 10, readback matched) is the clause's publish; leaf `reference-apply-port` ships byte-identical scripts; leaf `buffalo-live-readback` proves the framework's current main reads Buffalo's live container back clean. Decided by the lock's "Buffalo Exterminators is the first live test" and "the framework does not do the same work twice", and signpost 6a. Rejected: 1b (fixture goals on a real container are a scratch run in all but name, or the leaf waits on a new client), 1c (6a).

Binding mechanism for `buffalo-live-readback`, final shape after final-shape-B/C.md and final-shape-2-B/C.md (B, C):
1. Copies of Buffalo's saved `analytics-apply-branch.json`, `gtm-container-import.json` and `gtm-desired-state.json` (`.spec/workspaces/website/deliverables/architecture/analytics-config/buffalo-exterminators/` in the Buffalo repo, read only) are committed as a fixture directory; no re-plan.
2. Guard and capture in one run: `runApply(client, <temp copy of the fixture dir>, now)` with a client that forwards each GET to the real `createGoogleClient` client, records every GET response (`containers:lookup`, `dataStreams`, `keyEvents`, `versions:live`, `version_headers:latest`, and any other GET on that path) and throws on POST and DELETE. It must return `run: readback-only` and `matched: true`; a throw means the run would write, and the seat stops for the operator with nothing written. The command is named in the brief; no token or secret enters the recording.
3. `bun SK/scripts/apply-gtm-api.ts --deliverable-dir <temp copy>` writes `outputs.json` with `run: readback-only` and `matched: true`.
4. The recording is committed beside the fixture and a test runs `runApply` on it with a client that answers GETs from the recording and throws on writes: `readback-only`, `matched: true`. This is the leaf's product (akrogon refuses an empty leaf branch, `src/phase.ts` `requireNonEmpty`) and replays real Tag Manager storage at no cost.
Rejected in the check: a bare `contentDiff` pre-check (`expectedOf` is private, and it misses the `SIGNATURE` half of `ours`) (B E1-E3, C).

2a: two issues. `analytics-apply-port` (leaves `reference-apply-port`, `apply-proves-its-run`, `sources: []`) and `analytics-live-readback` (leaf `buffalo-live-readback`, blocked-by `reference-apply-port`, `sources: [Tamdoma/tamdoma-framework#795]`). Decided by the completion rule: #795 closes only after a framework live readback. Rejected: 2b, which can close #795 before the live leaf is written.

Consultant dissent standing: C preferred 1b in its map and accepted the scratch-run point in neither rebuttal nor check; B held 1a.

### Port unit (issues/chart/analytics-port/forks/port-unit.md, whole file)

#### Question

1. What does the port leaf ship? (1a) The whole reference range R0..R1 (`f772a0b07..12d61837f`) in one leaf: whole copy where `git diff 1533d719d7..HEAD -- <path>` is empty and the file has no Buffalo-local edit before R0, else the range hunks merged onto framework HEAD; `SK/SKILL.md` catalog keeps e52c065536's columns, drops the three removed rows and takes Buffalo's purpose text; `hooks/tests/context-loading-coverage.md` regenerated by `scan-context-loading.ts`; adaptations for the framework only: `zod` declared in `package.json`, `SK/test/{apply-gtm-api,declined-import,click-selector}.test.ts` wired into a `package.json` script that verify runs, the three keys in `.env.example`. (1b) Code tables only, with prose later.

##### Carries

- Lock: seed-795.md `## Taken` ("ships the reference code below (adapted only where framework paths differ), its tests and gates pass").
- Signposts 3a, 5a, 6a. slots/map-merged.md "Port mechanics", "Scope"; slots/map-rebuttal-B.md, map-rebuttal-C.md.

#### Findings

Research: better-than-training · Buffalo `git diff --name-status f772a0b07..12d61837f`, framework `git log 1533d719d7..HEAD` per path, trial `git merge-file` (B), read 2026-11-22 (A, B, C) · 166 of 182 files copy whole, 14 merge clean, 2 conflicts with fixed resolutions · made a single mechanical leaf the recommendation.

Research: better-than-training · framework `package.json` (A check 2026-11-22) · no `"zod"` entry; no script names the three SK tests; `test:open-event-items` and `test:consent-jurisdiction` do · the adaptations are needed for "its tests and gates pass" to mean anything on framework main.

Research: better-than-training · `analytics-preflight-election.test.ts`, `analytics-config-contracts.test.ts`, `validate-handoff-schema.test.ts`, `hooks:verify-libraries`, `validators:verify-secret-env-index` (B, C) · tests bind prose to code; a code-only port fails the import gate because unported `goal-to-gtm.md` still teaches `gaawc` and `eventParameters` that the ported `verify-gtm-import.js` `measurementFindings` rejects · removed 1b.

- Framework-only `open-event-items.ts` reads only `customEvent` triggers and `analytics-config.yaml`; compatible without change (B, C).
- Whole-copying a drifted file restores prose 6d2f1f9286 deleted (B); the three blueprints and the coverage file carry Buffalo-local edits before R0 (B, C).
- Seed pass counts will not match main; criteria use exit codes (B).

Pitfalls avoided: a merge dropping framework drift is removed by the copy rule above plus framework tests in verify (`test:open-event-items`, `test:consent-jurisdiction`, `hooks:verify`); a regenerated fixture is removed by copying fixtures and never regenerating; pinned counts are removed by exit-code criteria.

#### Taken

A's pick under full autopilot, 2026-11-22: 1a. Decided by signpost 3a (prose points to the script) and the lock's "its tests and gates pass": the existing framework tests bind the prose to the code, so only the whole range passes them. Rejected: 1b, which halts every walk at the import gate. Binding: byte identity of the copied new files and the unchanged-in-framework scripts with R1 is this leaf's criterion (live-clause.md relies on it). Consultant dissent: none (A, B, C).

Exclusion for this leaf: the copy and the `SK/test/` script belong to `reference-apply-port`.

### Apply proof gaps (issues/chart/analytics-port/forks/apply-proof-gaps.md, whole file)

#### Question

1. Which gaps in the ported apply's proof does this chart fix, and where? (1a) One follow-on leaf `apply-proves-its-run`, blocked-by the port leaf: `apply-gtm-api.ts` removes `outputs.json` before its first API call; the content check compares this skill's own resources exactly, so a second same-named resource halts before publish; the `DESIRED_STATE_MISMATCH` rule moves from `apply/execute-run.md` into `apply-gtm-api.ts`, and `run-execute-branch-live.ts` with its two recordings is deleted; stale text that contradicts the shipped shape is corrected (`SK/libraries/spa-tracking.md` destination-tag trigger lines, the "GA4 Configuration tag" message in `analytics-config-contracts.test.ts`, the `analytics-apply-output` description in `SK/verification-gates.json`, the console "published version" line on a readback-only run). (1b) The same fixes inside the port leaf. (1c) Record only.
2. Does a headless hit check join this chart? (2a) Record only, with the deferred `gtm.js` fact. (2b) Its own leaf.
3. How are retried POST creates handled? (3a) The exact content check in 1a catches a duplicate whatever caused it; `exchange` stays as copied. (3b) Limit POST retries in `exchange` to pre-execution rejections.

##### Carries

- Lock: seed-795.md `## Taken`: "scripts do the API calls, publish, and read the live version back"; "The phase, the skill and its subroutines prove in code that the run worked"; "adapted only where framework paths differ".
- Signposts 3a (one executable definition), 5a, "simplify" reading. Standing design recorded-output line.
- slots/map-merged.md "Open items"; map-rebuttal-B.md B5-B8; map-rebuttal-C.md K8-4, K8-5, K8-6, Analytics.astro correction.

#### Findings

Research: better-than-training · R1 `apply-gtm-api.ts` `runApply` (writes `outputs.json` only after readback) and `verify-analytics-apply.js` (checks targets, `matched`, live equals published), read 2026-11-22 (B, C; A confirmed no delete at R1) · run 1 publishes, run 2 halts, the gate passes on run 1's file · the gate the decision relies on can pass a failed run; removing the file at run start removes the stale state, not adds a check.

Research: better-than-training · R1 `apply-gtm-api.ts` `contentDiff` (A read 2026-11-22) · `stored` is a `Map` keyed by shape key, so two same-named resources collapse into one entry; a duplicate `gaawe` tag passes and double-fires an event · exact comparison of own resources removes it whatever created the duplicate (C's retry case, or a hand copy). Whether Tag Manager refuses a second same-named tag is unobserved.

Research: better-than-training · R1 `apply/execute-run.md` (`HALT: DESIRED_STATE_MISMATCH`), `apply-gtm-api.ts` `desiredStateSchema` reads only `conversions` (A read 2026-11-22, C) · the rule lives in prose only; `run-execute-branch-live.ts` buys two paid sessions to prove it, nothing in `package.json` runs it, and L1 changes its model-facing inputs (B B8, C) · moving the rule into the script (3a) lets the runner and its stale recordings be deleted with no paid re-record.

- 1b breaks "adapted only where framework paths differ" and blob identity with R1 that the live clause rests on (B B6, C accepts).
- `Analytics.astro` does not exist on framework main; dropped from the stale-text list (C). `property_name` stays as a v2 field (C).
- Hit check: main defers `gtm.js` (73812b9217, 2026-11-21); the reference hit check ran on an undeferred snippet, so no measurement covers the ported triggers on a main-built site; `Link Click - Call Now` is the exposed case, low confidence (B B5). The Done-when does not need it.
- `exchange` retries are copied code; changing them changes the fake's retry tests (B B7).

Pitfalls avoided: a stale success is removed by deleting `outputs.json` first; a duplicate tag is removed by the exact own-resource check before publish; a prose-only ID rule is removed by the script rule with a fake-backed test; stale recordings are removed by deletion, never re-recorded on a mechanical rule.

#### Taken

A's picks under full autopilot, 2026-11-22: 1a, 2a, 3a.

1a, final shape after final-shape-B.md D1, D5 and final-shape-2 checks: leaf `apply-proves-its-run`, blocked-by `reference-apply-port`: `apply-gtm-api.ts` removes `outputs.json` before its first API call; the content check compares this skill's own resources exactly, so a second same-named own resource halts before publish; `DESIRED_STATE_MISMATCH` is deleted from `apply/execute-run.md` (Step 3a and its table and checklist rows), not moved, because `declined-import.md` Step 4 rewrites the desired state from the branch ID and `resolveTargets` halts `STREAM_NOT_FOUND` on a wrong ID; `.claude/workflow/scripts/run-execute-branch-live.ts` and `.claude/workflow/scripts/fixtures/execute-branch/{apply,declined}` are deleted; stale text that contradicts the shipped shape is corrected: `SK/libraries/spa-tracking.md` destination-tag trigger lines, the "GA4 Configuration tag" message in `analytics-config-contracts.test.ts`, the `analytics-apply-output` description in `SK/verification-gates.json`, the hand-set config-tag comment lines in `dev-build-astro/subroutines/analytics/gtm.md`, the console "published version" line on a `readback-only` run. Decided by the lock's "prove in code that the run worked" and the signposts' simplify reading (each fix removes a stale file, a dead rule or a paid runner, or makes the existing check exact). Rejected: 1b (breaks "adapted only where framework paths differ" and byte identity), 1c (the gate keeps passing failed runs).

2a: record only, with B's fact (main defers `gtm.js`, 73812b9217; no measurement covers the ported triggers on a main-built site; `Link Click - Call Now` exposed, low confidence). Decided by autopilot's rule that work the handed chart does not need stays recorded only. Standing dissent: B wanted a seed filed now.

3a: no change to `exchange`; the exact own-resource check in 1a catches a duplicate whatever caused it. Decided by the lock's copy rule. Standing dissent: C wanted POST retries limited.

#### 2026-11-22 correction after the leaf review (slots/leaves-review-B.md V1-V4, leaves-review-C.md)

A's correction under autopilot, one batch. Supersedes the exact own-resource check in 1a and the reason given for 3a.
- Cut: the exact own-resource content check. R1 `build` deletes every resource whose `notes` equals `SIGNATURE` and creates each wanted one once, so a duplicate needs a retried create after a timeout, and whether Tag Manager refuses a second same-named resource in a workspace is unobserved (B V4). A case for an unreachable state would be a vanity test and the `contentDiff` rewrite could only add false differences on real storage. Recorded in CHART.md `## Off route`; revisit when a stored duplicate is observed. 3a stands as "no change to `exchange`", now because no duplicate has been observed. Standing dissent: C (duplicates invisible to `contentDiff`, retries on POST).
- `outputs.json` removal is the first statement of `runApply`, and the CLI block removes it before `createGoogleClient()`, so a bad-input, schema, `BRANCH_NOT_APPLY` or `OAUTH_REFRESH_FAILED` halt also leaves no old file (B V1).
- The run summary text comes from one exported function of `ApplyOutputs`, used by the console line and `appendApiLog` (whose `- Published version:` line has the same wording), so the readback-only wording is observable without a live run (B V2).
- Step 3a's deletion takes `DESIRED_STATE_UNREADABLE`, its table row and the checklist row "Desired-state guard runs before any credential, token, or API step" with it (B V3).

Exclusion for this leaf: those fixes belong to `apply-proves-its-run`; this leaf runs whatever `apply-gtm-api.ts` main holds, and its replay test runs in the `SK/test/` script, so a later change to `runApply` must keep it green.

Signposts (issues/chart/analytics-port/forks/signposts.md `## Taken`, A's picks): 3a a contract lives in one executable definition every side imports; 5a proof by committed fixtures replayed by script, paid re-records cut into their own leaf; 6a new walks only, no change to the Buffalo site.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md (installed: /home/ivan/.akrogon/releases/fdc5acdd4ea42ca49fd5b5e3b8c04829cc6aeea8/skills/chart-issues/assets/standing-design.md). Interpretation: this is the leaf's one live run, using existing machinery only (the ported `runApply`, `createGoogleClient` and `secret-env` `redact`); one guard session, then one CLI session, one after the other because both read the same live container GTM-WM22RG2N and the CLI must not run unless the guard read `readback-only`. The recording is test input written only after `redact(text) === text`, never scrubbed. The replay client inside the test is test setup, not machinery. No model call. The recording re-records only on a change to the saved files or the Tag Manager response contract.

## Held disagreements

- not a decision, the decision stands. Against seed decision #795 `Done when:` ("a live apply on a real container publishes and reads back clean"). Fact: a run of the framework copy on Buffalo's container with Buffalo's saved import file converges to `readback-only` and publishes nothing, because live version 10 was made by byte-identical code (`apply-gtm-api.ts` `runApply` `ours`). Consequence: under reading R1 (the framework copy itself publishes) this leaf does not meet the clause; under reading R2 (the 2026-11-20 reference publish counts) it does. Raised by A, B, C in slots/map-merged.md; A took R2 under autopilot; state: unanswered by the operator.

## Leaf architecture

- Owned: `SK/test/fixtures/buffalo-live-readback/` (the three saved files, the GET recording) and one test under `SK/test/` that replays it through `runApply`.
- Keys: the leaf worktree has no `.env` (gitignored) and `secret-env` `resolveSecret` reads `process.env` only, so `check-google-access.ts`, the guard script and the CLI each run in the worktree as `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env ...`.
- Guard command: a `bun --env-file=... -e` script importing `createGoogleClient` from `.claude/skills/_shared/libraries/google-api` and `runApply` from `SK/scripts/apply-gtm-api.ts`, wrapping `client.request` so GET is forwarded and recorded and POST or DELETE throws, then writing the recording JSON only when `redact(text) === text` (`refreshAccessToken` registers the access token). The exact script text goes in the report as the capture command.
- Order: `check-google-access.ts --gtm-container GTM-WM22RG2N --ga4-property 423666683 --ga4-measurement G-XT58L4S378`, guard run, then the CLI on a fresh temp copy, then commit fixture, recording and test. A guard throw stops the leaf for the operator.
- Committed client data: the recording holds the `containers:lookup` result (account and container names), the data stream and the full live version of Buffalo's container, and the fixture holds Buffalo's IDs. The grant names this as an effect for the operator to approve with N1.
- Interfaces relied on: `runApply(client, deliverableDir, now)` is exported (R1 `apply-gtm-api.ts`); `createGoogleClient` reads the three keys through `secret-env`; `check-google-access.ts` halts `SCOPE_MISSING` without all four `APPLY_SCOPES`.
- Exclusions: no publish, no key-event create, no change to the Buffalo repo or its saved files.
