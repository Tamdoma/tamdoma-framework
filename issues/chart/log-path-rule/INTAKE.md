# Intake: log-path-rule

## Scope

A handoff's log path is produced once from the registry, and a log path the write hook will refuse is never handed to a worker: the resolver fills `outputs.log_path`, and dispatch runs the write hook's own path judges so a bad path is refused before the worker's side effects land (#594).

Split by A from issues/chart/dispatch-contract at its opening map, 2026-11-12 (dispatch-contract/slots/map-merged.md, split round 1a), because this work waits on needs row N4 (dispatch-contract item) while the other three reports change nothing that blocks. The opening map findings for #594 live in dispatch-contract/slots/map-A.md, map-B.md, map-C.md, map-D.md and map-merged.md. One of the charts of the 2026-11-12 full autopilot door session.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#594
- Operator: 2026-11-12, door pane t3k, `/chart-issues` arguments and one mid-turn message

## Source: operator 2026-11-12

Operator, 2026-11-12, door pane t3k, `/chart-issues` arguments, verbatim:

I just pulled a new set of issues. Use slot b (codex sol 6.1 high), slot c (pi, meta muse wonder full 1.0) and slot d (claude code fable 5.2 medium effort) as consultants. Your and their job is to think like systems thinkers and fix the underlying issues. Consolidate all issues, group them, and then do a full autopilot charting process (even the signposts). When you're done with each individual issue/epic, chart it and nudge the w-framework tab agent pane to start the process.

Operator, 2026-11-12, door pane t3k, mid-turn message, verbatim:

The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant.

## Source: Tamdoma/tamdoma-framework#594

# Handoff dispatch accepts an outputs.log_path in an unregistered log category; the worker is blocked only at its final log Write

Source: Tamdoma/tamdoma-framework#594
URL: https://github.com/Tamdoma/tamdoma-framework/issues/594

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Observation

A handoff for `admin-add-business-records` declared `outputs.log_path=/.spec/workspaces/website/logs/admin/admin-add-business-records/2026-11-10-google-reviews.md`.

1. `pretool-skill` accepted the handoff. Its only notice was `WARN handoff-warning "parent directory does not exist"`.
2. The forked worker created the declared business record (`.spec/shared/business/customers/google-reviews-by-service.md`, create-only lane, claim consumed).
3. The worker's log Write was then blocked:
   ```
   BLOCKED: Unregistered category "admin" in log path ... Registered categories: administration, architecture, broadcasting, design, development, meta, testing, writing
   ```
4. `posttool-skill` reported `NO_LOG` and skipped gates.

The run could not be retried with a corrected log path because the record file now exists and the create-only lane refuses a second Write.

## Location

Consumer project Tamdoma/buffalo-exterminators on framework release c5d1ea5ae872 (installed by `framework:update`). Handoff dispatch through the Skill lane, `admin-add-business-records` in direct mode, 2026-11-10.

## Reproduction

1. Write a handoff for any handoff skill whose prefix differs from its log category, with `outputs.log_path` under `logs/<prefix>/<skill>/` (for example `logs/admin/admin-add-business-records/<date>-<slug>.md`).
2. Dispatch it through the Skill lane.
3. Dispatch is accepted with a parent-dir WARN. The worker does its work, then its log Write is blocked.

Seen once. Frequency beyond that not provided.

## Expected behavior

A log path the write-time hook will refuse is refused at dispatch, before the worker runs, naming the expected path.

## Urgency

The run's real side effects land but its log and gates do not. For create-only or other side-effecting skills a clean retry is impossible without manual cleanup. Workaround: use the registered category (`logs/administration/...`) when writing the handoff.

## Suspected cause

Supported hypothesis: dispatch-time output validation and write-time log validation use different rules.

- Main condition: `validate-handoff-schema.ts` `validateOutputPaths` (around line 1359) checks `outputs.log_path` only with `validatePathSecurity`, `validateOutputPathPolicy` and parent-dir existence (WARN). It does not run `decideSpecPath` (`validate-spec-path.ts:561`, which refuses unregistered log categories at `:582`) or `decideSkillOutputPath` (`validate-orchestrator-work.ts:223`, exact skill-name, category-matched log lane). So a wrong category or another skill's folder passes dispatch and fails only at the worker's final Write.
- Contributing: `handoff-resolver.ts` draft returns `outputs.log_path` as MISSING ("Supply outputs.log_path") with no suggested value, although `skill-registry.ts:85` `PREFIX_TO_CATEGORY` already maps admin→administration, arch→architecture, cast→broadcasting, dev→development, test→testing, write→writing. Orchestrators guess the category from the skill prefix.
- Contributing: `admin-add-business-records/SKILL.md` frontmatter `workspace: admin` reinforces the prefix guess.
- Scope: every handoff skill whose prefix differs from its category, plus any log_path typo.

Whose view: both. The reporter's orchestrator chose the wrong category, and the agent traced why dispatch did not catch it.

Files read: `.claude/hooks/validation/validate-handoff-schema.ts`, `.claude/hooks/validation/validate-spec-path.ts`, `.claude/hooks/validation/validate-orchestrator-work.ts`, `.claude/workflow/scripts/handoff-resolver.ts`, `.claude/skills/_shared/.../skill-registry.ts`, `.claude/skills/admin-add-business-records/SKILL.md`, `validate-write-lane-reachability.ts` (static lint of declared outputs, not a runtime handoff check), `validate-log-route.ts` (lists log path patterns only). All are vendored copies in the consumer repo installed from release c5d1ea5ae872, not the framework source. Line numbers are from those copies.

Not inspected or would disprove: the framework source at HEAD (a later release may already validate log_path at dispatch); whether another PreToolUse hook on the Skill lane calls `decideSpecPath` for handoff outputs; no project commands or tests were run.

Related reports: Tamdoma/tamdoma-framework#24 (closed), `make-batch-handoffs.sh` emitted malformed log paths that passed dispatch and failed at the worker's log Write. Same late-failure shape from a different source. Tamdoma/tamdoma-framework#586 (open), false NO_LOG notice for inline positional skills, a different mechanism. Searched Tamdoma/tamdoma-framework, states all: `--author @me created:>=2026-11-08` (limit 30), "log_path category" (limit 10), "validateOutputPaths" (limit 10, none), "unregistered category log" (limit 10, none).

## Agent findings

Opening map (shared with dispatch-contract): issues/chart/dispatch-contract/slots/map-merged.md, section "Verified at HEAD" #594 line and "Forks and picks" #594 line.
