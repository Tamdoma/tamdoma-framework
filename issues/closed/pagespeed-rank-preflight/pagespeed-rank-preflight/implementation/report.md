# Implementation report: pagespeed-rank-preflight

Mode: serial-solo (plan D7). Base `3bd424ed8a7662eb01732b36fde6cd5648835e9c`, head `2f4fbf6ad5e01dced80e32211eebd251eae288a0`. No refresh needed: branch was already on `origin/main` tip (0 behind at fetch).

## Changed files

- `.claude/skills/test-audit-technical-seo/scripts/rank-pagespeed.ts` — exported `rankPagespeed(runDir)` holding the full ranking body (parse, band, atomic tmp-rename write); `main()` keeps argv/usage handling and runs only under `if (import.meta.main)` (D1).
- `.claude/skills/test-audit-technical-seo/scripts/check-ingest-input-completeness.ts` — after `export_tier` validation and before the `tier !== "full"` early return, ranks `<dirname(manifestPath)>/pagespeed.json` when it exists; throws route through `failUsage("pagespeed.json: <err>")` → exit 2 naming the file (D2).
- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md` — removed the C3 "Then rank the collected metrics…" sentence; collect and slot-count reporting unchanged (D3).
- `integrations/tests/seo-spider-subroutines.test.ts` — the false rank-step assertion rewritten to assert the crawl doc omits `rank-pagespeed.ts` (D4, committed in the test commit).
- `.claude/skills/test-audit-technical-seo/test/seo-findings-ingest.test.ts` — planned criterion cases (committed red-first).

## Commits

- `3b2d29761` test(pagespeed-rank-preflight): criterion proofs for preflight-owned pagespeed ranking
- `2f4fbf6ad` feat(pagespeed-rank-preflight): rank pagespeed.json inside ingest preflight on every tier

## Criterion proof

| # | Command | Head | Result |
|---|---------|------|--------|
| 1 | `bun test ./.claude/skills/test-audit-technical-seo/test/seo-findings-ingest.test.ts -t "writes pagespeed-ranked.json at all tiers"` | 2f4fbf6ad | green — `check c1-tiers: 0` (red at base: `check c1-tiers: 1`) |
| 2 | same file, `-t "replaces a stale pagespeed-ranked"` | 2f4fbf6ad | green — `check c2-stale: 0` (red at base) |
| 3 | same file, `-t "absent pagespeed"` | 2f4fbf6ad | green — `check c3-absent: 0` (green at base, regression guard) |
| 4 | same file, `-t "malformed"` | 2f4fbf6ad | green — `check c4-malformed: 0` (red at base) |
| 5 | `bun test ./.claude/skills/test-audit-technical-seo/test/rank-pagespeed.test.ts` | 2f4fbf6ad | green — `check c5-cli: 0`, 19 tests, CLI unchanged |
| 6 | `bun test ./integrations/tests/seo-spider-subroutines.test.ts -t "separate pagespeed rank step"` | 2f4fbf6ad | green — `check c6-crawl-doc: 0` (red at base) |

Logs: `implementation/check-<name>-*.log`.

## Checks

- `akrogon verify` on `2f4fbf6ad`: `verify cheap: 0`, `verify leaf 2f4fbf6ad...: green` — `implementation/check-cheap-1792744068865-3678440.log`.

## check.fix after red merge (attempt f572a688)

Rejected run: merge attempt `f572a688-0f8d-4e45-86ed-9694dcbf8689`, base `965b2b47c83e86f444c3ef902083b0dd7b7a3670`, head `4cff5cd5e63f6a04482430b980457182a8e4ae84` (rebased tip; no product change from the reviewed head).

Recorded reproducing command (configured merge check, run verbatim):

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Failing output in the rejected runs (review-B.md): unexpected failures `variant-parity-shared-browser` seam (subprocess status 11) and `root-state-guard` SIGTERM (signal null) — different tests per run, neither touched by this leaf's five files.

Disposition in this pass: no product repair; every red was a load flake with no cause in the leaf diff. Narrow reruns on the same head, all green: `check repro-parity-seam: 0`, `check repro-sigterm: 0`, `check repro-preparerun: 0` (capture-failure-mode timeout at 120s under parallel load, passes in 12.3s isolated). First full rerun red only on the capture-failure-mode timeout (`check verify: 1`, log `check-verify-1792746425906-908849.log`); second full rerun green: `check verify: 0`, log `check-verify-1792746916410-1482598.log`, same head `4cff5cd5e`, `framework:verify:core exit_code=0`. `akrogon verify` cheap green on `4cff5cd5e` (`check-cheap-1792746022932-862304.log`). `akrogon verify --known-red` reused receipt `0cde8c72` exit 0 (B's recorded known-red judgment on this head/base stands; known-red exemption did not apply, but the green rerun disposes the red).

No commits made; diff unchanged.

## Known limitations / unverified criteria

None. No credential, grant or paid-stage requirement; `env: []`, no `Missing:` entries consulted. Recorded-model-output wording in `kit/fixtures/recordings/*` remediation plans still names `rank-pagespeed.ts` for operators — preserved per plan D6 (recorded output, not hand-edited).

No doc beyond `whole-skill-crawl.md` made stale: `spider-findings-ingest.md`/`spider-findings-triage.md` name the file's writer and band source, which remain true.
