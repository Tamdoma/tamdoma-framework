# Implementation report: dead-variant-conditions

Base `2f1ce72a0d` (AKROGON_BASE, = origin/main at refresh). Head `3f38e5bd8b`. Mode: `subagents`, one wave of 3 units, all landed by cherry-pick; worker worktrees removed.

## Changed files and reasons

- `.claude/skills/write-content/SKILL.md` — deleted 6 `subroutines`-keyed variants and the emptied `variants:` key (D1, D2). Worker U1, `ed83bd0a94` (pick of `2455e7d8`).
- `.claude/skills/design-create-design-system/SKILL.md` — deleted 1 `subroutines`-keyed variant and the emptied `variants:` key (D1, D2). Same commit `ed83bd0a94`.
- `.claude/skills/dev-build-astro/SKILL.md` — deleted 7 `subroutines`-keyed variants; `blueprint` variant untouched (D1). Worker U2, `e7057a9cd5` (pick of `13a6cb6b`); −39 lines → 460, under the 500 shape limit.
- `.claude/skills/dev-lens-connector/SKILL.md` — deleted all 9 `target`-keyed variants and the emptied `inputs:` block; Startup step 4 now resolves per-target required inputs from each selected subroutine's own front matter `inputs` (D1–D3). Worker U3, `3f38e5bd8b` (pick of `e19f166d`).
- `.claude/hooks/tests/producer-consumer-bindings.test.ts` — two planned criterion cases committed first at `99071519e5` (plan pass), `Test-Change:` trailer present.

No key from a deleted variant was added to any receiver (D4). `context_loading.targets.subroutines` maps untouched.

## Criterion proofs

- **C1** (`3f38e5bd8b`): `check c1-when-grep: 0` — the only `- when:` left in the four files is `dev-build-astro`'s `blueprint:` line; no `subroutines:`/`target:`. Committed test `check test-dead-variants-green: 0` — both new cases pass (raw front-matter assertions: `variants` absent in write-content/design-create-design-system, `inputs` absent in dev-lens-connector, dev-build-astro keeps exactly its `blueprint` variant). Startup step 4 wording is at `dev-lens-connector/SKILL.md` for the reviewing seat.
- **C2** (`3f38e5bd8b`): `check binding-scan-head: 0` vs base `check binding-scan-base: 0` (run `96281139-c97c-469d-b060-df8be42de38e`). Differences, all removals of dead-variant branches:
  - classes −4: `design_system_path|producer|design-create-design-system` on phase `design-system` of `landing-pages/advertising-landing-page`, `website/{ecommerce,local-business,national-brand}-website`.
  - walkFindings −4: same keys, `PRODUCER_PHASE_AFTER`, lane `undetermined`.
  - violations/blockedFindings/operatorFindings/compositionFailures: no difference. No finding is new. The 2 active `content_path` findings on `landing-pages/advertising-landing-page` (`EXCLUDED_WALK_GAPS`) persist unchanged.
  - Same green run: `check test-dead-variants-green: 0` asserts zero undetermined findings on relevant phases.
- **C3** (`3f38e5bd8b`): `check manifest-validity: 0` — `validateManifestStructure` returns `[]` for all four skills (`dev-lens-connector` has no `inputs` block; `[]` for absent manifest). `check skills-scan: 0` — `compliant=98 failures=0`. `check bindings-test-full: 0` — 26 pass, 0 fail.

## Checks

- `akrogon verify` on `3f38e5bd8b`: **green** (every `checks` command, fresh checkout).

## Worker returns

- U1 sa-1 `2455e7d8`: two files, pure deletion; reported greps clean.
- U2 sa-2 `13a6cb6b`: −39 lines; `blueprint` variant intact.
- U3 sa-3 `e19f166d`: −100/+1 lines; subroutine `inputs` spot-verified.
- No mismatches, no relaunches, no provider failures. No grants/paid launches — all local shell work; no count lines owed.

## Kept output

`implementation/check-*.log` under the leaf folder for every cited check; workers' own logs (`u1-when-grep`, `u2-when-keys`, `u3-no-when`, `u3-no-inputs-keys`) kept there too.

## Known limitations

- The two `content_path` `PRODUCER_PHASE_MISSING` operator findings on `landing-pages/advertising-landing-page` are documented out-of-chart gaps (`EXCLUDED_WALK_GAPS`); they persist by design, not this leaf's repair.
- The binding-scan diff is keyed `blueprint|phase|route|key|class/code|producer`; a same-key class/finding swap would show as −1/+1 pairs, none occurred.
- Unverified criteria: none. Wall time: all commands seconds; no slow/live run.

## check.fix 2026-11-18 (red merge attempt 4555a2e5-2457-4bf4-a8bc-c1167c97d862)

- Rejected run: base/rebase target `e092b7f3a5`, tested head `756a3133`, command `bun run framework:verify` exit 1 (14 failures; kept log `check-verify-1795020384769-3726075.log`, receipt `927ae84d`).
- Prior reviewed base/head: `2f1ce72a0d` / `3f38e5bd8b`; handed-off base/head: `e092b7f3a5` / `756a3133` (command-applied rebase, all 4 commits equivalent).
- Reproducing command (B's narrow command): `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts ./.claude/hooks/tests/deferred-gates-enable.test.ts ./.claude/hooks/tests/gate-route-binding-live-list.test.ts`.
  - Red on rejected head `756a3133`: `check checkfix-repro-red: 1` — 14 fail (12 GATE_INPUT_UNBOUND `project_path`, 1 stale `dev-lens-connector:gallery_presentation` debt entry, 1 unlisted required-vs-optional conflict list).
  - Green on repaired head: `check checkfix-repro-green: 0` — 330 pass 0 fail.
- Repairs (one commit each, `Test-Change:` trailers cite the finding):
  - F1 `06070be4a`: deferred-gates-enable fixture symlinks `subroutines/` so `loadDeclaredArgTypes` reads the real receiving manifests (`project_path` lives in `subroutines/phases/build-verify.md` since the skill-level dead variant deletion).
  - F1 `535fa1cd`: same symlink in gate-route-binding-live-list fixture.
  - F2/F3 `f791979bf`: removed stale `dev-lens-connector:gallery_presentation` object-debt entry; catalogued 26 `subroutine-required ↔ skill-optional` debt entries the dead variants previously absorbed as skill-required (9 dev-build-astro, 17 write-content).
- Post-repair refresh: fetch showed branch already on `origin/main` `e092b7f3a5`; repaired head `f791979bf8`.
- Criterion proofs rerun on `f791979bf8` (registry/test-file inputs changed by base): `check c1-when-grep: 0`, `check test-dead-variants-green: 0`, `check binding-scan-head: 0` — same exact 8 removals vs base, `check manifest-validity: 0`, `check skills-scan: 0`, `check bindings-test-full: 0` (26 pass).
- `akrogon verify` on `f791979bf8`: green.
- Changed files beyond original diff: the three test files above, each for the cited finding; no product code, plan, brief or design changed.
