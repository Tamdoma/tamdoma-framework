# Brief: content-weave-ban-inputs

## What
The content-weave phase hands the writer `banned_token_path` = `.claude/skills/arch-differentiate-satellite-anatomy/data/llm-tic-bans.json` and `universal_voice_bans_path` = `.claude/skills/arch-define-entity/data/voice-pools/universal-bans.json` without operator-authored files: `phase-input-map.json` `per-site-content-weave` lists both framework paths for hashing, `orchestrator-wrapper.ts` resolves framework-relative entries and gains a `content-weave-handoff-inputs` command that prints the named handoff keys, and a production parser script turns both shipped files into the banned-word prompt fragment.

## Why
The writer requires both inputs (SKILL.md:41-46) and no phase produces them, so every satellite run halts `MISSING_INPUT` at content weave and the operator hand-authors files (Tamdoma/tamdoma-framework#34).

## Done-criteria
1. (B) `phase-input-map.json` `per-site-content-weave` lists the two framework paths; `orchestrator-wrapper.ts` `phaseInputPaths` resolves entries starting with `.claude/` from the framework root instead of `siteRoot`, and a new `content-weave-handoff-inputs <network-id> <site-id>` command prints `{ "banned_token_path", "universal_voice_bans_path" }` as absolute framework paths; `runbook.md` row 10 gets the same resolve-and-assign instruction rows 8 and 11 carry. A test resolves both files from two site roots and asserts identical absolute paths and existing files; the blueprint phase-input test covers the two entries.
2. (B) A new `write-satellite-content/scripts/banned-word-fragment.ts` reads `banned_tokens` from `llm-tic-bans.json` and `phrases` from `universal-bans.json`, unions and sorts them, and returns the token list and fragment consumed by the existing prompt function (`content-weaver-contract.ts:429-431`); `phrase_patterns` and `phrase_repetition_threshold` are not treated as banned prose. `banned-word-system-prompt.md` steps 1 to 5 invoke that script and state both shapes.
3. (B) A test in `write-satellite-content/test/` calls the script on both shipped files and asserts a non-empty list with a token from each file in the fragment; a missing file halts `BANNED_WORD_LIST_NOT_FOUND` (`banned-word-system-prompt.md:62`); a malformed shape halts `BANNED_WORD_LIST_INVALID` naming the file and the missing key; an absent handoff key is `MISSING_INPUT` at preflight (`preflight.md:60`) and is tested separately.
4. `bun run hooks:parity && bun run contracts:verify` and `bun test ./.claude/skills/write-satellite-content/test/` pass.

Credentials: none.
