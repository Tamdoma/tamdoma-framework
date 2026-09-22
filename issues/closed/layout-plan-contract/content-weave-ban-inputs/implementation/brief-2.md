# Brief 2: banned-word fragment script, doc, tests (AC2/AC3)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/content-weave-ban-inputs`. Run all commands from there. Never write under `issues/` in the worktree. Never commit. Brief 1 already handled the wrapper side; do not touch its files.

## 1. Goal

Ship the production ban-list parser (plan D5/D6), rewrite the subroutine steps to invoke it and state both shapes (D7), and cover happy path plus all three halts with separate tests (D8 part 2).

## 2. Numbered acceptance criteria

1. `buildBannedWordFragment` unions and sorts `banned_tokens` + `phrases`, returns `{tokens, fragment}`, and `fragment` equals the existing `bannedWordSystemPrompt` output; `phrase_patterns` and `phrase_repetition_threshold` never feed the fragment.
2. CLI `bun <script> <bannedTokenPath> <universalVoiceBansPath>` prints `{"tokens":[...],"fragment":"..."}` + newline; errors go to stderr with nonzero exit.
3. Missing/unreadable file throws `HALT: BANNED_WORD_LIST_NOT_FOUND: [<path as passed>]`.
4. Bad shapes throw `HALT: BANNED_WORD_LIST_INVALID: [<file>] missing key [<key>]`, `... invalid key [<key>] (expected string[])`, or `... invalid JSON` as applicable.
5. Subroutine steps 1-5 invoke the script and state both shapes; frontmatter untouched, `layout_plan_path` kept.
6. New `bun:test` file passes: happy path shows a token from each shipped file in the fragment, `NOT_FOUND` / `INVALID` / `MISSING_INPUT` each covered by a separate test; existing suite file still passes.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` (`bannedWordSystemPrompt` ~429-432: trim, drop empties, dedupe, default sort, `Avoid these banned tokens exactly: ...`)
- `.claude/skills/write-satellite-content/subroutines/prep/banned-word-system-prompt.md` (steps ~58-68)
- `.claude/skills/write-satellite-content/subroutines/validation/preflight.md` (`MISSING_INPUT` rule ~60)
- `.claude/skills/arch-differentiate-satellite-anatomy/data/llm-tic-bans.json` (shape `{_schema_version, banned_tokens: string[11], phrase_patterns: string[4], phrase_repetition_threshold: 0.05}`; not the `test-audit-satellite-network` copy)
- `.claude/skills/arch-define-entity/data/voice-pools/universal-bans.json` (shape `{_schema_version, phrases: string[]}`)
- `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` (~236-238: the `require.main === module` guard to mirror)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy: `bannedWordSystemPrompt` union semantics; `.claude/hooks/tests/orchestrator-wrapper.test.ts` CLI spawn shape for the CLI smoke test.
- Open the index only for a gap in this list.

## 4. Change list and needed interfaces

```ts
export function buildBannedWordFragment(bannedTokenPath: string, universalVoiceBansPath: string): { tokens: string[]; fragment: string };
```

1. New `.claude/skills/write-satellite-content/scripts/banned-word-fragment.ts`, sync: `readFileSync` + `JSON.parse` both files; extract `banned_tokens` from the tic file and `phrases` from the universal file; compute `tokens` once with the exact `bannedWordSystemPrompt` union expression; `fragment = bannedWordSystemPrompt(tokens, [])` imported from `./content-weaver-contract`; CLI `main()` reads `process.argv[2]`/`[3]` (missing args: usage error, nonzero exit), prints JSON + newline, catches D6 errors to stderr with nonzero exit; guard mirrors `if (require.main === module) { void main(); }`. Empty arrays valid, extra keys ignored.
2. `banned-word-system-prompt.md`: rewrite Procedure steps 1-5 to run the D5 CLI with the handoff paths, state both live shapes from section 3, name the D6 halts, and pass `{tokens, fragment}` to the provider call and paragraph scan. Frontmatter byte-identical.
3. New `.claude/skills/write-satellite-content/test/banned-word-fragment.test.ts`, `bun:test` style (`test`/`expect`, extensionless relative imports, repo root via `resolve(import.meta.dir, '../../../..')`, no `as unknown` casts, temp files via `node:os` `mkdtemp`):
   - happy path on shipped files: tokens non-empty and sorted, contains tic-only `furthermore` and universal-only `ever evolving`, fragment contains both, `^top-[0-9]+` absent from tokens and fragment;
   - missing file test: nonexistent path throws `BANNED_WORD_LIST_NOT_FOUND` with the path in the message;
   - malformed shape test: fixture lacking `banned_tokens` throws `BANNED_WORD_LIST_INVALID` naming file and key, plus a non-array `phrases` case;
   - CLI smoke: spawn `process.execPath` on the script with shipped files, status 0, stdout parses to non-empty tokens;
   - separate `MISSING_INPUT` test: read `preflight.md`, assert it declares the halt.

## 5. Do-not, reasons and exceptions

- Do not parse `phrase_patterns` or `phrase_repetition_threshold` into tokens: brief forbids treating them as banned prose. Exception: a revised brief from B.
- Do not change the subroutine frontmatter or remove `layout_plan_path`: owned by layout-plan-retirement. Exception: a revised brief from B.
- Do not touch `content-weaver-contract.ts`, `per-site-dispatch.ts`, either data file, wrapper files, or `kit/quickref.md`: out of scope. Exception: a revised brief from B.
- Do not use `as unknown` casts on fixtures: they silence contract drift. Exception: a revised brief from B.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface. Exception: a revised brief from B authorizing that change.
- Reasons restated: patterns are not prose, sibling-owned inputs stay, parsing scope is fixed, casts hide drift; every exception flows through a revised brief from B.

## 6. Ordered steps

1. Write the new test file (criteria 1-4, 6) and run the targeted dir: red (script missing).
2. Write `banned-word-fragment.ts` (criteria 1-4).
3. Rerun the targeted dir: green, including the pre-existing suite file (criterion 6).
4. Rewrite the subroutine steps (criterion 5); diff frontmatter identical.
5. Run the section 7 commands.
- Advisory size: about 3 files and under 12 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

`AKROGON_BASE=e75bc9a6147f0e7624f1b2f78bb826083c2672b3`. From the worktree root:

```bash
bun test ./.claude/skills/write-satellite-content/test/
AKROGON_BASE=e75bc9a6147f0e7624f1b2f78bb826083c2672b3; export AKROGON_BASE; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Keep the `./` prefix on `bun test` (bare paths run zero tests green). No full suite; B runs it.

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with pasted red then green runs of the targeted dir plus the section 7 results and the CLI stdout JSON artifact. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
