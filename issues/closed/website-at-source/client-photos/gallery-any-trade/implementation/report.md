# Implementation report — gallery-any-trade

Base: `f51388f168824a34a11b912df7ddbb784323cbc9` (refresh onto `origin/main` at pass start; prior env base `29664536f5` pre-refresh). Committed head: `565416ffc9` (trailer-citation commit on top of `c426298bef`; verify receipt ran on `c426298bef`, which the trailer commit does not alter).

Mode: `subagents`, one wave of 3 units (disjoint paths, no shared test resource), workers on detached worktrees at `8d6a2ab0d1` (planning test commits landed on lane). Commits cherry-picked: `e698829d4d` (U1), `234d44fc09` (U2), `c426298bef` (U3). All worker worktrees removed.

## Changed files and reasons

### Test commits (landed at plan.synthesis)

- `62299dfc70` — coverage fixtures `plb-pest-control-positive/`, `plb-no-industry-positive/` added; `plb-cleaning-negative-industry/` renamed to `plb-cleaning-positive-gallery/` with expected `["comp-section-client-gallery"]`; `runFixture` registry + `FixtureResult.negative` wiring; fixture README; `positive-local-business` fed by `images[]`; `aggregation.test.ts` second seed → `framing-literal-negative`. Red at landing (3 FAILs on coverage), intentional.
- `8d6a2ab0d1` — trailer-citation commit for the renamed fixture's old paths.

### Product commits (worker wave)

- `e698829d4d` (U1, worker `3733169add`):
  - `verify-local-business-coverage.ts` — `Handoff.inputs.industry` → optional; `localBusinessIndustries` set deleted; `industrySatisfied(row, industry)` added (non-`Any` trigger requires string industry matching a full trigger token); `rowIsSatisfied` per-row.
  - `kit/contracts.md` — gallery Industry Trigger cell `Any`; preamble + Classifier rules rewritten per-row.
  - `subroutines/analysis/gap-analysis.md` — Step 3.7 industry exit narrowed to the grid row, per-row evaluation bullet; frontmatter + Input-table `industry` descriptions.
  - `design-create-components/SKILL.md` — `business_scope`/`industry` frontmatter descriptions.
- `234d44fc09` (U2, worker `9bfca4231a`):
  - `verify-canonical-section-coherence-fixtures.js` — `validatePathSafety` + call deleted (scanned only `mediaSource.manifest_path`); client-gallery `mediaSource`/`CANONICAL_MEDIA_MANIFEST_EMPTY` conditional deleted; four media fixture names dropped.
  - Fixtures — `media-empty-negative`, `unsafe-manifest-{path,external-url,public-path}-negative` deleted; dead `mediaManifests` key removed from `framing-{missing,literal,unresolved}`, `links-empty`, `positive-framing-no-eyebrow`.
  - `design-create-compositions/kit/contracts.md` — `mediaSource` optional-field bullet deleted; rule 4 mention and rule 13 clause removed.
  - `composition-validator.md` — Gate 3 scan/bullet, Gate 4 item 10 (renumbered), Gate 9 item 1 (renumbered).
  - `composition-slot-audit.md` — `or mediaSource.manifest_path` removed from path-safety bullet.
  - `_shared/schemas/section-shape-contract.{ts,md}` — `allows_absent_when` → "absent when the pool holds no client photo".
  - `client-gallery.md` — rewritten for `images[]` feed (Purpose, Prop Interface, Example, Verifiers, Migration Note); `PhotoManifest` dropped.
- `c426298bef` (U3, worker `268803d065`): `extract-unit-specs.md` Step 2.6c precondition split per section; YAML blocks and projection sentence verbatim.
- `565416ffc9` — trailer-only commit citing the `verify-local-business-coverage.ts` recorded-path change for the phase-move guard.

## Commands run and results

Criterion proofs on committed head `c426298bef`:

- `check local-business-coverage: 0 implementation/check-local-business-coverage-1795493603135-3139886.log` — all fixtures PASS incl. pest-control/no-industry/cleaning → `comp-section-client-gallery` only; aggregation 3 pass. C1 proven.
- `check canonical-section-coherence: 0 implementation/check-canonical-section-coherence-1795493604809-3152761.log` — `positive-local-business` PASS on `images[]`; aggregation 2 pass. C3 proven.
- `check contracts-verify: 0 implementation/check-contracts-verify-1795493607164-3163342.log` — exit 0; warnings are pre-existing backlink-fixture `outputs_written` notices, unrelated.
- `verify cheap: 0 implementation/check-cheap-1795493636460-3176337.log` — `akrogon verify` fresh-checkout receipt, `verify leaf c426298bef...: green`.
- C2 (model-choice per plan): prose step read by reviewing seat — `write-content/subroutines/prep/extract-unit-specs.md` Step 2.6c now gates `client-gallery` on scope+SERVICE only; no executable proof exists by design.

Planning-pass reds kept under `implementation/`: `check-coverage-fixtures-red-*.log` (3 FAIL), `check-coherence-mediasource-red-*.log` (PATH_SAFETY on stale `mediaSource` key).

## Checks

- `checks.cheap`: green (verify receipt above). `merge_checks`: none run — land owns them.

## Known limitations

- `grep -rn "mediaSource" .claude/skills/` shows only `mediaSourceRoot` in `dev-build-astro/test/offer-scoping/run-fixtures.ts` — unrelated variable name, deliberately left.
- Committed recordings under `.claude/hooks/tests/fixtures/` still mention `mediaSource` per design B G2 (kept as recorded).
- C2 writer emission on real runs unproven by design (prose step; model-choice reading).

## Unverified criteria

None — all three done-criteria carry green proof or their stated proof form on the committed head.

## check.fix (F4 repair)

Review B's F4 handed to A: the coherence fixture runner accepted malformed `images[]` entries, and no proof exercised gallery image validation.

- `71f1780d17` adds `validateImagesStructure` + `unsafeMediaPath` to `verify-canonical-section-coherence-fixtures.js` (mirrors Gate 4 item 8 and Gate 3 path-safety) and registers three negative fixtures: `images-malformed-negative` (numeric slot → `IMAGES_STRUCTURE`), `images-unsafe-path-negative` (traversal path → `PATH_SAFETY`), `images-duplicate-slot-negative` (`IMAGES_DUPLICATE_SLOT`).
- Red A: validation call disabled → all three new cases fail (`check fixf4-images-validation-break: 1 /implementation/check-fixf4-images-validation-break-1795494258448-483362.log`).
- Red B: temporary restore of the deleted `mediaSource` reader + temporary `mediaSource` marker on `positive-local-business` → the valid image-fed gallery fails (`check fixf4-legacy-reader-break: 1 /implementation/check-fixf4-legacy-reader-break-1795494263431-489606.log`). Temporary changes reverted; no `mediaSource` key or reader is committed.
- Fresh green on the repair head: `check canonical-section-coherence: 0 /implementation/check-canonical-section-coherence-1795494345487-612107.log`.
- `akrogon verify`: green on `71f1780d17`.

## Lessons

None filed; no reusable mechanism surfaced (straight deletion + per-row guard).

## Blockers

None. No paid calls, no env vars, no operator actions.
