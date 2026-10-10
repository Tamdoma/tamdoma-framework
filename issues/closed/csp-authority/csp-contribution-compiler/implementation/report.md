# Implementation report: csp-contribution-compiler

Base: `286235e6e` (AKROGON_BASE) → head: `fd8f9e9c3`. Debate off (`debate: no`); implemented plan.md directly in delegated mode, 5 units over 3 waves + in-lane fixture/straggler fixes and the stage-1 capture.

## Commits

- `270472609` U1: `_shared/libraries/csp/` — `directive-model.ts` (CSP_DIRECTIVES, REQUEST_KINDS, requestKindToDirective, directiveFallback), `compile.ts` (`CspContribution`, `compileCsp`, `CspPolicyFile`), `scripts/write-policy.ts` CLI, `csp-compiler.test.ts` (16 tests). A-approved interface amendment: `origin` gained `'baseline'`, `request_kind` gained `'none'`, baseline producer `build-owner-baseline`, baseline inside `contributions_sha256`.
- `0e192ce9f` U2: `security-hints.md` rewritten to emit `security.csp_contributions` + `csp_posture`; Lens/pages.dev/workers.dev origins, header rendering, `security.headers` all removed. Template/schema/contracts/quickref/decisions/write-deliverables/SKILL.md/apply-config/ga4-direct/gtm moved in lockstep; two doc-assertion cases appended to `analytics-config-contracts.test.ts`.
- `ef928c332` A in-lane: fixture analytics configs (mpa-navigation, dev-build-emdash ×2) migrated to `csp_contributions`; blueprint gate rows in 3 blueprints updated; `fixture-structure.test.ts` `security.headers` assertion replaced with `csp_contributions` shape (old expectation contradicted done-criterion 7).
- `c7114359c` U3: `pattern-build-origin.cjs` records `csp:{header,contributions_sha256}` in `.build-origin.json`/`.build-published.json`; `pattern-emdash-worker.ts` sets compiled CSP on every fetch response via `src/emdash/csp-policy.json`; `phases/setup.md` pre-build write-policy step; `csp-security-guide.md` rewritten to the contribution model; `csp-build-materialization.test.ts` (11 tests); emdash-kit fixture copies synced.
- `f19a14560` + `b36a690cc` U4: prep input `analytics_config_path` → `dist_root`; `runPrep` reads `dist_root/_headers` and merges into `public/_headers` byte-equal; `!emdash && analytics_config_path` gate gone; `csp_headers_absent` warn when built `_headers` missing; schemas/SKILL.md/emit-deploy-config.md/resolve-deploy-target.md/preflight.md updated; 4 new prep test cases; `validate-handoff-schema.test.ts` contract row renamed.
- `a66a1c36c` U5: `csp-spine.test.ts` (stages 1-6 + red case + 7-8 todos), `fixtures/csp-spine/` (Astro site, inputs, capture.ts, recordings scaffold, stages.json), `test:csp-spine` script + `framework:verify:core` membership + `test-changed-ownership.json` entry.
- `fd8f9e9c3` A in-lane: capture driver fixes (seed `.spec/shared/business/goals/conversion.md`; resolve child-written output at repo-root `.temp`); committed stage-1 recording.

## Done-criterion evidence

| # | Proof | Result |
|---|-------|--------|
| 1 Formspark+Botpoison fixture compiles policy allowing declared requests | csp-spine stages 2-3 (`bun test ./.claude/hooks/tests/csp-spine.test.ts`) | pass — `submit-form.com` form-action, `unpkg.com` script/connect |
| 2 analytics on/off; deploy doesn't skip | stage 5 two runPrep dry-runs (analytics-on dist, baseline-only dist) | pass — both ship headers |
| 3 no Lens/preview/staging; review-only dropped | stage 1 output assertions + compile unit tests | pass — recording output has zero such origins |
| 4 policy pre-build, built headers byte-equal in deploy | stage 4 (`dist/_headers` byte-equal, `.build-origin.json` csp block) + stage 5 byte-diff | pass |
| 5 contribution change invalidates build evidence | stage 4 staleness case (`contributions_sha256` differs after changed input) | pass |
| 6 Worker-generated responses explicit path; EmDash compiled in | stage 6 in-process `pattern-emdash-worker.ts` fetch (301 redirect carries CSP) | pass |
| 7 security-hints/csp-security-guide emit no final header, no Lens/preview | `analytics-config-contracts.test.ts` appended cases + doc rewrite | pass (4 tests) |
| 8 one real recorded security-hints run via launchSkillSession, Sonnet 5.5, skipPermissions:false, trusted consumer | `recordings/stage-1/` committed; replay asserts dispatch + `checkChildTier` + output shape | pass (captured by A; child halted once on missing conversion.md → seeded and re-captured) |
| 9 stages 1-6 in `bun run hooks:selftest`; contribution missing from emitted headers turns stage 5 red | `hooks:selftest` + red-case drift test | pass |

## Commands run (final, lane HEAD fd8f9e9c3)

- `bun run hooks:selftest` — 2310 pass, 2 todo (stages 7-8 stand-ins), 0 fail, ~102s
- `bun run hooks:parity` — 23 pass
- `bun run contracts:verify` — `contracts: ok` (pre-existing backlink warnings only)
- `bun run hooks:typecheck`, `skills:typecheck`, `test:migrate-deploy-workers:typecheck`, `hooks:typecheck:state-fixtures`, `fingerprint:typecheck` — all clean
- `bun run lint` — exit 0 (warnings only)
- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — 265 pass (334s)
- `bun test ./.claude/hooks/tests/csp-spine.test.ts` — 13 pass, 2 todo

## Base-run note

`extract-worker-reads-proof.test.ts` (2 tests) went red mid-pass with `js-yaml@5.4.3 Missing 'default' export`. Base checkout at `286235e6e` ran the same file green after `bun install`; cause was this lane's missing `node_modules` (the test symlinks `repoRoot/node_modules` into a scratch source dir; absent, Bun's cache resolved js-yaml 5.4.3). Fixed by `bun install --frozen-lockfile` in the lane — environmental, not a diff defect; no code change.

## Worker returns

- U1 (sa-1) `67048edd3`: complete; one approved contract question (baseline origin/request_kind).
- U2 (sa-2) `e1c5af17`: complete; surfaced stragglers A fixed in `ef928c332`.
- U3 (sa-3) `d9b8d8fb`: complete; `test:emdash-kit` cold-install fail pre-existing (verified same on stashed clean HEAD).
- U4 (sa-4) `137f77ca6`+`649b6997f`: complete.
- U5 (sa-5) `3166366a8`: complete; stage-1 recording left to A by design.

## Known limitations

- `write-policy.ts` takes one `--out-policy`; emdash projects run it twice (root + `src/emdash/`).
- `pattern-emdash-worker.ts` `withCsp` sets CSP on all fetch responses including `/_emdash/*` — uniform per the criterion; EmDash admin CSP authority is a separate future decision.
- Botpoison contribution emits only the pinned `unpkg.com` origins (script + connect); a dedicated Botpoison API host is unmeasured (chart INTAKE F7) — declared openly, no invented origin.
- Stage-1 recording replays `session.json`/`transcript-child.jsonl`; recapture = `bun .claude/hooks/tests/fixtures/csp-spine/scripts/capture.ts --stage 1`.
- `merge_checks` (`framework:verify`) intentionally not run — merge-time gate per repo config.

## Unverified criteria

None — all 9 done-criteria have passing proof in `hooks:selftest` and the named commands.

## check.fix (slot A, F2 repair)

Review B's repair pass left one finding assigned to A: **F2 — the `contributions_sha256` fingerprint was recorded but never consumed**, so a post-build contribution change could not mark build evidence stale.

**Repair (commit `ba64b0c66`):**

- New `dev-build-astro/scripts/verify-csp-freshness.ts` recomputes contributions from the current input files through the exported `collectContributions`/`toPolicyFile` in `write-policy.ts` (same collectors the pre-build run uses) and compares `contributions_sha256` + compiled header against the `csp` block in `dist/.build-origin.json`. Mismatch exits 1 with `CSP_STALE … owner=build-owner action=return_to_build_owner`; inputs present but no recorded `csp` block is stale; no inputs + no block exits 0.
- `write-policy.ts` gained the `import.meta.main` guard and exported `collectContributions`/`toPolicyFile`/`ContributionInputs`; CLI behavior unchanged (verified by CLI run + spine stages 2–5).
- Gate wiring: `post-build-gate.md` gained the `csp-freshness` content-safety check, command block, checklist row, and `CSP_STALE` failure-table row (return to build owner: rerun write-policy, then rebuild). `whole-skill-default.md` checklist mirrored. `setup.md` and `csp-security-guide.md` now name the executable check.
- `csp-spine.test.ts` stage 4 exercises the real script: fresh inputs → exit 0; post-build forms change → exit 1 with `CSP_STALE`/`owner=build-owner`. Test-Change trailer on the commit.

**Verification:** `bun run hooks:selftest` — 2312 pass / 2 expected todos (stages 7–8) / 0 fail; `hooks:parity` 23/0; `contracts:verify` ok; `tsc` on both touched scripts clean; `biome lint` on touched files: no errors.

**Status:** all 4 review-B fixes (F1–F4) now repaired. Leaf returns to `check.review` for the recheck cycle (fix_rounds: 1 of 3).
