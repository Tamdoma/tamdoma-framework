# Brief 3: U3 attest script and runbook

## 1. Goal

There is one operator-run script that records an attestation row `{url, attested_at, note}` in the network ledger under the ledger lock. It never probes. It refuses an uncited URL, a withdrawn URL and a blank note. The runbook documents it. Plan decisions D3, D5, and the D13 runbook (`plan.md` in `/home/ivan/Work/infra/tamdoma/framework/issues/open/attested-dilutor-sources/attested-dilutor-sources/`).

## 2. Acceptance criteria

1. New `.claude/skills/write-satellite-content/scripts/attest-dilutor.ts` exports `main(args: string[]): Promise<number>` and has the same `import.meta.main` block as `predeploy-dilutor-swap.ts:357-366`.
2. Usage is `attest-dilutor.ts <network_id> <url> <note>`. With anything other than exactly 3 args it writes `usage: attest-dilutor.ts <network_id> <url> <note>\n` to stderr and returns 2.
3. `note.trim() === ''` throws `HALT: DILUTOR_ATTEST_NOTE_BLANK: <url>` before any read or write.
4. The cited set is the union of `pages[].dilutors[].url` over each `(await readSatelliteConfig(networkId)).sites[]` site's `join(siteArtifactRoot(networkId, site_id), '04-content', 'dilutors.json')`, read with `loadDilutors` from `.claude/skills/arch-plan-satellite-network/scripts/link-plan-contract.ts`. A site without that file cites nothing (`existsSync`). An invalid file fails loud through the loader. A URL outside the set throws `HALT: DILUTOR_ATTEST_NOT_CITED: <url>` before any write.
5. The write is one `updateNetworkLedger(networkLedgerPath(networkId), mutate)` call. Inside `mutate`, on the locked ledger:
   - a URL in `withdrawn_dilutors` throws `HALT: DILUTOR_ATTEST_WITHDRAWN: <url>` (so nothing is written);
   - otherwise the row `{url, attested_at: new Date().toISOString(), note}` replaces the existing row with that `url` in place, or is appended to `dilutor_attestations ?? []`.

   Other rows stay unchanged and in order. The script prints the written row as one JSON line on stdout and returns 0.
6. Planned tests pass: `.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts`, describe `dilutor attestations`, the four `attest:` cases plus the `swap:` case (do not edit tests).
7. `.claude/workspaces/seo/satellite-network/runbook.md` gets a new paragraph right after the `predeploy_dilutor_swap` paragraph (about line 47). It starts "`attest_dilutor` has no `/command`:" and covers:
   - the command, and that it is for a cited URL the liveness check reports as `challenge` or `unverified` (`DILUTOR_LIVENESS_UNVERIFIED`) after the operator opens the page themselves and sees it live;
   - that `DILUTOR_LIVENESS_FAILED` (dead) goes to `predeploy_dilutor_swap` instead, and an attestation never covers a dead URL;
   - that the row covers for `strategy.audit_evidence_ttl_days` from `attested_at`, against `frozen_time_iso` or now, so a deployed network asks the operator again after that window;
   - that a second attestation replaces the row;
   - the refusals (`DILUTOR_ATTEST_NOT_CITED`, `DILUTOR_ATTEST_WITHDRAWN`, `DILUTOR_ATTEST_NOTE_BLANK`);
   - that the swap removes the URL's row when it withdraws it;
   - that the row records the operator's claim and nothing proves a person rather than an agent ran the script.

## 3. Read first

- `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts:1-75, 150-160, 355-366`: the imports, `halt()`, the `main` shape, the `updateNetworkLedger` use and the CLI block.
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts`: `updateNetworkLedger`, `readSatelliteConfig`, and `DilutorAttestation` (added by U1, on your base).
- `.claude/workspaces/seo/satellite-network/lib/network-paths.ts`: `networkLedgerPath`, `siteArtifactRoot`.
- `.claude/skills/arch-plan-satellite-network/scripts/link-plan-contract.ts:20`: `loadDilutors`.
- The test file's last describe, `dilutor attestations`, to see the exact fixture and expectations.
- `.claude/workspaces/seo/satellite-network/runbook.md:47` for the paragraph style.
- `/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/implement-issue/ponytail.md`.

## 4. Changes and interfaces

- New file `attest-dilutor.ts`, about 50 lines, with a two-line header comment (purpose and halt codes, like the other scripts).
- Interfaces from U1: `DilutorAttestation`, and `NetworkLedger.dilutor_attestations?: DilutorAttestation[]`.
- Runbook paragraph as in criterion 7.

Owned paths: `attest-dilutor.ts` and `runbook.md`. Must land first: U1 (on your base). Shared test resource: none. Worktree created at commit: 0071f31397860f5603df2ae4ff3aa213abaa4117 (worktree /home/ivan/.akrogon/worktrees/framework/attested-dilutor-sources-u3).

## 5. Do-not, reasons and exceptions

- Do not edit any test file. Tests are locked. Return a mismatch with output instead.
- The script must not probe or fetch the URL, because the design keeps the operator's observation unjudged by scripts. Do not trim or rewrite the note: it is stored as given, and only the blank check uses `trim()`.
- Do not read the withdrawn list outside `mutate`. The check must run on the locked ledger, or a swap could withdraw the URL between the check and the write.
- Do not touch `audit-core.ts`, `render-sites.ts`, the schema, the ledger library or the README. Other units own them.
- Never run any `git stash` subcommand. Set work aside with a WIP commit, then `git reset --soft <creation commit>` and make the one returned commit.
- Never stop a process by pattern.

Reasons and exceptions restated: tests are locked (exception: none), no probe is a design decision (exception: none), the withdrawn check runs under the lock for race safety (exception: none), other units own the other files (exception: a revised brief), and the stash is shared (exception: none).

## 6. Steps

1. Run `bun install --frozen-lockfile --backend=copyfile`.
2. Write `attest-dilutor.ts` (criteria 1-5).
3. Run the targeted test (criterion 6).
4. Write the runbook paragraph (criterion 7).
5. Run the typecheck. Commit once.

Advisory size: 2 files, under 12 turns.

## 7. Commands

- `akrogon run-check --name u3-attest -- bun test ./.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts`. All cases must pass.
- `akrogon run-check --name u3-typecheck -- bun run skills:typecheck`. Must be clean.

## 8. Done when, evidence and report

Every criterion holds. Paste the `check` lines and a short excerpt. Commit message: `feat(write-satellite-content): attest-dilutor.ts records an operator attestation under the ledger lock`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
