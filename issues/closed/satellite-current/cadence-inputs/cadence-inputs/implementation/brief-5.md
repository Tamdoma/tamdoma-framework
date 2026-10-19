# Brief 5: update-replay (unit U5)

## 1. Goal

Update `run-satellite-update-replay.ts` to the canonical cadence inputs (plan D9). Depends on U1 (new CLI) and U2 (new config shape) — already landed.

## 2. Numbered acceptance criteria

1. `seedNetworkConfigAlias` and its `runCadence` call site are deleted (the function exists only to copy `satellite-network-config.json` to `network-config.json` for the old engine; the new engine reads `networkConfigPath` directly).
2. `runCadence`'s preflight loop (`for key of ['approved_authority_pool_path','approved_dilutor_pool_path','banned_outbound_domains_path','site_domain_list_path']` ~`:1667`) keeps existence checks for the two approved pool paths only, and adds a check that `config.drip_cadence.banned_outbound_domains` is an array, failing with a clear `fail(criterion, ...)` message naming the key when absent or non-array.
3. `cannedDir` (`:1518`) already resolves `<controlRoot>/../canned-llm-output` — verify it still matches the engine's new resolution (sibling of the network control root) and leave it.
4. No other behavioral change to the replay script.

## 3. Read-first list

- `.claude/workflow/scripts/run-satellite-update-replay.ts` — `seedNetworkConfigAlias` ~`:1600-1610`, `runCadence` ~`:1655-1700`, `cannedDir` `:1518`, `ConsumerPaths` `:419`.
- `.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts` — the landed engine's input resolution (now `--network-id` + `network-paths.ts` + config `banned_outbound_domains`).
- `.claude/workflow/scripts/run-satellite-update-replay.test.ts` — companion test (edited by the sibling config unit; don't touch it).
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

`runCadence(ctx, tag, criterion, canned, expectedMembers)` signature unchanged. `seedCannedCycle`/`cannedDir`/`consumerPaths` unchanged.

## 5. Do-not, reasons and exceptions

- Do not edit any other file — the test file, fixtures and engine are sibling-owned; a needed change elsewhere is a mismatch.
- Do not keep the alias write "harmlessly": the whole point is the engine reads the canonical file; a stale alias masks real layout drift.
- Do not alter `launchSkill` or checkpoint logic.
- Do-not restated: single-file scope; deletions are the fix; sibling surfaces stay untouched.

## 6. Ordered steps

1. Delete `seedNetworkConfigAlias` and its call (criterion 1).
2. Rewrite the preflight loop (criterion 2).
3. Verify `cannedDir` matches the engine (criterion 3).
4. Run the commands below.

Advisory size: 1 file, under 15 turns.

## 7. Commands

- `akrogon run-check --name u5-replay-test -- bun test ./.claude/workflow/scripts/run-satellite-update-replay.test.ts`
- `akrogon run-check --name u5-typecheck -- bunx tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun .claude/workflow/scripts/run-satellite-update-replay.ts`

## 8. Done-when, evidence and report

All four criteria land, both commands green. Commit on the leaf branch in your worktree.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
