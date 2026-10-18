# Implementation report: extracted-entries (#288)

Serial-solo run (plan holds one unit): A implemented the sensor fix directly. No workers.

## Refresh

- Fetched `origin`; leaf was 23 behind. Rebased `extracted-entries` onto `origin/main` before work. Prior head `84dbab42f` (test commit), post-rebase head `f42727117`; product commit `7004dbf19`. Second fetch before verify: already current.
- `node_modules` was an untracked symlink to the main checkout (blocked `requireClean`); replaced with a real `bun install --frozen-lockfile --backend=copyfile` in the worktree.

## Changed files

- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` — the fix (plan D1–D7): `--secondary <file>` with the secondary `{meta, content}` contract (never halts; missing-composition outside the set still halts `INVALID_INPUT`), all-manifest page routes, vocabulary field roles drive `collectValues`/literal-pass skipping of asset/structure leaves, array-nested scalar leaf link/media verdicts, markdown-normalized copy comparison plus `.md`-href→route mapping, blank-shown on the entry's rendered value, `props-misfit` membership on Props ∪ declared fields, page-data envelope guard.
- `.claude/skills/dev-build-astro/subroutines/finalize/coverage.md` — Step 4 documents passing the resolved secondary list as `--secondary`.
- (Earlier, plan.synthesis `f42727117`): `landing-full` fixture + runner optional fields `secondary`/`component_map`/`component_root`/`writer`/`writer_manifest`.

## Commands and results

| Command | Commit | Result |
|---|---|---|
| `bun .claude/skills/dev-build-astro/scripts/verify-check-extracted-entries-fixtures.ts` (`check fixtures-r3: 0`, log `implementation/check-fixtures-r3-1792282144196-2565811.log`) | 7004dbf19 | 21/21 cases pass, incl. `landing-full` all 7 runs |
| `bun test ./.claude/hooks/tests/extracted-entries-regressions.test.ts` (`check regressions: 0`, log `implementation/check-regressions-1792282101607-2556107.log`) | pre-commit same tree | 3/3 pass on the stage-6 recording |
| `akrogon verify` (cheap) | 7004dbf19 | green, receipt `verify leaf 7004dbf19…: green` |

Red-first evidence lives in `plan.md` (`check landing-full-red`: INVALID_INPUT halt on `privacy-policy`).

## Done-criteria → evidence

1. Complete landing + secondaries + images + markdown + notes/bridge passes zero findings, project root, map in deliverables — `landing-full` run `data` exits 0 empty stdout (fixtures-r3).
2. Secondary checked by own contract; missing secondary fails; no halt — `data` covers `privacy-policy`/`disclaimer` via `--secondary`; `data-missing-secondary` exits 1 with `privacy-policy missing-unit`, no HALT (fixtures-r3).
3. Each planted defect fails for its own reason — `data-drop-note`→`unbound-unit problem#paragraph-6`; `data-broken-route`→`unresolved-ref links[1].href=/privcy-policy/` + `unbound-unit footer-links#link-2`; `data-blank-label`→`blank-shown consentLabel`; `data-bad-props`→`props-misfit ctaHref` + `unresolved-ref ctaHref=[object Object]`; `data-missing-media`→`unresolved-ref images[0].url=/public/photos/missing.png` (fixtures-r3).
4. Image metadata/extractor keys give no `unresolved-ref`/`props-misfit` — happy run zero findings with SectionImage fields and `blocks`/`images` keys (fixtures-r3).
5. Recorded composition-spine + regression cases keep results — `extracted-entries-regressions.test.ts` 3/3 green; all 20 pre-existing fixture cases pass unchanged (fixtures-r3, regressions).

## Iterations

- First run after the fix: 12 cases red — media-leaf skip dropped image-ref claims (gallery unbound on every case), `slot`/`source` asset leaves emitted `unresolved-ref` on non-path values, `images` emitted `props-misfit` from `shown` membership, and link href equality missed trailing-slash normalization. Fixed by: keep collecting media-named leaves, gate declared-asset checks on path-like values, strip fully-non-copy vocabulary-covered props from `shown`, and compare hrefs through `normalizeRouteValue`.
- Leaf target walk restricted to array-nested scalars (the real gap; top-level props stay with the literal pass) so `ctaHref`/`src` never double-report.

## Known limitations

- `checkSecondaryUnit` does not check `meta`; the fixture contract carries it and absent `meta` is not a finding (page-assembly reads `meta.title`; plan scoped the check to `content`).
- `routeForWriterFile` maps `.md` hrefs by basename only; writer files in different folders sharing a basename would collide (first wins).
- Fixture adaptations of the real writer copy (section markers, `<!-- METADATA -->`, planted notes/bridge lines, moved Notes section) are labelled synthetic in `fixture.json`.

All criteria verified.

## check.fix round 1 (2026-10-18) — merge rejection M1

Rejected merge (review-B.md memberless attempt f4d79c5c): `akrogon verify` red on `e4e4dc5f5`; sole failure `writer-proof.test.ts` `proof extraction check > recorded pair passes with zero findings` — the nested leaf check emitted `unresolved-ref blocks[1].heading=Essential: $9/mo` (and `Complete: $19/mo`) because `EXTERNAL_SCHEME_RE` ended at the colon and read the pricing label's `Essential:` as a URI scheme. M2 (pages-replay test-file listing) stays with that member; the stack was rejected before it could own the fix.

- Reproduced red: `check m1-red: 1 implementation/check-m1-red-1792305723653-2153247.log` on `e4e4dc5f5`.
- Fix: `EXTERNAL_SCHEME_RE` requires a non-space character after the colon (a scheme is a single token; prose labels with colons stay copy) — commit `ad82fb8b5`. No new test needed: the recorded pair is the reproduction and it must keep its current result (criterion 5).
- Green after fix: `check m1-green: 0 implementation/check-m1-green-1792305764050-2199542.log` (15/15, the recorded pair passes zero findings).
- Done-criterion proofs rerun on the changed file: `check fixtures-m1: 0 implementation/check-fixtures-m1-1792305768750-2203500.log` (21/21 incl. all landing-full runs); `check regressions-m1: 0 implementation/check-regressions-m1-1792305769966-2209642.log` (7/7 incl. B's repair cases).
- `akrogon verify` on committed head `ad82fb8b537122a3399eb949b3180278e1017cd2`: green (`verify cheap: 0 implementation/check-cheap-1792305808791-2218514.log`).
- Branch refresh: `git fetch origin` at check.fix start and after the fix — no new main commits; base unchanged, prior head `e4e4dc5f5`, repaired head `ad82fb8b5`.
