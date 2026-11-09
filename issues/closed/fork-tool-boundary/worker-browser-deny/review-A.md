# Review A: worker-browser-deny

Base: 5468ef7e2a28e215946b45bf2300dd1c35ae4d02
Reviewed head: bfcf2bbdde8489366d5d89617893def8edd168b8
Diff: 9 files, +233/−17 (4 commits: tests, feat, docs ×2). No conflicts of
scope: every path is inside the plan's owned surfaces.

## Criteria audit

- **C1 (subagent deny / main-session pass).** Handler
  `pretool-personal-browser.ts` denies iff `agentId !== null` (non-empty
  `agent_id` string after `readRequiredHookStdinJson` normalization), emitting
  the p1b-proven JSON shape with `permissionDecisionReason` naming
  `personal-browser-forbidden`, tool, `agent_id`, and
  `connectors/browser-automation`. No `agent_id` → silent exit 0. Proven by
  `pretool-personal-browser.test.ts` 6/6 on head
  (`check final-handler-tests: 0 ...-342201.log`).
- **C2 (never allow on bad input).** Strict parse + `hook_event_name`
  guard, exit 1 with fault-naming stderr; `onFailure: "block"` in settings
  makes the non-zero exit a block (p1c-proven). Four never-allow tests +
  `onFailure` assertion green.
- **C3 (exactly one entry, all and only `mcp__claude-in-chrome__*`).**
  `browser-hook-registration.test.ts` asserts ≥1 Chrome name each match
  exactly one entry with `onFailure: "block"`, and the Chrome-selecting entry
  matches none of `mcp__ide__getDiagnostics`, `Read`,
  `mcp__claude-in-chromex__a`, `mcp__claude-in-chrome`. Red-demoed at planning
  for zero/narrow/wide/duplicate matchers. Green on head
  (`check final-registration-tests: 0 ...-343968.log`).
- **C4 (docs + clean scan).** `browser-default.md` carve-out narrowed to
  main session, enforcement list names the `agent_id` deny; `orchestrator.md`
  states runtime deny for subagents / instruction-only Tier 4 for the main
  session; README lists the handler. `default-browser-policy` scan: 0
  violations across 3581 files on head (`check final-policy-scan: 0`).
- **Verify.** `akrogon verify` on bfcf2bbdde: green (all `checks`).
- **Selftest shape.** New test files run under the selftest invocation flags
  (`--isolate`): 22/22 pass (`check rev-selftest-shape: 0 ...-412307.log`).

## Test quality

Subprocess tests drive the real handler binary on literal wire payloads — the
real boundary; no mocks of the unit. Registration test reads live
`settings.json`, no hand-copied matcher list. Deliberate-break evidence for
every condition is recorded in plan.md. The rewritten registration test's
`Test-Change` trailer cites brief criterion 3 — the retired "no hook"
expectation was falsified by the new behavior, which is the cited reason.
Cases are one per criterion clause, per the design's no-vanity rule.

## AREA.md check

No `AREA.md` in the diff. `.claude/hooks/AREA.md` names no per-handler
registry — verified its pretool references stay accurate; only
`README.md`'s tree needed the new line, which U3 added.

## Docs audit

Opened the pages describing the changed behavior (`browser-default.md`,
`orchestrator.md` Browser Access, `hooks/README.md`): all three updated in
the diff, consistent wording — deny keyed on `agent_id`, main session passes
under instruction-only Tier 4. Repo-wide grep finds no other doc mentioning
`claude-in-chrome` or the personal-browser path.

## Grant audit

0 covered launches this leaf (no `claude -p` run since charting proofs
p1/p1b/p1c, which are recorded in readiness.yaml under their own grants).
No unexplained paid activity.

## Findings

### Nits

- **N1 — non-string `agent_id` would pass.** `hookStdinData` coerces
  `agent_id` via `firstString(...) || null`, so a hypothetical payload with
  `agent_id: 0` or `agent_id: {}` is treated as a main-session call and
  allowed. Deferred: no realistic source — Claude Code emits `agent_id` only
  as a non-empty string or omits it (observed in p1/p1b hook logs), and the
  brief's criterion speaks of payloads that "carry `agent_id`", which the
  design pins to a non-empty string. Promoting evidence: a real hook payload
  carrying a non-string `agent_id`.

### Fixes

None.

## Verdict

nits
