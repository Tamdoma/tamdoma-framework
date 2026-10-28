# Implementation report: directions-revalidation

Base: `4d6c1ff7f2976a467c036b3fe9afc8ec6ab3a56c` (origin/main, both refreshes no-op). Head: `0eadc20be`.

## Commits (branch order)

- `775a0979a` test commit (plan.synthesis): three revalidation cases + fixture sitemap repair in `design-prep.test.ts`.
- `3a2620ea1` U1 (worker `0ce0b4267`): `check-homepage-directions.ts` exports `validateHomepageDirections` (collected bare violations, zero I/O); CLI body under `import.meta.main`, identical refusals.
- `4713efb81` U3 (worker `b8ffde594`): `network-plan.md` optional `directions_violations` input + repair-mode section; `SKILL.md` use-when "absent or invalid".
- `0eadc20be` U2 (worker `e5598af62`): `design-prep.ts` imports the validator; absent/invalid share `emitPlanOnly(violations?)`; `planHandoff` adds `inputs.directions_violations`, spec adds `violations`; `directionBySiteId` fed by validated output; `direction`/`kinds` fallbacks deleted; header sentence updated.

All worker worktrees removed.

## Changed files and reasons

- `scripts/check-homepage-directions.ts` — D1/D2: one pure validator, bare violation strings, callers own I/O.
- `scripts/design-prep.ts` — D3/D4: revalidate existing file; invalid → plan-only with `directions_violations`; `kinds`/`direction` only from validated directions.
- `subroutines/units/network-plan.md`, `SKILL.md` — D5: repair contract.
- `test/design-prep.test.ts` — planned criterion tests + fixture repair (D6).

## Proofs

- `check homepage-design-suite: 0 implementation/check-homepage-design-suite-1793131944596-923430.log` — 49/49 pass on committed head `0eadc20be` (`bun test --isolate ./.claude/skills/design-satellite-homepage/test/`), covering C1–C4: the invalid-file fixture emits `network-plan.json` only with `directions_violations`; the valid fixture emits site specs with verbatim `kinds`/`direction`; prep's carried list equals the CLI's reported list.
- `akrogon verify` on `0eadc20be`: **green** (fresh checkout; `cheap` incl. `skills:typecheck` over both scripts + the full cheap check set).
- Worker-level: U1 `homepage-directions.test.ts` 11/11 + tsc 0 errors; U2 `design-prep.test.ts` 15/15, full dir 49/49, tsc 0 errors.

## Decision → condition evidence

- D3 no-site-handoffs: T1 asserts `handoffs == ["network-plan.json"]` including a planted stale `site-1.json` being pruned.
- D4 kinds-only-from-file: T2 asserts verbatim deep-equal; planning-era deliberate break (`kinds: {}`) went red, log `implementation/check-c2c4-break-empty-kinds-1793130953257-641809.log`.
- D1/D3 full-list parity: T3's two-violation fixture pins collection and gate/prep equality.

## Known limitations

- `design-attempt-identity` is unmerged, so the plan handoff keeps `homepage-design-<net>-plan-1` — the design's stated "Open for the plan" fallback; criteria hold either way.
- Violations list collects all failures (not fail-fast); CLI prints every violation instead of stopping at the first — deliberate per D1.
- Unverified criteria: none.

## check.fix — merge repair (2026-10-27)

Rejected run: `akrogon verify --attempt c4c1dd33-1798-4a36-a109-67b69beadf4d` exit 1 on rejected head `ee924bef7`, base `1fc2ba49` — `bun run framework:verify` core stage; log `implementation/check-verify-1793138330773-2331096.log`. Finding: main's five-kind `SITEMAP_PAGES` fixture vs the leaf's directions validator left `writeDirections` (`design-prep.test.ts`) and `runDesignPrep` (`chrome-gate.test.ts`) producing invalid files.

Reproductions on `ee924bef7` (both red, kept):
- `check repro-design-prep: 1 implementation/check-repro-design-prep-1793138523496-2751762.log` — 17 fails incl. ENOENT/expect chains from plan-only output.
- `check repro-chrome-gate: 1 implementation/check-repro-chrome-gate-1793138531540-2757182.log` — ENOENT `renderer-upgrade.json` at :385.

Repair (delegated wave 1, two disjoint paths):
- `c1a77d228` (worker `80a725067`, brief-4): `writeDirections` derives kinds from each site's sitemap pages via `ideaMap`; valid-file test deep-equals the written file and sitemap-kind keys; non-string and parity fixtures give all-but-`about` kinds keeping the two-violation pins. `Test-Change:` trailer cites the merge reject.
- `1a5b8e8b5` (worker `76d8cc4be`, brief-5): `runDesignPrep` reads each site's written `03-ia/sitemap.json` for kinds, per-site distinct direction/ideas. `Test-Change:` trailer.

Reruns on repair head `1a5b8e8b5` (base `1fc2ba49`, unchanged):
- `check repair-design-prep-suite: 0 implementation/check-repair-design-prep-suite-1793138822039-2808838.log` — 24/24.
- `check repair-chrome-gate: 0 implementation/check-repair-chrome-gate-1793138825823-2809759.log` — 17/17.
- `check repair-homepage-suite: 0 implementation/check-repair-homepage-suite-1793138839040-2810531.log` — 59/59 (includes B's validator reproduction and all criterion tests).
- `akrogon verify` on `1a5b8e8b5`: green.

Both fixture repairs keep every existing assertion; only fixture inputs and the two revalidation expectations named in the handoff changed. Both worker worktrees removed.
