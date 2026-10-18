# implementation/report.md — gate-input-sources

Mode: serial-solo (every wave held one unit; no workers, no worker worktrees).
Base: `b800b57920d74f10898f0f475bb6433efe9086f9` (AKROGON_BASE, confirmed at both refreshes; no rebase movement).
Head: `0341bf68c` on `gate-input-sources`.

## Changed files and reasons

- `.claude/skills/design-create-design-system/verification-gates.json` — `token-contrast` split from one wildcard `phases: ["*"]` entry into three same-id route-bound entries: default → `${output_path}/tokens.yaml`, satellite → `${output_path}/05-design-system/tokens.yaml`, targeted → `${design_system_path}`. `satellite-tokens-schema` converted from `phase: "per-site-design-system"` to `routes: ["satellite"]` (D1/D2).
- `.claude/skills/design-create-design-system/scripts/verify-token-contrast.ts` — `--verify` takes exactly one path arg; a missing file exits 1 naming it. Kills the multi-candidate first-existing fallback and the vacuous pass (#262). Usage-line exit codes updated: `candidates.length !== 1` → exit 2.
- `.claude/skills/dev-build-astro/subroutines/phases/build-verify.md` — `project_path` added to `inputs.required` so a missing build root is refused at handoff validation before 16 gates launch unbound (#240.3).
- `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` — `project_path` required; `component_library_path` and `analytics_config_path` declared optional so every gate placeholder on that route has a binding source.
- `.claude/hooks/tests/gate-input-sources.test.ts` — red-first test file (commit `90a3cdc8e`), then expectation corrections in `0341bf68c` (see below).
- `.claude/hooks/tests/verification-gates.test.ts` — red-first harness rebuild (commit `90a3cdc8e`).

## Commits

- `90a3cdc8e` test(gate-input-sources): red-first criterion tests (plan.synthesis pass)
- `0341bf68c` fix(gate-input-sources): bind one tokens file per route; require project_path on dev-build-astro manifests (this pass; carries `Test-Change:` trailer)

## Commands run (this pass)

- `akrogon run-check --name gate-input-sources-static -- bun test ./.claude/hooks/tests/gate-input-sources.test.ts` on `0341bf68c` → **green, 9 pass** — `implementation/check-gate-input-sources-static-1792264252744-88741.log`
- `akrogon run-check --name verification-gates-edited -- bun test ./.claude/hooks/tests/verification-gates.test.ts` on `0341bf68c` → **green, 34 pass** — `implementation/check-verification-gates-edited-1792264254876-89955.log`
- `akrogon run-check --name contrast-self-test -- bun .claude/skills/design-create-design-system/scripts/verify-token-contrast.ts --self-test` → **green** — `implementation/check-contrast-self-test-1792264256565-90929.log`
- `akrogon verify` on committed head `0341bf68c` → **green** — `implementation/check-cheap-1792264292860-93266.log`

## Done-criteria evidence

- **C1** default route passes on `output_path/tokens.yaml` alone (no `design_system_path` in the handoff): `Gate "token-contrast" passed` — gate-input-sources-static log, `criterion 1+2` test, commit `0341bf68c`.
- **C2** absent bound file fails, never a stand-in: satellite file present + `output_path/tokens.yaml` absent → `tokens file not found`, gate fails; direct CLI spawn asserts the stderr names the exact path. Same log/commit.
- **C3** satellite checks only `05-design-system/tokens.yaml`; targeted checks only `design_system_path` and passes with an unstamped decoy planted at `deliverable_dir/tokens.yaml` (the path the old first-candidate order picked). Same log/commit.
- **C4** `build-verify` and `page-assembly-finalize` handoffs missing `project_path` → `Missing required input: project_path`; carrying it → admitted. Same log/commit.
- **C5** shipped-surface enumeration clean (the 16× `${project_path}`/`dist_root`/library/analytics violations from the red run are gone); planted unbound placeholder flagged; absent value → binder refusal pre-launch (no `verification-gate-fail`, script never spawned). Same log/commit.

## Corrections to planned tests (allowed: wrong expectations)

Three assertions assumed surfaces the runner does not emit: `kv()` truncates meta values to 80 chars so bound paths never appear in gate output, and `GATE_INPUT_UNBOUND` detail lives in the pending-gate record, not stdout. Corrected to: `tokens file not found` + `not CONTRAST_VERIFIED_STALE` for the absent-file cases, a direct CLI spawn asserting the named path, and no-`verification-gate-fail` as the binder-refusal signal. Cited in the `Test-Change:` trailer of `0341bf68c`.

## Known limitations / unverified

- `dev-build-emdash` gates bind `phases: ["development"]`, which matches no shipped phase — informational only, out of scope (noted in plan).
- `project_path` has no automatic producer; operators/overlays supply it — that is criterion 4's refusal working as designed.

---

## check.fix pass — review F2/F3 repairs (2026-10-17)

Rebased at pass start onto `77fe461d0` (prior base `b800b5792` → new base `77fe461d0`; prior head `0341bf68c` → rebased `f2744bc6b`-equivalent `79095d5ed` chain; B's repair commits replayed as `54184f062`/`79095d5ed`).

### F2 — oracle corrected, shipped violations resolved

- Commit `dfe67af1b` (test): `bindableKeys` now counts only guaranteed sources per design 1.1 — required inputs, variant-required keys whose `when` holds for every dispatch in the context, carried outputs (`log_path`, `deliverable_dir` per output-type), derived `dist_root`. Phase-bound contexts carry blueprint + declared inputs; route contexts neither. Optional inputs, inactive variants and merely-declared outputs no longer certify. `Test-Change:` trailer cites review F2/F3.
- Red under the corrected oracle before the fix: `check f2-oracle-corrected: 1 implementation/check-f2-oracle-corrected-1792264889433-428186.log` — 35 violations: the four optional/variant Astro keys ×3 routes plus `${project_path}` on `dev-create-pitch` assemble + direct.
- Commit `ec8911242` (product): the four Astro keys move to unconditional `required` on `whole-skill-default`, `build-verify`, `page-assembly-finalize` (writer_content_path stays variant — not gate-bound); `assemble-pitch-page.md` gains a frontmatter `inputs.required: project_path`; `dev-create-pitch/SKILL.md` makes `project_path` required.

### F3 — criterion-1 admission case

- Same commit `dfe67af1b`: default-success fixture no longer supplies `design_system_path` (`targetedPath: null`); new test runs the real completion sharing the test spec root, asserts no pending gate, and runs the shipped `verification-gate-failure` enforcement rule to prove the next design skill (`design-create-components`) is admitted.
- Deliberate break (local, uncommitted): default gate arg flipped to `${deliverable_dir}/tokens.yaml` → the new test goes red (gate fails, `tokens file not found`); reverted and re-verified green.

### Proof after repairs (head `ec8911242`)

- `check f2f3-final: 0 implementation/check-f2f3-final-1792264991651-463112.log` — 13/13
- `check verification-gates-edited: 0 implementation/check-verification-gates-edited-1792264992250-463873.log` — 34/34
- `akrogon verify` on `ec8911242` → green — `implementation/check-cheap-1792265022709-464690.log`

---

## check.fix pass — red-merge repair for attempt 118b4b9f (2026-10-17)

Rejected run: base/merge-base `916a0e59b5f0fe6819f6a55d217bc443bb12a777`, tested head `83990b5452e15bbdcb416595a4b93dadec195af8`, memberless attempt. Recorded command:
`akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''` → red (`check-verify-1792266736077-3479670.log`, 4 failures all causal to this leaf).

Reproducing command (narrowest with the recorded runner): `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts ./.claude/hooks/tests/handoff-resolver.test.ts` — red on the rejected head (schema vocabulary conflict + 3 fixtures missing the newly required gate-bound inputs).

Repair commit `cd0a2d041` on rerun base `916a0e59b`, head `cd0a2d041e975041a409e4b4a32607b21c6a2c14`:
- `dev-build-astro/SKILL.md`: `schema_recommendations_path` moved from `optional` into the existing blueprint-variant `required` list — aligns skill vocabulary with the receiving manifests that require it (clears the 3 conflicts).
- `makeAstroArtifactRootHandoff` + 2 default-route handoff fixtures gain the five gate-bound inputs, preserving the tests' original artifact-root/admission coverage. `Test-Change:` trailers cite the merge-rejection output.

Proof on `cd0a2d041`:
- `check merge-repro: 0 implementation/check-merge-repro-1792266851838-3973272.log` — 394/394 across both reproducing files (was red on rejected head)
- `check f2f3-final: 0 implementation/check-f2f3-final-1792266857763-3978940.log` — 14/14 (leaf criterion proofs)
- `akrogon verify` → green — `implementation/check-cheap-1792266894061-3982445.log`
- `verification-gates.test.ts` inputs unchanged since its last green (`check verification-gates-edited: 0 ...-1792264992250-463873.log`), proof kept.

---

## check.fix pass — red-merge repair for attempt 733316a7 (2026-10-17)

Rejected run: base `916a0e59b5f0fe6819f6a55d217bc443bb12a777`, tested head `cd0a2d041e975041a409e4b4a32607b21c6a2c14`. Recorded command: the configured verify (bun install → guard own-modules → framework:verify) → red in core suite (`check-verify-1792268032634-321101.log`): `pipeline-contract.test.js:401` expected `per-site-design-system`, got `undefined`.

Reproducing command: `bun test ./.claude/skills/design-bootstrap-image-slots/test/pipeline-contract.test.js` — red on the rejected head (1 fail: ERR_ASSERTION on the legacy phase binding).

Repair commit `ffe7feca7` on base `916a0e59b`: the assertion now checks the D2 route contract (`routes === ["satellite"]`, default not covered); all valid/malformed token checks unchanged. `Test-Change:` trailer cites the merge-rejection output.

Proof on `ffe7feca7`:
- `check merge-repro2: 1 implementation/check-merge-repro2-1792268087591-2316297.log` (red on rejected head) → `check merge-repro2: 0 implementation/check-merge-repro2-1792268103726-2343002.log` (20/20 green after repair)
- `akrogon verify` → green — `implementation/check-cheap-1792268160393-2354664.log`
- Leaf criterion proofs green (`gate-input-sources.test.ts` 14/14 on this head — spot run during repair).
