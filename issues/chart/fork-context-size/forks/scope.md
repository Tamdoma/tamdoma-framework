# Fork: scope (K6)

## Question
Which harnesses must deliver full skill context after this chart, and which Claude Code versions must the framework support?

## Carries
- Taken delivery (forks/delivery.md): 10 `!` page lines of 28,000 chars. The `!` line, its per-command 30,000 ceiling and the cancel-on-failure behaviour are Claude Code features (map M2, M3, M5, M16).
- Map M16 (B,C): Codex and Pi have no injector adapter in the repo.
- Map G3 (A,C): minimum Claude Code version is unknown. `bashOutputMaxChars` exists from 2.1.261. Consumers ran 2.1.263-2.1.289 (issue).

## Open
- Q18 Harness scope: Claude Code only with a recorded exclusion, or adapters for Codex and Pi.
- Q19 Minimum Claude Code version: which behaviours the paged design depends on, the first version with each, and whether the framework enforces it.

## Round (2026-10-04)

Views: slots/scope-A.md, scope-B.md, scope-C.md. Merge and rebuttals: slots/scope-merged.md ("After rebuttals"), scope-rebuttal-B.md, scope-rebuttal-C.md.

Proof (C, 2026-10-04): p9 and p10 on Claude Code 2.1.280 from `@anthropic-ai/claude-code@2.1.280` in the scratch folder, default ceiling, print mode with the Skill tool allowed. p9: 232,440 chars, pages in order, nothing persisted. p10: PostToolUseFailure after 40 ms with the same error shape as 2.1.289, no SubagentStop, no fork. Transcript: `~/.claude/projects/-tmp-claude-1000--home-ivan-Work-infra-tamdoma-framework-0b7c0781-d6e3-47f9-8d1b-eeb3a999c8a5-scratchpad-fcs-probe-c/ad591898-1a7b-4c3a-9736-c6ebced08b1e/subagents/agent-a3cd3f2ed135e9c16.jsonl`. Does not prove: framework routes, consumer permission mode, slot release, 2.1.281-2.1.288.

Presented: Q18 (18a Claude Code only, recorded once). Q19 (19a floor 2.1.280 plus a pre-launch refusal below it in pretool-skill from the parent transcript version, 19b floor 2.1.280 with no pre-launch check).

## Answer

Operator 2026-10-04: "18a | 19a |"

- Q18 18a. Claude Code only. One sentence in `skill-shape-contract.md` beside the page-line rule: framework skills deliver context only under Claude Code. akrogon and blepsis skills are outside this exclusion. No Codex or Pi adapter.
- Q19 19a. Floor stays `HOST_VERSION_FLOOR = '2.1.280'` (`hooks/infrastructure/effort-guard.ts:10`), one constant. `pretool-skill.ts` reads the running version from the latest stamped line of the parent session transcript (`transcript_path`) and refuses a skill below the floor before the worker starts, with a reason naming the running version and the floor. Newer versions always pass. `claude --version` is not used. The live delivered-prompt check stays, and names `disableSkillShellExecution` and a `bashOutputMaxChars` below 28,000 when they cause a failure.
- Held disagreement (C): no pre-launch check. The after-run live check is enough, and the floor check belongs to the effort guard.
