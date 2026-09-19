# Implementation report: bash-output-allowlist

Base: `819b4bc6f29fd3080161a20baa854c0e7fc02811` (AKROGON_BASE)
Committed head: `fab1a9a91` on branch `bash-output-allowlist` (implementation `45c83b845`, repairs `c1f7b5fdd`, `fab1a9a91`)

## Changed files and reasons

- `.claude/hooks/validation/classify-spec-bash-mutation.ts` — allow-list decision for guarded commands; `cwd` parameter; guarded detection (cwd, token scan, `cd` tracking); `READ_ONLY_COMMANDS`/`TRUSTED_RUNNERS`/`TRUSTED_RUNNER_ROOT` exported as data; `MUTATION_COMMANDS` renamed `TARGETED_WRITE_COMMANDS` (still feeds non-output `decideSpecPath`/schema enforcement); `decideSkillOutputPath` call and unresolved-mutation backstop removed; `SpecBashMutationResult.code` gains `'spec-bash-write'`.
- `.claude/hooks/types/index.ts` — `HookStdinData.cwd: string | null`.
- `.claude/hooks/infrastructure/hook-logger.ts` — `hookStdinData` populates `cwd` from `data.cwd`.
- `.claude/hooks/pretool/pretool-bash-astro-init.ts` — passes `activeWorkspace()` and `stdinResult.data.cwd` to the classifier.
- `.claude/hooks/tests/write-lane-reachability.test.ts` — 3-arg call sites; six log-write fixtures moved to blocked; two spawned tee fixtures moved to blocked with `.json` orchestrator-handoff twins kept allowed; new blocked fixtures (seed's four, `perl -pi`, `truncate`, `install`, `find -delete`, `sed w`, `sort -o`, `awk`, `$(…)`, `python -c`, `>`/`>>`, relative write under guarded cwd); new allowed fixtures (`cat`/`grep`/`jq` on guarded paths, `grep > /tmp/out`, `bun .claude/…` runner); spawned `cwd` payload test; two protected-core fixtures re-asserted as `spec-bash-write` (guarded paths now hit the allow-list code before `decideSpecPath`).
- `.claude/workflow/orchestrator.md`, `.claude/docs/architecture.md` — the guarantee sentence (criterion 5).
- `.claude/hooks/checksums.json` — regenerated last; diff touches only the five leaf files plus `_generated`.

## Commands run

- `bun test --isolate ./.claude/hooks/tests/write-lane-reachability.test.ts` — red after fixtures (36 pass / 3 fail on the new contract), green after classifier (39 pass / 0 fail, 626 expects).
- `bun run hooks:selftest` — 1502 pass / 0 fail, 8625 expects, 101 files.
- `AKROGON_BASE=819b4bc6f29fd3080161a20baa854c0e7fc02811 bun run hooks:parity` — 17 pass / 0 fail.
- `bun run contracts:verify` — `contracts: ok` (pre-existing `outputs_written` warnings on `test-audit-backlink-portfolio`, unrelated).
- `bun .claude/hooks/scripts/generate-checksums.ts` — wrote 218 checksums.

## Worker returns

- Brief 1 (fixtures): landed red as designed; noted the spawned allow test needed `workspace: website` state seeded for the workspace-path twins.
- Brief 2 (classifier + plumbing): green except two protected-core fixtures asserting `spec-bash-write-blocked` on guarded `deliverables/` paths; B re-asserted them as `spec-bash-write` (blocked verdict unchanged, allow-list code wins by design).
- Brief 3 (docs + checksums): landed; checksum diff verified to contain only leaf files.

## Repair round 1 (review-B F1/F2, N1/N2)

- `decideGuardedCommand`: `cd` segments now fall through to the shared missing-target and guarded-redirection checks; `cd /tmp > <guarded>`, `cd /tmp 2> <guarded>`, `cd /tmp >> <guarded>`, `cd > <guarded>` all block with `spec-bash-write`.
- `isTrustedRunner(command, effectiveCwd)`: resolves the script argument via `path.resolve(effectiveCwd ?? repoRoot(), arg)` and requires the repo-relative result under `.claude/`; `bun .claude/../x.ts`, `bun sub/.claude/x.ts`, `bun /tmp/evil/.claude/s.ts` block; `bun ./.claude/...` and `node .claude/hooks/...` stay allowed.
- Nits: dead `lower` removed; private `escapeRegExp` replaced by `escapeRegex` import.
- Fixtures: 7 blocked + 2 allowed added; `write-lane-reachability` 39 pass / 0 fail (642 expects); `hooks:selftest` 1502 pass / 0 fail; `hooks:parity` 17/0; `contracts:verify` ok; checksums regenerated.

## Repair round 2 (review-A F1/F3)

- `resolveTokenToNormalized` and the `cwd` check in `detectGuarded` apply `path.posix.normalize` to `normalizePath` output, so `.spec/a/../a/deliverables/x` is guarded; `sed -i`/`perl -pi`/`truncate`/`install` on `..`-spellings block, `cat`/`grep` on them stay allowed.
- `decideGuardedCommand` requires a `cd` target to resolve to an existing directory (absolute or relative to the effective cwd/repo root); a `cd` that would fail blocks with `spec-bash-write`, closing `cd <nonexistent>; cat > f` from a guarded cwd. `cd /tmp; cat > f.md` stays allowed — the write lands outside the guarded tree.
- Fixtures: 5 blocked + 3 allowed added; `write-lane-reachability` 39 pass / 0 fail (655 expects); `hooks:selftest` 1502 pass / 0 fail; `hooks:parity` 17/0; `contracts:verify` ok; checksums regenerated.

## Known limitations

- `cd` into a non-guarded spec path (e.g. `orchestrator/`) followed by a relative write still bypasses non-output enforcement — same hole class as seed case 3, outside locked scope.
- `sed -i` and other unlisted writers on non-guarded spec paths remain unclassified, as before.
- Guarded set includes workspace `browser-automation/` beyond the brief's three named families (plan D1, flagged for review).

## Unverified criteria

None.
