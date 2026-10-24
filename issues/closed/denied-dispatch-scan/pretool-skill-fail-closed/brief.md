# Brief: pretool-skill-fail-closed

## What

The PreToolUse `Skill` entry for `pretool-skill.ts` in `.claude/settings.json` gains `"onFailure": "block"`. Its `"timeout": 8` stays. On Claude Code 2.1.295 or later, a pretool-skill hook run that times out, fails to start, exits with a code other than 0 or 2, or prints invalid output then blocks the Skill call. Today the host launches the call with no dispatch record.

## Why

When the pretool-skill hook passed its 8 s timeout in a long session, the host killed it and launched the batch slot Skill anyway. The batch then ran with no `skill_dispatches` record, slot claim or declared-output window. Its log was refused and its finished work was discarded at finalize (Tamdoma/tamdoma-framework#337). The Claude Code hooks documentation (https://code.claude.com/docs/en/hooks, read 2026-10-21) says a timed-out PreToolUse command hook does not block, and that `"onFailure": "block"` makes timeouts and failures block on v2.1.295+. The chart's probe on 2.1.306 confirmed both behaviors.

## Done-criteria

1. The repo's `.claude/settings.json` PreToolUse `Skill` entry that runs `pretool-skill.ts` carries `"onFailure": "block"` with `"timeout": 8` unchanged. On Claude Code 2.1.306, that configuration blocks a Skill call whose hook times out (charting proof in `readiness.yaml` `proofs`). (A,B)
2. Every other hook entry in `.claude/settings.json`, `HOST_VERSION_FLOOR` in `effort-guard.ts` and the evidence classification it drives are unchanged.
