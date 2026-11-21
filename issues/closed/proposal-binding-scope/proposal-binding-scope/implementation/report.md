# Implementation report: proposal-binding-scope

Mode: serial-solo (plan has one unit, one wave). A implemented with no workers.

## Refresh

- Prior base 7f930daf6, prior head 1bfb24ff5 (test commit). Rebased onto origin/main caa15235b; new head e35dd75ba (test commit). `AKROGON_BASE` = caa15235b46560e62a407855ea92523a443b8b18.

## Commits

- e35dd75ba test(network-plan): three proposal-binding-scope cases in dilutor-fit.test.ts (Test-Change trailer, planning).
- 90e0e072d fix(network-plan): bind drip proposal only to open entries carrying a new_article idea.

## Changed files

- `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts`: `readRecordedDilutorFits` takes `openEntry: (siteId) => CycleSite | undefined`; binds only when the entry has a `new_article` idea, then compares hashes and refuses as before (D1). Comment rewritten (D4).
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`: caller passes `openCycleSite(ledger, siteId)?.site` (D2, D4).
- `.claude/skills/_shared/scripts/site-draws.ts`: caller passes `openCycleSite(simLedger, siteId)?.site`, `undefined` with no ledger (D2, D4).

Docs: none affected (plan.md Docs line). No consumer of the returned fits changed (D3).

## Proof (head 90e0e072d)

| Criterion | Command | Result |
|---|---|---|
| C1, C2, C3 | `akrogon run-check --name pbs-criteria -- bun test ./.claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts -t "proposal-binding-scope"` | 3 pass, 0 fail. `check pbs-criteria: 0 .../implementation/check-pbs-criteria-1795108945107-2547204.log` |
| whole file (cap test with proposal) | `akrogon run-check --name dilutor-fit-file -- bun test ./.claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts` | 14 pass. `check dilutor-fit-file: 0 .../check-dilutor-fit-file-1795108951409-2547987.log` |
| caller suites | `akrogon run-check --name callers -- bun test ./.claude/skills/arch-plan-satellite-network/test/site-draws-preview.test.ts ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts ./.claude/skills/write-satellite-content/test/recorded-fit-pages.test.ts` | 142 pass, wall 1m34s. `check callers: 0 .../check-callers-1795109050268-2553237.log` |
| checks (cheap) | `akrogon verify` | `verify leaf 90e0e072d77c83fdd838e49d6fb0123d1e827a2f: green`, wall 31s |

Red-first evidence (planning, see plan.md): C1/C2 red on main `check-pbs-main-red-1795108808753-2389452.log`; C3 deliberate break (refuse dropped) red `check-pbs-break-drop-check-1795108837556-2417666.log`; skip-all violation red on C1 and C3 `check-pbs-break-skip-all-1795108835527-2414809.log`.

## Limitations

- The swap's `predeploy-dilutor-swap.ts` CLI is not exercised; its row writer `recordSwapIdeas` is (plan D6).
- No unverified criterion. No grant, no paid or live run, no credential.

## 2026-11-19 check.fix (review-B F1, Handed to A)

- Refresh: fetched origin; branch already on origin/main caa15235b, head ffd6cad08 unchanged (no move). Prior reviewed base caa15235b, head 90e0e072d; B's repair head ffd6cad08; handed-off base caa15235b, head d6bd750d9.
- Repair: d6bd750d9 (test only, `Test-Change` trailer citing F1 and the brief line). C1's site-4 is now a refresh-only drip entry shaped as cadence apply writes it (`refresh` idea from `refresh_without_rewrite`, ledger hash of the proposal row), and the saved row is edited after apply. No product change; the reader already implements D1.
- Deliberate break (bind `refresh` entries too): `check pbs-break-bind-refresh: 1 .../implementation/check-pbs-break-bind-refresh-1795109461031-2733942.log`, C1 red with `PROPOSAL_BINDING_MISMATCH` `site_id: "site-4"`. Break discarded before the commit.
- Proof on d6bd750d9: `check pbs-criteria: 0 .../check-pbs-criteria-1795109473661-2735949.log` (3 pass); `check dilutor-fit-file: 0 .../check-dilutor-fit-file-1795109471672-2735078.log` (14 pass); `akrogon verify`: `verify leaf d6bd750d901d5b1eb0595b1392810b66b6d82ff3: green`. Caller suites unchanged since their green run (no product or helper change), kept.
