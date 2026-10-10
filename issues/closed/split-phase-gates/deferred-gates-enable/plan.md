# Plan: deferred-gates-enable

Direct synthesis (debate off). Brief and design agree; no conflict to record.

## Implementation notes (2026-10-08)

- U2 records its four verified single-break mutations and expected D7 findings in `MUTATIONS.md` inside its fixture dir; U3 consumes that file. Refines D4/D7 handoff, no decision change.

## Decisions

- D1: Enable by deleting `"enabled": false` from the four entries, not by setting `true`. Absent means run (skill-completion.ts:732,777; post-build-gate.md:286), matching the 11 already-enabled gates.
- D2: No edits to post-build-gate.md, the hook, verifier scripts, SKILL.md, or package.json. The doc already reads the one list; gate rules live in the prerequisite leaves.
- D3: One new hook test file plus one committed fixture template dir. It runs under the existing `hooks:selftest` (`bun test --isolate`); no new npm script.
- D4: The correct-build fixture is a static committed template assembled from the prerequisite leaves' own `--self-test` pass corpora (consent `*-pass`, schema local/national/ecommerce, sitemap and arch pass cases), with minimal gap files where no pass corpus exists. No Astro toolchain invocation in the test; verifiers read real files with no mocks. Each hook run writes a fresh `.build-published.json` (`built_at` newer than dispatch open, per the foreign-build rule).
- D5: Real-script hook runs use direct `build-verify` only. Launch on all build-producing routes rides on the existing live-list tests, which derive the enabled set from the live file and therefore cover the four new gates with no edit.
- D6: The hook test builds a temp skill dir (live-list pattern) holding the live gate file filtered to the four ids, with `scripts/`, `kit/`, and `_shared/` symlinked whole so the scripts' relative requires (`../kit`, `../../_shared`, `./lib`, node_modules) resolve. A test asserts the four filtered entries are entry-wise equal to the live file. No stub scripts.
- D7: Negatives are single-break mutations of the correct fixture, one per gate, asserting the named functional finding: architecture Check 10 truncation, `SITEMAP_MISSING_ROUTE`, `CONSENT_LIFECYCLE_OPEN`, `SCHEMA_PLANNED_ROUTE_MISSING`. Direct runs assert 3-green/1-red isolation; hook runs assert the pending gate id is the broken gate.
- D8: Ordering is proven statically (composition index below architecture index in the live file) plus the existing live-list ordered-equality assertions, which prove the hook executes the live file in order. No new order machinery.

## Read-first paths

1. `docs/reference-index.md`, `.claude/skills/AREA.md`, `.claude/hooks/AREA.md`, `learnings/LESSONS.md` (esp. 2026-09-29 red-baseline-fixture-note, 2026-09-13 bun-test-path-needs-dot-slash, 2026-09-26 bun-test-shared-process-ordering, 2026-10-08 bun-test-isolate-zombie-stall).
2. `.claude/skills/dev-build-astro/verification-gates.json` (the four `enabled: false` entries).
3. `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` (Gate list procedure, Hook-Enforced Gates).
4. `.claude/hooks/posttool/skill-completion.ts` (gate launch and arg binding).
5. `.claude/hooks/tests/gate-route-binding-live-list.test.ts` (temp-skill pattern, ordered full-set proof).
6. The four scripts, their required libs, and each script's `--self-test` pass corpus under `.claude/skills/dev-build-astro/scripts/`.

## Interfaces

None new. Consumed contracts: gate entry fields (`routes`, `blocking`, `args`, `enabled`); `inputs.dist_root` via `<project_path>/.build-published.json` `built_root`; schema gate `--schema-recommendations-path` plan input.

## Checklist

### Wave 1 (U1, U2: disjoint paths, no shared resource, no deps)

- U1 owns `.claude/skills/dev-build-astro/verification-gates.json`: delete the four `"enabled": false` lines. Acceptance: the four entries carry no `enabled` key, keep `blocking: true`, `routes: [default, build-verify, page-assembly-finalize]`, and `--dist-root ${dist_root}` in args; schema keeps `--schema-recommendations-path`.
- U2 owns `.claude/hooks/tests/fixtures/deferred-gates-enable/**`: coherent project template (arch-passing `src/` including Check 26/27 kit pairs, composition maps, component library; `dist/` with sitemap.xml, `.build-origin.json` record, per-route head tags, closed consent wiring, per-route schema graphs; `analytics-config.yaml`; `schema-recommendations.md` with machine plan; second populated `dist-stale/`). Acceptance: each of the four real scripts exits 0 on the template with gate-list args; four documented single-break mutations each fail only their own script with the D7 finding.

### Wave 2 (U3: deps U1, U2)

- U3 owns `.claude/hooks/tests/deferred-gates-enable.test.ts`:
  - C1 hook: `completeDispatch` on direct `build-verify` against the template, real scripts, no pending gate.
  - C1 doc: mechanical execution of the post-build-gate.md procedure (parse live list, file order, `${dist_root}` from the published record, one spawn per gate) exits 0 for all four.
  - C1 static: the four live entries match D1/U1 shape; composition index below architecture index.
  - C2: four single-break hook runs, each pending exactly the broken gate with the D7 finding; direct runs show 3-green/1-red isolation.
  - C3: break `dist-stale/` only, all pass; break published `dist/` only, fail with published findings. Same assertions through the hook and direct runs.
  - Temp-copy fidelity: the filtered temp gate file's four entries equal the live entries.

Shared test resources: none. All state is per-test temp dirs; no live fixture, account, or site.

## Concrete scenario

Correct template on direct `build-verify`: hook resolves route, binds `${dist_root}` to the fresh published record, launches the four real scripts in file order, all exit 0, no pending gate. Then one `substring(0,` inserted into a component: direct runs show architecture red with the Check 10 finding while sitemap, consent, and schema stay green; the hook run pends `architecture-compliance`.

## Verification

| Criterion | Proof command (repo root) | Failure caught | Size | Rerun trigger |
|---|---|---|---|---|
| C1 hook + doc path | `bun test --isolate ./.claude/hooks/tests/deferred-gates-enable.test.ts` | flags not flipped, fixture not green, hook not launching real scripts | seconds | any edit to verification-gates.json, the four scripts or their libs, fixture, or test |
| C1 route launch | `bun test --isolate ./.claude/hooks/tests/gate-route-binding-live-list.test.ts` | a build route not launching the full enabled set in order | seconds | same as above |
| C2 per-gate red | same new-test command (negative cases) | gate not live on its own functional break, or break leaks across gates | seconds | same as above |
| C3 dist scoping | same new-test command (two-build cases) | gate reading the unpublished populated build | seconds | same as above |
| C4 ordering | same new-test command (static case) + live-list ordered assertions | composition reordered after architecture | seconds | same as above |
| Registry shape | `bun run contracts:verify` | gate-list schema drift | minutes | verification-gates.json edit |
| Enforcement parity | `bun run hooks:parity` | hook behavior drift | minutes | hook or gate-list edit |

Run neighboring live-file suites on completion (`verification-gates.test.ts`, `gate-route-binding-replay.test.ts`) to catch pinned expectations; recon found none pinning the disabled state. The brief names no whole-suite or merge check, so none is required. Not a slow-run leaf; no restart boundaries.

## Docs and credentials

No agent or human doc is affected: post-build-gate.md's generic `enabled`-flag rule already covers the flip, and no doc enumerates these gates as off.

The design names no credential variable, `akrogon status` shows no `Missing:` lines, and readiness inputs are empty: no human-only blocker.

## Open limitations

- The fixture `dist/` is committed static files, not a live `astro build` product; toolchain-level build failures stay covered by `test:mpa-navigation`.
- The post-build-gate.md path is proven by mechanically executing its documented procedure; an agent reading the doc is not asserted.
