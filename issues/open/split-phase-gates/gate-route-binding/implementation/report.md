# Implementation report: gate-route-binding

Base: `286235e6e7d27ff78da601d7eb83c551466aa106` — Head: `2509c73df` (5 commits, 4 delegated workers + 1 lane commit)

## Changed files and reasons

| Commit | Files | Reason |
|---|---|---|
| 4a47734b8 (U1) | `dev-build-astro/verification-gates.json`, `dev-build-astro/SKILL.md`, `hooks/tests/verification-gates.test.ts` | `routes: [default, build-verify, page-assembly-finalize]` on every gate; `enabled: false` on architecture-compliance/sitemap-shape/consent-lifecycle/schema-conformance; `mockup-prefix` entry removed; `build-verify` route gains `phases/post-build-gate`; satellite fixture binds `design_system_path` (required by strict arg binding). |
| bf054b280 (U2) | `workflow/scripts/contracts-verify.ts`, `hooks/tests/contracts-verify.test.ts` | Static refusal of gate `routes` names absent from SKILL.md `routes:`; exclusivity `routes` XOR `phases`/`phase`; non-empty string array validation. Findings fold into `skillFrontmatter` channel. |
| cbfa24031 (U3) | `hooks/posttool/skill-completion.ts`, `hooks/tests/gate-route-binding.test.ts` | Route resolution in `runVerificationGates` mirroring `buildContext` precedence (phase route, handoff.route override); `resolveGateArg` — every `${key}` must bind non-empty or `GATE_INPUT_UNBOUND`; `${dist_root}` from `readPublishedBuild(project_path)` bound to the dispatch window (`built_at >= opened_at`), handoff input ignored; `GATE_ROUTE_UNDECLARED`/`GATE_ROUTE_UNRESOLVED`/`GATE_BINDING_CONFLICT`/`GATE_DIST_ROOT_FOREIGN_BUILD` all fail closed. 16 new tests. |
| 8edbc3485 (lane) | `hooks/checksums.json` | Regenerated hook integrity manifest after U3's hook edit. |
| 2509c73df (U4) | `post-build-gate.md`, `docs/validation.md`, `hooks/tests/gate-route-binding-replay.test.ts`, `hooks/tests/fixtures/gate-route-binding/**` | Commands block replaced by gate-list contract (file order, `enabled`, `${key}`/`${dist_root}` binding, named errors); subroutine-only verifiers labeled; Hook-Enforced Gates section updated to route semantics; recorded real `build-verify` run + replay test. |

## Criterion → proof

| # | Proof | Result |
|---|---|---|
| 1-3 | `bun test --isolate ./.claude/hooks/tests/gate-route-binding-live-list.test.ts` — real SKILL.md and gate list through completeDispatch, direct build routes, split finalize/resumed redispatch, all source-only routes in direct/blueprint mode, apply-change followed by build | 14/14 pass (B repair) |
| 4 | same file — `GATE_INPUT_UNBOUND` on unbound/empty args, gate never launches | pass |
| 5 | `bun test ./.claude/hooks/tests/contracts-verify.test.ts` (T61-T65) + runtime `GATE_ROUTE_UNDECLARED` case; `bun run contracts:verify` on real tree | 66/66 + `contracts: ok` |
| 6, 11 | `bun test ./.claude/hooks/tests/gate-route-binding-replay.test.ts` — recorded `build-verify` run (session `e5bb627e-a50f-4496-8171-00461737ae98`, Sonnet 5.5 parent AND child — consumer skill model pinned post-sync, `skipPermissions:false`) ran all 11 enabled gates in file order, no unlisted gate script; `commands.json` mirrors transcript; replay asserts the transcript's child model is `claude-sonnet-5-5` | 5/5 pass (F3 repaired) |
| 7 | `bun test ./.claude/hooks/tests/verification-gates.test.ts` — other skills' `phases`/`phase` gates unchanged | 34/34 pass |
| 8, 9, 10 | `gate-route-binding.test.ts` cases 7-9 keep fabricated-record negatives (stale/absent pointer → `GATE_DIST_ROOT_FOREIGN_BUILD`, `inputs.dist_root` ignored). Positive proof: `bun .claude/hooks/tests/fixtures/gate-route-binding/scripts/prove-live-build.ts` stages the mpa-navigation fixture, runs a real `astro build` (real publisher writes `.build-published.json`, nondefault `dist-mpa`), then calls the real `completeDispatch` with no `dist_root` input and a spawnSync argv tap — retained `recordings/live-build/proof.json` shows all 11 enabled gates ran with the record's `built_root` and the dispatch completed clean | pass (F2 repaired) |

## Commands run (A)

- `AKROGON_BASE=286235e6e… bun run hooks:parity` — 23/23 pass
- `bun run contracts:verify` — `contracts: ok` (2 pre-existing warnings on `test-audit-backlink-portfolio` `outputs_written` shape, unrelated)
- `bun run hooks:typecheck` — clean
- `bun run hooks:selftest` — 2294/2294 pass, 111s wall. First run failed 2 tests in `extract-worker-reads-proof.test.ts` (`js-yaml@5.4.3` cache resolution, missing `default` export); root cause was the lane worktree missing `node_modules`, not the diff — verified by running the same file green on a detached `286235e6e` base worktree after `bun install` there, then green on the lane after its own `bun install`. Base worktree removed.
- `bun run test:mpa-navigation` — pass, real astro build (~5 min wall, first run killed because it raced U4's fixture copy; rerun after landing was clean: install→build→playwright→15 gates, all pass)

## Known limitations / notes for review

- `enabled: false` gates (architecture-compliance, sitemap-shape, consent-lifecycle, schema-conformance) are inert until deferred-gates-enable flips them — per design.
- Recording consumer deviation: the named `.temp/proof-34b/consumer` was evicted mid-run by a concurrent lane session; the run used a wholesale copy at `consumer-u4`. Documented in `meta.json` + U4 report.
- `analytics_config_path` et al. are now strict-bound on build-route handoffs — a bare build-verify dispatch without them stops `GATE_INPUT_UNBOUND`. Intended per criterion 4; the recorded run carries them.
- `record-build-verify.ts` exists for re-recording when `post-build-gate.md` changes; replay is transcript-derived, `commands.json` is checked as a mirror.
- `mockup-prefix` self-test still runs via `phases/build-mockup` and `mpa-navigation/run.js` — only the consumer gate list entry was removed.

## Unverified criteria

None. `merge_checks` (`bun run framework:verify`) deferred to merge per protocol.

## check.fix additions (A)

- F2: `prove-live-build.ts`/`prove-live-build-lib.ts` drivers plus retained `recordings/live-build/proof.json` + `.build-published.json`. Env rebinds before hook imports; `.claude` under the temp root symlinks to the real tree so real verifiers run.
- F3: `record-build-verify.ts` gained `pinChildModel()` (overrides the consumer copy's `model:` to `claude-sonnet-5-5` post-sync; the launcher `--model` selects only the parent) and moved its lane dir to `gate-route-binding.lane/` with `log_path` rooted at the consumer's `.spec` — concurrent lanes wipe `.temp/*` mid-run, which lost U4-era evidence and blocked one launch. Recording re-captured (session `e5bb627e-a50f-4496-8171-00461737ae98`); replay now asserts the recorded child model against the transcript. `commands.json` was regenerated from the same transcript after the extraction regex learned `$VAR/verify-*` invocations.
