# Which cost levers are locked by the epic?

## Question
Per-skill default model and effort (F22 records opus-5 medium as the operator default; write-content pins claude-opus-5 medium on main), two-turn worker rule (A11), verify subroutines as one script plus one log (A19), script-lane skills run by the orchestrator (A23), orchestrator overhead cut via script-generated handoffs and one dispatch message per round (F15), and `allowed-tools` minimal per skill (A2: batch workers Read and Write only, never Bash).

### Carries
- Operator intent 2026-09-12: costs down, precision up.
- skill-model-effort-not-wired-to-spawn.md: frontmatter model and effort only reach the worker through the Skill tool with `context: fork`.

## Findings
- (A, F15) Cost drivers in order: turns (each request resends the whole context), cache creation from runtime reads, orchestrator overhead ~$0.50 per page in both lanes.
- (A, F10) Verifiers stayed at 23-31 turns even injected because they iterate scripts against findings. Fixed scripts are the remaining lever.
- (A, F17) Model pinning verified: every API request of a fork ran the frontmatter model.
- (A, F12) A fork spent 30 minutes and 110k tokens tracing a bug in its own script instead of reporting it.

## Resolution (partial)
Operator 2026-09-12: "27a - make sure to change everything where the default is opus-5 medium to opus-4-8 medium | 28a | 29 - why not get bash? Some batches in the dev phase might need it? | 30a | 31a". Default model claude-opus-4-8 at medium effort everywhere the default is declared: 58 SKILL.md files carry `model: claude-opus-5` today, plus `_template`, agent template and any hook or doc naming the default. Two-turn rule mandatory for batch skills with a function check. Verify subroutines ship scripts; one-script skills go script lane. Orchestrator overhead cuts are in this epic. Open: Q29 allowed-tools, operator asks why batch workers should not get Bash.

Operator 2026-09-12: "29b | 27 - yes". allowed-tools per skill: writer and composition batch skills get Read and Write; extraction and assembly batch skills get Bash too, guarded by the existing pretool Bash hooks. Default model confirmed claude-opus-4-8 medium in the 58 SKILL.md files, `_template`, `.claude/agents/_template/agent.md` and the two meta-create-skill kit templates.
