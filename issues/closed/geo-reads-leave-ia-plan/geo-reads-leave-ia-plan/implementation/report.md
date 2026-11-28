# Implement report: geo-reads-leave-ia-plan

Delegated run (`implement: subagents`), 2026-11-25. Base `bc8ea675504d0919e0cdb637e8ec04a5d767a5f3` (AKROGON_BASE; fetch showed main unmoved, no rebase needed). Committed head `d3f3057594a13fbd419018121bdf1de97a3e2da8`.

## Branch commits

- `acf889795e` test: criterion tests, red-first, with `Test-Change:` trailers (committed at planning).
- `c947221d3f` feat: stamp drops geo reads, planner stops deriving them, check refuses them (U1, cherry-picked from `d375840a9e`).
- `3d48dffd19` docs: contracts.md and local-pages.md ask for no geo reads, state the rule (U2, cherry-picked from `93df02c49b`).
- `d3f3057594` feat: cut-scope office-keep, restamped plans, re-cut scopes, re-derived inputs, README line (U3, cherry-picked from `8008092421`).

## Waves

Wave 1: U1 (scripts) and U2 (prose) in parallel, disjoint paths. Wave 2: U3 (fixtures), dependent on U1's stamp behavior. All three workers returned green reports; all worker worktrees removed.

## Changed files and reasons

- `.claude/skills/arch-create-ia/scripts/stamp-page-plan.ts` — D1: `reads` dropped when `page_role` is `geo_area`/`geo_service`; header comment updated.
- `.claude/skills/arch-create-ia/scripts/ia-plan.ts` — D2/D3: `GeoPage` is `{office, area, facts}`; `homeReads` deleted; `GEO_READ_MISSING` out of `IaPlanCode`; geo entries refuse any `reads` key as `READS_MISMATCH` naming the route; non-geo `readsOf` unchanged.
- `.claude/skills/arch-create-ia/scripts/plan-pages.ts` — header comment drops `GEO_READ_MISSING`.
- `.claude/skills/arch-create-ia/scripts/check-page-plan.ts` — **no diff**: its header never named `GEO_READ_MISSING` (verified by grep); the plan line "plan-pages.ts and check-page-plan.ts header comments drop GEO_READ_MISSING" was half-inapplicable. Noted for review.
- `.claude/skills/arch-create-ia/kit/contracts.md`, `subroutines/mapping/local-pages.md` — D6: no reads asked on geo entries, rule stated (verbatim sentence present per `[grl-c3]`).
- `.claude/hooks/tests/fixtures/ia-spine/scripts/cut-scope.ts` — D4: `cutScope` gained `office: string | null` keep parameter; buffalo passes `BUFFALO_OFFICE`.
- `fixtures/ia-spine/ia/buffalo/run/page-plan.yaml` — restamped by running `stamp-page-plan.ts` (only geo `reads` keys dropped, 50 lines); national/ecommerce byte-identical.
- `fixtures/ia-spine/evidence/buffalo/scope.yaml` — re-cut by running `cut-scope.ts` (16 geo entries kept by office, no reads keys); national/ecommerce byte-identical.
- `fixtures/ia-spine/wireframes/buffalo/inputs/{scope,scope-first}.yaml` — re-derived: evidence scope copy with `/locations/buffalo-ny` locks `[Wasp removal service, Termite control service]`; scope-first minus the cockroach entries.
- `fixtures/ia-spine/README.md` — stage 5 sentence names the office keep.
- `.claude/hooks/tests/{ia-spine,page-identity}.test.ts` — criterion tests only, committed red-first at planning.

## Mismatch resolved in-pass

U1 returned a mismatch on brief-1's section 7: four of its commands (`ia-c5` rows, `c13a`, `ipd1b`, the `pci-c1` byte-equality) are fixture-bound and cannot pass before U3 restamps the fixtures. The tests were correct; the command list was wrong for wave 1 — a brief authoring error by A. U1's code-half commands were green (7/7 gsp-c1, no-home-read case, all 7 gso) and U1's controlled experiment (restamp in place, then restore) showed the four go green after U3. Accepted reading: those four are leaf-integration checks, which is exactly what the plan's criterion-4 row reserves for implement end; all four passed in U3's own run and in the final whole-file proofs.

## Proof results (command, commit, result)

| Proof | Commit | Result |
|---|---|---|
| `grl-stamp` (criterion 1 stamp half, `-t 'drops reads'`) | after U1+U2 picks | `check grl-stamp: 0` — superseded by whole-file run below |
| `grl-check` (criterion 1 check half, `[gsp-c1]` criterion-1 case) | after U1+U2 picks | `check grl-check: 0` — superseded |
| `grl-planpages` (criterion 2, `[ia-c5]` join) | after U1+U2 picks | `check grl-planpages: 0` — superseded |
| `grl-docs` (criterion 3, `[grl-c3]`) | after U1+U2 picks | `check grl-docs: 0` — superseded |
| `grl-pick-u1` (`gsp-c1` + `drops reads` after cherry-pick) | `c947221d3f` | exit 0 |
| `grl-pick-u2` (`grl-c3` after cherry-pick) | `3d48dffd19` | exit 0 |
| `grl-pick-u3` (`we-c6a` + `pci-c1` after cherry-pick) | `d3f3057594` | exit 0 |
| `grl-page-identity` (whole `page-identity.test.ts`) | `d3f3057594` | `check grl-page-identity: 0` |
| `grl-ia-spine` (whole `ia-spine.test.ts`, 195 pass 0 fail) | `d3f3057594` | `check grl-ia-spine: 0` — the criterion-4 proof, covers every criterion-1/2/3 test on the final head |
| `grl-cheap` (resolved `checks.cheap`) | `d3f3057594` | `check grl-cheap: 0` |
| `akrogon verify` | `d3f3057594` | `verify leaf d3f3057594a13fbd419018121bdf1de97a3e2da8: green` |

Worker check lines: U1 `check u1-check: 0`, `check u1-planpages: 0`, `check u1-gso: 0`; U2 `check u2-docs: 0` (red-before `check u2-docs: 1` in `check-u2-docs-1795622291907-3617099.log`); U3 `check u3-we-c6a: 0`, `check u3-pci-c1: 0`, `check u3-ia-c5: 0`, `check u3-geo-join: 0`, `check u3-c13a: 0`, `check u3-ipd1b: 0`, `check u3-gso: 0` (baseline-red evidence in `implementation/baseline-red.txt`). All logs under `implementation/check-*.log`; worker evidence files `u1-checks.out`, `u1-simulated-post-u3.out`, `red-run.log`, `green-run.log`, `unit-u2.diff`, `u3-full-diff.txt` in the same folder.

Sizes vs plan estimates: ia-spine whole file 195 pass in ~40 s inside run-check (plan said minutes — within estimate); page-identity seconds; verify (fresh checkout + setup + cheap) ~3 minutes.

## Done-criteria to evidence

1. Stamp drops geo reads, non-geo survive; check refuses geo `reads` incl. `reads: []` naming the route; non-geo `READS_MISMATCH` unchanged — `[pci-c1]` drops-reads cases and `[gsp-c1]` 7/7 in the whole-file greens.
2. Office with no home read plans geo pages, no `GEO_READ_MISSING` — `[ia-c5]` no-home-read case green.
3. Prose states the rule, asks for no reads — `[grl-c3]` green.
4. Restamped plans carry no geo reads; scopes re-cut with 16 geo entries; replay unchanged — `[pci-c1]` byte-equality cases, `[we-c6a]` scope assertions, plus the whole-file replay suites (stage 5-7 consumers, joined-run cases) inside `grl-ia-spine` green.

## Known limitations

None known. No grants used, no paid run, no fresh model session — consistent with `readiness.yaml` `grants: []` and the plan's no-fresh-run record.

## Unverified criteria

None.

## Lessons / observations for review

- The plan's verification table routed fixture-bound assertions into wave-1 targeted commands; the mismatch above is the cost. Future plans with a restamp wave should reserve recorded-fixture assertions for post-fixture runs — noted, no blocking lesson.

## check.fix pass, 2026-11-25 (F2 repair)

**Refresh**: rebased onto `origin/main` `9fc908d221` (one new main commit, disjoint files, no conflicts). Prior reviewed base `bc8ea675504d0919e0cdb637e8ec04a5d767a5f3`, prior reviewed head `14a3d6bb48074fb23d8e37fc98e1f84680588183`; handed-off base `9fc908d221`, handed-off head `26703e08bca0d2eab96f977c685b4da4ba00c2af`.

**Input**: review-B.md F2 (the only `Handed to A` item; B repaired F1 itself in `0344c28325`, rebased to `35a589a0f4`). F2: a bare `reads:` (YAML null) on a geo entry exits `PAGE_PLAN_INVALID` naming only `routes[N].reads` — no route, no `READS_MISMATCH` — because shape validation runs before the geo refusal.

**Repair** (serial-solo, no workers):

1. `76bec8b1be` — reproduction test committed first, shown red on the head before the fix: `check grl-f2-repro-red: 1` with `PAGE_PLAN_INVALID: ... routes[83].reads: must be a list` (exactly B's realistic source). `Test-Change:` trailer cites review-B.md.
2. `26703e08bc` — fix: `readPagePlan` normalizes a null `reads` on `geo_area`/`geo_service` entries to `[]` before validation, so the entry reaches the geo `READS_MISMATCH` refusal naming the route; non-geo entries keep the strict list validation (pinned in the same test). Green after: `check grl-f2-green: 0`.

**Proof after repair** (implement-end rerun rule — `ia-plan.ts` changed, so every proof reran):

- `check grl-ia-spine: 0` — whole file green on `26703e08bc` (includes the F1-corrected `[ia-c5]` case and the F2 reproduction).
- `check grl-page-identity: 0` — whole file green.
- `check grl-cheap-fix: 0` — `framework:verify:cheap` green.
- `akrogon verify` on `26703e08bc`: `verify leaf 26703e08bca0d2eab96f977c685b4da4ba00c2af: green`.

No other Handed-to-A items, no operator actions. Root-cause check: `readPagePlan` is the single parse boundary for the plan (`stamp-page-plan.ts` uses its own tolerant shape and drops the key; `wireframe-evidence.ts` consumes stamped plans where geo entries carry no reads), so the one normalization covers every path into the check.

## check.fix pass 2, 2026-11-25 (F3 repair)

**Refresh**: rebased onto `origin/main` `ff008d3118` (three new main commits, all in `dev-build-astro` surfaces, no conflicts). Prior reviewed base `9fc908d221a431b3377fb78eb37c9abf66d7e5f9`, prior reviewed head `26703e08bca0d2eab96f977c685b4da4ba00c2af`; handed-off base `ff008d3118`, handed-off head `f68f938659cd1c5428000e9ac83b620218eda91d`.

**Input**: review-B.md F3 (the only `Handed to A` item). The F2 repair had widened the shared `readPagePlan` loader, so `build-parse-list.ts` (and `plan-units.ts`, content prep, SEO checking) silently accepted a bare `reads:` on a geo row that strict shape validation used to refuse — reproduced by B with exit 0 and both output files written.

**Repair** (serial-solo):

1. `6db1f4a91a` — reproduction test committed first, shown red on the head before the fix: `check grl-f3-repro-red: 1` (the CLI exits 0 instead of refusing). `Test-Change:` trailer cites review-B.md F3.
2. `f68f938659` — repair: the shared loader `readPagePlan` is strict again (byte-identical semantics to before F2); the null-to-empty geo normalization moved into `readPagePlanForCheck`, used only by `checkPagePlan`. The checker still refuses the forbidden key as `READS_MISMATCH` naming the route (F2 behavior kept), and every other consumer keeps strict validation. Green after: `check grl-f3-green: 0` and `check grl-f2-green2: 0` (the F2 case passes unchanged, non-geo control still fails shape validation).

History note: the intermediate commits `f627c70ade`/`2d3eb48fb1` (F2 test + first fix) stay in the branch as the honest repair trail; the final state replaces the first fix's mechanism.

**Proof after repair**:

- `check grl-ia-spine: 0` — whole file green on `f68f938659` (includes F1's corrected case, the F2 checker case and the F3 parse-list case).
- `check grl-page-identity: 0` — whole file green.
- `akrogon verify` on `f68f938659`: `verify leaf f68f938659cd1c5428000e9ac83b620218eda91d: green` (setup + cheap).

No other Handed-to-A items, no operator actions.
