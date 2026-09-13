# Brief 1 report: capture path + measurement harness

## Verdict

**not usable** — no numeric token count (input/output/cache read/cache create) exists at any depth in any captured `tool_response`. Every forked Skill dispatch returns the same five-key envelope: `success`, `commandName`, `status`, `agentId`, `result`. Token usage lives only in the session-level result object, never in the per-tool `tool_response` delivered to PostToolUse.

## Harness

- Project: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/skill-response-cost-log/.temp/cost-measure` (gitignored `.temp/`, git-initialized, framework `.claude/` + `integrations/` copied, full framework `settings.json` installed unmodified)
- CLI: `/home/ivan/.local/bin/claude` v2.1.268, `--model haiku --dangerously-skip-permissions`, `TAMDOMA_CAPTURE_SKILL_RESPONSE=1`

## Dispatches and captures

| # | Dispatch | Skill tool_use_id | Session id | Captured file |
|---|----------|-------------------|------------|---------------|
| 1 | success | toolu_016dhKUuqhW3kE7BkmiShZoS | 5e905bef-2ce0-4ca4-a268-e0b2df9d1752 | captures/success-admin-satellite-help.json |
| 2 | HALT | toolu_01WkME2F9e81eyeGZMAU4rEH | 22d25789-ae79-4158-9d8f-38603e8b3384 | captures/halt-admin-create-resume-state.json |
| 3 | repeat (same handoff as #1) | toolu_01HQfNf5tYtNs3tQQoMPQtcJ | ffee9fdf-91cb-4fdb-b47d-7a353ca512f7 | captures/repeat-admin-satellite-help.json |

Dispatch 1: `admin-satellite-help` forked, wrote its log, returned a result summary. Dispatch 2: `admin-create-resume-state` forked and returned `HALT: MISSING_WORKSPACE` (workspace `ghost` has no runtime state). Dispatch 3: same handoff as dispatch 1, distinct `tool_use_id` and `agentId`.

## Key-path / value-type table (identical shape in all three files)

| Key path | Type | Example |
|----------|------|---------|
| `success` | boolean | `true` |
| `commandName` | string | `"admin-satellite-help"` |
| `status` | string | `"forked"` |
| `agentId` | string | `"a55e12ab44f6771e0"` |
| `result` | string | skill's final text (result summary or `HALT: ...`) |

Non-forked Skill calls (probe skill `zz-argtest`, no `context: fork`) return an even smaller envelope: `{success: boolean, commandName: string}` — six such captures observed during harness bring-up.

## Coverage labels

No numeric token counts were observed in any capture, so no coverage label applies. For the record: session-level `usage` in the `claude -p` result JSON does carry `input_tokens`/`output_tokens`/`cache_read_input_tokens`/`cache_creation_input_tokens` (whole-session counters), but that object is not part of the hook's `tool_response` and is unreachable from PostToolUse.

## Deviations and harness findings

- **F1 — `admin-project-init` is `lane: script`.** Per invoke-contract, `lane: script` skills are run by the orchestrator via Bash, not dispatched through the Skill tool. Substituted `admin-satellite-help` (`context: fork`, read-only, no required inputs) for the success/repeat dispatches.
- **F2 — `${ARGUMENTS#/}` is not substituted in `!` lines under claude 2.1.268.** Bare `$ARGUMENTS` is substituted; braced forms (`${ARGUMENTS}`, `${ARGUMENTS#/}`) are not, and `ARGUMENTS` is absent from the `!` shell env. Every framework SKILL.md `cat` line (`cat "$(git rev-parse --show-toplevel)/${ARGUMENTS#/}"`, 81 files) therefore fails with `cat: <root>/: Is a directory`. Patched the two scratch copies (`admin-satellite-help`, `admin-create-resume-state`) to bare `$ARGUMENTS` with repo-relative args — same resolution for non-marker-rooted paths. This is a real framework defect under this CLI version, not a harness artifact.
- **F3 — scratch project needs `integrations/`.** `pretool-skill` enforcement loads `integration-write-non-canonical.ts`, which imports `integrations/lens/write-commands` from the repo root; without it every Skill dispatch fails closed. Copied `integrations/` into the scratch root.
- **F4 — `verified_inputs` required.** `admin-create-resume-state` declares a path-typed variant input, so the handoff needed `verified_inputs: []` to pass pretool schema validation (variant inactive under `parked_handoff_role: empty`, so nothing to verify).
- **F5 — log lane naming.** `.spec/admin/logs/...` is rejected by `validate-spec-path` (`Unknown agent "admin"`); the valid category folder is `administration`. The declared-output window and the write validator disagree on the path shape — a second real inconsistency surfaced by the run.
- **F6 — full `settings.json` kept.** No hook entries were trimmed. The Write hook blocked the fork's first log write (wrong lane), the fork recovered and wrote to the valid lane; PostToolUse capture unaffected.
- **F7 — `ponytail.md` does not exist** anywhere in the repo (brief's read-first lists it; nothing to read).

## Changed files and reasons

- `.claude/hooks/posttool/dispatch-costs.ts` — new module, `captureSkillResponse(raw)` per D1: env-gated, writes `raw.tool_response` to `.temp/skill-response-capture/<tool_use_id>.json`, `no-id-<ISO>` fallback, narrow try/catch → `WARN capture-failed`.
- `.claude/hooks/posttool/posttool-skill.ts` — one import + one call after the `toolName !== 'Skill'` early-exit.
- `.claude/hooks/checksums.json` — regenerated (D8); note the committed file was already stale relative to HEAD before my edits, so the diff covers more than my two files.
- `.temp/cost-measure/` — gitignored scratch harness (not committed).

## Tests run

- `bun test --isolate ./.claude/hooks/tests/posttool-skill.test.ts` → 3 pass, 0 fail (exit 0)
- `AKROGON_BASE=1b033431059ad5a9fb4ff483c9bf68164ba5acec bun run hooks:parity` → 13 pass, 0 fail
- `bun run contracts:verify` → `contracts: ok` (pre-existing warnings only)
- Flag-unset fixture → no capture file, exit 0. Missing `tool_response` → no file, exit 0. Unwritable capture dir → `[tamdoma][WARN][capture-failed]`, exit 0.

## Known limitations

- `tool_response` for forked Skill dispatches carries no usage data; per-dispatch cost cannot be derived from PostToolUse. Session-level usage exists only in the CLI result object.
- The two scratch SKILL.md files carry the `$ARGUMENTS` patch (F2); all other scratch files are verbatim copies.
- `tool_use_id` is present in real hook stdin (all captures named by it); the `no-id-*` fallback was not exercised by real dispatches.

## Unverified criteria

None. All six criteria verified: capture gated correctly (1), WARN on failure (2), three real forked dispatches captured (3), captures + key table + harness path + session ids in this report (4), verdict `not usable` with key evidence (5), posttool-skill test green (6).

## B completion evidence (post-verdict)

Verdict `not usable` → append path (plan D3–D6) skipped per D2; capture flag remains available per criterion 3.

- `.claude/workflow/scripts/collect-analytics.sh` deleted (`git rm`); `grep -rn collect-analytics .claude package.json` → no output (exit 1).
- `bun run hooks:selftest` → 1329 pass, 0 fail (exit 0).
- `bun run hooks:typecheck` → exit 0.
- `AKROGON_BASE=1b033431059ad5a9fb4ff483c9bf68164ba5acec bun run hooks:parity` → 13 pass, 0 fail; `bun run contracts:verify` → `contracts: ok`.
- Lesson recorded: `learnings/history/2026-09-13-arguments-brace-form-not-substituted.md` + LESSONS.md line (worker's F2: `${ARGUMENTS#/}` unsubstituted in `!` lines, 80 SKILL.md files affected).
- Worker's F5 (`.spec/admin/` vs `administration` lane disagreement) left as a report finding — a real inconsistency but outside this leaf's owned surfaces.
