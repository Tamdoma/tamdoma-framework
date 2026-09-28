# Effort enforcement

## Question
N1 · What does `contracts-verify` check statically?
N2 · What happens when the machine overrides or caps the pinned effort (env var, settings cap, org cap)?
N3 · How is the effort that actually ran proven?

### Carries
- B D6 (../design-homepage-variants/slots/map-rebuttal-B.md): include env override, policy cap precedence and effective invocation evidence.
- effort-table taken: opus-5-5 everywhere; 6 high, 5+3 low, rest medium; no xhigh/max; per-skill pins (operator 2026-09-12). W4-A: level changes need a paired check recording effective effort. W5-A: the satellite generator API call is in scope.
- slot-execution taken: slots pinned opus-5-5/medium; dispatch blocked when a `batch:` worker's pin differs (check owned here).
- Today's only check: model pinned without effort (`.claude/workflow/scripts/contracts-verify.ts:323-325`). Repo settings set no effort env or cap (`.claude/settings.json:36-39`).
- code.claude.com/docs/en/model-config (read 2026-09-23): precedence is `CLAUDE_CODE_EFFORT_LEVEL` / `--effort` / `/effort`, then settings `modelSettings`, then the model default. Frontmatter effort overrides the session level but not `CLAUDE_CODE_EFFORT_LEVEL`. `maxEffortLevel` and Enterprise org caps still limit skills and subagents; the lower cap wins; the clamp is silent in background agents and json output. Effort shown in the session header, footer and `/status`.
- code.claude.com/docs/en/skills (read 2026-09-23): frontmatter `model` sets a forked skill's model; inline it lasts the current turn. A model outside `availableModels` or unsupported by auto mode is not used and the session model stays.

## Findings
Full round: slots/effort-enforcement-A.md, slots/effort-enforcement-B.md, slots/effort-enforcement-merged.md (F13-F17 and rebuttal resolution), slots/effort-enforcement-rebuttal-B.md.

## Taken
Operator 2026-09-23: "1a | 2a | 3a"

- N1-A: contracts-verify checks each skill's approved assignment through a small expected-assignment oracle in the verifier (6 high, 8 low, retired notices low, rest medium, all `claude-opus-5-5`), covering `_template`, slot/worker equality and slot regeneration. The satellite generator is checked by a request-building test asserting the real model and low effort. Frontmatter stays the runtime declaration. Foreclosed: vocabulary-only check (B).
- N2-A: preflight reports env overrides and readable caps. Pre-dispatch blocks a skill when an effort override differs from its pin or a known cap is lower than its pin; a higher cap is fine. Model restrictions are checked separately. A mismatch seen after launch keeps the evidence and stops the result from advancing. The framework never edits personal or managed settings. Foreclosed: warn and continue (B).
- N3-A: every framework dispatch records the effective model and effort with host version: child transcript and hook `effort.level` for forks, the attributable main-transcript interval for inline model runs, an explicit "no model request" class for pure script runs. Checked before completion is accepted, including on the early-stop path. Confirmed mismatch fails; missing evidence is "unverified", never a pass. Slots are released regardless. The satellite generator records outgoing model and effort and the returned model. Foreclosed: sampled proof only (B).
