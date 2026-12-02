# Implementation brief 1 — U1: provider-site predicate, citation drops, check refusal, pool docs

You are worker U1 of leaf `provider-site-citations` (brief: keep every ranked provider's site and the client's site out of `00-network/citations.json`). Worktree: `/home/ivan/.akrogon/worktrees/framework/provider-site-citations-u1` (detached HEAD, commit filled in below). The leaf's `plan.md` lives outside the worktree at `/home/ivan/Work/infra/tamdoma/framework/issues/open/provider-site-links/provider-site-citations/plan.md`; read its Decisions D1–D7, D9, D12 and criterion checklist — they are binding. The essential decisions are copied below.

## 1. Goal

Implement the host-or-subdomain predicate in `build-providers.ts`, the provider-site citation drop and `--check` refusal in `build-pools.ts`, and the two doc edits, per plan decisions D1–D7 and D14. Done-criteria proven by this unit: C1 (fresh-build drops), C2 half (`pool-parity` recorded/planned refusal+repair tests — full-file proof is A's), C3 (missing providers.json halts).

## 2. Numbered acceptance criteria

1. `bun test --isolate ./.claude/skills/arch-discover-providers/test/build-pools.test.ts` exits 0 — every test passes, including the criterion tests red at the wave-1 creation commit (drop tests, providers.json requirement tests; the doc-sentence keyword assertion was removed in check.fix round 1 as a sourceless wording proxy, review-B F1 — the researcher's instruction wording is a recorded model choice read on the sentence itself, plan.md Implementation notes 2026-12-02).
2. `bun test --isolate ./.claude/skills/arch-discover-providers/test/pool-parity.test.ts --test-name-pattern 'provider-site'` exits 0 — the 3 criterion-2/3 tests pass.
3. `bun test --isolate ./.claude/skills/arch-discover-providers/test/provider-exclusion.test.ts` exits 0 unchanged — exclusion semantics preserved (criterion 5).
4. `bun test --isolate ./.claude/skills/arch-discover-providers/test/about-titles.test.ts --test-name-pattern 'exemption'` exits 0 — the title-freeze exemption fence stays green.

Tests are already committed at HEAD and are LOCKED: you write and edit no test. A test that is wrong or stays red once your code is correct returns a mismatch to A, never a test fix.

## 3. Read-first list

- `plan.md` at the path above (D1–D7, D9, D12, D14, criterion checklist)
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts` (whole file — the drop/merge/check insertion points)
- `.claude/skills/arch-discover-providers/scripts/build-providers.ts` (`matchField` ~line 425, `stripWww`, schema compile pattern)
- `.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md` and `subroutines/finalize/build-pools-file.md`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (touch nothing outside them): `.claude/skills/arch-discover-providers/scripts/build-providers.ts`, `build-pools.ts`, `subroutines/discovery/search-pools-citations.md`, `subroutines/finalize/build-pools-file.md`. No chunks land before you. No shared test resources (tests scratch under `os.tmpdir()`). Creation commit: `5935c477c894c20a1c410c282cc9ed6f62e1963b` (verify with `git log --oneline -1`).

Binding facts copied from plan.md:

- D1 predicate: `export function hostOrSubdomainOf(candidateHost: string, siteHost: string): boolean` in build-providers.ts. Arguments are HOST strings, never URLs; callers extract hostnames with `new URL(value).hostname`. Normalize both sides inside, once: lowercase, strip one trailing dot, strip one leading `www.`. Match: equality or `candidate.endsWith('.' + site)`. `matchField` becomes `if (entry.domain !== undefined && hostOrSubdomainOf(new URL(website).hostname, entry.domain)) return 'domain'` — behavior-identical to the old inline form on every input without a trailing dot. Delete `stripWww` if the predicate is its only remaining caller, otherwise keep it and report which.
- D2 loader: `loadProviderSites(outputDir, config): Array<{ host: string; name: string }>` in build-pools.ts reads `<outputDir>/providers.json` and compiles-validates against `schemas/providers.schema.json` on the build-pools Ajv instance — schema compile only, NOT `validateProviders` deep assertions. Missing file → `HaltError('FROZEN_POOLS_INVALID', 'providers.json: file missing — …')` naming the file; unreadable JSON or schema failure → same code naming the detail (same family as the existing `citations.json: file missing` handling). Set entries: `client.website` (client name), every `geographies[].providers[].website.value` (provider name), plus config `client.primary_site` when present (config client name). Dedupe by normalized host, first wins. A website value that does not parse as a URL contributes no host.
- D3: `citationHost(url): string | null` via `URL.canParse` + `new URL().hostname`; null means not a provider-site match (specified semantic). Drop helper prints one line per dropped entry: `drop citation <url>: provider site <name>` — match `url` host first, then `probe.final_url` host for fresh entries. Frozen entries test `url` only (no probe field).
- D4 fresh build in `main`: after the network_id check and `checkObservationsNonEmpty`, before `assertCitationsAccepted` — load sites (halts when missing), drop provider-site entries from `observations.citations`, pass the filtered array into `assertCitationsAccepted` and `buildFiles`. Dropped entries never face probe gates. A drop emptying the list reaches the existing empty-`sources` halt after the drop lines print.
- D5 `mergedCitations` rework (one behavior for both append routes): (1) read + `checkPoolFile(frozen, 'FROZEN_POOLS_INVALID')` on raw frozen unchanged; (2) drop provider-site entries from the frozen list (url-only), printing lines; (3) dedupe fresh observations against the ORIGINAL frozen URL set (case-insensitive), then drop provider-site entries among the remainder (url + probe.final_url), printing lines; (4) `assertCitationsAccepted` over surviving fresh only; (5) return null only when nothing dropped from frozen AND no fresh survives; otherwise build merged body (kept frozen verbatim + fresh in frozen shape, `sources`/`item_sources` re-derived via existing `sourcesOf`/`itemSourcesOf`), then `checkPoolFile(merged, 'POOLS_SCHEMA_INVALID')` + smell gate as today. Read the existing `mergedCitations`, `runRecordedBuild`, `runProspectiveBuild` whole before editing — fit this shape onto the existing structure with the smallest diff.
- D6 `--check` refusal: `assertNoProviderSiteCitations(frozenPoolFile, sites, ctx)` throws `HaltError('FROZEN_POOLS_INVALID', detail)` with one line per offender `citations.json: provider-site citation <url> (<name>)` then the remedy block:
  `repair: rerun bun .claude/skills/arch-discover-providers/scripts/build-pools.ts --network-config <configPath> --observations <outputDir>/pool-observations.json --output-dir <outputDir>[ --pages plan]; rerun the dilutor-fit and topic-facts refit; then run bun .claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts <network_id> <url> for each page citing the removed URL`
  carrying the invocation's own paths and page source (the `[ --pages plan]` part appears when the check was invoked with `--pages plan`; check what the pool-parity tests reparse: they regex `/rerun (bun \S*build-pools\.ts --network-config \S+ --observations \S+ --output-dir \S+( --pages plan)?)/` — the remedy must produce a line matching that). Placement: in both `runRecordedCheck` and `runCheck`, after the frozen citations validation and smell, BEFORE `parityGate`, and after the `EMPTY` early return (pre-research checks never load providers). Load the provider set lazily, only at the point citations exist to refuse.
- D7 prospective route: in `runProspectiveBuild`, write `citations.json` immediately after `mergedCitations` returns non-null and BEFORE the `args.ownership === undefined` early return; delete the now-redundant post-gate citations write in the owned path (the gate's candidate map must still carry the post-state bytes — verify by reading the gate code).
- Docs: `search-pools-citations.md` gains one sentence saying pages on a ranked provider's or the client's site are not collected as citations (the build-pools.test.ts doc test asserts `/not collect[\s\S]{0,120}provider/` matches). `build-pools-file.md`: update EVERY citation-behavior claim (D14): the drop at build/append, the providers.json requirement, the prospective-route citations write, the `--check` provider-site refusal with its remedy, the exit-1 code list — not one sentence.

## 5. Do-not, reasons and exceptions

- Do not edit any test file — tests are the locked acceptance proof; a red planned test with correct product code is a mismatch returned to A. Exception: none.
- Do not touch `content-weaver-contract.ts`, `finding-records.ts`, or anything under `write-satellite-content/` — worker U2 owns those in parallel. Exception: none.
- Do not change `validateProviders` exports or deep assertions — the loader uses schema compile only (D2). Exception: none.
- Do not touch `satellite-ledger.ts`, `resolve-gate.ts`, `audit-core.ts`, `workflow/scripts/` — design exclusions, sibling issues.
- Do not restore or build any assembly veto — design rejects it.
- Never run any `git stash` subcommand — every worktree shares one stash; to check base behavior use a second worktree of the base. To set work aside: commit as WIP and before returning `git reset --soft <creation commit>` then make the unit's returned commit once.
- Run commands unattended: nothing that waits on a human, no poll/sleep loops; a slow command runs once in the foreground with the tool timeout above its expected time; re-express harness denials inside the same grant, never around secrets; name no env file path on a command line; a missing undeclared value is a mismatch.
- Never stop a process by command-line pattern (`pkill -f` etc.) — the pattern matches other leaves' runs. Use `akrogon stop-run <run-id>`.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A.

## 6. Ordered steps

1. `cd` into your worktree; `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Read build-pools.ts and build-providers.ts whole, plus the plan sections.
3. Implement the predicate in build-providers.ts (D1). Run provider-exclusion tests — must stay green.
4. Implement D2/D3 loader+drop helpers, D4 fresh-build drop, D5 merge rework, D6 refusal, D7 prospective write in build-pools.ts.
5. Run the four targeted test commands until green. Pool-parity tests are minutes-scale: run with a 10-minute tool timeout in the foreground.
6. Write the two doc edits.
7. Commit as ONE commit on the detached HEAD with message `feat(provider-site-citations): drop provider-site citations at build and refuse them at check` (or similar honest summary). No Test-Change trailer needed — you change no test files.

Advisory size: 4 files, under 60 turns.

## 7. Commands

Targeted tests (run only these, never the full suite, never `akrogon verify`):

- `akrogon run-check --name u1-build-pools -- bun test --isolate ./.claude/skills/arch-discover-providers/test/build-pools.test.ts`
- `akrogon run-check --name u1-pool-parity -- bun test --isolate ./.claude/skills/arch-discover-providers/test/pool-parity.test.ts --test-name-pattern 'provider-site'`
- `akrogon run-check --name u1-exclusion -- bun test --isolate ./.claude/skills/arch-discover-providers/test/provider-exclusion.test.ts`
- `akrogon run-check --name u1-about-titles -- bun test --isolate ./.claude/skills/arch-discover-providers/test/about-titles.test.ts --test-name-pattern 'exemption'`

## 8. Done-when, evidence and report

Done when all four commands exit 0 on your committed work. Keep command output through `akrogon run-check` and cite the printed `check <label>: <exit> <path>` lines. Report back with `hc send` using the template instructions, ending with these four fill-in lines plus your commit ID:

Changed files and reasons: <paths and why>
Tests run: <commands and results, citing run-check lines>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
