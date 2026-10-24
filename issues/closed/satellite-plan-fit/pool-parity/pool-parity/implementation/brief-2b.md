# Worker brief 2b: finish U2 — readable-outbound-links e2e fixture (remainder)

## 1. Goal

One caller remains red from the U2 pass: `.claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts`. Its sandbox builds pools over a network config that contains a `review_or_comparison` site, but its `provider-observations.json` produces only a 3-provider dossier and the new parity gate correctly refuses the draw (`PROVIDER_POOL_TOO_SMALL`, `provider_review` needs 5–8). Make the fixture's provider dossier satisfy the draw and restore the whole test to green. Verified against a probe: with an 8-provider dossier written before the pools build, the pools build exits 0 and both sites draw.

## 2. Numbered acceptance criteria

1. `bun test ./.claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts` passes fully.
2. `provider-observations.json` gains synthetic, clearly-labelled provider entries (5+ more non-client providers so the dossier holds at least 8): clone the `Valley Comfort` observation shape with new names, rating/review values strictly below the client's best, valid `source_url`/`observed_at`, and non-null `google_business_profile` (the test asserts `providers.every(p => p.google_business_profile !== null)`). Only additions — existing entries unchanged.
3. In `readable-outbound-links-e2e.test.ts` AC5.1: `buildProviders` call moves BEFORE `buildPoolsMain` (real pipeline order), `minProviders: 8`, `providers.json` written before the pools build. The `ranking.order` assertion lists all 8 names sorted with the client (`Sunrise Air`) first: `expect(geography.ranking.order).toEqual(['Sunrise Air', <the 7 others in dossier order]>)` — derive the expected order from the built dossier, don't guess; the assertion must compare against the literal list.
4. `readBrief(TOPN_SLUG).provider_context` must still `toEqual(geography)` — update the checked-in `briefs/best-tucson-hvac.json` `provider_context` block to match the new 8-provider `dossier.geographies[0]` exactly (regenerate it from the built dossier, don't hand-transcribe). Keep every other brief field byte-identical.
5. The pools `--check` in that test: `writeAllEligible` (from `../../arch-discover-providers/test/fit-helpers.ts`) is called after the pools build and before `buildPoolsMain --check`, with `ledgerPath` = the sandbox control ledger — the test already writes `ledger.json` with `update_cycles: null`, so the gate sees a fresh run and requires the artifact. Then `checkCode` stays `toBe(0)`.
6. Everything downstream stays green: assemble/verify/render steps, AC5.2 negatives (they mutate provider names like `Valley Comfort`, `Desert Peak Mechanical` — those names must still exist in the dossier).
7. `bun test ./.claude/skills/arch-discover-providers/test/pool-parity.test.ts` and `bun test ./.claude/skills/arch-discover-providers/test/build-pools.test.ts` still pass (regression guard).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts` `:257-460` — the AC5.1 test body and the provider assertions.
- `.claude/skills/write-satellite-content/test/fixtures/readable-outbound-links/provider-observations.json` — observation shape to clone.
- `.claude/skills/write-satellite-content/test/fixtures/readable-outbound-links/briefs/best-tucson-hvac.json` — `provider_context` to regenerate.
- `.claude/skills/arch-discover-providers/test/fit-helpers.ts` — `writeAllEligible(configPath, outputDir, ledgerPath, now)` signature.
- `.claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts` `buildInputs` — the providers-before-pools staging pattern.

## 4. Change list and needed interfaces

Owned paths:
- `.claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts`
- `.claude/skills/write-satellite-content/test/fixtures/readable-outbound-links/provider-observations.json`
- `.claude/skills/write-satellite-content/test/fixtures/readable-outbound-links/briefs/best-tucson-hvac.json`

Working base: your worktree HEAD already contains the landed U2 commit (88b1eda43) plus the D6 gate correction; the file already has the `await`s — you reorder and extend, not re-add.

## 5. Do-not, reasons and exceptions

- Do not edit `build-pools.ts`, `site-draws.ts`, `dilutor-fit.ts`, `pool-parity.test.ts`, or anything outside the three owned paths.
- Do not weaken assertions: `provider_context` must equal the real dossier geography, `checkCode` stays `toBe(0)`, `buildCode` stays `toBe(0)`.
- Do not change the client provider (`Sunrise Air` stays `order[0]`, strictly best evidence) or remove `Valley Comfort`/`Desert Peak Mechanical` (the AC5.2 negatives name them).
- Do not delete or rename fixture keys; additions only in `provider-observations.json`.

Restating: return a mismatch with evidence instead of changing scope or weakening the test; the only exception is a revised brief from A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` if `node_modules` absent; run the e2e test to capture the current red (`POOL_DRAWS_FAILED: site-1: PROVIDER_POOL_TOO_SMALL` or the await-only state).
2. Add 5+ synthetic provider observations (clone `Valley Comfort`'s shape, new names/GBP URLs, sub-client ratings).
3. In the test: move `buildProviders`/`providers.json` write above `buildPoolsMain`, `minProviders: 8`; update the `ranking.order` assertion to the new 8-name order; call `writeAllEligible` before the `--check`.
4. Regenerate `provider_context` in `briefs/best-tucson-hvac.json` from the built dossier (write a tiny throwaway bun script in `$TMPDIR` that prints `stableJsonForHash`/`JSON.stringify` of `dossier.geographies[0]` and paste it in — then delete the script).
5. Rerun the e2e test; then the two regression test files.
6. Commit: `test: widen rol-e2e provider dossier for the review draw` with `Test-Change:` trailers for the test file and both fixture files.

Advisory size: 3 files, under 40 turns.

## 7. Commands

- `bun test ./.claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts`
- `bun test ./.claude/skills/arch-discover-providers/test/pool-parity.test.ts`
- `bun test ./.claude/skills/arch-discover-providers/test/build-pools.test.ts`
- Keep output through `akrogon run-check --name <label> -- <cmd>`.

## 8. Done-when, evidence and report

All three commands green; diff limited to the three owned paths; commit id and trailers returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
