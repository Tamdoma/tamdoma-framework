# Implementation report — provider-ranking-contract

## Summary

The provider ranking-evidence rule now lives in one file:
`.claude/skills/_shared/libraries/provider-ranking.ts`. All three scripts
evaluate dossiers through `checkProviderRanking` and keep their own refusal
envelopes. The dossier a real producer writes with an unrated competitor now
flows prep → assemble → finalize → verify → render end to end (report #584).

## Refreshes

- Start: base `d41fd0ce3f`, head `75fdeca7cb` → rebased onto
  `origin/main 47184b4e6e`, head became `75fdeca7cb` (fast replay, no
  conflict).
- End: `origin/main` moved to `cd21483bd5` mid-pass; rebase replayed all 8
  commits. One conflict in `verify-network.test.ts` (upstream added a
  `page-brief-construction` describe + a `writeDirectionForSite` import at
  the same file end where this leaf appends its chain describe). Resolved
  keeping both describes; the upstream import collision surfaced only later
  as a biome `noRedeclare` error and was fixed by dropping this leaf's
  duplicate import (commit `82dbcb943`). Final base `cd21483bd5`, head
  `82dbcb9436f`.

## Waves and units (delegated, `implement: subagents`)

| Unit | File | Worktree | Worker commit | Lane cherry-pick | Result |
|------|------|----------|---------------|------------------|--------|
| U1 | `.claude/skills/_shared/libraries/provider-ranking.ts` | `-u1` | `ec3794930d` | `ce8ecce531` (pre-refresh `f8bb345560`) | green |
| U2 | `arch-discover-providers/scripts/build-providers.ts` | `-u2` | `4a59e92d0d` | `cd6e91f49e` (pre-refresh `ad211f851a`) | green |
| U3 | `arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` | `-u3` | `e0bb4f01f0` | `a61be5679e` (pre-refresh `c08aa8c709`) | green |
| U4 | `write-satellite-content/scripts/content-weaver-contract.ts` | `-u4` | `6cf53af7da` | `155548a37d` (pre-refresh `684acc0ab1`) | green |

Wave 1 held U1 alone (prerequisite for all rewires). Wave 2 ran U2+U3+U4 in
parallel — disjoint owned paths, each worker ran only its targeted files.
All four worktrees removed after landing. Paid-command count per unit: 0
(workers ran only bun test); total paid calls this pass: 0.

## Changed files and reasons

- `.claude/skills/_shared/libraries/provider-ranking.ts` (new, 92 lines) —
  `RankingProviderLike`/`RankingEvidenceEntry`/`RankingLike`,
  `rankableProviderNames` (producer's `expectedEvidenceProviders` verbatim),
  `compareRanked` (verbatim), `checkProviderRanking` returning a reason
  string or null. Check order: unknown → duplicate (per-entry loop),
  membership, non-finite, order-duplicates, permutation, sorted-equality.
- `.claude/skills/arch-discover-providers/scripts/build-providers.ts`
  (+3/−50) — deleted local copies; `validateProviders` calls the shared
  check and throws `schemaInvalid(`${city}: ${violation}`)`;
  `rankGeography`/`rankWithOverride` use the imported `compareRanked`.
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts`
  (+4/−19) — `nullCriterion`/membership/`sortedByValue` block replaced by
  the shared check → `SitemapGenerationError('PROVIDERS_SCHEMA_INVALID',
  { reason })`. Drawable filter, `nullCriterionAllowed` refusals
  (byte-identical reasons), permutation/client/pool checks kept verbatim.
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`
  (+3/−15) — membership + monotone blocks replaced by the shared check →
  `providersInvalid(\`geography ${city} ${reason}\`)`. Shape checks,
  permutation check and `resolveBinding` untouched.

Test-file corrections by A under the wrong-expectation exception (both with
`Test-Change:` trailers, product untouched):

- `d006bf4fd7` — `provider-contract.test.ts`: the forced-violation leg
  expected the reason in the throw message but `SitemapGenerationError`
  carries it in `details.reason`; and bun 1.4.4 `mock.module` stubs survive
  `mock.restore()` and re-registration, leaking 'forced violation' into the
  following test — replaced with `spyOn(providerRanking,
  'checkProviderRanking')` + `mockRestore()` (plan D9's recorded fallback).
- `6e80eddbdf` — `verify-network.test.ts`: `previousCwd` was captured after
  `activateRunRoot` already chdir'd into the tmp repo, so the finally
  restored cwd to the tmp root and afterAll deletion left `process.cwd()`
  dead for files running after (ENOENT uv_cwd in batch runs). Capture moved
  before activation.
- `82dbcb943` — dropped the duplicate `writeDirectionForSite` import
  (upstream `aee49d0ee6` added its own; biome `noRedeclare` error).

## Proof results (final head `82dbcb9436f`, base `cd21483bd5`)

- `bun test ./.claude/skills/_shared/libraries/provider-ranking.test.ts
  ./.claude/skills/arch-differentiate-satellite-anatomy/test/provider-contract.test.ts
  ./.claude/skills/arch-differentiate-satellite-anatomy/test/maps-read.test.ts
  ./.claude/skills/arch-discover-providers/test/build-providers.test.ts
  ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts
  ./.claude/skills/write-satellite-content/test/assemble-page.test.ts
  ./.claude/skills/write-satellite-content/test/verify-network.test.ts
  ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts
  ./.claude/skills/write-satellite-content/test/review-page-contracts.test.ts`
  → **525 pass, 0 fail** on head `6e80eddbdf` (pre-import-fix head; the
  import removal was re-proven by the verify below).
- Chain test `unrated competitor flows dossier -> prep -> assembly ->
  verification -> render` green on head `6e80eddbdf` — prep wrote
  `ranked_window {start:8,length:5}`, assembly `ASSEMBLY_OK`, verify exit 0,
  render produced `ol[start=8]` item 5 = `Aurora Budget Plumbing` with no
  digit and JSON-LD `"position":12,"name":"Aurora Budget Plumbing"`.
- Single-definition check (criterion 2): `checkProviderRanking(` appears at
  exactly one call site per script — build-providers.ts:249,
  generate-sitemap.ts:493, content-weaver-contract.ts:601 — plus its
  definition; `compareRanked` defined only in provider-ranking.ts;
  `sortedByValue`/`expectedEvidenceProviders`/`orderedValues`/
  `missing evidence entry` gone from all three scripts.
- `bun run hooks:typecheck` → clean on head `6e80eddbdf`.
- `akrogon run-check --name cheap-rerun -- sh -c '…bun run
  framework:verify:cheap'` → exit 1 on the pre-import-fix head solely on
  the `noRedeclare` lint error; fixed by `82dbcb943`, after which
  `akrogon verify` ran the full cheap suite on the committed head →
  **green** (`verify leaf 82dbcb9436fa…: green`), receipt written.
- Worker run-check receipts: `check u1-lib: 0`, `check u2-producer: 0`
  (71/71), `check u3-sitemap: 0` (maps-read 4/4 + sitemap legs of
  provider-contract green), `check u4-loader: 0` (77/77),
  `check u4-assemble: 0` (121/121); U4 also reported the chain test green
  end to end in its worktree.

## Preserved behaviors (criterion 6)

- `no_listing` providers still never draw: chain test renders the unrated
  competitor only inside its dossier window position, never as a page or
  listed rating (item 5 text has no digit).
- `null google_rating under google_rating criterion` reason asserted
  byte-equal in `provider-contract.test.ts` T6 — green.
- `CLIENT_NOT_RANKABLE` for an unrated client asserted in
  `build-providers.test.ts` — green.
- `resolveBinding` untouched: `assemble-page.test.ts` unrated-provider
  rating-refusal describe green (3/3).

## Known limitations

- `provider-contract.test.ts` lazy-imports the shared module so the file
  still loads while the module is absent; on a tree without the module the
  shared-check test fails rather than skips — intentional per plan.
- `mock.module` on this module is unusable in bun 1.4.4 (stubs persist);
  `spyOn` is the working seam, recorded in the test comment.

## Unverified criteria

None. All seven done-criteria have green proof on the committed head.

## check.fix repair — 2026-11-11

Rejected merge attempt `74641598-c3a4-4ed7-821e-85c0dd0b2656`: configured
`bun run framework:verify` went red on `verify-aliases > framework:verify
closure preserves fast steps…` — `"unwired": [".claude/skills/_shared/
libraries/provider-ranking.test.ts"]` (rejected head `82dbcb9436`, base
`cd21483bd5`; recorded in review-B.md F1 and its merge log
`implementation/check-verify-1794407041486-2254028.log`).

- Reproducing command (B's recorded narrow form):
  `akrogon run-check --name provider-ranking-wiring -- env
  AKROGON_BASE=cd21483bd5e9c9affb12f3e38b39662bf426ef69 bun test --isolate
  ./.claude/hooks/tests/verify-aliases.test.ts`
  - Red on rejected head `82dbcb9436`: `check provider-ranking-wiring: 1`
    (`check-provider-ranking-wiring-1794407190976-3044373.log`).
  - Green after repair on `7220808942`: `check provider-ranking-wiring: 0`
    (`check-provider-ranking-wiring-1794407197491-3050978.log`).
- Repair (commit `7220808942`): `test:satellite-content` now also runs
  `./.claude/skills/_shared/libraries/provider-ranking.test.ts`, beside the
  sibling shared library `ranked-window.test.ts` it already carried. Suite
  rerun: `bun run test:satellite-content` → 822 pass / 0 fail (805 + 17 new).
  Proof-command correction record under the plan.synthesis rule: the
  criterion commands in plan.md are unchanged — every planned command still
  names the same test files; the repair only wires the new file into merge
  coverage, and equivalence is that `test:satellite-content` is the suite
  `framework:verify` reaches for shared satellite-content library tests
  (its `ranked-window.test.ts` precedent).
- `akrogon verify` on `7220808942` → green, receipt written.
- Refresh: `git fetch` + rebase onto `origin/main` — already current at
  `cd21483bd5`, no-op.
