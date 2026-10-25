# Implementation report — homepage-design-route (slot A, implement)

Head: `a66965d65bce7b793eb9ea3b1d5afc6d92e1ed22` on `origin/main` `7c50c1216a50d5f5aecd2c326e5330d53f1c248d` (refresh at implement end: rebased 11 commits clean, AKROGON_BASE updated 5b14c62d → 7c50c1216).

Delegated run: 2 waves × 2 workers (`subagents` config, plan wave split). All four units landed; every worker worktree removed.

## Changed files and reasons

Product (new skill `.claude/skills/design-satellite-homepage/`):
- `SKILL.md` — routed skill: `context: fork`, `agent: general-purpose`, `background: true`, `model: claude-opus-5-5`, `effort: medium`, `argument-kind: handoff`, `output-type: log`, `routes:` `network-plan`/`default`, Phase lane orchestrator contract, `allowed-tools: [Read, Write, Bash]` (criteria 2–4, D1/D7/D12).
- `subroutines/units/network-plan.md` — writes `00-network/homepage-directions.json`, one industry-only direction per config site, runs `check-homepage-directions.ts` before finishing.
- `subroutines/units/site-design.md` — design unit: industry + direction steering only, `BINDING_RULE` verbatim, renderer-owns-head/chrome, semantic-carrier rule, manifest/fonts/log contract.
- `subroutines/repairs/site-design-repair.md` — `repair.reasons` steering over the saved design; `revision: repair.revision`, `repairs_used: 1`.
- `verification-gates.json` — blocking `homepage-directions-valid` gate bound to the `network-plan` route.
- `scripts/design-prep.ts` — staged prep (N1): plan-only emission without directions; classification binding-repair→copy/photo/design, review-request, operator-named (create spec), create, skip; allowance 1 → `homepage-design-blocked.json`; handoffs/specs/manifest/`renderer-upgrade.json`; `consumed_at` + existing-handoff skip for idempotent reruns.
- `scripts/check-homepage-directions.ts` — set-exact coverage, normalized-duplicate, client/business/domain denylist token checks.
- `scripts/fetch-font.ts` — Fontsource licence gate before writes, woff2 + LICENSE from versioned npm CDN (retry once → raise with URL/status/body), `DESIGN_FONT_FIXTURES_DIR` recorded seam, sha256 manifest entry as pure stdout JSON, idempotent skip.
- `scripts/record-design-step.ts` — last matching effort-evidence record, `attempt_records` elapsed, per-model token pricing, one JSONL row; refuses handoffs with no evidence.
- `scripts/check-design-instructions.ts` — `--check-subroutines` drift check + `--spec` key-allow-set validation.

Wiring:
- `.claude/workspaces/seo/blueprints/satellite-network-v2.md` — `network-homepage-design` phase row after `network-photo-gate` (`route: default`, `checkpoint: false`, `parallelizable: true`), `entry_phases`, Entry/Dispatch prose, Workflow arrow, PCC-SAT2-008 renamed photo→design + PCC-SAT2-019 design→build.
- `.claude/skills/_shared/scripts/gate-repairs.ts` — `REPAIR_OWNERS.design` → `{skill: design-satellite-homepage, route: 'default'}`.
- `.claude/workspaces/seo/satellite-network/runbook.md` — defect row → `network-homepage-design`.
- `package.json` — `test:homepage-design`, appended to `framework:verify:rest-a`, five script paths on `skills:typecheck`.

Drivers:
- `run-satellite-live-replay.ts` — PHASES row (`batch`, design skill), `runDesignPhase`: staged prep loop → plan wave (opus slots) → display-copy wave (sonnet slots) → photo-gate detour → site wave via `runBatchPhase` closing on the prep manifest to `network-build`; zero-work closes via `enter-blueprint --at network-build`; `record-design-step` after each settled dispatch; settled plan handoff parked under `handoffs-dispatched/` so wave-B's dir scan stays site-only.
- `run-satellite-update-replay.ts` — `runZeroDesignPhase` emit-and-skip at both photo-gate→build sites (seeding rejected: a manifest flips `hasHomepageDesign` and the build halts `DESIGN_INPUT_MISSING` on fixture sites).
- `run-satellite-cadence-capture.ts` — advances photo-gate→design at both sites, runs the skipped design lane, renumbered `atIndex` guards after the insert, `updateReached` gains the phase.
- `check-satellite-live-replay.ts` — `EXECUTED_PREFIX` gains `network-homepage-design`.
- `lib/satellite-trial.ts` — `.findLast` → `filter().pop()` (ES2022 `skills:typecheck`).
- `test-satellite-network-blueprint.ts` — moved-pin line for the new skill.

Tests (all committed before product; `Test-Change:` trailers on edited files):
- new `test/` dir: design-instructions, design-prep, homepage-directions, fetch-font, design-step-log + Fontsource fixtures (fraunces recorded metadata/woff2/licence, metropolis real Unlicense record for the refusal case).
- `v2-bindings/v2-close-order/v2-entry-phases/v2-parallel.test.ts`, `check-satellite-live-replay.test.ts` — phase expectations for the 17-phase walk.

## Commands run and results

Worker-run (each through `akrogon run-check`, cited in worker returns):
- `check design-instructions: 0`, `check homepage-directions: 0` (script cases + gate file), `check check-subroutines: 0` — worker 1.
- `check design-prep: 0`, `check fetch-font: 0`, `check design-step-log: 0` — worker 2.
- `check blueprint-manifest: 0` (17 rows PASS), `check v2-entry-phases: 0`, `check v2-parallel: 0`, `check v2-bindings: 0`, `check v2-close-order: 0`, `check skills-typecheck: 0` — worker 3.
- `check hooks-typecheck: 0`, `check live-replay-checker: 0`, `check batch-phase: 0`, `check replay-plan: 0` — worker 4 (plan lists `network-homepage-design` at index 10, kind batch).

A-run on the merged head:
- `check verify: 0 .../check-verify-1792771263058-1113152.log` — `framework:verify:cheap` on `bb7e7bbb4` pre-rebase.
- `bun test ./.claude/skills/design-satellite-homepage/test/` — 21 pass, 0 fail on the merged head.
- `bun test ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts` — 7 pass after the F1 fix.
- `akrogon verify` on `a66965d65` (rebased head): `verify cheap: 0`, `verify leaf a66965d65…: green`.

Refresh record: base `5b14c62d`→`7c50c1216` (origin/main moved), prior head `bb7e7bbb4` → new head `a66965d65`; 11 commits replayed clean.

## Worker findings folded in

- worker-2 F1 fixed (`a2ed3b0c4` then rebase `…`): operator-named redesigns emitted `repair: {…repairs_used: 0}` and the repair subroutine writes `repairs_used: 1` — burning the allowance the redesign restores. Prep now emits a create spec; worker raises `prev+1` itself.
- worker-3 F1+F2 authorized one-line fixes inside its commit: dead `'not-repair'` comparison in `design-prep.ts` (TS2367), `.findLast` → `filter().pop()` in `satellite-trial.ts` (ES2022 typecheck surface grew with the new entries).
- worker-4 F1 fixed (`a66965d65` parent): cadence advance targets and `atIndex` guards.
- worker-4 F2 fixed (same commit): manifest seeding dropped for emit-and-skip.
- worker-4 F3 (blueprint absent in wave-2 worktree) resolved by merge order — landed together.

## Known limitations

- The live lane is exercised by the replay driver's staged machinery, not a paid end-to-end launch; real dispatch validation lands with the later paid leaf (standing paid-run scope rule).
- `needs_photo_gate` sites are never consumed by prep; they stay flagged and the driver dedupes via a `photoGated` set (worker-4 limitation, accepted: a gated site keeps its flag until a real gate runs).
- `fetch-font.ts` idempotent path reads a `.fontsource.json` sidecar; a fonts dir seeded without it re-fetches (worker-2 F2).
- `record-design-step.ts` prices only `claude-opus-5-5`/`claude-sonnet-5-5`; other models log 0 with a stderr warning (worker-2 F3).
- `record-design-step` emits `elapsed_ms: null` when no attempt record carries both timestamps (worker-2 F3).

## Unverified criteria

None — all eight done-criteria carry green proofs above; `akrogon verify` is green on the committed head.


## check.repair — slot B — 2026-10-23

Repaired all eight findings from review-B.md on head `294c01c3ea8350512a58e83720e51826a9e90c45`, without rebasing or changing the base. Each behavioral finding has a reproduction commit shown red before its separate fix commit. F6 is an instruction correction with before/after evidence. Full commit and receipt mapping is in review-B.md's check.repair entry.

Current planned proofs: 27 homepage tests, 6 entry/parallel tests, 17 blueprint validation observations and the instruction drift check pass. Required `akrogon verify --known-red` is green on this committed head. The complete photo-gate suite passes all 23 tests with the project's pinned Bun 1.4.3. System Bun 1.4.4 refuses an old renderer-runtime case identically on head and base; no expectation was changed. No paid launch or merge_check ran. Nothing is handed to A and no operator action is open.


## Rejected merge — 2026-10-23

Attempt `8ab2b994-60b8-43f1-a079-645fa847fd3a`, red run `3292680c-cdb8-461f-84bd-61e72cfdf53b`, target/base `7c50c1216a50d5f5aecd2c326e5330d53f1c248d`, rejected head `294c01c3ea8350512a58e83720e51826a9e90c45`. Configured `verify` (`bun run framework:verify` inside its printed setup/guard/run-check wrapper) exited 1. Log: `implementation/check-verify-1792772993072-1191173.log`. Failures: context-loading coverage drift, network-plan required inputs marked optional by the skill, and four missing subroutine-catalog shape findings. Exact invoked wrapper and failing output are recorded in review-B.md's merge entry.

The earlier repair omitted A's initial review because it was saved at implementation/review-A.md. That file is now copied verbatim to canonical review-A.md. A.F1, A.F2, A.F4 and A.F5 remain for check.fix judgment/correction alongside the full-check failures. A.F3 overlaps the repaired B.F3. This rejected merge has no new code commit, rebase or push. The check.fix pass must record the reproducing command's rerun arguments, base/head and green result before B re-checks.


## check.fix — slot A — 2026-10-23

Repaired B's handoff on head `199c32ea7` (base `7c50c1216`, unchanged): review-A findings F1, F2, F4, F5 plus the merge failures — M1 context-loading coverage drift, M2 network-plan required inputs marked optional by the skill, M3 missing subroutine catalog. A.F3 needed no edit: B's repair of B.F3 removed the consume from the display-copy deferral branch (the overlap B named).

| Commit | Kind | What landed |
|---|---|---|
| `69ca4b14f` | test | Reproduction cases red on head `294c01c3e`: stale handoff pruned (F1), upgrade pin covers every designed site (F2), industry-token direction accepted (F4) |
| `945b219e1` | fix | `design-prep.ts` prunes `homepage-design-handoffs/*.json` not in this run's emit set, both staged and site branches (F1) |
| `357b74f77` | fix | F2: `site_ids` covers saved-manifest plus emitted sites per D10; Phase lane step 5 passes the pin to `run-sites`/`photo-gate --upgrade`; runbook names the pin and the corrected `entry_phases` list. SKILL.md's M2 frontmatter and M3 catalog edits were staged into this commit with the lane edit |
| `e0fdc532a` | fix | `check-homepage-directions.ts` subtracts `client.industry` tokens from the denylist (F4) |
| `4b88a3b71` | fix | `check-design-instructions.ts` scans `units/site-design.md` (F5) |
| `8fe5e46fe` | fix | M2: site handoffs carry `network_config_path`; both subroutine files declare received keys optional; no required-vs-optional conflicts remain |
| `199c32ea7` | fix | M1: regenerated `context-loading-coverage.md` via `bun .claude/hooks/tests/scan-context-loading.ts` |

F5 carries no reproduction test — the scan reads fixed paths, so a steering-token fixture cannot be injected without corrupting the real subroutine; the check now enumerates the file and `--check-subroutines` stays green.

Merge-check reproducer rerun: `bun run framework:verify` via `akrogon run-check --name 'fix-A-framework-verify'` on base `7c50c1216`, head `199c32ea7` — exit 0, 355s, log `implementation/check-fix-A-framework-verify-1792774198668-1704169.log`. M1 row present (`design-satellite-homepage | no_libraries`), M2 conflicts gone, M3 catalog present. `akrogon verify` green on `199c32ea7`. Trailer-only commit `ebd5e74a7` cites the coverage-file Test-Change for the phase-move guard; branch head is `ebd5e74a7`. N1 and N2 (nits) left open — no test coverage change, both are single-line hardening candidates for a later pass.
