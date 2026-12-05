# Implementation report: csp-embed-notes

## Base and head

- Base at implement start: `7277b65be1ffdb5cb8b733a1c30cdd056581e400` (= origin/main at session open; fetch showed main unmoved, no refresh needed at start).
- Implement-end refresh: main had moved to `c2340677dfa7315656de672843f18b6ce7808846` (tailwind-v4-guide landed meanwhile); lane rebased onto `origin/main` clean, zero conflicts, 4 commits replayed (rebase: test commit `a776d41ab1`→`3dc725b140`, U1 `6bb5438483`→`323f92e435`, U3 `31330fa3af`→`6cd2f5096d`, U2 `6fe3bcfefb`→`8ca0e66d85`). New AKROGON_BASE per `akrogon config`: `c2340677dfa7315656de672843f18b6ce7808846`.
- Final committed head: `8ca0e66d85d6a1ce37428870992ae106dab40e05`.
- The rebased-in main work (tailwind-v4-guide: `tailwind-integration-guide.test.ts`, tailwind docs, `gate-script-execution.ts`, lockfile/package) shares no file with this leaf.

## Changed files and reasons

- `.claude/skills/_shared/libraries/csp/discovery.ts` (U1) — `discoverEmbedNotes(project)`: regular files directly in the project root matching `/^csp-embed-.+\.json$/`, sorted, files only; header comment now describes both discovered input families. D1.
- `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts` (U1) — `collectContributions` consumes `discoverEmbedNotes` where the `--embed` loop sat; `embeds` channel removed from `Args`/`ContributionInputs`/`parseArgs`/usage; `--embed` joined `REMOVED_FLAGS` (exit 2 naming it); `embedContributions` accepts a `data:` source verbatim for kind `font` only, failing other kinds naming the file; doc comments updated. D1, D2, D3.
- `.claude/skills/dev-build-astro/scripts/verify-csp-freshness.ts` (U1) — same channel removal and removed-flag (generic message covering both flags); `hasInputs` counts discovered embed notes. D1, D2.
- `.claude/skills/dev-build-astro/scripts/build-entry.ts` (U1) — `parseArgs` halts `INVALID_INPUT` naming `--embed` before any step; `embeds` array/interface field/step-3 forwarding removed; usage comment updated. D2/E1.
- `.claude/skills/dev-build-astro/verification-gates.json` (U2) — one new entry `csp-freshness`: blocking, routes exactly `["build-verify"]`, script `scripts/verify-csp-freshness.ts`, args binding `${project_path}`/`${dist_root}`/`${analytics_config_path}`/`${forms_path}`, `timeout_ms` 15000, `artifacts: []`, positioned directly after `form-declarations` (verified: index 16 of 22, neighbors form-declarations | csp-freshness | schema-conformance). D4.
- `.claude/skills/dev-build-astro/subroutines/phases/setup.md`, `build-verify.md`, `post-build-gate.md`, `whole-skill-default.md`, `.claude/skills/dev-build-astro/libraries/csp-security-guide.md` (U3) — `--embed` dropped everywhere; note-writing rule (`<project>/csp-embed-<provider>.json`, discovered by name) added to setup.md and the guide; the CSP evidence pre-check paragraph and its command block deleted from post-build-gate.md; the descriptive `csp-freshness` gate bullet kept (names no `scripts/` path); the post-build-gate checklist line re-scoped to the build-verify route; the whole-skill-default checklist line deleted; the guide's freshness description corrected to the registry launch (stale `same input flags` claim removed — sibling-claims lesson applied). D5.
- Test files were written at plan time in `a776d41ab1` (rebased `3dc725b140`) with per-file `Test-Change:` trailers; implementation edited no test. D6's one-gate-path edit and the replay deferred entry landed in that commit; U4's spine/freshness/compiler/materialization rewrites also landed there, so U4 held no implementation work (implementation note in plan.md).

## Workers

- Wave 1: U1 csp library + build-entry (worker commit `a3c9cc96eb`, cherry-picked as `6bb5438483`). Clean return, no mismatches. Worker output verified: 45/46 in csp-compiler with the single documented wave-2 scan failure, headers-freshness 6/6, typecheck clean.
- Wave 2: U2 gate registration (worker commit `75e5f9b853`) ‖ U3 docs (worker commit `5fb0ee8563`), cherry-picked in the safe order U3 then U2 (docs first: the docs-only state is green with U1 alone; the registry-only intermediate state is not, because one-gate-path criterion 3 scans live). Both clean returns, no mismatches.
- All three worker worktrees removed (`git worktree list` holds no csp-embed-notes-u* path); no leftovers.

## Commands run and results (final head `8ca0e66d85`, all through `akrogon run-check` unless exempt)

Criterion proofs:

- `check final-compiler: 0` — `bun test --isolate ./.claude/hooks/tests/csp-compiler.test.ts`, 46/46 pass on `8ca0e66d85`. Covers criteria 1, 2, 3: discovery compile (wrong-name exclusion, root-level-only, sorted malformed failure), `--embed` exit-2 refusals of both scripts, build-entry `INVALID_INPUT` refusal, the repo scan with zero offenders, and the `data:` font/image/malformed triple.
- `check final-headers-freshness: 0` — 6/6 pass. Covers criterion 1's freshness half: a root `csp-embed-youtube.json` alone counts as an input — faithful build passes, missing recorded csp block fails `no_recorded_csp`.
- `check final-freshness-gate: 0` — `csp-freshness-gate.test.ts` 3/3 pass. Covers criterion 4: static registry entry, runner pass after a faithful compile, runner fail with `CSP_STALE` in output when the compile dropped `--forms` while the handoff names `forms_path`.
- `check final-csp-spine: 0` — `bun test --isolate --timeout=300000 ./.claude/hooks/tests/csp-spine.test.ts`, 20/20 pass. Covers the spine rewrite (D7) end to end: compile through live-worker proof, freshness, effective-policy and served-policy stages all carry the youtube/vimeo grants discovered without flags.
- `check final-materialization: 0` — 17/17 pass. Covers criterion 5's doc pins: setup.md carries no `--embed` among the removed flags, setup.md and the guide name `csp-embed-`.
- `check final-one-gate-path: 0` — 8/8 pass. Covers criterion 5's runner-only-path half: no prose line in the three files names a registry gate script (proves post-build-gate.md holds no freshness command now that the script is registered).
- `check final-live-list: 0` — 20/20 pass; `check final-replay: 0` — 5/5 pass; `check final-input-sources: 0` — 14/14 pass. Covers criterion 5's gate-binding suites on the merged registry.
- `check final-headers-region: 0` — 26/26 (adjacent safety: the leaf touches write-policy's contributor path the region tests exercise).
- `check final-entry-docs: 0` — 26/26; `check final-typecheck2: 0`; `check final-skills-typecheck: 0` (adjacent safety).
- `akrogon verify` on the committed head: **green** — `verify leaf 8ca0e66d85d6a1ce37428870992ae106dab40e05: green` (setup exit 0, cheap exit 0 on a fresh checkout).

Earlier runs superseded or informative:

- `check pick-u1-compiler: 1` — post-cherry-pick lane state after U1 alone: 45/46, the single failure exactly the planned wave-2 scan interaction (`no caller passes --embed` naming the five doc files). Expected intermediate state; green after U3 landed (`merged-compiler` 46/46, superseded by final).
- `check pick-u1-headers-freshness: 0`, `check merged-compiler: 0`, `check merged-one-gate-path: 0`, `check c5-csp-spine-mid: 0` — pre-rebase lane greens, superseded by the final runs on the rebased head per the rerun rule.
- `check final-typecheck: 2` — `error TS2307: Cannot find module '@tailwindcss/node'`: the rebase pulled in tailwind-v4-guide's new dependency and the worktree install predated it. Not a leaf-caused red; resolved by running the config setup (`bun install --frozen-lockfile`) and rerun green as `final-typecheck2`. No retry/known-red judgment needed: the cause was diagnosed and fixed, not a flaky or base red.
- Worker-cited logs: `check u1-compiler: 1` (expected wave interaction), `u1-headers-freshness: 0`, `u1-typecheck: 0`, `u2-freshness-gate: 0`, `u2-live-list: 0`, `u2-input-sources: 0`, `u2-replay: 0`, `u3-materialization: 0`, `u3-compiler-scan: 0`, `u3-one-gate-path: 0`, `u3-entry-docs: 0`, `u3-page-plan-docs: 0`.

Logs under `implementation/check-*.log` / `capture-*.log`.

## Wall time

All suites are seconds (largest single file: live-list at ~1.3 s, spine ~1 s warm). `akrogon verify` (setup + cheap, minutes-sized): the cheap run completed inside the single verify invocation; total verify wall time was roughly 8 minutes of mostly waiting behind the tailwind-v4-guide land run and the fresh-checkout install.

## Done-criteria mapping

1. Compile discovers `csp-embed-<name>.json` without a flag; another name contributes nothing — `final-compiler` green (discovery describe), `final-headers-freshness` green (note-only freshness), `final-csp-spine` green (root-level notes in the full pipeline).
2. `--embed` refused non-zero naming the flag at all three entry points; nothing outside refusal code/tests/recordings names it — `final-compiler` green including the scan test with zero offenders.
3. `data:` font compiles `font-src data:`; `data:` image fails naming the file; malformed note fails naming the file — `final-compiler` green (data: describe).
4. Runner runs `csp-freshness` on build-verify; passes after a fresh compile, fails `CSP_STALE` when the compile dropped a contributing input the handoff names — `final-freshness-gate` 3/3 green; registry presence and binding confirmed dynamically by `final-live-list`/`final-input-sources`.
5. post-build-gate.md holds no CSP freshness command; setup.md and the guide name the note pattern; the CSP and gate-binding suites pass — `final-one-gate-path` (live scan), `final-materialization` (pins), `final-live-list`/`final-replay`/`final-input-sources` (binding suites) all green.

## Known limitations and unverified criteria

- Open limitation preserved per design Exclusions (locked): on the `default` and `page-assembly-finalize` routes the freshness pre-check is gone and nothing replaces it; a mistyped build-entry flag is still stored and ignored there. No test asserts a refusal there — stated cut.
- No unverified criteria. No paid calls anywhere in the leaf. No credentials needed (no `Missing:` lines at implement; env inputs are for other leaves).
- No base reds found; no test corrections needed; no worker deviations.
