# unit-path-authority — implementation report (slot A)

## Changes

- `cbe742e69` → `2a97750b6` (rebased) — `.claude/skills/_shared/scripts/unit-outcomes.ts`: `unitPathOf` now resolves `manifestUnit.path` under `resolveOutputDir`/absolute `output_dir` and nothing else; `{...manifestUnit, ...item}` overlay deleted; `kindFor`/`familyEvidence`/`inputPathsOf` read `manifestUnit`. (Worker U1, cherry-picked.)
- `d33babf79` — same file: dropped U1's `existsSync(output_dir)` arm (identity depended on directory existence); plain `isAbsolute(output_dir)` covers `/seo/...` repo-absolute and `/var/tmp/...` fixture spellings, and keeps the repo-absolute artifact-key spelling for `resolveOutputDir` results under the repo root. (A direct edit, one-line repair class.)
- `cd70d8e98` → `049b8c678` (rebased) — `.claude/skills/design-satellite-homepage/scripts/design-prep.ts`: `siteSpecRel`/`networkPlanSpecRel` added; both `renderManifest` call sites plus `siteHandoff`/`planHandoff` `inputs.spec_path`/`work.items[].spec_path` emit through them — one construction, repo-relative `spec_path`. (Worker U2, cherry-picked.)
- `d5f9e1519` → `0cf570914` — A's one allowed test correction: T4 asserted `!key.includes('decoy')` but the fixture network is named `upa-decoy-2026-01`, making the assert unsatisfiable (U1 mismatch evidence); asserts the poison prefix `no/such/` instead. `Test-Change` trailer on the commit.
- `fb3c571e0` → `e03bfa283` — planned tests (committed at planning, red-first).

## Criterion proof (head `d33babf79`, base `8d960a461`)

| Criterion | Proof | Result |
|---|---|---|
| 1 design-prep emit→evaluate→advance | `bun test ./.claude/hooks/tests/unit-path-authority.test.ts` (test 1) | green — `check upa-tests: 0 …check-upa-tests-1793134018511-1503053.log` |
| 2 spec tamper/restore | same test, inline | green — same log |
| 3 batch-lane unchanged | same file (test 2) | green — same log |
| 4 old-spelling stale | same file (test 3) | green — same log |
| 5 heuristic/overlay gone | same file (tests 4–5) | green — same log |

Regression suite (8 files, 191 tests): `check upa-regressions: 1 …check-upa-regressions-1793134032654-1504864.log` — 190 pass, 1 fail (`decide refuses a close when no current phase is recorded`, `phase-advance-decisions.test.ts`): **inconsistent** — green standalone twice (`check upa-retry-phase-advance: 0 …-1508574.log` on this head; `…-1448450.log` on the pre-rebase head); the fail is suite-order blueprint-cache pollution, no touched file plausibly causes it (diff touches `unit-outcomes.ts`/`design-prep.ts` only).

`bun run hooks:typecheck` — `check upa-typecheck: 0 …check-upa-typecheck-1793133973694-1453313.log`.
`akrogon verify` on committed head `d33babf79` — `verify leaf d33babf79...: green` (fresh checkout, all `checks`).

## Refresh record

- Pre-unit: `origin/main` = `AKROGON_BASE` = `4d6c1ff7f`; HEAD `fb3c571e0` already on top; no rebase needed.
- Post-implementation: `origin/main` moved to `8d960a461` (design-attempt-identity landed); rebased, all 5 commits replayed cleanly (`fb3c571e0→e03bfa283` … `a337a9f86→d33babf79`); proofs rerun on the new head per the no-carry-over rule.

## Worker returns

- U1 (`sa-1`, Merry): commit `6de34013b` — reported two plan deviations (`join` over `resolvePath`, and an absolute-`output_dir` arm required because `resolveOutputDir` repo-roots OS-absolute dirs and 19 existing tests fail otherwise). Accepted the arm in simplified form (dropped `existsSync`); rejected nothing else. Its mismatch on T4's `decoy` assert was a real test defect — corrected by A per the wrong-expectation exception.
- U2 (`sa-2`, Sam): commit `cd70d8e98` — clean per brief; `spec_path` asserts green, disposition assert red pending U1 (expected).

## Commands run

All kept output via `akrogon run-check`; logs under this folder. Sized commands: `akrogon verify` ≈ minutes (two runs, both green — pre-rebase `a337a9f86`, post-rebase `d33babf79`); regression suite ~19s; UPA suite ~1s.

## Known limitations / unverified

- Pre-existing consumer networks stuck at `network-homepage-design` keep stale records by design (no migration); they re-run `check-site-design.ts` per package and re-enter at `network-build`, or name sites for redesign (design stated limit).
- The one flaky `phase-advance-decisions` case recorded `inconsistent` above; nothing else unverified.
- No docs needed updating (plan: `AREA.md`/`SKILL.md` lines remain accurate).

## check.fix — 2026-10-27

B's check.repair handed F1 to A under two exceptions (test-expectation correction + criterion-5 missing case). What A found and did:

- **The `isAbsolute(outputDir)` arm was semantically dead for every in-repo spelling** — for `output_dir` under the repo root, `join(repoRoot + osabs, path)` equals `join(osabs, path)`, and for out-of-repo spellings the arm differed only in key spelling, which `resolveDeclaredPath` resolves identically (a `/`-leading key resolves verbatim). The new OS-absolute `output_dir` case passes on the pre-fix head too, proving the arm never changed behavior. **No fixture corrections were needed**: `unit-outcomes.test.ts` and `unit-outcome-consumers.test.ts` (28 tests) pass unchanged on the fixed head — B's predicted dependency did not hold because those fixtures' `output_dir` dirs live under the test repo root.
- `8a56550e2` — A's missing-case commit (check.fix exception): added the OS-absolute `output_dir` behavioral case and the `isAbsolute(` absence assert to the existing source case; `check checkfix-red: 1 …check-checkfix-red-1793134737028-1665689.log` red on the handed-off head (`isAbsolute(` found). `Test-Change:` trailer cites the criterion line.
- `ba847c1d8` — delegated repair (worker sa-3): `unitPathOf` now resolves `join(resolveOutputDir(manifestDir, manifest.output_dir), declared)` unconditionally; unused `isAbsolute` import dropped.

Proof on `ba847c1d8` (base unchanged `8d960a461`): `check checkfix-upa: 0 …-1696333.log` (6/6, 46 assertions); `check checkfix-regressions: 0 …-1696788.log` (191/191 — the previously `inconsistent`/base-red `phase-advance-decisions` case is green this run); `check checkfix-typecheck: 0 …-1699642.log`; `akrogon verify` green on `ba847c1d85f147168193c4ecd4a8d747db119fb3`.

Prior reviewed base `8d960a461`, prior reviewed head `d33babf79`; handed-off base `8d960a461`, handed-off head `ba847c1d8`. Branch not refreshed — `origin/main` unchanged since the last refresh.

## check.fix — 2026-10-27 (F3–F5, merge re-check)

B's merge attempt on rejected head `80975a38d` (base `713182777`) surfaced three fixture defects the configured merge_checks caught. All were A-reserved test-expectation corrections, done inline — no worker needed (corrections of fixture assumptions are reserved to A).

**Reproduced red on the rejected head (B's commands):**
- `check merge-red-hook-fixtures: 1 …check-merge-red-hook-fixtures-1793146210958-148686.log` — F3 `BUILD_RECORD_INVALID` + F4 `unresolved` (25 pass / 2 fail).
- `check merge-red-package-log: 1 …check-merge-red-package-log-1793146215914-156848.log` — F5 `unresolved`.

**Repairs (one commit each, `Test-Change` trailers citing the merge red):**
- `8643cba6b` F3 — `seedNetwork` writes a schema-1.0.0 build record (all required fields, empty-sha256 input hashes, renderer 1.12.0) and copies the client-voice-spine `03-ia/sitemap.json` fixture; the chrome-migration loop calls `loadSitemap` unconditionally for packaged sites.
- `af105568f` F4 — `dispatch-outcome` "qualified blueprint handoff": artifact moved under `<manifestDir>/out/` and manifest `path` declared `u1.md` (Q1 output_dir-relative); item `path` untouched.
- `439a70c40` F5 — `package-log` manifest: `output_dir: '.'` (the OS-absolute scenario path resolved repo-absolute outside the repo root) and `path: site-design/manifest.json`; fingerprint and disposition asserts unchanged.

**Green on repaired head `439a70c40` (base unchanged `713182777`):**
- `check merge-red-hook-fixtures-fixed: 0 …-236673.log` — 27/27.
- `check merge-red-package-log-fixed: 0 …-237326.log` — 1/1.

Rejected run: command `bun test --timeout=30000 --isolate <upa + dispatch-outcome>` via run-with-checkout-guard and `bun test --isolate package-log.test.ts`, base `713182777`, head `80975a38d`, output above. Rerun: same commands, head `439a70c40`, green. Re-check scope is this repair diff (`80975a38d..439a70c40`); earlier proof stands for F1/F2.

## check.fix — 2026-10-28 (F6, merge attempt 4bb2eda3)

B's merge attempt rebased onto `26978b8a86` (applied top `724fd692b`); `framework:verify` ran red on one test: this leaf's criterion-1 case — upstream's `validateHomepageDirections` now refuses `kinds: {}`, so design-prep emitted a network-plan-only manifest.

**Reproduced red on the rejected head:** `check merge-red-directions-fixture: 1 …check-merge-red-directions-fixture-1793164145415-4172914.log` (5 pass / 1 fail; site unit absent).

**Repair:** `228519c31` — `seedNetwork` directions now carry a non-empty idea for each of the sitemap fixture's four page kinds (home, about, article, contact). A-reserved fixture correction; `Test-Change` trailer cites the merge red. No validator weakening, no assertion changes.

**Green on repaired head `228519c31` (base `26978b8a86`):** `check merge-red-directions-fixed: 0 …-4189017.log` — 6/6, 47 assertions.

Rejected run: `bun run framework:verify` under merge attempt `4bb2eda3`, base `26978b8a86`, head `724fd692b`; reproduction command `bun test --timeout=30000 --isolate ./.claude/hooks/tests/unit-path-authority.test.ts` via run-with-checkout-guard. Re-check scope: `724fd692b..228519c31`. F1–F5 proofs stand.
