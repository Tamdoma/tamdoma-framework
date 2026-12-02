# Brief 3: import zero-principal settlement (U3)

## 1. Goal

Settle the media-less import case by its cause (plan decision D7, brief done-criterion 5, design Q3 3a). Today the case "media-less package skips mapping with principals [] recorded" in `test/import.test.ts` is RED on the leaf base: it receives one principal (`01M8SD5HWCVBFX01148SP14F5F`) where it expects `[]` (evidence already recorded in `implementation/check-crit5-media-less-import-1796149023306-2867455.log`). Determine whether any real path still exports a zero-principal package; if yes rebuild the case through that path; if no, delete the case and the skip branch in `scripts/import.ts` together with the commit that ended the path cited. The import tests must end green. The report names the commit.

## 2. Numbered acceptance criteria

1. The changing commit among the F6 candidates is named with evidence: `e9227d5538` (2026-10-27), `8d301a8efc` (2026-11-14, fill-local rewrite), `03747dc2b6` (2026-11-25), `dc3a59e6c9` (2026-11-25), `1a717d1ba3` (2026-11-29), or a package bump. NOTE: the emdash package version (`emdash@1.0.1` in bun.lock) is unchanged since 2026-09-30, so a package bump is already ruled out — verify this claim yourself in one command and record it.
2. The cause chain is traced: which record in the media-less exported package carries the principal reference (inspect the exported `.emdash` package — it is a tar archive; list and read its records, or read the analyze plan JSON), and which fill/export behavior puts it there. Evidence is concrete: the record JSON or the API response, not a guess.
3. Outcome branch A — a real path still exports a zero-principal package: the media-less case is rebuilt through that path (the case constructs its variant through the real fill→export pipeline) and passes, meaning `receipt.principals` is `[]`, `mappedAnalyzeArgv` null, `principalMappings` `{}`, and the import completes verified.
4. Outcome branch B — no real path exports zero principals: the media-less test case is deleted AND the `if (principals.length > 0)` skip branch in `scripts/import.ts` is removed in the same commit (mapped analyze becomes unconditional, `mappedAnalyzeArgv` non-null always), the commit message cites the commit that ended the zero-principal path and explains why the input shape is unreachable.
5. `bun test --isolate --timeout=600000 ./.claude/skills/dev-build-emdash/test/import.test.ts` passes fully in the worker worktree.
6. If during tracing you find a PRODUCT regression (real client data or behavior broken by the change, not just a stale test), STOP: do not repair the product, return a mismatch immediately naming the regression and its evidence — the leaf stops and reports to the door (design Q5). This is the one case where the unit does not finish.

A worker writes and edits no test EXCEPT the media-less case changes this brief requires (deleting or rebuilding it is the planned repair of a done-criterion, recorded in plan.md). You write no new cases and change no other test.

## 3. Read-first list

- `.claude/skills/dev-build-emdash/test/import.test.ts` (the failing case, the fixture pipeline: write-profile → build-seed → fill-local → export)
- `.claude/skills/dev-build-emdash/scripts/import.ts` (the `principals.length > 0` skip branch around line 215)
- `.claude/skills/dev-build-emdash/scripts/fill-local.ts` (entry PUT round-trip, media upload)
- `.claude/skills/dev-build-emdash/scripts/export.ts` (package production)
- `node_modules/emdash/dist/transfer-B7LUTaYD.mjs` (server-side export/import logic — search `principals` and `principalReferences` to see which records carry user references)
- The candidate commit diffs: `git show <sha> -- .claude/skills/dev-build-emdash/scripts/fill-local.ts .claude/skills/dev-build-emdash/scripts/export.ts`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (yours alone in this wave):
- `.claude/skills/dev-build-emdash/test/import.test.ts`
- `.claude/skills/dev-build-emdash/scripts/import.ts` (branch B only)

Must land first: nothing. Shared test resource: none (fixture copies into tmpdir, servers on free ports).

Worktree creation commit: `1c9836e897`.

Interfaces: `runSiteImport` returns `ImportReceipt` with `principals: string[]`, `mappedAnalyzeArgv: string[] | null`, `principalMappings: Record<string, string|null>`; the receipt fields stay (the test reads them) but under branch B `mappedAnalyzeArgv` is never null in practice. The `emdash x` CLI calls in the test (`first`/`unmapped` analyze) must keep working.

## 5. Do-not, reasons and exceptions

- Do not change product export/fill behavior to make the test pass (design Q3 rejected 3b): the test follows the product, never the reverse. Exception: none — a product defect is a mismatch return per criterion 6.
- Do not weaken the remaining import cases: the mapping path (`authored entry covers the mapping path`) and the guard cases stay as they are unless the principal reality itself requires updating them, in which case return a mismatch with evidence first.
- Do not run `git stash` in any form: worktrees share one stash. Set work aside as a WIP commit; before returning, `git reset --soft 1c9836e897` and make one commit.
- No `.env` reads, no secrets printed, no env file paths on command lines. The dev-bypass tokens minted by local servers are test-internal; never print them (the existing tests assert this).
- Commands run unattended: no interactive prompts, no poll or sleep loops; slow commands (the import file runs real local servers, several minutes to tens of minutes) run ONCE in the foreground with the tool timeout above expected run time and you wait on exit inside your turn. Re-express harness denials inside the same grant; if impossible, return a mismatch with the denial text verbatim.
- Never stop a process by command-line pattern (`pkill -f`, `killall`, `pgrep|xargs kill`): the pattern matches other leaves' runs on this host. A stuck run is reported, not pattern-killed.
- Do not retry a red test more than twice without changing something: a flaky-looking red is evidence, record it.
- Return a mismatch with evidence instead of changing scope or interfaces; the exception is a revised brief from A.
- Restated: no product shaping because Q3 locks cause-first; no stash because shared; no pattern kills because the host is shared; unattended commands because no human answers.

## 6. Ordered steps

1. Confirm the package-version claim: `git -C <main checkout> log --format='%h %ad' --date=short -G 'emdash@[0-9]' -- bun.lock` or compare `git show <base>:bun.lock` vs `git show <2026-10-27 commit>:bun.lock` for the emdash pin. One command, record the result.
2. Reproduce once and inspect: run the media-less case OR cheaper — write a small throwaway script under `$TMPDIR` that copies the `fixture` the same way, zeroes the gallery images, runs write-profile/build-seed/fill-local/export with the same commands as the test, then inspects `.emdash/site-package.emdash` (it is a tar: `tar -tf` / extract, or read the analyze output with `bun x emdash site import <pkg> --url <a running local target> --analyze --json` as the test does) to find exactly which record type carries the user/principal reference. Alternative cheaper probe: query the fill-local server's API directly for the candidate record types (`/_emdash/api/content/pages?limit=100`, redirects, media) and look for user attribution fields. Cheapest first: read the transfer source in `node_modules/emdash/dist/transfer-B7LUTaYD.mjs` for what emits a `principal` record during export (search `case "principal"` upstream of export write, `principalReferences` population), then confirm with one real export inspection.
3. Trace the commit: for each candidate diff, ask whether it can explain the new reference. Prime suspect: `8d301a8efc` rewrote fill-local's entry resolution (record-parent resolution, `src/data` fallbacks) — check whether before it, some entries were never PUT/published (so no user-authored revision existed) and after it they are. Confirm or eliminate each candidate; the correct commit explains zero→one principal exactly.
4. Decide the branch: is there ANY real input shape (a real conversion fixture) whose fill→export produces zero principals? If the attribution now comes from the entry PUT/publish round-trip itself (every conversion fills entries), no real path exists → branch B. If attribution comes only from media or a specific optional record, a real zero-principal path exists → build branch A through it.
5. Apply the branch edit (test file; plus `scripts/import.ts` under branch B).
6. Install deps if missing: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
7. Run the full import file per section 7 until green (expect 10-30 minutes; run once, wait).
8. One commit on top of `1c9836e897`. Branch B message example: `refactor(emdash-import): drop the unreachable zero-principal skip branch` body citing the commit that ended the path. Final trailer mandatory: `Test-Change: .claude/skills/dev-build-emdash/test/import.test.ts <what changed: media-less case deleted citing <commit> because the zero-principal export path is unreachable, or rebuilt through the real zero-principal path>; other expectations unchanged`.

Advisory size: 2 files plus investigation, under 35 turns.

## 7. Commands

Run from your worktree root, each through `akrogon run-check`:

1. Targeted reproduction/probe runs of your own devising under `$TMPDIR` (name them `u3-probe-<what>`).
2. Final: `akrogon run-check --name u3-import-tests -- bun test --isolate --timeout=600000 ./.claude/skills/dev-build-emdash/test/import.test.ts` — foreground, tool timeout 2400 seconds, run once per iteration and wait on exit.

Cite the printed `check <label>: <exit> <path>` lines in the report.

## 8. Done-when, evidence and report

Done when: the import test file passes fully in your worktree; the commit names the changing commit (branch B) or the report proves the surviving zero-principal path (branch A); exactly one commit with the trailer sits on `1c9836e897`. Report: commit id; the named changing commit with the evidence chain (which record, which behavior); the check lines; branch chosen.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
