# Leaf review B: analytics-port (2026-11-22)
Disagreements only. SK = `.claude/skills/arch-create-analytics-config`. R1 = Buffalo `12d61837f`. The two `*.ISSUE.md` drafts and all three `state.yaml`: none.

## reference-apply-port

- P1. Criterion 5 cannot pass as scoped.
  - Fact: `git grep` on main for the nine names hits `issues/chart/**` (20+ charts), `issues/closed/analytics-apply-run/**` and this leaf's own brief.
  - Edit: scope the grep to `.claude/`, excluding `.claude/workflow/scripts/fixtures/` and `*.jsonl` recordings (`.claude/hooks/tests/fixtures/csp-spine/recordings/stage-1/transcript-child.jsonl` names them too).
- P2. Criteria 3 and 4 name test files and a stage of the merge check.
  - Fact: `package.json` `framework:verify` runs `framework:verify:cheap` as its first stage. Criterion 3 lists four `*.test.ts` paths, criterion 4 lists three.
  - Edit: criterion 3 names results by existing script: `contracts:verify`, `validators:verify-secret-env-index`, `skills:typecheck`, `hooks:typecheck`, `test:open-event-items`, `test:wiring-checks`, `test:consent-jurisdiction`, `test:gtm-import-gate`, `test:analytics-apply-gate`, `test:offer-import-gate` exit 0. `prepare-offer-import.js --self-test` has no script (`grep -c` gives 0), so it stays as a direct command.
  - Edit: criterion 4 becomes "one `package.json` script runs `bun test` on the `SK/test/` directory and `framework:verify:cheap` lists it". A directory, not three files (see L5).
- P3. `.env.example` is not a framework-only adaptation.
  - Fact: it is `M` in `git diff --name-status f772a0b07..12d61837f`, and the design lists it in the drifted set.
  - Edit: drop it from the adaptations sentence in What. The merge rule and criterion 2 cover it.

## apply-proves-its-run

- V1. "Before its first API call" leaves the old file on earlier halts.
  - Fact: R1 `runApply` reads three files and can throw `BRANCH_NOT_APPLY` or a schema error before `resolveTargets`. The CLI block calls `createGoogleClient()` (halts `OAUTH_REFRESH_FAILED`) before `runApply`.
  - Edit: the removal is the first statement of `runApply`, and the CLI block does the same removal before `createGoogleClient()`. Criterion 1 adds a bad-input halt. This closes the design's "open for the plan" line.
- V2. Criterion 3 cannot be observed inside the leaf.
  - Fact: the console line sits in the `import.meta.main` block behind a real `createGoogleClient()`. The R1 test imports `runApply` only, and this leaf has no grant for a live run.
  - Edit: one exported function of `ApplyOutputs` returns the summary text, and the console line and `appendApiLog` both use it (its `- Published version:` line has the same wrong wording). Criterion 3 is stated on that function's result. Add the function to the owned list.
- V3. Criterion 4 cannot pass, and it leaves dead rows.
  - Fact: `learnings/history/2026-10-17-live-judge-matches-injected-error.md` names the runner. Step 3a also holds `DESIRED_STATE_UNREADABLE`, with its own table row and the checklist row "Desired-state guard runs before any credential, token, or API step".
  - Edit: scope the grep to `.claude/`. Name the `DESIRED_STATE_UNREADABLE` row and the guard-order checklist row for deletion. Replace `framework:verify:cheap` as in P2.
- V4. Criterion 2 rests on a state nobody has seen.
  - Fact: the fork carry says "Whether Tag Manager refuses a second same-named tag is unobserved". R1 `build` deletes every resource whose `notes` equals `SIGNATURE` and creates each wanted one once. Low confidence, from outside the repo: Tag Manager rejects a duplicate name in a workspace.
  - Consequence: if it does, the case is a vanity test, and the `contentDiff` rewrite is new code that can only add false differences on real storage.
  - Edit: cite one observed stored duplicate, or cut criterion 2 and the `contentDiff` change and record it under 2a. The brief's "note `SIGNATURE`" should read `notes`.

## buffalo-live-readback

- L1. `holder: repo` is not a registered holder.
  - Fact: akrogon `src/readiness.ts` `holderRoot` throws `Unknown holder`. `~/.akrogon/config.yaml` `repos` has `framework`, and every committed `readiness.yaml` in this repo uses `framework` or an absolute path.
  - Edit: `holder: framework` in the three inputs and in `grants[0].credential`.
- L2. "Run from the framework root so Bun loads `.env`" does not fit a leaf worktree.
  - Fact: `.env` is gitignored, so the worktree that holds the fixture and the test has none. `secret-env` `resolveSecret` reads `process.env` only.
  - Edit: the guard, the CLI run and `check-google-access.ts` run in the worktree with `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env`.
- L3. Criterion 2's secret check misses the access token and makes the seat handle key values.
  - Fact: the token is minted in `refreshAccessToken` and is not in `.env`. That function already calls `registerSecret(token)`, and `secret-env` exports `redact`.
  - Edit: the guard script writes the recording only when `redact(text) === text`. Criterion 2 names that result. Drop the `git grep` per value.
- L4. The grant does not cover what the leaf commits.
  - Fact: `fixtures: []` and "no ... public effect". The recording holds `containers:lookup` (account and container names), `dataStreams` and the full live version of a client's container. R1 holds none of the three IDs under `.claude` (`git grep` is empty, and its fake uses `G-TEST123456`). The recorded-output line forbids scrubbing a recording.
  - Edit: `fixtures` lists the three saved files and the recording. `effects` says client container content and IDs are committed to the framework repo. The operator approves that with N1.
- L5. No script reaches the replay test, and no leaf owns that.
  - Fact: this leaf owns only `SK/test/fixtures/buffalo-live-readback/` and one test. `reference-apply-port` criterion 4 wires three named files.
  - Edit: P2's directory script, owned by `reference-apply-port`. This design names it as the path that keeps the replay green when `apply-proves-its-run` changes `runApply`.
