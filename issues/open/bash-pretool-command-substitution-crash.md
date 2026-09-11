# Seeded Issue

## Observed Behavior

`pretool-bash-astro-init.ts` throws on Bash commands containing `$(...)`:

```
PreToolUse:Bash hook error: [bun ".../pretool-bash-astro-init.ts"]:
[tamdoma][BLOCK][browser-pre-enforcement-error] Pre-enforcement error:
null is not an object (evaluating 'command.slice(offset).match(...)')
```

The exception is converted into a BLOCK, so the command never runs. Hit by the orchestrator (`F=$(ls ...)`) and by execution worker r1-b1 during its manifest update. Every occurrence cost a retry turn at full context.

The same pre-enforcement pass also blocks nested interpreters that touch `.spec` (`spec-bash-write-unresolved`, six occurrences in the day: python and bun one-liners used by workers to update the manifest), while `sed -i` and shell redirects to the same file pass. Workers cannot predict which write form is allowed and learn it by being blocked.

## Expected Behavior

A malformed or unexpected command shape produces a clear policy decision, not a null dereference. Policy on `.spec` writes from Bash is one rule, stated once, that a worker can follow without trial and error.

## Where It Happened

Consumer project D & R Maintenance, orchestrator session and worker r1-b1, r1-b3, r1-b4.

## Reproduction Context

Run any Bash tool call whose command contains `$(` on a project with the hooks installed.

## Urgency

Medium. Workaround is to avoid substitution, which agents do not know in advance.

## Grounding Anchors

- `.claude/hooks/pretool/pretool-bash-astro-init.ts` — offset scan
- `.claude/hooks/validation/classify-spec-bash-mutation.ts` — `spec-bash-write-unresolved`
- `issues/open/2026-09-08/learnings/2026-09-08-session-learnings.md` — L19
