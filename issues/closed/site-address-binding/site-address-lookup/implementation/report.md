# Implementation report: site-address-lookup

Current head after check.repair: `3a525d217f69211aea8fd15dc0112bc126dfc57a`. The original implementation evidence below is retained. Current resolver behavior and repair proofs are recorded at the end.

Serial-solo (every plan wave held one unit). No workers, no grants consumed, no env values needed (`akrogon status` showed no Missing lines).

## Base and head

- Base: 5450d748cfe3fbec73a768dee6b44ec45ea937fb (unchanged after two refreshes; `git fetch` + `git rebase origin/main` clean both times).
- Head: 06cd26bf9bbf117820665817344df1ac72ce470d.

## Changed files and reasons

- `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts` — `siteAddress(config, ledger, siteId)` beside `effectiveSiteDomain` (D1/D4); `LEDGER_DOMAIN_NAME_INVALID` in `HALT_CODES` (D2). Ledger import widened to `NetworkLedger` (type-only).
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` — `effectiveSite(config, ledger, siteId)` resolves `domain_name` through `siteAddress` (D5); config-wide validity pre-scan at `planSites` head before any write (D6); update-run refusal untouched (D7). `siteAddress` added to the domain-purchase-core import.
- `.claude/skills/arch-plan-satellite-network/SKILL.md` — one clause in the `network-plan.ts` description: `site.base_url` source and the `LEDGER_DOMAIN_NAME_INVALID` halt.
- `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` — the two committed-at-synthesis criterion tests; at implement the arm-2 host was renamed `moved-site-1.example` → `renamed-host.example` (it contained `site-1.example` as a substring, breaking the "old host absent" check — wrong expectation, cited in the Test-Change trailer on 06cd26bf9).

## Implementation note (plan.md amended)

D3 corrected: `siteAddress` returns `canonicalHostname(name)`, not the verbatim record. Verbatim wrote `https://https://site-1.example/` on the c5 test's scheme-form recorded name and `checkDrift` halted `PLAN_DRIFT` (`check crit5: 1 check-crit5-1794409982257-2752572.log`).

## Commands run

All under `akrogon run-check`; logs in `implementation/` next to this file.

| Proof | Command | Commit | Result |
|---|---|---|---|
| c1+c2+c4+c6 | `bun test …/network-plan.test.ts -t 'binds the site base URL'` | tree now at 06cd26bf9 | green (`check crit1246-v2: 0 check-crit1246-v2-1794410008745-2804021.log`) — arm 1 byte-identical, arm 2 schema rebinds to `renamed-host.example` with `site-1.example` absent and zero other files moved, arm 3 (domain null) returns to baseline bytes; config bytes, `config_hash` and persona-seeds pinned across all arms |
| c3+c6 | `bun test … -t 'invalid ledger-recorded domain'` | same | green (`check crit3-v2: 0 …-2809161.log`) — `writeSiteDomain('not a domain')` halts naming site and value, zero plan files written or moved, only the `failed` phase entry appended |
| c5 | `bun test … -t 'refuses identity and domain edits'` | same | green (`check crit5-fix: 0 …-2799949.log`) — `PLAN_UPDATE_INPUT_REFUSED` fires on preferred_name drift; the canonical (scheme-form) recorded name passes the drift guard |
| Whole planner suite | `bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` | same | 82 pass / 0 fail (`check full-suite: 0 …-2819262.log`) |
| checks | `akrogon verify` | 06cd26bf9 | `verify leaf 06cd26bf9…: green` — `cheap` receipt (bun install, own-modules guard, framework:verify:cheap) |

Synthesis reds were intended: `check crit1246-red: 1` (schema kept config host), `check crit3-red: 1` (plan completed with the invalid name).

## Deliberate breaks

- (a) planner reads config for the address: the pre-implementation base is exactly this violation — crit1246-red shows the new test red at 'the schema should carry the ledger-recorded host' with arm 1 and the CLI write green.
- (b) no validity check: the base has none — crit3-red shows 'the plan run must halt' (plan completed).
- The post-fix c5 failure and the canonicalization repair double as the break check for D3's edge.

## Known limitations / unverified criteria

None. All six criteria have a green proof on this head. Pre-existing `tsc` noise on `network-plan.ts` reproduces identically on base (lines shifted by my diff; not leaf-caused).

## Operator actions

None.

## 2026-11-11 check.repair

Both reviews' defects were repaired in separate test/fix pairs. F1: `41a006f1601c2f38b2330738500785f535ef534f` / `59226c26369070eb98762dee6a3a7a477493e45f`. F2 and review-A's invalid-input half: `e7f9572e38446769539c5a204a9e3c9f9480ad7c` / `3a525d217f69211aea8fd15dc0112bc126dfc57a`.

siteAddress preserves the recorded hostname, including www, case and labels, removing only an HTTP(S) scheme and trailing slashes. It retains the existing parseability check and rejects an empty host or URL components/whitespace. canonicalHostname and update refusal are unchanged. This supersedes the original D2/D3 implementation described above. One dated plan implementation note records the refinement.

Each reproduction was red before its product fix and green afterward. The invalid-input reproduction covers hostless URL, userinfo, path, query and fragment records, with an unchanged passing baseline before each changed arm. All original planned proof commands were rerun on the final tree: repair-b-crit1246, repair-b-crit3 and repair-b-crit5 each passed. The www regression also passed again after the final repair. review-B.md's check.repair section records exact commands, check lines and kept log paths.

No test expectation, proof command, design or external operation changed. No handoff or operator action remains. akrogon verify passed on the committed head, receipt `a07ab204-5e58-4b5d-ab72-5712734bdf8b` (setup 0, cheap 0, completed 2026-11-11T15:24:32.280Z). Its kept log is `check-cheap-1794410672275-3826928.log`. No merge_checks ran in repair.
