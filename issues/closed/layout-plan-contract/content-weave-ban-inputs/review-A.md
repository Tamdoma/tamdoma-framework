# Review A: content-weave-ban-inputs

- Base: `e75bc9a61`
- Reviewed head: `92c08936e` ("content-weave-ban-inputs: resolve shipped ban lists as framework inputs")
- Verdict: **ready**

## Verification evidence

- `bun run hooks:parity` → 17 pass, 0 fail.
- `bun run contracts:verify` → `contracts: ok` (only pre-existing `test-audit-backlink-portfolio` warnings).
- `bun test ./.claude/skills/write-satellite-content/test/` → 5 pass, 0 fail, 2 files.
- `bun test ./.claude/hooks/tests/orchestrator-wrapper.test.ts` → 17 pass, 0 fail, 75 expect() calls.
- Live CLI: `bun .claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts content-weave-handoff-inputs net-x site-y` → both keys as absolute paths under the worktree root; both exist on disk.

## Criteria check

- AC1: `phase-input-map.json` `per-site-content-weave` is the exact D1 5-entry list (3 site inputs, then tic-bans, then universal-bans). `phaseInputPaths` puts the `.claude/` prefix branch first, resolving to `join(repoRoot(), input)`; trailing slash prevents `.claude-foo` misrouting. `repoRoot` is a real re-export of `hooks/infrastructure/paths.ts`. Runbook row 10 carries the D4 instruction verbatim; rows 8/11 untouched. Map-pin and two-site-root tests pass.
- AC2: `banned-word-fragment.ts` exports `buildBannedWordFragment`; union semantics (trim, drop empties, dedupe, sort) mirror `bannedWordSystemPrompt` at `content-weaver-contract.ts:429-431`, and `fragment = bannedWordSystemPrompt(tokens, [])` keeps formatting in the existing function. `phrase_patterns`/`phrase_repetition_threshold` are never read. Subroutine steps 1-5 invoke the CLI, state both live shapes, name the D6 halts, and pass `{tokens, fragment}` onward; frontmatter untouched, `layout_plan_path` kept.
- AC3: happy-path test asserts `furthermore` (tic-only) and `ever evolving` (universal-only) in tokens and fragment, and `^top-[0-9]+` absent. Separate tests cover `BANNED_WORD_LIST_NOT_FOUND`, `BANNED_WORD_LIST_INVALID` naming file and key (missing key, wrong type, bad JSON, null shape), and `MISSING_INPUT` still declared in `preflight.md:60`.
- AC4: all gates pass (above).

## Live-surface checks

- Both shipped data files match declared shapes (`banned_tokens: string[]`, `phrases: string[]`).
- `handoffInputResolvers` accepts the zero-arg `resolveContentWeaveHandoffInputs` (fewer params is a valid assignment); Usage string extended.
- `require.main === module` guard matches the orchestrator-wrapper mechanism.
- No `AREA.md` in the diff. `kit/quickref.md` still accurate ("use both paths from the handoff"). No index pointer changes needed.

## Findings

None. No Fix, no Nits.

## Notes

- Intended side effect per D1: editing a shipped ban file changes the idempotency hash and reruns every site's content-weave.
- L1 stands: writer still requires `layout_plan_path` until layout-plan-retirement lands.

## Merge pass (slot A)

- Rebase: `git rebase origin/main` → already up to date; `origin/main` = `e75bc9a61` = reviewed base. No conflicts, head stays `92c08936e`.
- `AKROGON_BASE` refreshed post-rebase: `e75bc9a6147f0e7624f1b2f78bb826083c2672b3` (unchanged).
- Checks at `92c08936e` on rebased head:
  - `bun run hooks:parity` → 17 pass, 0 fail.
  - `bun run contracts:verify` → `contracts: ok` (pre-existing `test-audit-backlink-portfolio` warnings only).
  - `test` (parity + contracts) → green.
  - `test_changed` (`AKROGON_BASE` guard + parity + contracts) → green.
  - `bun run hooks:selftest` → 1543 pass, 0 fail, 101 files.
- No Nits held; no learnings written.
