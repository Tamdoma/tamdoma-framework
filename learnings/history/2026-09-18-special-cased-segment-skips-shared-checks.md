# Special-cased segment skips shared per-segment checks

Date: 2026-09-18
Leaf: bash-output-allowlist (review-B F1)

## Case

`decideGuardedCommand` in `classify-spec-bash-mutation.ts` gave `cd` segments an early `continue` before the shared redirection-target checks. `cd /tmp > .spec/.../deliverables/x.md` and `cd /tmp 2> ...` were allowed, creating files inside guarded trees — the write class the allow-list exists to block.

## Evidence

```
cd /tmp > .spec/workspaces/website/deliverables/writing/pages/proj/p.md  → {"allowed":true}
cd /tmp 2> .spec/workspaces/website/deliverables/writing/pages/proj/p.md → {"allowed":true}
```

## Learning

When a segment classifier special-cases a command word with an early `continue`, every check that applies to the segment regardless of command word (redirection targets, substitution bans, missing operands) must run before the skip. Put shared checks first, or hoist them out of the command-word branch entirely.

Applied 2026-11-17 by 79465165dc: removed the Bash PreToolUse enforcement surface, including the segment classifier
