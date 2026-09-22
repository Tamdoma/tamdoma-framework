# Implementation report: content-weave-ban-inputs

- Base: `e75bc9a61`
- Committed head: `92c08936e` ("content-weave-ban-inputs: resolve shipped ban lists as framework inputs")
- Mode: delegated, 2 sequential workers (brief-1 wrapper side, brief-2 fragment side), plus one direct B repair (2 lines).

## Changed files and reasons

- `.claude/workspaces/seo/satellite-network/phase-input-map.json` — `per-site-content-weave` set to the exact D1 5-entry list (3 site inputs + 2 `.claude/` ban lists, banned file first). (brief-1)
- `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` — `repoRoot` import; exported `phaseInputPaths` with `.claude/`-first branch to `join(repoRoot(), input)`; new `ContentWeaveHandoffInputs` + build/resolve pair + resolver-map entry + extended Usage. (brief-1)
- `.claude/workspaces/seo/satellite-network/runbook.md` — row 10 carries the D4 instruction verbatim; rows 8/11 byte-identical. (brief-1)
- `.claude/hooks/tests/orchestrator-wrapper.test.ts` — 3 appended tests (map pin, two-site-root resolve, handoff build/resolve/CLI); no existing test touched. Mirrors the shipped files into the temp project root because the harness points `CLAUDE_PROJECT_DIR` there. (brief-1)
- `.claude/skills/write-satellite-content/scripts/banned-word-fragment.ts` (new) — sync `buildBannedWordFragment` + CLI; union computed once, `fragment = bannedWordSystemPrompt(tokens, [])`; D6 halts; B repair adds a non-object-JSON guard so `null`/primitive files halt `INVALID` instead of throwing `TypeError` on `in`. (brief-2 + B)
- `.claude/skills/write-satellite-content/subroutines/prep/banned-word-system-prompt.md` — steps 1-5 invoke the CLI and state both shapes; frontmatter byte-identical, `layout_plan_path` kept. (brief-2)
- `.claude/skills/write-satellite-content/test/banned-word-fragment.test.ts` (new) — 5 `bun:test` tests (happy path, NOT_FOUND, INVALID incl. B's null-shape case, CLI smoke, MISSING_INPUT doc assertion). (brief-2 + B)

Docs swept for staleness: `kit/quickref.md` ("use both paths from the handoff") and blueprint Phase Contracts rows still hold; no AREA.md affected.

## Commands run with pasted results

Worker red/green (from returns):

- brief-1 red: `bun test ./.claude/hooks/tests/orchestrator-wrapper.test.ts` → `SyntaxError: Export named 'buildContentWeaveHandoffInputs' not found`, 0 pass / 1 fail.
- brief-1 green: same file → 17 pass, 0 fail, 75 expect() calls.
- brief-1 CLI artifact: `content-weave-handoff-inputs net-x site-y` → `{"banned_token_path":"<abs>/llm-tic-bans.json","universal_voice_bans_path":"<abs>/universal-bans.json"}`, both absolute and existing.
- brief-2 red: `bun test ./.claude/skills/write-satellite-content/test/` → `Cannot find module '../scripts/banned-word-fragment'`, 0 pass / 1 fail / 1 error.
- brief-2 green: same dir → new file 5 pass / 0 fail plus pre-existing suite asserts all passing.
- brief-2 CLI artifact: `bun banned-word-fragment.ts <tic> <universal>` → `{"tokens":[70 sorted entries],"fragment":"Avoid these banned tokens exactly: amplify impact, ..."}`; `furthermore` and `ever evolving` present, `^top-[0-9]+` absent; missing path → `HALT: BANNED_WORD_LIST_NOT_FOUND: [/nonexistent.json]` on stderr, exit 1.

B verification at head `92c08936e` (all from the worktree root):

- `bun test ./.claude/skills/write-satellite-content/test/` → 5 pass, 0 fail, 19 expect() calls, 2 files.
- `bun test ./.claude/hooks/tests/orchestrator-wrapper.test.ts` → 17 pass, 0 fail, 75 expect() calls.
- `bun run hooks:parity` → 17 pass, 0 fail.
- `bun run contracts:verify` → `contracts: ok` (only pre-existing `test-audit-backlink-portfolio` warnings, untouched by this leaf).
- `bun run hooks:selftest` → 1543 pass, 0 fail, 8970 expect() calls, 101 files.

## Known limitations

- L1 (plan): the writer still requires `layout_plan_path`; content-weave keeps halting without a layout plan until layout-plan-retirement lands.
- Wrapper tests mirror the two shipped files into the temp project root because the harness sets `CLAUDE_PROJECT_DIR` there (copy proves the real files exist; would throw otherwise).
- `resolveContentWeaveHandoffInputs` ignores CLI `network-id`/`site-id` by design (D3); the shared Usage gate still requires them.
- Fragment CLI smoke test assumes `bun test` runs from the worktree root (repo-relative script path, same as the wrapper test).

## Unverified criteria

- None. AC1-AC4 all verified with the runs above.
