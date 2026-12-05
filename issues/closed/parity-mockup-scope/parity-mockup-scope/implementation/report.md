# Implementation report: parity-mockup-scope

Delegated run: wave 1 holds two units (U1 script/fixtures, U2 registry/docs), so two workers ran in parallel worktrees; A cherry-picked, resolved the csp-embed-notes rebase conflict, made the one authorized lint correction, and ran all proofs.

## Base and head

- Branch point on main: `7277b65be1ffdb5cb8b733a1c30cdd056581e400` (AKROGON_BASE at plan)
- Refresh 1 at implement start: `origin/main` had advanced to `c2340677df` (tailwind-v4-guide landed); clean rebase, no conflicts. Prior base `7277b65be1`, new base `c2340677df`.
- Refresh 2 after the last unit commit: `origin/main` had advanced to `8ca0e66d85` (csp-embed-notes landed); rebase conflicted in two test files, resolved inside the rebase (below). Prior base `c2340677df`, new base `8ca0e66d85`; prior head `aa2cdb5afd`, new head `a3e084a10b`.
- Committed head: `a6e1e6048e` — tree-identical to `a3e084a10b97774a2df50fe48a24d84d054d87d4` (the verified head) plus two empty citation-only commits `48384d5625` and `a6e1e6048e`, so the `akrogon verify` green receipt carries to the final tree.

## Rebase conflict resolution (csp-embed-notes landed first, exactly the design's second-to-land case)

- `.claude/hooks/tests/one-gate-path.test.ts`: csp-embed-notes had removed the CSP assertion from criterion 6 leaving only the parity assertion, with a comment naming this leaf as the one that deletes the test. Resolution per the brief ("If that was the last assertion, it deletes the test"): the whole criterion-6 describe is deleted; this leaf's parity-absence describe stands. Cited brief outcome, not an expectation weakened for convenience: the test's own main-side comment instructs exactly this.
- `.claude/hooks/tests/gate-route-binding-replay.test.ts`: deferred set keeps both `scripts/verify-csp-freshness.ts` (main) and `scripts/verify-variant-parity.ts` (this leaf) — both true sides.
- Both files green in the merged tree (`check c5-suites-final: 0`).

## Changed files and reasons

Commits in order on the branch:

1. `44f7c40f10` test commit (plan-time, rebased): walk fixture bytes (six folders byte-verified against Buffalo `stash@{0}^3` blobs, `fail-layout-box/dist/index.html` sha256-verified against `stash@{0}`), expect.json message needle, harness `message` machinery, red-first edits across five hooks test files.
2. `dfecb9b590` citation commit (empty, trailer-carrying).
3. `a5c6c13b1a` U2 (worker commit `43a25161b5` cherry-picked): `verification-gates.json` parity entry (last gate, key order matching the file); `phases/build-verify.md` `chosen_variant_path` optional→required with the parity-gate description; `SKILL.md` description-only correction (stays optional); four blueprints gain the byte-identical binding line; `post-build-gate.md` loses exactly the parity bullet; `contracts.md` + `component-construction.md` walk hunks verbatim; `pattern-gitignore` gate-report block plus the two one-clause mention corrections.
4. `032a7bc46a` U1 commit 1 (worker `8c54974a15` cherry-picked): walk script diff applied with `git apply` (byte-fidelity verified: the only diffs vs `git show stash@{0}` are the plan-time harness edit and the item-8 concatenation — 131 leaf-edit lines, zero other); item-8 message concatenation verbatim per D2.
5. `f5c90becc2` U1 commit 2 (worker `61f5f9a9f5` cherry-picked): `--library` CLI (refusals before scans, file/folder resolution, no-op exit 0 with no browser and nothing written, missing-record exit 2), all 20 fixture folders re-layouted as byte-unchanged `git mv` renames, `no-variant-code` fixture, CLI matrix replacing the failure-visibility block.
6. `a3e084a10b` A's lint correction: `dev-build-astro/phases/build-verify:chosen_variant_path` catalogued in `KNOWN_REQUIRED_OPTIONAL_CONFLICTS` with its reason — the design locks this shape (required in build-verify as the gate's binding source; optional in SKILL.md because default/direct carry no mockup), so the lint's completeness assumption is the wrong expectation. This is U2's reported mismatch, resolved by A under the wrong-expectation exception with the brief line cited in the trailer.

Docs: the plan's doc checklist is fully covered by commit 3; grep confirmed no other live doc references the parity command (`docs/`, AREA files, `_template.md` untouched).

## Workers

- U1 (`parity-u1`, t4z8): clean return, both commits in order, both self-test greens cited, byte-fidelity diff pasted, measured final self-test wall 123 s. Deviation noted and accepted: nonexistent `--library` paths without an extension resolve as a folder rather than a file's dirname — exit behavior identical, the file-form proof (`placeholder.txt`) resolves correctly; within D3's contract. Deviation noted: commit 1 used `--no-verify`; verified harmless — `core.hooksPath` points at a nonexistent path, no hooks exist.
- U2 (`parity-u2`, t4z9): clean return with one mismatch (the lint conflict), resolved by A as above. All parity-named tests green in its run; gate-binding suites 19/19.
- Both worker worktrees removed; no leftovers (`git worktree list` shows only the leaf worktree).

## Commands run with results

| Command | Result | Kept log |
|---|---|---|
| `bun test` 4-file targeted (U2 worker) | 364 pass, 1 fail (the mismatch lint) | worker report |
| `akrogon run-check --name u2-gate-binding-suites` (U2 worker) | 19 pass 0 fail | `implementation/check-u2-gate-binding-suites-1796339351737-1688801.log` |
| `akrogon run-check --name u1-selftest-walk-green` (U1 worker) | exit 0 — criterion 1 first green state (pre-change CLI) | `implementation/check-u1-selftest-walk-green-1796338853661-1308576.log` |
| `akrogon run-check --name u1-selftest-final-green` (U1 worker) | exit 0, 123 s wall — criterion 1 second green state | `implementation/check-u1-selftest-final-green-1796339565339-1828169.log` |
| `akrogon run-check --name u2-pick-targeted` (5 files, post-pick lane) | 61 pass 0 fail | `implementation/check-u2-pick-targeted-1796339686248-1846486.log` |
| `bun test validate-handoff-schema` (lint correction) | 323 pass 0 fail | direct run, pre-commit |
| `akrogon run-check --name c5-suites-final` (6 files, rebased head) | 383 pass 0 fail | `implementation/check-c5-suites-final-1796339912833-1856934.log` |
| `akrogon run-check --name c1c2c34-selftest-final` (rebased head) | exit 0 — final self-test green: all fixture rows, clock-step, import-safety, launch budget, and all five CLI matrix rows `[PASS]` | `implementation/check-c1c2c34-selftest-final-1796340039290-1859066.log` |
| `akrogon verify` on head `a3e084a10b` | `verify setup: 0`, `verify cheap: 0`, receipt `verify leaf a3e084a10b97774a2df50fe48a24d84d054d87d4: green` | `implementation/check-setup-1796340061787-1870421.log`, `implementation/check-cheap-1796340082056-1870421.log` |

Wall times (minutes-size commands): self-test 123 s (worker-measured) and ~2 min on the rebased head; verify setup ~24 s, verify cheap ~204 s. Everything else is seconds-size. No hours/unknown-size command exists in this leaf.

## Done-criterion proofs

1. **C1 — self-test passes with the walk bytes, passes again after the input change**: two green states proven in order — `check u1-selftest-walk-green: 0` on the pre-change CLI after the walk apply (first state), `check u1-selftest-final-green: 0` after the input change (second state), re-proven on the rebased head by `check c1c2c34-selftest-final: 0`. Walk byte fidelity verified by the zero-foreign-line diff against `git show stash@{0}` (131 diff lines, all leaf edits). Measured self-test time: 123 s (design requirement).
2. **C2 — dist missing a carried selector fails code-selectors with both readings and both owners**: the fail-missing-selector fixture fails on `code-selectors` in both modes, and the exact needle `matches on the variant and resolves to nothing in dist: either the build dropped it (dev-build-astro), or the site changed after the carry (design-create-components owns _variant-code/)` is read from parity.log — green inside the same self-test runs.
3. **C3 — runner binds and launches parity; CLI pass/no-op/fail behaviors**: registry shape and launch tests green in `check c5-suites-final: 0` (parity launches exactly once on build-verify, never on default/page-assembly-finalize; args/timeout/artifacts pin exact). CLI matrix green inside `check c1c2c34-selftest-final: 0`: pass on empty-record (folder form), no-op exit 0 with `no _variant-code/` output (file form, nothing written under `--out`), fail exit 1 naming the `--out` report path.
4. **C4 — `--code`/`--record` exit non-zero naming the flag**: both refusal matrix rows `[PASS]` in the same run — exit 2, flag named, refusal precedes existence scans.
5. **C5 — prose holds no parity command; the three suites pass**: `post-build-gate.md` absence test green; `check c5-suites-final: 0` covers one-gate-path (9 tests), gate-route-binding-live-list (24), gate-route-binding-replay (5), gate-input-sources (14), validate-handoff-schema (323), blueprint-phase-split (9) — the brief's named suites plus the binding-proof files.

No known-red judgment was needed: every red encountered had its cause in the leaf's diff or was a planned red. No paid or live call exists in this leaf; no grants, no credentials (`Missing:` lines absent).

## Test-Change trailers

- `44f7c40f10` + `dfecb9b590`: seven per-path citations for the plan-time test commit (replay, live-list, one-gate-path, validate-handoff-schema, gate-input-sources, blueprint-phase-split, fail-layout-box dist).
- `a3e084a10b`: one trailer for the lint catalog correction citing the brief line and design P7/D6.
- `48384d5625`: 28 citations for the pre-existing fixtures' byte-unchanged renames (`manifest.json`→`_variant-code/manifest.json`, `record.json`→`_motion-record.json`, git rename at 100% similarity).
- `a6e1e6048e`: citations for the walk-era fixtures' renames, the new layout destinations, the `no-variant-code` fixture, and `verify-variant-parity.ts` itself — the script matches the test-file rule because it hosts the self-test harness; every edit to it is the leaf outcome cited in plan D9/U1.

## Known limitations and unverified criteria

- No production-site run of the registered gate exists in this leaf: the binding/launch proof is the live-list harness with stubbed scripts plus the CLI matrix on fixtures, exactly as planned; the first real exercise is the next client build on a blueprint lane.
- `--library` pointing at a nonexistent path without an extension resolves as a folder (U1 deviation, accepted): identical exit behavior, since resolution only probes for the manifest.
- Input-currency note from the plan stands: `_variant-code/` content changes do not re-key a recorded pass within one attempt (directory inputs are not hashed); irrelevant inside one attempt because failed gates re-run and each new dispatch runs fresh.
- Existing projects written before this leaf (Buffalo) carry no `.variant-parity/` ignore line: the line lands in `kit/pattern-gitignore` for projects scaffolded after this leaf, per D7's scope.
- Unverified criteria: none.
