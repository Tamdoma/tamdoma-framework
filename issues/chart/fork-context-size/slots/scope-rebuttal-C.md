# Scope rebuttal: slot C

2026-10-04, HEAD 89714d0ae. Disagreements only. Read scope-merged.md, scope-A.md, scope-B.md.

## S1 Floor value

I hold 2.1.280. A's new position (keep 2.1.280, probe on 2.1.280, raise only if it fails) is right, and I ran that probe. It passes. B's 2b condition is met.

Probe on 2.1.280: `@anthropic-ai/claude-code@2.1.280` installed in the scratch folder, same probe skills as p9 and p10, default ceiling 30,000, print mode with the Skill tool allowed. Transcripts are stamped `"version":"2.1.280"`.

- p9 (ten `!` lines, eight of 29,000 chars, two empty): the forked worker's prompt is 232,440 chars, the same count as on 2.1.289. Pages arrive in file order P0 to P7. Nothing was saved to a file. The two empty lines became `(Bash completed with no output)`. The text after the last page is present. Transcript: `~/.claude/projects/-tmp-claude-1000--home-ivan-Work-infra-tamdoma-framework-0b7c0781-d6e3-47f9-8d1b-eeb3a999c8a5-scratchpad-fcs-probe-c/ad591898-1a7b-4c3a-9736-c6ebced08b1e/subagents/agent-a3cd3f2ed135e9c16.jsonl`.
- p10 (second `!` line exits 1): PostToolUseFailure fired after 40 ms. `error` has the same shape as on 2.1.289: `Shell command failed for pattern "!`<command>`": [stderr]\n<stderr line>`. No SubagentStop. No subagent folder exists for session `543635a9-9695-4213-8d41-abf35d0501f2`, so no fork started.

Limits of this proof, same as for 2.1.289: test skills, not framework routes, and not the permission mode consumers use. Slot release on the cancel was read in code, not run. The proofs owed list keeps those. The 2.1.280 probe item can come off it.

Not probed: 2.1.281 to 2.1.288. Both ends of the range behave the same.

## S2 Blocking version check before launch

I hold no. New evidence makes the case stronger.

- R1 With S1 proven, a block would only refuse hosts under 2.1.280. Nothing shows paging fails there. It would refuse on an untested guess, which is what B's R4 warns against in the other direction.
- R2 There is no reliable way to read the running version before launch. Hook inputs carry no version field. I listed every key in the PreToolUse-adjacent payloads from the probe (PostToolUse, PostToolUseFailure, SubagentStop): none is a version. A found the same.
- R3 `claude --version` reads the binary on PATH, not the running host. During this probe the session ran 2.1.280 while `claude --version` on the same machine printed 2.1.289. `effort-preflight.ts:18-25` uses that call. A gate built on it would have passed the 2.1.280 session as 2.1.289. The only true source is the transcript, which exists after the worker starts. That is why the existing check is after the fact (`effort-evidence.ts:207-208`).
- R4 B's R3 (results rejected after work occurred) is real for the effort guard. It is not this chart's failure. For paging, a host that does not deliver the pages is caught by the live delivered-prompt check, which is already taken, and a host that does deliver them should not be refused.
- R5 "Refuse unknown versions" (B 2a) fails closed on every new Claude Code release until someone edits a list. The framework would stop working on each update.

If the operator still wants a pre-launch block, it belongs to the effort guard's owner as its own issue, because the floor and its check live there. It would need a version source that R2 and R3 show does not exist today.

## Position changes

None. S1: 2.1.280, now with proof. S2: no blocking check.

## Correction to merged text

"They are proven only on 2.1.289 (p9-p11)" should read "proven on 2.1.280 and 2.1.289".
