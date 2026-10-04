# Plan: test-cleanup-emdash

Debate off (`debate: "no"` in state.yaml); synthesized directly from brief and locked design. The design carries the operator-verbatim forks: verdict question (1a), exact-output rule (2a), replace-before-remove migration (3a), full-run `--no-exit-on-error` composition, and `merge_checks` barred from done-criteria.

## Decisions

- D1: Leaf owns all tracked files under `.claude/skills/dev-build-emdash/test/` and `.claude/skills/admin-emdash-fleet/test/` (42 test/spec files plus fixtures, helpers, recordings, `negative/`, `landing/`), the runners `run-gates.ts`, `spine.ts`, `verify-first-boot.ts`, `verify-client-acceptance.ts`, `verify-go-live.ts`, `verify-emdash-compare.ts`, `verify-content-fix-receipt.ts`, `run-*.ts` in `admin-emdash-fleet/scripts/` insofar as their tests are judged, and the `package.json` entries `test:emdash-fleet`, `test:emdash-conversion`, `test:emdash-content-fixes`, `test:emdash-launch`, `test:emdash-upgrade`, `test:e2e:emdash-conversion`.
- D2: `framework:verify:core` contains no step naming only emdash-group paths (grepped chain: every `test:*` step it names lives in other groups; `skills:typecheck` lists emdash files among many groups). Per the design's ownership rule no `framework:verify:core` step belongs to this leaf; `skills:typecheck` is a test-cleanup-shared step and stays untouched. `spine:emdash` is an operator runner script, not a test script; it is not rewritten by criterion 1 but may be re-registered only if the script list itself changes.
- D3: Every assertion/scenario gets exactly one verdict from the design's question — "if a real guarantee broke (required behavior, security, money/spend, data), would this check catch it?": keep (repair brittle wiring at the cheapest level), merge or replace (name the surviving or replacement proof; it lands and passes before the old check is removed), advisory (name who uses the signal), delete (protects no guarantee), open (missing evidence; keeps running unchanged). Slow, old, red or snapshot are never reasons. Expected answers never derive from the code under test.
- D4: Exact-output checks (`expect(stdout).toBe(...)`, snapshot or verbatim-string comparisons) block only for a named contract or consumer; otherwise they assert parsed fields/real output or go advisory. A re-record names the requirement that changed. `run-backup.test.ts` (admin-emdash-fleet) is the one file flagged by surface scan as verbatim-output-shaped; every unit re-checks its files for this pattern.
- D5: Runners that aggregate already meet criterion 3 (`run-gates.ts` prints every gate verdict then one summary; `verify-first-boot.ts` collects `findings` across checks 1–6; `bun test` names every failing file). No runner change is expected to be required; each unit still audits its own runners and only if one stops at its own first failure is it fixed to report all independent failures and exit non-zero. `spine.ts` is stage-ordered (later stages need earlier output) so stop-at-first-failed-stage is a dependency, not a suppressed failure: the criterion-3 proof uses `run-gates`, the group's independent-case runner.
- D6: Criterion-3 proof: add a case to `test/gates/run-gates.test.ts` — copy `fixtures/crawl-pass`, break two independent gates (e.g. delete `dist-emdash/404.html` and corrupt `sitemap.xml`), assert exit 1 and stdout names both `default-404: FAIL` and `sitemap-emdash: FAIL`. If the audit in D5 finds another changed runner, the same two-failure proof is added to that runner's test file instead of or in addition to run-gates.
- D7: `e2e.spec.ts` (Playwright) stays a blocking scenario by default: it proves the real conversion chain end-to-end (build, serve, admin UI labels in Croatian, go-live). Its `bun test` skip is intentional (Playwright cannot register under Bun; `test:emdash-conversion` runs `bun test` on the dir). `test:e2e:emdash-conversion` needs a Playwright install; if the local run is broken it is repaired at the cheapest level or the scenario's verdict becomes open, never silently dropped.
- D8: Mixed files split at the smallest natural grouping (file's own subject folder: `test/unit/`, `test/gates/`, or new `test/<subject>.split-name.test.ts`). Fixture dirs shared by split parts move into the surviving part's nearest shared parent or stay under `test/fixtures/`; every move is recorded in the old-to-new mapping table.
- D9: Verdict table format (one row per assertion or scenario; a group of assertions with identical verdict+evidence may share one row naming the `it()` range): `| file | check | verdict | evidence | proof |` — `check` names the `it()`/`test()` title or code path; `evidence` names the real guarantee or the missing one; `proof` holds the command and seeded break, or the advisory user, or `open: <what evidence is missing>`. Old-to-new mapping table: `| old check | new proof | proof lands | old removed |`. Both tables live in the implementation report (`implementation/` under the leaf folder; one subreport per wave unit, assembled into `implementation/report.md` by the assembly unit).
- D10: Seeded breaks are source mutations, not test deletions: e.g. neuter `assertLogoContrast` to always pass, drop `default-404` from `verification-gates.json`, make `backup-store` skip the manifest write. Each unit's report names the exact break and the failing-then-passing output.
- D11: This is a slow-run leaf (`spine.test.ts` two cases at ~1–6 min wall each; `run-gates.test.ts` ~120 s timeouts; first-boot/go-live suites are recorded-replay heavy). Restart boundaries: per test file — each file is independently runnable (`bun test ./<file>`) so a pass rerun after interruption resumes file-by-file; unit order inside a wave is free.
- D12: SKILL.md line budget (`scan-skill-shape.ts:410-419`) is held per the locked design: it keeps running unchanged, no verdict needed.
- D13: No credential or env check: the group's tests run local fixtures, recordings and a local dev-bypass server; `akrogon status` shows no `Missing:` entries; the e2e token is generated locally inside the spec.

## Read-first

- `package.json` scripts block (`test:emdash-*`, `skills:typecheck`, `framework:verify:core` chain) — area-script ownership and scope.
- `.claude/skills/dev-build-emdash/scripts/run-gates.ts` and `test/gates/run-gates.test.ts` — the two-failure aggregation proof target (D6) and its fixtures under `test/gates/fixtures/`.
- `.claude/skills/dev-build-emdash/scripts/spine.ts` header comment + `SPINE_STAGES` and `test/spine.test.ts` — stage-order dependency (D5) and slow-run boundary (D11).
- `.claude/skills/dev-build-emdash/scripts/verify-first-boot.ts` `verifyFirstBoot` findings loop (:130-156) — aggregation already present (D5).
- `.claude/skills/dev-build-emdash/test/helpers/index.ts` — `copyFixture` scratch rules (refuses in-git scratch; lessons 2026-09-30 git-fixture-temp-parent).
- `.claude/skills/dev-build-emdash/test/e2e.spec.ts` header + `underBun` skip — Playwright-vs-bun test split (D7).
- `.claude/skills/admin-emdash-fleet/test/helpers/fake-runner.ts` — shared spawn fake used across fleet tests.
- `learnings/LESSONS.md` — relevant rows: `as unknown` casts on fixtures (2026-09-18), spec-root bare blueprint name (2026-09-29), fixture temp parent (2026-09-30).
- `issues/open/verify-gate/test-cleanup-emdash/design.md` — locked forks and standing design (authoritative over this plan on conflict).

## Interfaces

No code interface changes expected. The report contract is:

```md
| file | check | verdict | evidence | proof |
| old check | new proof | proof lands | old removed |
```

`verdict` ∈ `keep | merge | replace | advisory | delete | open`. `proof` cites a `bun test`/`bun run` command plus the seeded break description for criterion 2, or `user: <who>` for advisory, or `missing: <evidence>` for open.

## Notes for review

- The brief's "every `framework:verify:core` step in the emdash group" resolves to zero steps by the design's ownership rule (D2); the leaf's blocking surface is the six `test:emdash-*`/`test:e2e:` area scripts plus the retained tests under them. If reviewers read criterion 1 as including `spine:emdash`, note `spine:emdash` spins up a real local EmDash chain and is not a "run alone exits 0" candidate; the plan treats it as operator tooling, not an area test script.
- `package.json` overlap with the other five test-cleanup leaves (all editing the same scripts block) is rebase work per the locked design, not a dependency.
- `test:motion-coverage` names `dev-build-astro` and `dev-create-pitch` paths only — not this group. `test:cf-workers-deploy` tests `emdash-profile.ts` but the whole step is owned by dev-cf-workers-deploy's group.

## Implementation notes

- 2026-10-03 (implement start): `landing/` fixture tree belongs to `conversion-a` (consumed by `build-seed.test.ts`, `write-profile.test.ts`, `fixture-structure.test.ts`, all in that unit), not `routes-content` as first tabled; `fixtures/upgrade/` belongs to `upgrade-misc` (`upgrade.test.ts`). Table below updated.
- 2026-10-03: each wave unit writes its subreport to the worker worktree at `implementation/<unit>.md` under the leaf worktree path; A copies it to the authoritative `implementation/` folder after cherry-pick (worktree files are branch-tracked; issue artifacts live in the registered checkout). Subreports are committed inside the worktree under `.claude/skills/<skill>/test/`? No — worktree commits contain only tracked repo files; the subreport is returned in the worker's report text and written to `<leaf>/implementation/<unit>.md` by A.
- 2026-10-03: `AKROGON_BASE` resolves to `23fe386316be7f45e4d79e3eb171c936653a109c` (merge-base HEAD↔origin/main at leaf start). Worker `test_changed`: `AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c && bun run hooks:parity && bun run contracts:verify`.

## Checklist

Wave 1 — independent judgment units, ≤3, disjoint paths:

| Unit | Owns | Shared test resource | Must land first |
|------|------|----------------------|-----------------|
| `fleet-core` | `admin-emdash-fleet/test/{fleet,fleet-lock,health-checks,health-rules}.test.ts` + `fixtures/health/` | `helpers/fake-runner.ts` (read-only) | — |
| `fleet-ops` | `admin-emdash-fleet/test/{alert-test,backup-site,backup-store,export-tool,restore-drill,run-backup,run-health}.test.ts` + `fixtures/{builds.json,deployments.json,export-raw.sql,README.md}` | `helpers/fake-runner.ts` (read-only) | — |
| `fleet-install` | `admin-emdash-fleet/test/{plan-watch,register,schedule-install,setup,watch-install}.test.ts` + `helpers/fake-runner.ts` edits if needed | `helpers/fake-runner.ts` | — |

Wave 2 — independent judgment units, ≤3, disjoint paths:

| Unit | Owns | Shared test resource | Must land first |
|------|------|----------------------|-----------------|
| `conversion-a` | `dev-build-emdash/test/{write-profile,import,build-seed,fixture-structure,simple-banner}.test.ts` + `negative/{build-seed,import,write-profile}/` + `fixture/` + `fixture-simple-banner/` + `landing/` | `helpers/` (read-only) | — |
| `conversion-b` | `dev-build-emdash/test/{fill-local,contrast,crawl-compare,export,markdown-roundtrip,removal-persistence}.test.ts` + `unit/` + `negative/logo-contrast-low/` | `helpers/` (read-only) | — |
| `launch-a` | `dev-build-emdash/test/{launch-preflight,launch-sequence,first-boot,go-live-checks,client-acceptance}.test.ts` + `recordings/` | `recordings/emdash-launch/` shared by spine and launch tests (read-only) | — |

Wave 3 — independent judgment units, ≤3, disjoint paths:

| Unit | Owns | Shared test resource | Must land first |
|------|------|----------------------|-----------------|
| `routes-content` | `dev-build-emdash/test/{content-update,content-update-lock,content-fix-flow,served-page-proof,route-cli,route-fidelity,verify-emdash-compare,overlap-deploy-core}.test.ts` | none | — |
| `gates-spine` | `dev-build-emdash/test/gates/**`, `test/spine.test.ts`, `test/e2e.spec.ts` + the D6 two-failure case; audits `run-gates.ts`, `spine.ts`, `verify-first-boot.ts` aggregation | gates fixtures (copied to scratch per test) | — |
| `upgrade-misc` | `dev-build-emdash/test/upgrade.test.ts` + `fixtures/upgrade/` + `helpers/index.ts`, `helpers/content-fixture.ts` verdicts + any file splits orphaned by waves 1–3 | none | — |

Wave 4 — assembly (single unit; needs waves 1–3 landed):

| Unit | Owns |
|------|------|
| `assembly` | `package.json` emdash script entries (D1 list only), `implementation/report.md` merging unit subreports into the verdict + mapping tables, doc check line |

## Verification

| Criterion | Proof command | Catches | Size | Rerun trigger |
|-----------|---------------|---------|------|---------------|
| 1 (area scripts exit 0 alone) | `bun test ./.claude/skills/admin-emdash-fleet/test` ; `bun test ./.claude/skills/dev-build-emdash/test/` ; `bun test <emdash-launch file list>` ; `bun test ./.claude/skills/dev-build-emdash/test/upgrade.test.ts` ; `bun run test:emdash-content-fixes` ; `bun run test:e2e:emdash-conversion` (Playwright present) | Broken suite wiring, skipped-but-red files, renamed scripts | minutes (spine/e2e) | Any test or script edit |
| 2 (every removed/replaced/advisory check has a failing-then-passing proof) | Per-row `bun test ./<file>` before removal (red on seeded source break) then after; recorded in `implementation/report.md` mapping table | Deleting a check that was the only net for a real guarantee | minutes per row | Each verdict row |
| 3 (changed runners name both failures) | `bun test ./.claude/skills/dev-build-emdash/test/gates/run-gates.test.ts` — new two-broken-gates case asserts both `default-404: FAIL` and `sitemap-emdash: FAIL` plus exit 1 | First-failure masking in `run-gates` (and any runner a unit changes) | minutes | Runner or test edit |
| 4 | `bun run contracts:verify && bun run hooks:parity` | Repo contract and parity regressions | minutes | Final state, per checks config |

Slow-run restart boundary: each `bun test ./<file>` is an independent re-runnable step; the plan names no whole-suite rerun requirement beyond the six area-script proofs.
