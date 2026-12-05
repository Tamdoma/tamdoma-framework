# Sub-brief 1 (U1): csp library embed-note discovery, removed `--embed` flags, build-entry refusal

## 1. Goal

Implement plan decisions D1, D2, D3 in the csp library and the two dev-build-astro scripts: embed-note discovery (`csp-embed-*.json` directly in the project root, no flag), `--embed` removed from `write-policy.ts` and `verify-csp-freshness.ts` (exit 2 naming it), `build-entry.ts` refusing `--embed` at parse time with `halt('INVALID_INPUT', ...)`, and the `data:`-for-font rule in `embedContributions`.

## 2. Numbered acceptance criteria

1. `discovery.ts` exports `discoverEmbedNotes(project: string): string[]` — every regular file directly in the project root matching `/^csp-embed-.+\.json$/`, sorted (same `.sort()` order the font walk uses), files only, absolute paths. The module header comment is updated: it no longer says embed discovery is reserved for a future leaf; it describes both discovered input families.
2. `write-policy.ts` `collectContributions` pushes `embedContributions` for every path `discoverEmbedNotes` returns, exactly where the `--embed` loop sits today; the `embeds` channel leaves `Args`, `ContributionInputs`, `parseArgs` and the usage string/usage error; `--embed` joins `REMOVED_FLAGS` (exit 2 naming it); the header doc comment drops `[--embed <note.json>]...` from the usage line, drops the `--embed` mention in the output-flags sentence, and the removed-flags sentence gains `--embed` — or better, restates that embed notes are discovered by name.
3. `embedContributions` in `write-policy.ts` gains the `data:` rule: when `doc.source` starts with `'data:'`, it is accepted only for kind `font` and the contribution's `source` is `doc.source` verbatim (bypassing `urlOrigin`); for any other kind, `fail(filePath, ...)` naming the file and that `data:` is font-only. Every non-`data:` source keeps the `urlOrigin` path unchanged. `compile.ts` needs no change (`data:` is not in `QUOTED_KEYWORDS`, so it renders bare).
4. `verify-csp-freshness.ts`: `--embed` joins `REMOVED_FLAGS` — the removed-flag error message must cover both flags truthfully (it currently says font notes are discovered; restate it generically, e.g. `removed flag <flag> (inputs are discovered by name under --project)` or branch per flag); the `embeds` channel leaves its `Args`/`parseArgs`/usage/`ContributionInputs` construction; `hasInputs` gains `discoverEmbedNotes(project).length > 0` (it already imports `discoverFontDeliveryNotes` from the same module — import the new function too); the header doc comment drops the `--embed` line and restates that embed notes are discovered.
5. `build-entry.ts`: in `parseArgs`, encountering the key `--embed` halts immediately with `halt('INVALID_INPUT', ...)` naming `--embed` (exit 1, output contains `INVALID_INPUT` and `--embed`, before any step — test spawns it against a bare project root, so the refusal must precede the `project root not found`/chain logic, i.e. inside parseArgs or before main's first step; parseArgs is correct); remove the `embeds` array from `parseArgs`, the `CliArgs` interface, and the step-3 forwarding loop; the usage comment drops `--embed` and mentions that embed notes are discovered as `<project>/csp-embed-<provider>.json`.

Proofs: the planned tests already in the leaf diff under section 7's commands. A worker writes and edits no test: a planned test that is wrong or red beyond the known wave-2 interaction below returns a mismatch, never a test fix.

## 3. Read-first list

- `.claude/skills/_shared/libraries/csp/discovery.ts` (whole file, 38 lines — the pattern)
- `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts` (key regions: `embedContributions` ~:286, `Args`/`REMOVED_FLAGS`/`parseArgs` ~:318-378, `ContributionInputs`/`collectContributions` ~:383-411, `run` ~:750)
- `.claude/skills/dev-build-astro/scripts/verify-csp-freshness.ts` (whole file, 302 lines)
- `.claude/skills/dev-build-astro/scripts/build-entry.ts` (whole file, 236 lines)
- `.claude/hooks/tests/csp-compiler.test.ts` describes `write-policy embed-note discovery`, `write-policy data: embed sources`, `--embed refusal across the three entry points` — read them; they are the exact contract (do not edit)
- `.claude/hooks/tests/csp-headers-freshness.test.ts` final test `a csp-embed-*.json note at the project root counts as an input` — exact freshness contract
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths:
- `.claude/skills/_shared/libraries/csp/discovery.ts`
- `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts`
- `.claude/skills/dev-build-astro/scripts/verify-csp-freshness.ts`
- `.claude/skills/dev-build-astro/scripts/build-entry.ts`

Nothing else. `compile.ts` is untouched (D3 states it needs no change). No test file is touched. Doc files (`subroutines/`, `libraries/csp-security-guide.md`) belong to another unit.

Exact contract facts you must satisfy:

- The scan test `csp-embed-*.json in the project root contributes without a flag; another name does not` writes `csp-embed-youtube.json` AND `embed-vimeo.json` into the root: only the youtube origin may compile, and `csp-policy.json` `contributions` filtered to `origin === 'embed'` must be exactly `[{producer: 'embed:csp-embed-youtube.json', ...}]` (contributions are sorted; the producer string format stays `embed:` + basename).
- `a note outside the project root level contributes nothing` writes `<project>/src/csp-embed-youtube.json` (inside `src/`, not a subdir of the root scan) and expects no contribution — discovery is root-level files only.
- `two malformed notes fail in sorted filename order` writes `csp-embed-zeta.json` and `csp-embed-alpha.json`, both invalid JSON: the error must name `csp-embed-alpha.json`, so discovery order is sorted by filename (full-path sort equals filename sort here since all share the parent dir).
- The removed-flag tests pass `flag value` and the `--out-headers` no-value test passes a bare flag: `--embed` with a value exits 2 naming it. Follow the existing REMOVED_FLAGS check position (before value parsing).
- `verify-csp-freshness` refusal test: exit 2, stderr contains `removed` and `--embed`.
- `build-entry` refusal test: exit 1, stderr contains `INVALID_INPUT` and `--embed`.
- `csp-headers-freshness` note-only test compiles with `--project` only (no flags): the compile must include the note; `verify-csp-freshness` with only `--project`/`--dist-root` must pass on the faithful build (contributions must include the note — meaning `collectContributions` discovers embeds even when the caller passes no inputs) and must fail `no_recorded_csp` when the record lacks the csp block (meaning `hasInputs` counts discovered embed notes).

Interfaces consumed by other units: `discoverEmbedNotes` is consumed only inside the csp library and the two scripts. The gate-registry unit (U2) copies your post-change `verify-csp-freshness.ts` and `write-policy.ts` into a temp project and runs them — no interface beyond the CLIs.

Chunks that must land first: none (wave 1). Shared test resources: none. Creation commit: a776d41ab183f2ce6ed1d7c1c913d619c5c837b5

## 5. Do-not, reasons and exceptions

- Do not edit any test file: tests are locked proofs; a red or wrong planned test beyond the one known interaction below is a mismatch back to A with evidence.
- Do not edit `compile.ts`, any doc file, `verification-gates.json` or anything outside the four owned paths; the exception is a revised brief from A.
- Do not refuse other unknown flags in build-entry (design explicitly rejects widening; only `--embed` is refused by name).
- Do not change the error shape of the other removed flags beyond the shared message restatement.
- KNOWN WAVE-2 INTERACTION: in your worktree the test `no caller passes --embed outside the refusal code, these tests and recordings` inside `csp-compiler.test.ts` FAILS because the subroutine docs still carry `--embed` — a parallel docs unit removes them in wave 2. This single failure is expected and is NOT a mismatch; every other test in the file must pass.
- Never run any `git stash` subcommand (every worktree shares one stash); to check base behavior use a second worktree of the base. Instead of setting work aside: commit as WIP and, before returning, `git reset --soft <creation commit>` and make the unit's one returned commit.
- Run every command unattended: nothing waits on a human; no poll or sleep loops; a slow command runs once in the foreground with the timeout above its expected time; a harness denial is re-expressed inside the same grant and identity, never around a secret, `.env` or grant rule, and when no permitted formulation answers, return a mismatch with the denial text verbatim; name no env file path on a command line.

These exclusions exist because tests are the leaf's contract, scope boundaries keep the wave cherry-pickable, and no human answers a seat's command; the only exceptions are the mismatch-return path and the reset-before-return rule above.

## 6. Ordered steps

1. Read the files in section 3.
2. Implement `discoverEmbedNotes` in `discovery.ts` and update its header comment (criterion 1).
3. Implement write-policy changes: discovery consumption in `collectContributions`, removal of the embeds channel, REMOVED_FLAGS + `--embed`, the `data:` rule in `embedContributions`, doc-comment updates (criteria 2, 3).
4. Implement verify-csp-freshness changes (criterion 4).
5. Implement build-entry changes (criterion 5).
6. Install dependencies and run section 7's commands; all green except the one known scan-test failure.
7. Commit once and return.

Advisory size: 4 files, under 25 turns.

## 7. Commands

Run inside your worktree after installing dependencies (once):
`flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`

Targeted tests:
- `akrogon run-check --name u1-compiler -- bun test --isolate ./.claude/hooks/tests/csp-compiler.test.ts`
- `akrogon run-check --name u1-headers-freshness -- bun test --isolate ./.claude/hooks/tests/csp-headers-freshness.test.ts`
- `akrogon run-check --name u1-typecheck -- bun run hooks:typecheck`

Keep command output only through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line; `akrogon log <path>` reads a cited log.

## 8. Done-when, evidence and report

Done when: criteria 1-5 implemented; `csp-compiler.test.ts` green except the single known scan-test failure; `csp-headers-freshness.test.ts` fully green; typecheck passes. Report: paste the `check <label>:` lines and a one-line result per criterion.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
