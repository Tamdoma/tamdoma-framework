# Plan: apply-proves-its-run

Slot A plan.synthesis, 2026-11-23. SK = `.claude/skills/arch-create-analytics-config`.
No credentials, grants, paid launches, or `.env` values required (state.yaml `env_names: []`, `akrogon status` shows no `Missing:` lines). All proofs run on the in-memory fake Google client in `SK/test/apply-gtm-api.test.ts` plus Node self-tests and greps.

## Read-first

- `SK/scripts/apply-gtm-api.ts` — `runApply` (writes `outputs.json` only after readback, ~line 432), `appendApiLog` (`- Published version:` line, ~line 455), `import.meta.main` block (`createGoogleClient()` before `runApply`, `console.log` "published version").
- `SK/test/apply-gtm-api.test.ts` — in-memory fake (`fakeGoogle`, `deliverable`, `writes`, `posts`); new criterion tests live under a new section before `// --- shared google-api client`.
- `SK/scripts/verify-analytics-apply.js` — the `analytics-apply-output` gate (unchanged); apply-elected requires `outputs.json` with `readback.matched`, `live_version === published_version`, branch-target equality, then delegates to `verify-gtm-import.js`.
- `SK/scripts/verify-gtm-import.js` — import verifier the gate shells to (`verifyImportFile`); requires `analytics-config.yaml` with `container.type: gtm` on apply-elected/declined (line ~812) — the test fixture must write it.
- `SK/scripts/google-targets.ts` `resolveTargets` — halts `STREAM_NOT_FOUND` when the branch measurement ID matches no stream (line ~64).
- `SK/subroutines/apply/declined-import.md` Step 1 reads `ga4_measurement_id` from the branch; Step 4 rebuilds `gtm-desired-state.json` through `_shared/mapping/goal-to-gtm` with that ID and rewrites the file — the deleted `DESIRED_STATE_MISMATCH` guard compared the plan artifact's ID, which this step already replaces.
- `SK/subroutines/apply/execute-run.md` — Step 3a (desired-state guard), Error table rows, Validation rows to delete.
- `_shared/subroutines/mapping/goal-to-gtm.md` Step 1b — the shipped `dest_ga` shape: `GA4 - Config` fires on `Pageview - All Pages`; event tags carry `measurementIdOverride`. Reviewer's reference for criterion 4.
- `SK/libraries/spa-tracking.md` — stale "Remove the default Page View trigger from the destination tag" (line ~43) and pitfall 1 (line ~226).
- `.claude/hooks/tests/analytics-config-contracts.test.ts` line ~385 — "GA4 Configuration tag" assertion message.
- `SK/verification-gates.json` `analytics-apply-output.description` — describes "non-empty variables/triggers/tags", not what the script checks.
- `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md` line ~204 — "GTM GA4 Config tag should have 'Page views' trigger set to this event" comment.
- `.claude/workflow/scripts/run-execute-branch-live.ts` + `.claude/workflow/scripts/fixtures/execute-branch/{apply,declined}` — paid-session runner and recordings proving the deleted prose rule; nothing references them (grep clean).
- `issues/config.yaml` — `checks.cheap: bun run framework:verify:cheap`; `grounding.index: docs/reference-index.md`.
- `learnings/LESSONS.md` — read; `history/2026-10-17-live-judge-matches-injected-error.md` names the deleted runner and stays (design line; history is not rewritten, criterion 3 scopes to `.claude/`).

## Decisions

- D1 — `rmSync(path.join(dir, "outputs.json"), { force: true })` is the first statement of `runApply` and runs in the `import.meta.main` block before `createGoogleClient()`. `{ force: true }` keeps a first-ever run (no file) harmless. `rmSync` imported from `node:fs` alongside the existing fs imports. Condition trace: bad-input/schema halts (`readJsonFile`, `branchSchema.parse`, `importFileSchema.parse`, `desiredStateSchema.parse`), `BRANCH_NOT_APPLY`, `resolveTargets` (`STREAM_NOT_FOUND`), `ensureKeyEvents`, all build/publish/readback halts — every throw inside `runApply` happens after the first statement, so each leaves no `outputs.json`. Halts before `runApply` (`OAUTH_REFRESH_FAILED`, `MISSING_ENV` from `resolveSecret`, usage error on the resolved dir) happen after the CLI-block removal. Case per condition: the four in-memory halt tests plus the CLI subprocess test below; each fails by the removed line missing (`existsSync` true) — shown red on the unchanged tree (the current tree is exactly the D1 violation).
- D2 — One exported `runSummary(outputs: ApplyOutputs): string` produces the single run-summary line, used by the console line (`analytics-apply: ${runSummary(outputs)}`) and inside `appendApiLog` (replaces `- Published version: ...`). Shape: `built` / `published-existing` → `published version ${published_version} on ${public_id}; readback matched`; `readback-only` → `readback-only: live version ${live_version} on ${public_id} matched the import file; no writes` (names the kind, no publish wording). The api-log header already carries `run: ${outputs.run}`; the summary line carries it too. Both sinks call the same function so the wording cannot diverge — the `appendApiLog` test observes one sink's real output; the console sink is unreachable without OAuth so the same-function contract stands in (design's B-V2 mechanism). `appendApiLog` gains an `export` for the test.
- D3 — `DESIRED_STATE_MISMATCH`/`DESIRED_STATE_UNREADABLE` is deleted, not moved: `declined-import.md` Step 1 reads `ga4_measurement_id` from the branch and Step 4 rebuilds `gtm-desired-state.json` with it (verified live, lines 73 and 101-135); `resolveTargets` halts `STREAM_NOT_FOUND` on a wrong ID (google-targets.ts:64, and the new STREAM_NOT_FOUND test reaches that halt). Deletion scope per design: Step 3a block, the two Error-table rows, and checklist rows "Desired-state guard runs before any credential, token, or API step" and "Mismatch HALTs `DESIRED_STATE_MISMATCH`". Step 3b/3c keep their labels (lettering has no live consumer).
- D4 — Delete `.claude/workflow/scripts/run-execute-branch-live.ts` and `.claude/workflow/scripts/fixtures/execute-branch/` whole. Its two paid recordings prove only the deleted prose rule; standing-design says deletions are proven by absence and recordings are not re-recorded. Grep confirms no importers outside the deleted tree and no package.json script runs it.
- D5 — Stale-text corrections (reviewer reads the diff against `goal-to-gtm.md` Step 1b; no keyword test): `spa-tracking.md` Astro section drops "Remove the default Page View trigger from the destination tag" (the `dest_ga` shape keeps `firingTriggerId: [all_pages]`; SPA `page_view` dataLayer pushes fire no container trigger — `open-event-items.ts` lists `page_view` as a framework-builder event but no shipped trigger consumes it; the corrected text names this honestly and pitfall 1 drops its "disable the All Pages trigger for GA4 tags" advice since removing `all_pages` from `dest_ga` would break the shipped shape); `analytics-config-contracts.test.ts` message text only ("GA4 destination tag" for `dest_ga`); `verification-gates.json` `analytics-apply-output.description` rewritten to the actual script contract (published version, branch-target equality, readback.matched, `live_version === published_version`, import file verifies); `gtm.md` comment line corrected so it never instructs a trigger on the config tag (the `page_view` dataLayer push is sent to the container; what the container does with it is config-side).

## Checklist / waves

Wave 1 (all independent — disjoint paths, no shared state):
- U1 script: `SK/scripts/apply-gtm-api.ts` — D1 `rmSync` (both sites), D2 `runSummary` + `appendApiLog` export + console line. Proves criteria 1, 2.
- U2 prose + runner removal: `SK/subroutines/apply/execute-run.md` (D3), delete `.claude/workflow/scripts/run-execute-branch-live.ts` and `.claude/workflow/scripts/fixtures/execute-branch/` (D4). Proves criterion 3 (with greps + the three named commands).
- U3 stale text: `SK/libraries/spa-tracking.md`, `.claude/hooks/tests/analytics-config-contracts.test.ts` (message only), `SK/verification-gates.json` (description only), `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md` (comment only). Proves criterion 4.

Serial-solo check: wave 1 holds 3 units, none prerequisites of another — parallel-eligible, up to 3 workers.

## Criterion proofs

### Criterion 1 — halted rerun leaves no outputs.json; gate fails (stale file passed before)

Tests (new, in `SK/test/apply-gtm-api.test.ts`, committed `fba993dc9` before product code):
- "a rerun halted on an unreadable branch file leaves no outputs.json" — corrupt `analytics-apply-branch.json`; `runApply` rejects; `outputs.json` absent; `node verify-analytics-apply.js --deliverable-dir <dir>` exits 1.
- "a rerun halted on a declined branch leaves no outputs.json" — `BRANCH_NOT_APPLY`; same.
- "a rerun halted on a measurement ID the property has no stream for leaves no outputs.json" — `STREAM_NOT_FOUND` target halt; same.
- "a rerun halted before readback leaves no outputs.json" — `compilerError` fake → `VERSION_COMPILE_FAILED` before publish/readback; same.
- "the CLI removes the previous outputs.json before the credential step" — real subprocess `bun apply-gtm-api.ts --deliverable-dir <dir>` with `GOOGLE_OAUTH_*` blanked → `MISSING_ENV` halt in `createGoogleClient()` (never reaches `runApply`); `outputs.json` absent; gate exit 1.

Each case: successful run seeds `outputs.json` (`readback.matched`), the rerun halts, file must be gone, gate must fail. Real boundary: `runApply`/`main` entry vs the deliverable dir; the failure it catches is the stale-success gate pass.

Red at planning (run-check `criterion-tests-red3`, log `implementation/check-criterion-tests-red3-1795422025379-2817556.log`, exit 1): all five fail `expect(fs.existsSync(outputs.json)).toBe(false)` — the unchanged tree is the D1 violation itself; the two criterion-2 tests also fail on the temporary stub `runSummary`/unexported `appendApiLog` (stub discarded after capture, never committed). An earlier import-level red (`criterion-tests-red`, `Export named 'appendApiLog' not found`) is superseded by red3.

Before-state evidence (run-check `gate-stale-outputs-before`, exit 0): a dir seeded from `scripts/fixtures/analytics-apply/configured-pass` — a self-consistent stale `outputs.json` exactly as an old successful run leaves behind — passes `verify-analytics-apply.js` today (`analytics-apply-output: ok`).

Proof command: `bun test --isolate ./.claude/skills/arch-create-analytics-config/test/apply-gtm-api.test.ts` (~1 s). Rerun trigger: any change to `apply-gtm-api.ts`, `google-targets.ts`, `verify-analytics-apply.js`, `verify-gtm-import.js`, or the fixture. Consumer replaying it: `test:analytics-config` inside `framework:verify:cheap` (`checks.cheap`).

### Criterion 2 — run summary names the run kind; no publish wording on readback-only

Tests (same file, same commit):
- "the run summary for a readback-only run names the run kind and never a published version" — `runSummary` contains `readback-only`, does not match `/publish/i`.
- "the run summary for a built run names the version it published" — `runSummary` matches `/publish/i` and contains `version ${published_version}`.
- "the api log writes the run summary instead of a published version line" — `appendApiLog` output on a `readback-only` run contains `readback-only`, not `/publish/i` (observes the api-log.md sink directly; the console line shares `runSummary` — D2).

Red at planning: `runSummary` returned the constant old console string → "Expected to contain: readback-only" / "not /publish/i" failures in the red3 log.

Proof command: same `bun test` file (~1 s). Rerun trigger: any change to `runSummary`, `appendApiLog`, or the CLI block.

### Criterion 3 — dead rule and runner absent; named checks green

Proof by absence, no new machinery:
- `! grep -rn "DESIRED_STATE_MISMATCH\|DESIRED_STATE_UNREADABLE\|run-execute-branch-live" .claude/ | grep -v '\.jsonl'` — empty today outside the files this leaf deletes; after the deletion must stay empty (`*.jsonl` recordings exempt per the criterion; the only `.claude/` jsonl hit today, a csp-spine transcript, mentions unrelated `DESIRED_STATE_GENERATED`... verified: it contains `DESIRED_STATE`/`DESIRED_STATE_GENERATED` from a different skill — not a forbidden literal).
- `test ! -d .claude/workflow/scripts/fixtures/execute-branch`.
- `bun run contracts:verify`, `bun run test:wiring-checks`, `bun run test:analytics-config` exit 0 (the brief names these three; `test:analytics-config` is the port's SK/test script — minutes each). Rerun trigger: any change under `.claude/` or `package.json`.

### Criterion 4 — four files no longer describe the legacy tag or destination-tag trigger edits

Reviewer reads the diff against `_shared/subroutines/mapping/goal-to-gtm.md` Step 1b (`dest_ga` on `all_pages`, `measurementIdOverride` on event tags). No keyword test (design line: stale text is a reading). What stays unproven: full-text semantic audit — bounded by the four named files and lines.

## Docs affected

- `SK/subroutines/apply/execute-run.md` — in scope (Step 3a, table rows, checklist rows removed).
- `SK/libraries/spa-tracking.md` — in scope.
- `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md` — in scope (comment line).
- `.claude/hooks/tests/analytics-config-contracts.test.ts` — in scope (message text).
- `SK/verification-gates.json` — in scope (description text).
- No other doc needs a line: `SKILL.md`, `kit/contracts.md`, `docs/analytics-tracking.md` describe `outputs.json` presence which this leaf does not change (still written on success; absence on halt needs no doc). `learnings/history/2026-10-17-live-judge-matches-injected-error.md` names the deleted runner and stays per design.

## Human-only blockers

None — no env names, no grants, no paid sessions, no outside writes.

## Implementation notes

- 2026-11-23 (check.fix, F1 handed by B): criterion 1's "verify-analytics-apply.js on that dir fails" applies to halts that leave the deliverable on the `apply-elected` decision (bad import file, `STREAM_NOT_FOUND`, pre-readback halts). `BRANCH_NOT_APPLY` is thrown on a deliverable whose recorded decision is `declined` (a preflight decline; the test rewrites the branch file before the rerun — the halt itself does not rewrite it), so the unchanged gate evaluates the dir under its declined contract and correctly exits 0 (B's `review-b-declined-with-targets` run; the gate's own `declined-gtm-import-pass` self-test). The locked result — no stale `outputs.json`, no stale certification — still holds and is proven by the absence assertion; the test also asserts the gate's actual outcome (exit 0 on the declined dir). `verify-analytics-apply.js` stays unchanged per design.
- 2026-11-23 (D13, O1, operator, watch w-framework): the criterion text itself was corrected to the same reading — for `BRANCH_NOT_APPLY` only the `outputs.json` removal is required, and the verifier passing a valid declined import is correct. The `exit 0` assertion and this note now implement the operator's option, not a seat reading.

## Open limitations

- The console line is not observed in a real subprocess (requires OAuth); `appendApiLog` and `runSummary` are, and D2's single-function contract carries the console wording.
- Whether SPA `page_view` dataLayer pushes reach GA4 without a container `customEvent` trigger is unmeasured (recorded for the reviewer, not fixed here — the shipped shape ships no such trigger).
- A halt between `createGoogleClient()` resolving and `runApply`'s first statement is a theoretical gap; both removals exist so the covered path is every halt the script can throw.
