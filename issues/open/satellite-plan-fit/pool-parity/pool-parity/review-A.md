# check.review — slot A

Base `07c25cf8a`; reviewed head `f8ab4705c`. Verdict: **fix** (1 Fix, 4 Nits).

## Verification evidence

- `check criteria-all: 0 …/check-criteria-all-1792353793218-662544.log` — `bun test` on `pool-parity.test.ts` + `build-pools.test.ts`: 34 pass, 0 fail (5/5 criterion proofs).
- `verify cheap: 0 …/check-cheap-1792353824073-663166.log` and `verify leaf f8ab4705c…: green` — `akrogon verify` green on the reviewed head.
- Red evidence at plan.synthesis: `check-pool-parity-tests-1792352593496-203768.log` (4/5 failing before the implementation landed).
- Defect reproduction for F1 (deterministic probe, temp project root via `createTempProjectRoot`): fresh build exit 0, `runInit` + first `runPlan` ok, second `runPlan` under an open `update_cycles` entry ok, `--check` prints `OK 17 files pass` exit 0, then `build-pools` rebuild halts `POOL_DRAWS_UNCERTIFIED` naming `pool-parity-*/site-*/01-persona/persona.json` paths under the deleted `mkdtempSync` scratch. Plan certifies against the real root; the scratch lacks peer files.

## Fix

### F1 — build-mode parity gate certifies the candidate against a scratch root that lacks peer files: update-mode rebuilds halt `POOL_DRAWS_UNCERTIFIED` naming paths that exist, and `name_topics.json`-dependent draws are not checked

- Location: `.claude/skills/arch-discover-providers/scripts/build-pools.ts` — the scratch materialization inside `main` writes only the candidate pool bytes and `providers.json` into `<scratch>/00-network`; `parityGate` then runs `previewSiteDraws` with `artifactRoot: scratch`.
- Realistic source: an operator or driver script reruns `build-pools` (build mode) on a network while an `update_cycles` entry is open — the plan's update path reads unaffected sites' `01-persona/persona.json` and `03-ia/sitemap.json` from the artifact root. Those files exist at the real root but not in the scratch.
- Consequence today, reproduced above: the second `runPlan` succeeds and `--check` exits 0, but the build halts `POOL_DRAWS_UNCERTIFIED` and prints `<scratch>/site-2/01-persona/persona.json` paths pointing at a directory that `rmSync` has already deleted — a misleading HALT that refuses a candidate the plan accepts. Two-sided: because the scratch also lacks `00-network/name_topics.json`, `assertIdentityPoolFits` never runs, so a build-mode candidate can also pass a check the plan would fail.
- Criterion hit: criteria 4/5 — the gate must fail exactly when the plan's draws fail and pass a candidate the plan accepts; both directions diverge under update mode.
- Direction (not a prescription): copy the peer context files into the scratch before `parityGate` — per `peerSiteFiles`, `<site>/01-persona/persona.json` + `03-ia/sitemap.json` for each existing site dir, plus `00-network/name_topics.json` when present — so the preview sees the same peer bytes as the real root.

## Nits

- **N1 — non-HaltError crash on corrupt context input.** `parityGate` calls `previewSiteDraws` inside the `try` that only catches `HaltError`; a corrupt `personas.json`/`sitemap.json`/`name_topics.json`/`dilutor-eligibility.json` at the real root makes `JSON.parse` throw an unhandled `SyntaxError` — the CLI crashes with a stack instead of `HALT:` + exit 1. Deferred: it reproduces only with a handcrafted corrupt file (no real source shown), and `network-plan` crashes on the same input, so parity technically holds. Promotes to Fix with a real-world occurrence or a caller that depends on exit codes in `main`'s own contract.
- **N2 — duplicated verdict logic.** `parityGate` re-implements the ledger/absent/STALE/INVALID verdict that `boundFitInput` already computes (now under the same D2 normalization). Two copies can drift. Deferred: identical behavior today, and a refactor would change both files without a behavioral bug. Promotes if the two disagree on an input.
- **N3 — `build-pools-file.md` exit-0 wording.** "and the shared page draw preview plus the `dilutor-eligibility.json` gate passed" is false under update-mode ledgers, where the fit gate is skipped (no eligibility check happens). Deferred: wording-only, no reader misaction shown yet — exit 4 still routes correctly. Promotes if a driver is observed relying on exit 0 as fitted evidence under an open cycle.
- **N4 — `name_topics.json` peer file also absent from scratch** (folded into F1's second consequence; listed for the repair seat's completeness check).

## Report and docs audit

- `implementation/report.md` cites commands with existing logs; the U2/U2b worker logs (`check-u2-*`, `check-u2b-*`) exist under `implementation/`.
- `build-pools-file.md` exit-4/exit-1/exit-3 semantics match the code (stdout verdicts + exit 4, stderr `HALT:` + exit 1); `SKILL.md` checklist updated to match.
- `Test-Change:` trailers present on `5eaef4f4`-era test commits, `64e431c5e` (11 files) and `f8ab4705c` (4 files); `e347b2149`/`a265484cd` touch no test files. `dc48ed8f4` (U1) has no trailer but changed only `scripts/build-pools.ts` — consistent.
- `dilutor-fit.ts` diff adds the same D2 normalization so its sibling preview hashes raw bytes while drawing under defaulted fields — consistent with the gate.

No AREA.md files in the reviewed diff (checked via the diff stat — only scripts, docs, tests, fixtures).
