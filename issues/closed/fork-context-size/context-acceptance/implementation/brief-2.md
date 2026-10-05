# Brief 2 (unit U2): context-acceptance run driver and consumer builder

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/context-acceptance-u2`

## 1. Goal

Implement the scripted run half of the acceptance pair (plan D3, D5, D6, D7):
`run-context-acceptance.ts` plus `lib/context-acceptance-consumer.ts` and the
scratch-asset templates it materializes into the consumer. The run driver executes
the six scripted cases against a rebuilt trusted consumer and writes per-case
evidence. It does NOT run the checker's verdict logic (that is brief 3's checker);
it records raw evidence plus the observed verdict facts.

## 2. Acceptance criteria

1. `bun .claude/workflow/scripts/run-context-acceptance.ts --print-plan` builds no
   consumer and prints the case table (name, target version, expected verdict shape)
   — exit 0. `--help` prints usage; exits 2 on bad args.
2. Consumer builder: materializes `git archive` of the lane HEAD into the FIXED
   trusted path `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer`
   (deleting the whole folder first, never `.spec` alone), rewrites SKILL.md
   injectors to the consumer path, runs `bun install --frozen-lockfile`. It READS
   `~/.claude.json` `projects` to verify the path is trusted; if absent it throws a
   trust error telling the operator to accept the trust dialog at that path — it
   NEVER writes the trust store.
3. `--case <name>` runs exactly one case; `--all` runs in order
   `near-limit, over-limit, page-failure, oversize-handoff, shell-disabled, persisted`.
   `--claude-version 2.1.280` resolves the claude binary to
   `.temp/context-acceptance/claude-2.1.280/node_modules/.bin/claude`, installing it
   with `npm i @anthropic-ai/claude-code@2.1.280` in that scratch folder if missing.
   Default is the installed `claude`.
4. Each case launches `claude -p --output-format json --model <model> --effort <effort>
   --allowedTools Skill <prompt>` through `launchSkillSession` with
   `skipPermissions: false` (the new U1 option; code against the documented field
   `SkillLaunch.skipPermissions?: boolean`, default true) with
   `TAMDOMA_CAPTURE_HOOK_STDIN=1` inherited (session-trace already sets it).
5. Cases per plan D7:
   - `near-limit`: before launch, grow `pad.md` under the probe skill's
     `subroutines/scratch/` until `inject-context.ts <skill> <handoff> probe` full
     build is 270,000–279,900 chars (iterate by running the injector directly on the
     consumer); handoff tells the worker to report a fact string embedded on the
     LAST page. Record the child transcript path and whether the worker's final
     output contains the fact.
   - `over-limit`: grow the same pad past 280,000; expect a `context-over-limit`
     Skill failure (no fork). Evidence = the Skill tool_result/failure record from
     the session output/captures.
   - `page-failure`: dispatch `meta-batch-slot-1` with a slot render whose inputs
     reference a scratch fixture the driver can grow; install a scratch-only
     PreToolUse hook on matcher `Skill` (into the consumer's `.claude/settings.local.json`
     hooks) that polls for the declared-output authority record for that handoff path
     (written by `openDeclaredOutputAuthority`), then grows the fixture past a page
     boundary. Record: validation passed (hook log ordering), the Skill failure or
     delivery verdict, and the slot claim state after the run (slot record absent =
     released).
   - `oversize-handoff`: handoff file > 28,000 chars, total build under the limit;
     expect delivery ok and worker output referencing late content.
   - `shell-disabled`: launch with shell command execution disabled for that run
     (find the real setting/env the host honors — check `claude` docs strings,
     the settings schema in `~/.claude`, and proof records under
     `issues/chart/fork-context-size/slots/`; record the mechanism used in
     `meta.json`). Expect `shell-disabled` classification in the child transcript
     or the Skill failure record when no fork starts.
   - `persisted`: set the bash output cap below 28,000 for that run (confirm the
     actual key/env the host honors the same way). Expect `persisted`.
   - On 2.1.280, only `near-limit` and `page-failure` run; a
     `unrecognized_model` result is recorded as an observation, not a failure.
6. Scratch assets (probe skill `test-context-probe` with `argument-kind: handoff`,
   `context: fork`, ten `!` page lines, `routes: {probe: [scratch/pad]}`, and the
   scratch PreToolUse hook script) live as committed templates under
   `.claude/hooks/tests/fixtures/context-acceptance/` and are materialized into the
   consumer at run time only.
7. Evidence per case under `.temp/context-acceptance/<HEAD-short>/cases/<name>/`:
   `evidence.json` (capture command argv, cwd, claude version, UTC timestamps,
   session_id, tokens in/out and cache numbers from the session JSON `usage` fields
   when present, wall time, transcript/failure paths, observed outcome), plus copied
   transcript/failure artifacts and the hook-capture dir. A `SUMMARY.md` is appended
   one line per run.
8. Nonzero exit with the observed verdict printed when a case's outcome deviates
   from its expected shape; `run` itself does not abort other cases under `--all`
   (each case is an independent restart boundary).

## 3. Read-first

- `issues/open/fork-context-size/context-acceptance/plan.md` and `design.md` (the leaf folder; read both fully).
- `.claude/workflow/scripts/lib/session-trace.ts` — launch/collect (note: U1 adds `skipPermissions` concurrently; code against the field name).
- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` — consumer builder to mirror; DO NOT copy `acceptConsumerTrust` (excluded: no `~/.claude.json` writes).
- `.claude/workflow/scripts/run-satellite-live-replay.ts` — `--print-plan`, evidence-dir and receipt conventions to copy.
- `.claude/skills/_shared/scripts/inject-context.ts` + `context-build.ts` + `context-pages.ts` — build/paginate/fit calls you drive for sizing; `buildContext` returns `{status, text, routeName, batchName, handoffText}`.
- `.claude/hooks/pretool/pretool-skill.ts` around `openDeclaredOutputAuthority` (line ~363) and `claimSlotDispatch` (~327) — where the authority record lands and what file the scratch hook polls; read `declared-output-window.ts:42` for the record path.
- `.claude/hooks/infrastructure/hook-state-tracking.ts:163` — slot skill pattern; find where slot claims are stored (`hook-state.ts`) to read post-run release.
- `.claude/skills/meta-batch-slot-1/SKILL.md` — slot render invocation (`--render`).
- `issues/chart/fork-context-size/slots/proof-34b-2-C.md` and `proof-34b-C.md` — proven `Bash(bun:*)` mechanics, consumer trust details.
- `ponytail.md` in the implement-issue skill folder.

## 4. Change list and interfaces

- New: `.claude/workflow/scripts/run-context-acceptance.ts`
- New: `.claude/workflow/scripts/lib/context-acceptance-consumer.ts`
- New: `.claude/hooks/tests/fixtures/context-acceptance/` — probe skill template (SKILL.md + subroutines/scratch/pad.md seed), scratch hook script template.
- Imports: `launchSkillSession`/`SessionRecord`/`SkillLaunch` from `./lib/session-trace`; generic helpers (`sha256File`, injector rewrite) may be extracted or duplicated minimally — prefer importing `rewriteInjectors`-equivalent only if satellite module exports make it clean; satellite-specific pieces (trap preload, fixture network) are NOT imported.
- CLI contract (checker in brief 3 consumes this): evidence dir root `.temp/context-acceptance/<HEAD-short>/`; per-case `evidence.json` fields: `case`, `claude_version`, `argv` (array), `cwd`, `started_at`, `finished_at` (UTC ISO), `wall_seconds`, `session_id`, `tokens` (`{input, output, cache_read, cache_creation}` with nulls allowed when absent), `transcript_path`, `failure_path`, `observed` (`{kind: 'transcript'|'skill-failure'|'launch-failure', verdict: string|null, detail: string}`), `passed` (boolean vs expected shape), `notes`.
- Owned paths: the three paths above only.
- Shared test resource: the trusted consumer path is runtime-shared (wave 3 runs it); no test fixture conflicts with other units.

## 5. Do-not

- Never pass `--dangerously-skip-permissions`; never write `~/.claude.json`; never open/write `.env*` files; never delete the consumer's `.spec` alone (delete the whole folder); never add workspace trust.
- No Google/Cloudflare/deploy calls, no network beyond `npm i claude-code@2.1.280` and the Claude Code subscription calls.
- Do not implement the checker (brief 3) or the recordings test (unit 4).
- Do not commit anything under `.temp/`; fixtures/templates go under `.claude/hooks/tests/fixtures/context-acceptance/`.
- Do not run the actual cases yet beyond a `--print-plan` smoke and a consumer build check if feasible without launching `claude -p` (live runs are A's wave-3 job). You may run the consumer builder end-to-end once (it costs no model calls); if `bun install` is heavy, note it and skip.
- Return a mismatch with evidence rather than changing scope or interfaces.

## 6. Ordered steps

1. Read plan.md/design.md and every read-first file; confirm `openDeclaredOutputAuthority`'s record path and slot-claim storage path by reading the code.
2. Write scratch-asset templates under the fixtures dir.
3. Write `lib/context-acceptance-consumer.ts` (build/trust-read/delete-whole-folder).
4. Write `run-context-acceptance.ts` (arg parsing, case table, sizing loop, launches, evidence writes).
5. Run `bun run-context-acceptance.ts --print-plan` and `--help`; paste output.
6. If feasible, run the consumer builder once and confirm trust check passes (path is already trusted per proof 35a); paste result or note skip.
7. Run the changed-test command; paste results.

Advisory size: ~4 files, under ~60 turns. If a piece needs live `claude -p` to verify (e.g. exact `shell-disabled` mechanism), implement behind the recorded mechanism and mark it unverified rather than burning runs.

## 7. Commands

```
AKROGON_BASE=63829b3293997a97649cc8df207fde97d30265df bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Commit with `feat(context-acceptance): scripted run driver and consumer builder`.
Changed files and reasons / Tests run / Known limitations / Unverified criteria per the template lines.

---

## Worker report (U2)

Commit: `2d757bd817b5a1dd9572aa64792fee911786041a`
(`feat(context-acceptance): scripted run driver and consumer builder`, on the
worktree's detached HEAD)

### Changed files and reasons

- `.claude/workflow/scripts/lib/context-acceptance-consumer.ts` (new) — exports
  `CONSUMER_ROOT`, `checkConsumerTrust`, `createAcceptanceConsumer`,
  `AcceptanceConsumer`, `ConsumerTrustError`, `DirtyWorktreeError`. Deletes
  the whole consumer folder, reads `~/.claude.json` for
  `projects[root].hasTrustDialogAccepted === true` (read-only; throws with
  operator instructions when absent), archives `HEAD` into the folder,
  materializes the scratch assets below, rewrites injectors to the consumer
  path, `git init`, `bun install --frozen-lockfile`. Returned env strips
  `ANTHROPIC_API_KEY`, `CLAUDE_PROJECT_DIR`, `TAMDOMA_TEST_SPEC_ROOT`,
  `CLAUDE_CODE_EFFORT_LEVEL` (plus `BUN_OPTIONS` in the driver).
- `.claude/workflow/scripts/run-context-acceptance.ts` (new) — driver:
  `--print-plan`, `--case <name>`, `--all`, `--claude-version <v>`,
  `--help`; exit 2 on bad args / dirty worktree / untrusted consumer;
  exit 1 with the observed verdict per failed case (`--all` still runs every
  case). Launches via `launchSkillSession` with `skipPermissions: false`
  (cast to `SkillLaunch & { skipPermissions?: boolean }` until U1 lands),
  `TAMDOMA_CAPTURE_HOOK_STDIN=1` inherited from session-trace plus
  `TAMDOMA_CAPTURE_SKILL_RESPONSE=1`; releases the session lease after every
  launch. Sizes `pad.md` by running `inject-context.ts` on the consumer
  (near-limit 270,000–279,900 chars; over-limit ~282,000). Salvages
  pretool/posttool-failure captures, skill-response captures, Skill
  tool_result text and subagentstop records when launch fails. Runs the
  consumer's own `checkContextDelivery` via `bun -e` for the observed
  verdict. Writes `cases/<name>/{evidence.json,meta.json}`, copied
  transcripts/captures/hook-state, and appends one `SUMMARY.md` line per run
  under `.temp/context-acceptance/<HEAD-short>/`.
- `.claude/hooks/tests/fixtures/context-acceptance/test-context-probe/SKILL.md`
  + `subroutines/scratch/pad.md` (new) — probe: `context: fork`,
  `argument-kind: handoff`, `routes: {probe: [scratch/pad]}`, ten
  `!` page lines carrying a `probe` route positional; sonnet-5-5/low pin.
- `.claude/hooks/tests/fixtures/context-acceptance/test-context-probe-batch/SKILL.md`
  (new) — batch worker with `batch: {parent: test-context-probe, units:
  {probe_unit: scratch/pad}}`; opus-5-5/medium pin matching
  `meta-batch-slot-1` (slot-worker-pin-mismatch).
- `.claude/hooks/tests/fixtures/context-acceptance/scratch-hook.ts` (new) —
  standalone bun PreToolUse script; reads hook stdin, basenames
  `tool_input.args`, polls `.spec/orchestrator/.hook-state.json`
  `active_declared_output_windows` for a key ending in that basename, grows
  `pad.md` to 300,000 chars, logs ordering events to
  `.temp/context-acceptance/scratch-hook.log.jsonl`, always exits 0.

### Tests run

- `bun .claude/workflow/scripts/run-context-acceptance.ts --print-plan` → case
  table, exit 0, no consumer built. `--help` prints usage. `--bogus-flag` →
  usage + exit 2.
- `bun run hooks:typecheck` → clean.
- `AKROGON_BASE=63829b3293997a97649cc8df207fde97d30265df bun run hooks:parity`
  → 17 pass, 0 fail. `bun run contracts:verify` → ok (pre-existing warnings
  on unrelated skills only).
- `bun run hooks:verify` (typecheck, state-fixtures typecheck, selftest,
  parity, contracts, libraries, mojibake, image-prop-wiring) → no failures.
- Consumer builder end-to-end (post-commit): folder deleted and rebuilt from
  `git archive HEAD`, trust read passed, `bun install --frozen-lockfile`
  passed, probe skill + scratch hook materialized, injectors rewritten to the
  consumer path. Direct injector runs on the consumer verified both modes:
  `test-context-probe <handoff> probe` (full build, route section emitted)
  and `... --page 1` (paged build).
- Fixtures are outside the page-line-contract test's scan root
  (`.claude/skills`) — the probe's extra `probe` positional does not trip
  the strict-shape test.

### Known limitations

- `SkillLaunch.skipPermissions` is not yet in this tree's session-trace
  (U1 lands it concurrently); the driver passes it via an intersection cast.
  If U1 renames the field, the cast fails typecheck loudly.
- On `skill-failure` launches, `launchSkillSession` throws; session_id is
  recovered from pretool captures or the error message. If a launch fails
  before the first hook fires, only the launch error is recorded.
- A failed launch can leave `runSession` waiting on its collect step
  (session-trace's own timeout, up to ~120 s) before the throw propagates;
  cases stay sequential so wall time grows but evidence still lands.
- `oversize-handoff` grows `inputs.payload` (serialized inside `inputs`,
  after `outputs` in key order) — the tail token lands late but not literally
  last; the criterion is "late content", verified via the worker's report.
- `page-failure` relies on `active_declared_output_windows` keys ending in
  the handoff basename; if the authority key format changes the scratch hook
  times out and the case records `authority-timeout` (fail-closed).
- `settings.local.json` mechanisms (`disableSkillShellExecution`,
  `bashOutputMaxChars`) were selected from host setting names and binary
  strings; local settings override the user-level
  `bashOutputMaxChars:128000`. Honored behavior unverified until a live run.

### Unverified criteria

- No live `claude -p` session was launched (wave-3's job). So: the six case
  verdicts, token accounting on real sessions, `unrecognized_model` on
  2.1.280, the `context-over-limit` Skill failure text, delivery-verdict
  classifications (`shell-disabled`, `persisted`, `pages-differ`),
  slot-release after page-failure, and the 2.1.280 npm install path are all
  implemented but unverified end-to-end. Everything else (arg handling,
  builder, materialization, injector modes on the consumer) was verified.
