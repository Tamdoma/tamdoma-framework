# Leaf Review: full-suite-load-flakes (Slot C)

## ISSUE.md

none

## step-commit-quiet-git

none

## suite-load-floors

1. **Criterion 2 proof cannot reliably pass at head within leaf ownership.** Criterion 2 requires `bun run test:satellite-network` under `CPUQuota=15%` at head. That script runs unowned files with fixed `chainTest` (`timeout --signal=KILL`) watchdogs calibrated for unthrottled parallel verify, not a ~6.7x single-core throttle: `site-design-chain.test.ts` test 4 (12 s), `site-nav-routes.test.ts` (12 s), `chain-evidence-replay.test.ts` (15 s; the latter two pinned by `chain-timeout.test.ts`), and `chain-recorded-audit.test.ts` (5 s / 12 s / 16 s / 75 s). Under `CPUQuota=15%`, unowned tests in `test:satellite-network` can fail outside this leaf's ownership. *Fix*: run the throttled red/green proof on `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/site-design-chain.test.ts` (tests 1–3) and run `bun run test:satellite-network` unthrottled at head.
2. **Wrong fact in `design.md` (`Leaf architecture`).** Claims "Other leaves of this issue also edit package.json lines; a conflict is a rebase, not a dependency." None of the other three leaves (`step-commit-quiet-git`, `route-buckets-disposal`, `emdash-start-deadline`) owns or edits `package.json`.
3. **Imprecise case naming in Criterion 1 (`brief.md`).** `design-phase close survives pruned handoffs` and `design-prep home rebind` are `describe` blocks holding ~20 tests, most taking 0.3–1.2 s idle. Name the two observed 5 s timeouts (`criterion 1: plan, site designs, a repair round and a zero-unit prep close on the frozen manifest` and `an operator redesign overrides pending review or binding repairs after the rebind saves`) so the red-at-base requirement is unambiguous.

## route-buckets-disposal

1. **Criterion 2 proof lacks `TMPDIR` isolation.** `.claude/skills/dev-build-emdash/test/route-buckets.test.ts` copies fixtures into `os.tmpdir()`. Listing the shared host temp dir can show unrelated `fixture-*` directories from concurrent runs. Pin `TMPDIR` to a fresh empty scratch dir in Criterion 2's proof (as `fixture-dispose.test.ts` does).

## emdash-start-deadline

Both final-check corrections (`ASTRO_DEV_BACKGROUND=1` required; slow real `astro.config.mjs` proof under an agent env var, backed by `readiness.yaml` P1/P2) landed in `brief.md` and `design.md`. Four remaining defects:

1. **Wrong fact in Criterion 1 (`brief.md`) — base rejection text.** Claims the 31 s config "makes `startLocalEmDash` reject with Astro's `failed to start within 30s` at base." At base, `.claude/skills/dev-build-astro/kit/emdash/local-dev.ts` spawns `bunx astro dev` with `stderr: "inherit"` and throws `bunx astro dev ... exited 1 in <path> before <origin> listened; see <path>/.astro/dev.log`. Astro's `Dev server failed to start within 30s.` goes to process stderr, not the thrown `Error.message`. State that base rejects while stderr records Astro's `failed to start within 30s`.
2. **Missing guard in `design.md` (`Leaf architecture`).** `.claude/skills/dev-build-astro/test/emdash-kit/fixture-dispose.test.ts` inspects `local-dev.test.ts` source and asserts `expect(allocating.length).toBe(3)` (exactly 3 `fixture()` tests) plus no `afterAll`/`afterEach`. Adding Criterion 1–2 tests to `local-dev.test.ts` via `fixture()` will trip that guard. Document it in `Leaf architecture` so the plan places the new slow-config tests in a separate file under `.claude/skills/dev-build-astro/test/emdash-kit/`.
3. **`astro dev logs` dropped from `final-shape.md` F4.** `final-shape.md` F4 required "`astro dev stop/status/logs` working on the started server", and `readiness.yaml` P2 noted `limits: does not prove astro dev logs`. Neither Criterion 1 nor `design.md`'s `astro-readiness` pick retains `astro dev logs`. Either verify `astro dev logs` in Criterion 1 (confirming `.astro/dev.log` + background lock) or record its exclusion.
4. **Criterion 3 proof names specific test files.** Criterion 3 names `local-dev.test.ts` and `fixture-dispose.test.ts`; `bun run test:emdash-kit` already runs the full directory, so the criterion proof can cite the command without pinning filenames.
