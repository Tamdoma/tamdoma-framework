# Ban list defaults

## Question
Q2 Where do `banned_token_path` and `universal_voice_bans_path` come from for `per-site-content-weave`?

### Carries
None.

## Findings
(A 2026-09-22, better-than-training) `write-satellite-content/SKILL.md:41-46` requires both; `subroutines/prep/banned-word-system-prompt.md:60-61` reads both files; `phase-input-map.json` supplies neither. Shipped candidates: `arch-define-entity/data/voice-pools/universal-bans.json` (the same list the persona step already applies) and `arch-differentiate-satellite-anatomy/data/llm-tic-bans.json`. The implementer must confirm each file's shape against what `banned-word-system-prompt.md` parses; no test covers that read today.

## Taken
Q2 "2a" (2026-09-22): `phase-input-map.json` `per-site-content-weave` names the two shipped files: `arch-define-entity/data/voice-pools/universal-bans.json` for `universal_voice_bans_path` and `arch-differentiate-satellite-anatomy/data/llm-tic-bans.json` for `banned_token_path`; the implementer confirms both shapes against `banned-word-system-prompt.md:60-61` and adds a test for the read. Foreclosed: operator-supplied files at setup.

## Leaf review merge (2026-09-22)
B's D4, D5, D6 accepted: the map is a `string[]` hash input joined to the site root (`orchestrator-wrapper.ts:80-86`), so the leaf owns a `.claude/` prefix rule, a `content-weave-handoff-inputs` resolver in the existing pattern and a runbook row; a production parser script `banned-word-fragment.ts` reads `banned_tokens` and `phrases` only; missing file, malformed shape and absent key halt with three distinct codes. review-page-contracts extends that resolver, so it is blocked by this leaf.
