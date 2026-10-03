# Sub-brief U1: enforcement-core verdict pass

## 1. Goal

Judge every assertion/scenario in your owned test files per plan decisions D3–D6, apply keep-repairs, replacements and deletions inside owned paths only, and write the verdict table. Plan IDs: D1 (owned inventory), D3 (verdict format), D4 (judgment question), D5 (exact-output rule), D6 (single-writer rule), D9 (you never touch `package.json` or `checksums.json`).

## 2. Acceptance criteria

1. `verdicts/u1.md` exists in your worktree root with one row per assertion/scenario group per owned file: `id | file | verdict (keep|merge/replace|advisory|delete|open) | guarded guarantee | evidence | surviving/replacement proof path | seeded-break result`.
2. Every `keep` verdict names the guarantee it catches; every `merge`/`replace`/`advisory` row names its surviving or replacement proof inside your owned paths (or a new `*.test.ts` you create — you own files you create); every `delete` row records why no guarantee is guarded.
3. For every check you remove, replace or make advisory, a test you add or keep fails on a seeded break of the guarded behavior and passes without it — run it once against a seeded break (e.g. temporary assertion mutation) and record the result in the row.
4. Files needing edits for `keep` verdicts get the cheapest-level repair (wire the assertion to behavior, not to incidental output).
5. Rows with missing evidence stay `open`; their files are left byte-identical.
6. `bun test --isolate ./.claude/hooks/tests` passes from the worktree root after your edits.
7. You create, modify or delete only files inside your owned list below.

## 3. Read-first

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Leaf plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/verify-gate/test-cleanup-hooks/plan.md` (decisions D1–D11, Verification table)
- `.claude/hooks/AREA.md`, `.claude/hooks/README.md`
- `.claude/hooks/tests/harness/{index.ts,run-hook.ts,spec-sandbox-preload.ts,temp-project-root.ts,state-fixtures.ts}` and root `bunfig.toml` (`bun test` runs from repo root; `.spec/` is sandboxed by preload)
- `.claude/hooks/infrastructure/enforcement/engine.ts` — the source under test; existing pattern to copy: a `keep` assertion tests exported behavior through a real rule firing, like `enforcement-parity.test.ts` does with fixtures.

## 4. Owned paths and changes

Test files (each `*.test.ts` under `.claude/hooks/tests/`):
`engine`, `enforcement-parity`, `rule-path`, `rule-pipeline-order`, `resolve-gate`, `gates`, `verification-gates`, `manual-gate-entry`, `gate-repairs-adapter`, `path-security`, `paths`, `registry-path-normalization`
Plus `tests/harness/fixtures/` directory (consumed by `enforcement-parity.test.ts`).

New test files you create (prefer extending an existing owned file) and `verdicts/u1.md` at worktree root are yours. Needed interfaces: `bun:test`, the preload sandbox (never spawn real hooks against checkout cwd; use `harness/run-hook.ts`), `harness/state-fixtures.ts` for seeded state. Nothing must land before you.

## 5. Do-not, reasons and exceptions

- Do not edit `package.json`, `bunfig.toml`, `checksums.json`, `tests/harness/` (except `harness/fixtures/`), or any file outside your owned list: those are owned by unit U12 or another unit. Exception: none — record the need in `verdicts/u1.md` as a deferred row naming U12.
- Do not change source under `.claude/hooks/{index,infrastructure,validation,pretool,posttool}.ts` or scripts: this leaf judges tests, it does not patch hooks. Exception: none.
- Do not convert a blocking check to advisory inside the file and leave it in the chain: `advisory` for a `bun`-script step means script-level removal by U12; for test-file assertions it means your file still runs — so `advisory` applies only where a named person consumes the signal; name them in the row.
- If an owned file turns out to need a change in an unowned file, return a mismatch with evidence instead of editing it. The exception is a revised brief from A.
- Restated: owned-paths and no-source-edits are hard boundaries because parallel units share the worktree conventions; the only escape is a deferred row to U12 or a mismatch return.

## 6. Ordered steps

1. Read each owned file fully (they total ~7k lines; read in chunks). For each test/scenario block, answer D4: if a real guarantee broke (required behavior, security, money/spend, data), would this check catch it?
2. Write `verdicts/u1.md` rows as you go; mark `open` where evidence is missing.
3. Apply keep-repairs and replacements; for each removal/replacement, seed a break of the guarded behavior, run the surviving proof, record fail/pass.
4. Delete files/rows only where the verdict is `delete` with no guarded guarantee; note deferred script-entry cleanup for U12 (`enforcement-parity.test.ts` is named by `hooks:parity` — if you delete it, record that `hooks:parity` needs removal too).
5. Run the changed-tests command; fix failures inside owned files.
6. Commit one commit for your chunk; return the report per section 8.

Advisory size: ~12 files, under 60 turns.

## 7. Commands

`export AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c` then from the worktree root: `bun test --isolate ./.claude/hooks/tests` (scoped to your owned files with file args when practical: `bun test ./.claude/hooks/tests/<file>.test.ts`). Full `hooks:selftest` at the end.

## 8. Done-when, evidence and report

Commit your work; return: commit ID, verdict-file path, seeded-break results, command outputs.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
