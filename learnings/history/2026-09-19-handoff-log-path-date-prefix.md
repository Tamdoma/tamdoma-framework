# Handoff `outputs.log_path` needs a `YYYY-MM-DD-` filename prefix

Date: 2026-09-19
Leaf: window-caller-identity (live-run, review-A N1 context)

## Case

The live-capture consumer's handoff declared `outputs.log_path: /.spec/testing/logs/test-live-write/live-write.md`. The forked worker's Write to that path was blocked by the spec-path lane (`Malformed structured logs path`) in both `claude -p` and interactive modes, even though a live declared-output window covered the path and the stdin carried `agent_id`. The worker HALTed after its deliverable Write; the capture still fired, so the leaf's done-criterion held.

## Evidence

```
file_path: .../.spec/testing/logs/test-live-write/live-write.md → BLOCK (spec-path lane, both modes)
```

A prior live-run (`live-001.md`, 2026-09-18) passed with a prefixed log name, so the lane tightened since. Window coverage and caller identity are necessary but not sufficient: the log path must also satisfy the structured-logs filename rule.

## Learning

Any handoff fixture or live-run consumer that declares `outputs.log_path` must name the file `YYYY-MM-DD-<name>.md`. An unprefixed log path is refused by the spec-path lane regardless of window or caller, and the failure surfaces only at the worker's Write — after the dispatch itself succeeded.

Applied 2026-11-12 by .claude/hooks/validation/validate-handoff-schema.ts:1359 and .claude/hooks/infrastructure/handoff-resolver.ts: the resolver fills `outputs.log_path` through `skillLogPath` and the `log_path` dispatch judge refuses any `.spec` logs `.md` value that misses the canonical shape, so a malformed log path fails at dispatch instead of at the worker's Write.

## Case 2026-11-13 (leaf keyword-intent, review-B N2)

The criterion 1 recording seeded `outputs.log_path` `.../arch-create-ia/keyword-intent.md` with no date prefix in a `claude -p` arch-create-ia consumer. `validate-spec-path.ts` refused the log Write, so the recorded session wrote its deliverables but no log (`fixtures/keyword-intent/meta.json` `log_written: false`). The mechanism is still reachable: nothing checks a seeded handoff's `log_path` before the paid launch.

Seed: not filed on 2026-11-13. The `/seed-issue` Skill call from the keyword-intent B seat was blocked by the worktree's `pretool-skill.ts` hook (`pretool-skill-error`, CLAUDE_PROJECT_DIR resolution). Operator to run `/seed-issue` for this lesson.
