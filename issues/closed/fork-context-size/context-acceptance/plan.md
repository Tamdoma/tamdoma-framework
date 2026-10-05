# Plan: context-acceptance

Acceptance for the paged-context system on an installed Claude Code host (2.1.289
installed, floor 2.1.280 from npm), in the trusted consumer
`/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer`, through a scripted
run/check pair, a set of hand runs, and replay recordings committed for the spine.

## Read first

- `.claude/workflow/scripts/lib/session-trace.ts` — launch/capture pattern (argv at `:launchSkillSessionAsync`, the skip flag is hardcoded); the new launcher path adds a `skipPermissions` option here.
- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` — consumer builder to mirror (`createReplayConsumer`, `rewriteInjectors`); do NOT call `acceptConsumerTrust` (excluded by design: no `~/.claude.json` edits, no new trust).
- `.claude/workflow/scripts/run-satellite-live-replay.ts` + `check-satellite-live-replay.ts` — the `run-`/`check-` receipt pattern this leaf follows.
- `.claude/workflow/scripts/check-slot-scratch-run.ts` — small receipt/check example.
- `.claude/skills/_shared/scripts/inject-context.ts`, `context-pages.ts`, `context-build.ts` — pager, fit refusals (`context-over-limit`, `line-over-page`, `handoff-over-limit`), fingerprint format, `--page N` and `--render` modes.
- `.claude/hooks/infrastructure/context-delivery.ts` — classifier and `DELIVERY_REASONS`; replay target.
- `.claude/hooks/posttool/skill-completion.ts:108-146`, `posttool/posttool-failure-skill.ts`, `posttool/subagentstop-skill.ts` — where the live check runs and where Skill failures land.
- `.claude/hooks/pretool/pretool-skill.ts:327-340`, `.claude/hooks/pretool/declared-output-window.ts:42` — slot claim and `openDeclaredOutputAuthority` (the scratch hook's wait point).
- `.claude/hooks/infrastructure/hook-state-tracking.ts:163` — `SLOT_SKILL_PATTERN` (`meta-batch-slot-N`).
- `.claude/hooks/tests/context-delivery.test.ts` — current classifier tests (hand-written inputs); recordings extend this, not replace it.
- `.claude/skills/dev-build-astro/SKILL.md` — `routes:` at `:252` (`data-extraction-prep`, `component-build`), required inputs at `:100-127`.
- `.claude/workspaces/website/blueprints/local-business-website.md:133-137` — `development-data-extraction-prep` phase (`route: data-extraction-prep`, skill dev-build-astro).
- `issues/chart/fork-context-size/slots/proof-34b-2-C.md` — the 34b proof record: `Bash(bun:*)` allow rule required, trusted-consumer mechanics.
- `learnings/LESSONS.md` — read; no lesson changes this plan. (UTC timestamps in live evidence is already required below.)
- D&R source: `/home/ivan/Work/personal/Net Reach Consulting/D & R Maintenance & Office Cleaning/.spec/workspaces/website/deliverables/` — read-only copy source for the fresh-site run.

## Decisions

- D1 — Evidence root `.temp/context-acceptance/<HEAD-short>/` (gitignored). Per case: `cases/<name>/` holding the session record, child transcript copy (or Skill failure record), capture dir, and `evidence.json` (tokens in/out/cache, wall time, transcript path, result, Claude Code version, capture command). `SUMMARY.md` lists every run for the reviewer.
- D2 — Committed replay recordings live at `.claude/hooks/tests/fixtures/context-delivery/recordings/<case>/` with `transcript.jsonl` (or `failure.json` when no fork started), `meta.json` (capture command, Claude Code version, UTC date, verdict expected), plus `recordings.json` index. New spine test `.claude/hooks/tests/context-delivery-recordings.test.ts` replays each through `checkContextDelivery`/`classifyDelivery` and asserts the recorded verdict. Runs under `bun run hooks:selftest`.
- D3 — New builder `lib/context-acceptance-consumer.ts` reuses `createReplayConsumer`-style materialization (git archive of HEAD → consumer path → `rewriteInjectors` → `bun install --frozen-lockfile`) minus the trust write. Trust check is read-only against `~/.claude.json` projects; absent trust → hard stop with the operator action (35a). The existing consumer at `.temp/proof-34b/consumer` is stale (its `settings.json` lacks `Bash(bun:*)`), so the run script deletes the whole consumer folder and rebuilds at the same path (never `.spec` alone).
- D4 — `SkillLaunch` gains `skipPermissions?: boolean` (default `true`); when `false`, `--dangerously-skip-permissions` is omitted and `--allowedTools Skill` is appended. Existing callers unchanged. This is the only change to `session-trace.ts`.
- D5 — Run driver `run-context-acceptance.ts` takes `--case <name>` (or `--all`) and `--claude-version 2.1.289|2.1.280` (default installed `claude`; 2.1.280 resolves to `node_modules/.bin/claude` under `.temp/context-acceptance/claude-2.1.280/` installed by `npm i @anthropic-ai/claude-code@2.1.280`). Each case writes its `cases/<name>/` evidence and exits nonzero with the observed verdict on mismatch. `check-context-acceptance.ts --evidence-dir <dir>` re-verifies all recorded cases and copies transcripts into the fixture recordings dir (`--record` flag) so fixtures come from runs, never hand-patching.
- D6 — Scratch assets are materialized into the rebuilt consumer only (never committed to the framework): a probe handoff skill `test-context-probe` (handoff kind, ten page lines, `routes: { probe: [scratch/pad] }`, one growable library `.claude/skills/test-context-probe/subroutines/scratch/pad.md` sized by the run script to steer build length), plus the case-local PreToolUse hook for `page-failure`. All removed with the consumer.
- D7 — Scripted cases, each one `claude -p --output-format json --allowedTools Skill` launch without the skip flag, session capture on (`TAMDOMA_CAPTURE_HOOK_STDIN=1`):
  - `near-limit`: grow `pad.md` until `inject-context.ts` full build is ~275,000 chars (measured by running the injector directly, iterated before launch); handoff instructs the worker to report a fact placed on the last page. Pass = live check ok, worker reports the fact, tokens/time recorded.
  - `over-limit`: grow past 280,000. Pass = Skill refused before any fork (`context-over-limit` in the Skill failure record), no slot held.
  - `page-failure`: `meta-batch-slot-1` handoff whose render references a scratch fixture; scratch-only PreToolUse hook on matcher `Skill` polls until `openDeclaredOutputAuthority` has written the authority record for that handoff, then grows the fixture past a page boundary. Pass = validation passed, hook log shows authority-opened before growth, Skill failure or delivery verdict `pages-differ`/`incomplete`, and the slot claim is released (slot state file inspected after run).
  - `oversize-handoff`: handoff file > 28,000 chars but total build under limit. Pass = delivery ok, worker output proves late-page handoff content was read.
  - `shell-disabled`: launch with shell execution disabled for that run (settings `disableSkillShellExecution` — exact key location confirmed at implementation). Pass = `shell-disabled` verdict (child transcript) or the Skill failure record when no fork starts.
  - `persisted`: `bashOutputMaxChars` set below 28,000 for that run (confirm the real key/env var the host honors; design uses `bashOutputMaxChars`). Pass = `persisted`.
  - `near-limit` and `page-failure` rerun under `--claude-version 2.1.280`. A `unrecognized_model` outcome on 2.1.280 (proof R4 shape) is recorded as an observation, not a failure.
- D8 — Hand runs (in the rebuilt consumer, live check passing, no scripted scratch assets): (a) heaviest real route — measured by running `inject-context.ts` full-build length across `dev-build-astro` routes and picking the largest build needing late pages, run as a real handoff skill whose worker output proves late-section content was used; (b) a heavy batch slot after regroup — publish batch assignments exercising `batch-size-fit` regroup and run `meta-batch-slot-1` on the heaviest slot via `--render`; (c) same session: one real handoff skill plus a batch slot under shipped settings; (d) fresh local-business site — new empty site folder in the consumer, started at `development-data-extraction-prep` with a handoff this leaf writes, inputs resolved to read-only copies of the D&R deliverables (no `.env*`, credential-scanned before the run). Pass = Astro scaffolded, Tailwind/fonts/content collections set once, shared data and `_content-batch-assignments.yaml` written, phase log DONE.
- D9 — Repair scope per brief: a bug in another leaf's code is fixed in this branch only when no locked decision changes, no feature is added and no acceptance rule changes; each fix gets a fail-first test in the owning code's tests; every changed stage and its consumers rerun; final proof valid at final commit. Stop at ~$40 spend, missing trust, or any grant breach — record blocker and report instead of working around.

## Interfaces needed (all exist)

- `checkContextDelivery({ transcriptPath, agentId })`, `classifyDelivery(prompt)`, `DELIVERY_REASONS` — `.claude/hooks/infrastructure/context-delivery.ts`.
- `paginate`, `checkFit`, `PAGE_SIZE`, `PAGE_COUNT`, `fingerprintLine` — `.claude/skills/_shared/scripts/context-pages.ts`.
- `buildContext`, `buildSlotRender` — `.claude/skills/_shared/scripts/context-build.ts`.
- `launchSkillSession`, `SessionRecord`, `TraceReceipt`, capture helpers — `lib/session-trace.ts` (extended per D4).
- `createReplayConsumer`, `rewriteInjectors`, `DirtyWorktreeError`, `sha256File` — mirrored, not imported where they couple to satellite fixtures; import what is generic.

## Checklist (waves; ≤3 units, disjoint owned paths within a wave)

### Wave 1 — foundations (no inter-unit dependency)

- U1 `session-trace.ts` launcher option. Owns: `.claude/workflow/scripts/lib/session-trace.ts`. Criterion: `skipPermissions: false` omits the skip flag and adds `--allowedTools Skill`; existing launches unchanged (`check-slot-scratch-run` receipt shape preserved).
- U2 `run-context-acceptance.ts` driver. Owns: `.claude/workflow/scripts/run-context-acceptance.ts`, `.claude/workflow/scripts/lib/context-acceptance-consumer.ts`, scratch-asset templates under `.claude/hooks/tests/fixtures/context-acceptance/` (probe skill template, scratch hook script). Criterion: `--case`/`--all`/`--claude-version`/`--record` implemented per D5–D7; consumer rebuild + read-only trust check per D3.
- U3 `check-context-acceptance.ts` + receipt schema. Owns: `.claude/workflow/scripts/check-context-acceptance.ts`. Criterion: re-verifies `cases/<name>/` evidence (verdict, transcript path, tokens/cache/time fields present, slot release for `page-failure`), `--record` writes D2 fixtures.

(U2 and U3 depend only on the D5/D7 receipt contract fixed in this plan; disjoint owned paths.)

### Wave 2 — replay spine

- U4 Recordings test + fixture plumbing. Owns: `.claude/hooks/tests/context-delivery-recordings.test.ts`, `.claude/hooks/tests/fixtures/context-delivery/recordings/` (populated by the run in wave 3, committed with it). Depends on U3's `--record` output shape. Shared test resource: the recordings fixtures — populated by U5 runs, so this unit lands the test with an explicit "recordings populated by run" check that fails until wave 3 commits them.

### Wave 3 — scripted acceptance runs (one unit; sequential by nature)

- U5 Execute D7 scripted cases on 2.1.289, then `near-limit` + `page-failure` on 2.1.280; write `cases/` evidence; `--record` the `normal`, `shell-disabled`, `persisted` recordings; run `check-context-acceptance.ts` over the evidence dir. Owns: `.temp/context-acceptance/**` (gitignored), `.claude/hooks/tests/fixtures/context-delivery/recordings/**` (committed). Depends on U1–U4. Restart boundary: per `--case`; a failed case is rerun only after a fix, per the grant bounds.

### Wave 4 — hand runs + evidence close-out (one unit)

- U6 Execute D8 hand runs; resolve the D&R input copies into the consumer; write `SUMMARY.md` (every run: transcript path, tokens, cache, time, result, version, UTC timestamps — see learnings: UTC labeling); run the checker over the full evidence dir at final commit. Owns: `.temp/context-acceptance/**`, `.claude/hooks/tests/fixtures/context-delivery/recordings/**` (final). Depends on U5. Restart boundary: per hand run (a–d); the fresh-site run is the longest single step.

## Verification (done-criteria → proof)

| Done-criterion | Proof command | Failure it catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1 scripted pair passes for the six cases | `bun .claude/workflow/scripts/run-context-acceptance.ts --all` then `bun .claude/workflow/scripts/check-context-acceptance.ts --evidence-dir .temp/context-acceptance/<sha>` | argv still carries skip flag; wrong verdict recorded; slot left claimed; missing session/capture evidence | hours | code change to launcher, pager, hooks, or consumer build |
| 2 recordings replayed by classifier in spine | `bun run hooks:selftest` (includes `context-delivery-recordings.test.ts`) | recordings missing, stale, hand-patched, or verdict drift after a classifier fix | seconds | fixture/classifier/page-format change → re-record via `--record` |
| 3 near-limit + slot-release on 2.1.280 | `bun .claude/workflow/scripts/run-context-acceptance.ts --case near-limit --claude-version 2.1.280` and `--case page-failure --claude-version 2.1.280`; `unrecognized_model` recorded not failed | floor-version delivery regression; slot not released on old host | minutes–hours | host version change; hook/pager change |
| 4 hand runs with live check passing | evidence `cases/hand-*` records inspected by `check-context-acceptance.ts`; D&R run: phase log DONE + `_content-batch-assignments.yaml` + shared data on disk in the consumer | heaviest route delivered whole; batch slot render delivered; extraction-prep route actually ran end-to-end | hours | route/skills content change; batch-size-fit change |
| 5 evidence independently checkable | `check-context-acceptance.ts` exit 0 over the evidence dir; `SUMMARY.md` lists transcript path, tokens, cache, time, result per run | unverifiable or incomplete evidence | seconds | evidence schema change |
| Static gates | `bun run hooks:parity && bun run contracts:verify` (configured `checks.test` pair) plus `bun run hooks:selftest` | hook parity / contract drift / test regressions | minutes | any commit |

## Credentials / blockers

`akrogon status` shows no `Missing:` entries; readiness grants cover Claude Code login runs, npm install of 2.1.280 into a scratch folder, D&R read-only copies, and consumer rebuilds. No credential blocker. Operator-facing stop conditions per D9: absent path trust (35a: operator accepts trust once), spend past ~$40, or a required operation outside `grants[]`.

## Docs

- `.claude/workflow/AREA.md` — if it enumerates scripts, add one line for `run-context-acceptance.ts`/`check-context-acceptance.ts`/`lib/context-acceptance-consumer.ts`; otherwise no doc change. Resolved at implementation.
- No other agent or human doc is affected; SKILL.md page lines and hook files are consumed, not edited, except a repair under D9 scope.

## Implementation notes (2026-10-05)

- U5 and U6 run on the lane itself, not in worker worktrees: the consumer builder materializes the lane's committed HEAD via git archive, so live runs must follow wave commits; they execute as A's own sequential work after waves land.
- The probe handoff skill for scripted cases is `test-context-probe` with `argument-kind: handoff`, `allowed-tools: [Read, Write, Bash]`-equivalent per page-line needs (page lines run under the `Bash(bun:*)` settings rule, not allowed-tools, per 34b).
- Evidence dir: `.temp/context-acceptance/<HEAD-short>/` under the lane worktree; the consumer is the fixed trusted path `.temp/proof-34b/consumer` per 36a (not under the evidence dir, since trust is path-keyed).
