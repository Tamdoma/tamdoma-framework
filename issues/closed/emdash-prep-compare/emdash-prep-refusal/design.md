# Design: emdash-prep-refusal

## Binding decisions, verbatim
From `issues/chart/emdash-prep-compare/forks/emdash-compare-runtime.md`, Taken, operator 2026-10-02 "1a" (presented as "1a after offer-join"):
- 1a: on `worker.runtime: emdash`, join prep halts with a named error listing each required running route (declared joining routes excluded) that was not compared with a successful response on both sides. No count threshold. No success evidence is written on refusal. Lands after the emdash-offer-join live rerun, so that rerun is not re-blocked. Foreclosed: 1b production-bound preview, 1c local runtime (a later issue when EmDash joins must pass prep again), 1d label-only.
- Probe: the refusal runs on local builds only and names no new external operation. Join prep's existing GitHub head read is already proven (offer-join-deploy).

From the merged round (`issues/chart/emdash-prep-compare/slots/emdash-compare-runtime-merged.md`): check route identities on both sides, never a route count, so one compared route cannot hide a missing one (A,B).

Excluded: comparing EmDash output through any runtime (1b, 1c) is not in this leaf. Join bring-up's draft stage is #120's leaf `join-draft-stage`.

## Standing design
Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.
- No vanity tests: criteria 1-3 prove the refusal on all-missing, partly-missing and fully-compared sets. Criterion 4 proves static joins are unchanged.
- Cheapest sufficient test: the existing join prep fixtures in `test/deploy-core.test.ts` (real `buildAtCommit`, `captureSite` and `compareSites` on local git fixtures), with the project config's `worker.runtime` set to `emdash`. No live hub.
- The bug is fixed with a fail-first test: criterion 1's test fails on the current code, because prep passes there (A,B).

## Leaf architecture
- Owned: `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`runJoinPrep`), `scripts/libraries/halt-codes.ts` (`HaltCode`) (A,B), `scripts/libraries/unchanged-output.ts` (only the route capture's document status: `RouteCapture` and `captureRoute`) (A,B), `data/deploy-error.schema.json`, `test/deploy-core.test.ts` and its join fixtures, the skill's docs that list error codes, and tests under `.claude/skills/dev-build-emdash/test/` that run EmDash join prep expecting a pass (updated to expect the refusal).
- Rule: `protected = joinRoutesFor(...).required` minus the joining offer's `entry.routes`, normalized with `normalizeRoute`. `uncompared = protected` routes not present with a 2xx document status in both `live.routes` and `candidate.routes`. Refuse when `worker.runtime === "emdash"` and `uncompared` is not empty. Presence alone is not success: the local dist server answers 404 for a discovered route whose last segment holds a dot (`unchanged-output.ts:113-124,139-152`), and the capture records such a route anyway (`:532-533,603-605`) (A,B).
- Order: the gate result is written with `pass: false` before the halt. The halt detail carries `gate_result_path` and the uncompared routes. Nothing after the halt runs (no prep evidence, no done marker).
- Shared file: `capture-asset-bytes` (check.fix) also changes `captureRoute`. Whichever lands second rebases onto the other. Neither depends on the other's output.
- Kept: `compareSites` unchanged, `captureSite` unchanged apart from carrying the status, `UNCHANGED_OUTPUT_FAILED` for real diffs, static-runtime join prep unchanged (notBuilt still recorded without failing there), `emitted_optional_routes`.
- Known limit: every EmDash join now stops at prep until a later issue supplies a comparison runtime (1c). Prerendered EmDash routes, if any land in dist, are compared as today.
- Excluded: every file under `issues/`, the rest of `unchanged-output.ts` (asset bytes, the dist server, comparison), join bring-up and go-live, the kit, live deploys.

## Probes on record
None needed: the leaf names no new external operation (`issues/chart/emdash-prep-compare/forks/emdash-compare-runtime.md`, Taken).
