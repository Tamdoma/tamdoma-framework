# Implementation report: template-anchor-ids

Mode: the plan.synthesis pass completed remaining work from the live checkout (implementation had already landed and been verified on the same head by the same seat's proof order); this implement pass verified the committed state, refreshed (no-op — `origin/main` unchanged at `78ee9bb65c`), reran proofs on the head, and ran `akrogon verify`. Config `implement: subagents`; the wave structure (U1/U2/U3 parallel, U4 after U1) is recorded in plan.md; the committed diff implements all four units.

## Base and head

- Base (`AKROGON_BASE`): `78ee9bb65c` (`origin/main` unchanged; refresh was a no-op — no prior/new head pair to record).
- Committed head: `a9683846ca` (`template-anchor-ids` branch).

## Changed files and reasons

- `.claude/skills/dev-build-astro/scripts/lib/comp-section-scan.js` (new): `scanElements`, `attrValue`, `extractCompSections` moved verbatim from `verify-mockup-fidelity.js`, plus `normalizeWhitespace` (extractCompSections uses it). Shared helper so the binding checker reads inner ids per `comp-*` block (D2).
- `.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js`: requires the lib, drops its copies; keeps a local `normalizeWhitespace` (still used by marker extraction). Fidelity behavior unchanged.
- `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js`: `--component-library <file>` flag (template-only, missing file -> `INVALID_INPUT`); library anchor index = inner ids per comp block excluding the wrapper element (range `el.start <= block.start` already excludes it — an interim `id !== block.compId` check was dead code and removed); pre-pass joins mounted ids per member route (non-null chrome + active-section components + `always` atoms) with `/<slug>` fallback for writer-less/unrouted members; `pageArg.route` gets the same fallback so same-page `#frag` resolves (D1, D3, D4).
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md`: optional `component_library_path` input; `--component-library <component_library_path>/_component-library.html` on Gates 12 and 13 for template units.
- `.claude/skills/design-create-compositions/SKILL.md`: `component_library_path` added to the finalize row's key inputs.
- `.claude/skills/design-create-compositions/kit/contracts.md`: Fragment rule paragraph extended with the template case (mounted-component inner ids; `when_present`, absent sections, unmounted components and the wrapper id approve nothing).
- Test commits `5d823c6`, `33ad31e`, `a968384`: verifier flag + `expectHalt` extension, 8 new fixture cases, 2 component stubs, docs assertions — all red at base, committed before product code.

## Commands run (through akrogon run-check; cited logs under `implementation/`)

- `check action-check-red: 1` — 7 new cases red at base (flag unknown / wrong halt reason / no findings); 34 existing cases green.
- `check composition-rules-red: 1` — both docs assertions red at base.
- Per-condition temp-edit violation runs (each discarded): `cond-t1-active-dropped` (conditional filter dropped -> conditional-absent went green-and-wrong), `cond-t2-when-present-joined`, `cond-t3-wrapper-included` (range widened -> wrapper id resolved), `cond-t4-route-fallback-dropped` (orphan-member refs passed unproven).
- `check action-check: 0` — 42/42 cases pass on head `a968384`.
- `check composition-rules: 0` — all fixtures + docs assertions pass.
- `check fidelity-replay: 0` — 17/17 internal-gate-function tests (fidelity lanes) after restoring `normalizeWhitespace` inside the verifier.
- `check composition-spine: 0` — 99/99; the recorded Gate 12/13 CLI stays clean (flag optional).
- `check hooks-typecheck: 0`, `check own-modules: 0`, `check lint: 0` (pre-existing infos only).
- `akrogon verify` — `verify leaf a9683846ca92f81ce761dd3473d2f65535af5f90: green` (~4 min wall).
- Setup: `bun install --frozen-lockfile --backend=copyfile` under the install lock (fresh worktree).

## Done-criteria -> proof

1. `#proizvodi` passes on a member whose active section mounts the component: `template-anchor-pass` exit 0 (also proves chrome ids on every member, always-atom ids, cross-route target-member list, writer heading slugs) — `check action-check: 0`.
2. Fails when conditionally absent / unmounted-only / `when_present`-only / wrapper-only / headingless / writer-less members: `template-anchor-conditional-absent`, `-unmounted`, `-when-present`, `-wrapper-only`, `-orphan-member` emit exact `unresolved-ref` findings — `check action-check: 0`.
3. Chrome ids on every member: `#site-nav` ref in `template-anchor-pass` on both members.
4. Single-page + writer slugs unchanged (34 pre-existing cases green), missing library and single-page flag halt `INVALID_INPUT` (`template-anchor-missing-library`, `-single-page-flag` `expectHalt` matched), finalize instructions pass the library at both gates (docs assertions), fidelity behaves as before (`fidelity-replay` 17/17).

## Known limitations

- Same-page `#frag` on a member with no writer file now fails through the `/<slug>` fallback rather than passing unproven — intended per design; recorded in plan.md D4.
- Nested `comp-*` blocks would join their ids into the parent block's list too; no library fixture nests them, and the design's mount set keys on the section's component id so the effect is nil. Noted for review.
- No paid or live stage was needed; composition-spine recordings replay recorded outputs (flag optional), per design proof limit C L5.

## check.fix round 1 (2026-11-05)

- Refresh: rebased `template-anchor-ids` from `78ee9bb` onto `origin/main` `e429308af` (prior head `7463422`, new head `9904f51`); no conflicts. Second refresh a no-op.
- Repaired A.F2 (Handed to A): `verify-composition-rules-fixtures.js` docs assertion now walks fenced blocks line-wise and requires `--component-library` in every website gate command (`check-candidate-bindings.js` + `<content_path>`), instead of counting raw occurrences (prose mentions alone reached 2). Deliberate break — flag deleted from Gate 13's command — failed `1 missing` (`check rules-f2-break: 1`); restored docs green (`check rules-f2-green: 0`). Commit `9904f51`.
- `check composition-rules: 0` rerun on head `9904f51` (runner itself changed since last green).
- `akrogon verify` on head `9904f5159f`: green (~4 min wall).
- B's F1 repair commits carried through the rebase unchanged; earlier criterion proofs remain green (their inputs untouched by this repair).
