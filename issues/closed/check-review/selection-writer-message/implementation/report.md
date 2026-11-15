# Report: selection-writer-message

Serial-solo run (plan D4: one unit per wave), no workers, no sub-briefs.

## Changed files

- `f17f6f348` `test(selection-writer-message)` — `.claude/hooks/tests/selection-fields.test.ts` (refusal case asserts prefix, `\bRead\b`, `\bGrep\b`, message-line deny-list; new pass case for a helper call not naming the script), `.claude/hooks/tests/block-ledger.test.ts` (C2 diagnostic asserts Read/Grep). Test-Change trailers on the commit.
- `8fcfb0dfc` `fix(selection-writer)` — `.claude/hooks/pretool/pretool-bash-lease.ts`: the `message` const in the `agentId && /select-mockup\.ts/` branch gains ". Use the Read or Grep tool to read the file." (plan D1). One line; match, exit, code, ledger row, `diagnostic = message + ' command=' + command` unchanged.

## Refresh

`git fetch origin` at pass start: leaf base `origin/main` = `cafcde718c`, branch tip `f17f6f348` already descends from it; no rebase needed. `AKROGON_BASE` = `origin/main`.

## Commands

- `akrogon run-check --name criterion-proof -- bun test --timeout=30000 ./.claude/hooks/tests/selection-fields.test.ts ./.claude/hooks/tests/block-ledger.test.ts` on `8fcfb0dfc` → `check criterion-proof: 0`, 22 pass / 0 fail. Log: `implementation/check-criterion-proof-1794602262408-3342004.log`.
- `akrogon verify` on `8fcfb0dfc` → `verify leaf 8fcfb0dfcfe4d800184785724101a40a78a4e246: green` (checks.cheap = `bun run framework:verify:cheap`, whole run, wall time ~13 min).
- Setup at plan.synthesis (prior pass): `bun install --frozen-lockfile --backend=copyfile` per `issues/config.yaml` `setup`; worktree `node_modules` was absent.

## Criterion proofs

1. Refusal keeps code `selection-writer` and the `[tamdoma][BLOCK][selection-writer]` prefix; message names Read and Grep and names no way to copy, rename, move or run — proved by `criterion-proof` above on `8fcfb0dfc`: `agent_id` + `select-mockup.ts` command exits 2 with the new message on the block line; ledger row carries it in `diagnostic` (block-ledger C2).
2. Same command without `agent_id` passes; helper call not naming the script passes — proved by the same run: existing no-`agent_id` case and new `ls` with `agent_id` case green.

## Known limitations

- The guard stops accidents, not a bypassing helper (extensionless `bun .../select-mockup select` passes today) — locked scope note.
- `block-ledger.test.ts` fixture names a `design-create-mockup` script path where the script does not live — recorded side note, not asked (design).

## Unverified criteria

None.
