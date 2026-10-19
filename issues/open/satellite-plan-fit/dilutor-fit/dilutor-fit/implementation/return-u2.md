# Return U2: eligible dilutor allocation

Commit: `0f90ace1f` (detached worktree /home/ivan/.akrogon/worktrees/framework/dilutor-fit-u2, one commit, no co-author).

## Changed files and reasons

1. `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts`
   - Added `allocateEligibleDilutors(pages, siteId, citations, dilutorRange, seed, now, eligibleBySlug)` beside `allocateDilutors`. Per-page count reuses `digestMod(page.slug + '|' + seed, max - min + 1) + min`; entries are `hashOrder(eligible, '', seed).slice(0, count)`; titles come from the citation pool with the same lookup pattern as the sibling; result validated with `validateDilutors` and refused as `SCHEMA_INVALID`.
   - Shortage refuses `LinkAllocatorError` code `INSUFFICIENT_AUTHORITIES` with `site_id`, `page`, `subject` (`page.subject ?? page.display_title`), `need`, `candidates`. A slug absent from `eligibleBySlug` is the same refusal with `candidates: 0`.
   - `AllocateSiteLinksArgs` gained optional `dilutors?: DilutorsFile`; `allocateSiteLinks` now returns `args.dilutors ?? allocateDilutors(...)` and validates whichever file it returns through `validateDilutors`.
   - `allocateDilutors` and `applyDilutorSwaps` untouched.

No test files edited.

## Tests run

- `akrogon run-check --name u2-typecheck -- bun run hooks:typecheck`
  `check u2-typecheck: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-plan-fit/dilutor-fit/dilutor-fit/implementation/check-u2-typecheck-1792343290795-87133.log`
- `akrogon run-check --name u2-link-allocator -- bun test ./.claude/skills/arch-plan-satellite-network/test/link-allocator.test.ts` — 25 pass, 0 fail
  `check u2-link-allocator: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-plan-fit/dilutor-fit/dilutor-fit/implementation/check-u2-link-allocator-1792343297738-90029.log`
- `akrogon run-check --name u2-dilutor-liveness -- bun test ./.claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts` — 12 pass, 0 fail
  `check u2-dilutor-liveness: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-plan-fit/dilutor-fit/dilutor-fit/implementation/check-u2-dilutor-liveness-1792343300916-91299.log`
- `akrogon run-check --name u2-dilutor-fit -- bun test ./.claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts` — red as expected
  `check u2-dilutor-fit: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-plan-fit/dilutor-fit/dilutor-fit/implementation/check-u2-dilutor-fit-1792343304169-92634.log`
  Failure text: `error: Cannot find module '../../arch-discover-providers/test/fit-helpers' from '.../.claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts'` (0 pass, 1 fail, 1 error). Boundary error (loader helper not landed), not an allocator error.
- `akrogon run-check --name u2-arch-plan-suite -- bun test ./.claude/skills/arch-plan-satellite-network/test/` — 151 pass, 1 error (same missing `fit-helpers` module), proves the rest of the skill is unaffected
  `check u2-arch-plan-suite: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-plan-fit/dilutor-fit/dilutor-fit/implementation/check-u2-arch-plan-suite-1792343323295-94971.log`
- Throwaway probe (deleted after use) against the real module, 8 citations, range 2-4, seed `seed-1`:
  - `alpha count 3 expected 3 order-ok true unique true subset true`
  - `beta count 2 expected 2 order-ok true unique true subset true`
  - `reused 1` (criterion 2 reuse across pages)
  - `shortage INSUFFICIENT_AUTHORITIES {"site_id":"site-1","page":"beta","subject":"Beta","need":2,"candidates":1}`
  - `missing-slug INSUFFICIENT_AUTHORITIES {"site_id":"site-lost","page":"beta","subject":"Beta","need":2,"candidates":0}`
  - `injected-verbatim true`; `default-path-pages alpha:3,beta:2`

## Known limitations

1. An eligible URL absent from `citations` has no title source. The citation lookup uses the same cast pattern as `allocateDilutors`, so such an entry would surface as a TypeError rather than a coded refusal. Reachable only if the caller hands eligibility for URLs it did not take from the citations pool, which the binding-hash loader prevents.
2. `allocateSiteLinks` validates the injected file and the internally drawn file at the same call site, so the legacy path now runs `validateDilutors` twice. Cost only; output unchanged.

## Unverified criteria

1. Criterion 2 end-to-end (real `runPlan` halt) is unverified: `dilutor-fit.test.ts` cannot load until `arch-discover-providers/test/fit-helpers` lands. The refusal shape is covered by the probe above instead.
2. Criterion 4's "byte-identical when absent" is verified by the green `link-allocator.test.ts` determinism and draw tests plus the probe's default path, not by a fresh diff of pre/post output documents.
