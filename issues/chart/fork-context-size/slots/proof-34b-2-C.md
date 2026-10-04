# Proof record: settings permission path (34b), second attempt, slot C

2026-10-05, framework HEAD 89714d0ae. Trust accepted by the operator for the consumer path (35a).

## Result

- The framework's settings as they are today do **not** let a page line run when the skill has no `Bash` in `allowed-tools`. The blanket `"Bash"` allow does not cover `!` lines, with or without `$(...)`.
- One added settings rule fixes it for every skill: **`"Bash(bun:*)"`** in `permissions.allow` of `.claude/settings.json`. Proven on 2.1.289 and 2.1.280, with the page line shape unchanged and the skill at `allowed-tools: [Read]`.

## Common inputs

- Consumer: `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer`. Built from `git archive HEAD .claude package.json integrations`, `node_modules` symlink, own `git init`. Real hooks. Stand-in pager at `.claude/skills/_shared/scripts/inject-context.ts` (ten pages, 279,491 characters with fingerprint lines, joined bodies 278,260, sha256 `6a302e9a...f3b8af`).
- Skill `test-proof-pages`: `context: fork`, `allowed-tools: [Read]`, `model: claude-sonnet-5-5`, `effort: low`, `argument-kind: positional`, ten page lines.
- Command, from the consumer folder: `claude -p "Use the Skill tool to invoke the skill test-proof-pages with args handoff.json, then repeat its result to me exactly. If blocked, do not investigate, report the exact error text only." --allowedTools Skill --output-format json`. No skip flag. No `--allowedTools Bash`. Print mode, so an unanswered prompt shows as a refusal in the Skill tool result.
- Trust warning: **absent** in all four runs. stderr was empty on 2.1.289.
- Transcript folder: `~/.claude/projects/-home-ivan-Work-infra-tamdoma-framework--temp-proof-34b-consumer/` (called `$T`).
- Checker: scratch `check.ts`, same as P1 and P2.

## Runs

| Run | Version, start (+02:00) | Settings | Page line | Result | Session | Cost |
|---|---|---|---|---|---|---|
| R1 | 2.1.289, 10-05 00:00:07 | framework, byte-identical | `bun "$(git rev-parse --show-toplevel)/.../inject-context.ts" test-proof-pages "$ARGUMENTS" --page N` | Refused at page 1 | `f0dd4090-abdf-4dee-b2bb-c54c7ef52214` | $0.40 |
| R2 | 2.1.289, 10-05 00:00:24 | framework plus `"Bash(bun:*)"` | same as R1 | **Pass** | `53b5c1e7-812e-4424-9ffd-00f8795e59fd` | $0.83 |
| R3 | 2.1.289, 10-05 00:00:54 | framework, byte-identical | `bun .claude/skills/_shared/scripts/inject-context.ts test-proof-pages "$ARGUMENTS" --page N` (no `$(...)`) | Refused at page 1 | `496a86f3-d793-44b9-9a59-21af9aad0572` | $0.39 |
| R4 | 2.1.280, 10-05 00:01:08 | framework plus `"Bash(bun:*)"` | same as R1 | **Pass** | `957fee2f-fd1c-4475-8eef-e10507f58547` | $1.22 |

`permission_denials` was empty in all four runs. A refusal shows only in the Skill tool result.

Details:

- R1 tool result: "Shell command permission check failed for pattern ... This Bash command contains multiple operations. The following part requires approval: bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-proof-pages "handoff.json" --page 1". No fork.
- R3 tool result: "Shell command permission check failed for pattern "!`bun .claude/skills/_shared/scripts/inject-context.ts test-proof-pages "handoff.json" --page 1`": This command requires approval". No fork. So `$(...)` is not the cause. The blanket `"Bash"` rule is not applied to `!` lines.
- R2 child transcript `$T/53b5c1e7-.../subagents/agent-af1671f15bfd645bf.jsonl`. First prompt 279,845 characters, ten fingerprint lines in order, all the same, joined hash matches, no `<persisted-output>`, no literal `!` line. Worker reported `ZEPHYR-4417-QUOIN` and the ten lines. 152,790 input tokens.
- R4 child transcript `$T/957fee2f-.../subagents/agent-a87233f9fc2fcd7c1.jsonl`. Same checks, all pass. Worker reported the code word. stderr had one line, `[claude-code:unrecognized_model] {"model":"claude-sonnet-5-5","query_source":"agent:custom"}`. The run still completed.

## The settings change

Exact diff of `permissions.allow` between the framework file and the working file:

```
> Bash(bun:*)
```

Nothing else changed. It sits beside the existing `"Bash"` entry. It is one rule for all skills, with no per-skill change, as the operator asked.

## Limits

- L1 Only the rule text `Bash(bun:*)` was tested. A narrower rule, for example one naming `inject-context.ts`, was not tried.
- L2 The framework's `deny` rules were not exercised. A handoff path containing `secrets/` or `credentials.json` would match `Bash(*secrets/*)` or `Bash(*credentials.json*)`. Not tested.
- L3 Print mode only. Interactive mode and other permission modes were not run.
- L4 The probe skill is `positional`, not `handoff`. Handoff validation, slot claim and completion gates did not run on it.
- L5 Each consumer must have the rule in its installed `.claude/settings.json` and must be a trusted workspace. An untrusted workspace ignores every allow rule (first 34b attempt).
- L6 Why real consumers work today with the five skills that lack `Bash` in `allowed-tools` is not explained by this proof. The framework's own untracked `.claude/settings.local.json` has `"Bash(bun *)"`, which would cover them on the operator's machine. I did not check consumer machines.
- L7 2.1.281 to 2.1.288 not run.

## Cleanup

- Consumer folder left in place, as asked. Its `.claude/settings.json` is restored to the framework's file (`cmp` identical). The skill is back to the R1 page line shape with `allowed-tools: [Read]`.
- Scratch 2.1.280 install removed.
- **Not done: the consumer's `.spec` folder is still there.** The framework's PreToolUse Bash hook blocked my removal command with `[tamdoma][BLOCK][user-phase-write]`, and the settings also deny `Bash(*rm -rf .spec*)`. I did not work around the guard. The operator can remove it with: `rm -rf /home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer/.spec`. The folder holds only hook state and effort records from these runs. No `.log` files exist in the consumer.
- Run outputs kept in the scratchpad `fcs-proof-c/`: `34b-r1-blanket-trusted`, `34b-r2-bun-prefix`, `34b-r3-no-subst`, `34b-r4-bun-prefix-280` (`.json` and `.err`), plus `settings.orig.json` and `settings.bunrule.json`.
- `~/.claude.json` not edited by me. No framework file changed except this record.
- Total cost of the four runs: about $2.84.

## Most important

The blanket `"Bash"` allow does not cover page lines. Add `"Bash(bun:*)"` to `permissions.allow` in the framework's `.claude/settings.json`. With that one rule, all ten page lines ran for a skill with no `Bash` in `allowed-tools`, on 2.1.289 and 2.1.280.
