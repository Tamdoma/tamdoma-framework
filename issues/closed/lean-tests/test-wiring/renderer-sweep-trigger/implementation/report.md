# Implementation report: renderer-sweep-trigger

Slot A, delegated mode (plan waves: U1 wave 1, U2+U3 wave 2). Workers ran as `pi -p` sessions in detached worktrees; all returns complete, no mismatches. All proofs are local and free, recorded through `akrogon run-check`; no paid launches, no grants used, no credentials needed (`akrogon status` printed no `Missing:` lines).

Base: `2aa27fdba9ea400d3b237ce8c120acc5cb668f0d`. Refreshes that moved the branch: (1) implement start — base `a1c9e261ed` → `dcc8bc9d3f`, head `a1c9e261ed` → `dcc8bc9d3f` (no code yet); (2) implement end — base `dcc8bc9d3f` → `2aa27fdba9`, head `e769de83b9` → `32b9f2a897`. No conflicts — main touched none of the leaf's surfaces. Committed head: `32b9f2a897b29989a341e16784ffc6d98c00fcb4`.

## Changed files and reasons

Three commits on the lane, one per unit:

1. `f5978ad22f` (U1, worker commit `551a466a2c`) — `.claude/skills/dev-render-satellite/scripts/renderer-sweep-gate.ts` (new, 404 lines): the gate per D1/D2/D3/D5. Exported `computeSweepTrigger({ repoRoot, base, bunVersion })` → `{ run, base, triggers, scanNotes }`; runtime trigger (any `runtimes.json` missing the Bun version; unreadable fails closed), diff triggers (base-unset / diff-failed / `renderers/` prefix / expectation-fixtures prefix / import closure), TypeScript-AST closure scan with dynamic `import(join(...))` literal-tail resolution, CLI with `--bun` and inherited-stdio spawn of the sweep. One defect found and fixed inside the unit: `spawnSync`'s default 1 MB `maxBuffer` kills large diffs with ENOBUFS (would have misread as `diff-failed`); raised to 256 MB — recorded in plan.md Implementation notes.
2. `20f2d95033` (U2, worker commit `11651b1aaf`) — `package.json` (gate script line added adjacent to `test:renderer-expectations`; rest-d token swapped at the same position) and `.claude/hooks/tests/verify-on-demand.txt` (comment + `record-expectations.ts` entry), per D1/D6. Carries the `Test-Change:` trailer for the on-demand test-data file.
3. `32b9f2a897` (U3, worker commit `9b1d6986d3`) — `.claude/skills/dev-render-satellite/test/site-address-binding.test.ts` (+16/−1): criterion-6 split per D4. Test A keeps `releasePending()`, existence assertions, non-empty closure check and the NEW_VERSION closure loop byte-identical and unconditional; test B holds the earlier-version loop behind `computeSweepTrigger`, printing `criterion-6 sweep loop: run (<first trigger>)` / `skip (no trigger)` before acting. Carries the `Test-Change:` trailer.

No other files. No docs affected (checked `docs/reference-index.md`, `.claude/skills/AREA.md`, `.claude/hooks/AREA.md`, `.claude/skills/dev-render-satellite/SKILL.md`, `.claude/guides/testing.md` — none names the verify scheduling of the sweep or the binding test's internal structure).

## Worker evidence (folded in)

- U1: typecheck exit 0; scratch decision-line validations for skip/renderers/runtime/base-unset/diff-failed (`check u1-gate-*` logs); scan validation printing exactly 269 closure paths on the live tree including `tree-hash.ts` and `run-fixture-network.ts` via dynamic-join resolution, exactly one scan note (the documented `phases` loop variable-only dynamic import). `check u1-worker: 0 implementation/check-u1-worker-1796411809597-338179.log`.
- U2: `bun run test:wiring-checks` exit 0 (372 pass) on the wired state. `check u2-wiring: 0 implementation/check-u2-wiring-1796412115776-526066.log`.
- U3: `-t "criterion 6"` green (2 pass); scratch drift-catch red (`check u3-loop-catches-drift: 1` naming `1.0.0 drifted at render.js`) and skip-path green (`check u3-loop-skips-untriggered: 0`). `check u3-worker: 0 implementation/check-u3-worker-1796412329234-522081.log`.
- Post-cherry-pick validations: `check pick-u2-changed-tests: 0`, `check pick-u3-changed-tests: 0` (in this folder).

## Criterion proofs

All scratch harnesses were full rsync copies of the leaf worktree (symlinked `node_modules`, own `git init`, trigger plants COMMITTED — the gate diffs committed base against HEAD) under `/home/ivan/.akrogon/scratch-rst*`, deleted after recording. `AKROGON_BASE` overridden inside the run-check command because run-check exports its own base (akrogon `src/run-check.ts:389`). Sizes: sweep scenarios measured 26-30 s each (plan estimated minutes, measured seconds — the sweep is dominated by the seed build, not version count); `-t` runs seconds; the binding file 2.6-2.7 s. Wall times from `issues/timings.jsonl` are quoted per proof.

### Criterion 1 — scratch change under `renderers/` → sweep runs ✔

`check c1-renderers-trigger: 0 implementation/check-c1-renderers-trigger-1796412529915-595887.log` — 26.6 s. Plant: committed new file `renderers/plant-trigger.txt` (in no version dir, in no closure). First line: `renderer-sweep: run (base 4772dda7…): renderers/plant-trigger.txt`; then the full real sweep ran to completion: 57 `[PASS]` lines — all 52 frozen versions reproduce on Bun 1.4.5, source-drift check, both scenarios — exit 0. Before/after: before, the sweep ran unconditionally on every merge; after, it runs exactly when triggered. The plant being in neither closure nor any version dir proves the prefix match is path-based (the negative side is criterion 4's near-miss set).

### Criterion 2 — expectation file and indirect imports → sweep runs ✔ (four sub-proofs)

- 2a expectation file: `check c2a-expectation-file: 0 …check-c2a-expectation-file-1796412596768-600763.log` — 26.1 s. Whitespace-only committed edit to `fixtures/renderer-expectations/1.0.0.json`; run line names `expectation-file/1.0.0.json`; sweep green.
- 2b direct import (the brief's named example): `check c2b-site-design-direct: 0 …1796412629421-604684.log` — 26.6 s. Comment-only edit to `_shared/libraries/site-design.ts`; run line names `closure/.claude/skills/_shared/libraries/site-design.ts`; sweep green.
- 2c deep transitive import: `check c2c-body-h1-deep: 0 …1796412679989-610764.log` — 26.4 s. Comment-only edit to `.claude/shared/satellite-markdown/body-h1.ts` (verified transitive member at planning); run line names `closure/.claude/shared/satellite-markdown/body-h1.ts`; sweep green.
- 2d dynamic-import edge: `check c2d-tree-hash-dynamic: 0 …1796412743252-618578.log` — 26.4 s. Comment-only edit to `_shared/libraries/tree-hash.ts`, reachable only through `await import(join(REPO, …))`; run line names `closure/.claude/skills/_shared/libraries/tree-hash.ts`; sweep green. Proves D3's join resolution — a static-only scan would wrongly skip here.

All four edits are zero-behavior (comment/whitespace), so each match proves path-based triggering rather than content luck. First c2c attempt errored before any run because run-check was invoked from inside the scratch (not a registered checkout) — no evidence recorded, rerun correctly; all cited runs are the valid ones.

### Criterion 3 — Bun missing from exactly one `runtimes.json` → sweep runs ✔

`check c3-runtime-missing-one: 0 …check-c3-runtime-missing-one-1796412801691-624677.log` — 26.2 s. Scratch BASE commit patched 51 of 52 `runtimes.json` to list `99.99.99`, leaving `1.19.0` unpatched; HEAD adds only a docs comment — base and head hold identical renderer files. `… --bun 99.99.99` printed `renderer-sweep: run (base e1d6ca76…): runtime-missing-bun-99.99.99:1.19.0` — exactly one version named, proving the ANY quantifier — and the sweep ran green (on real Bun 1.4.5, since `--bun` is decision-only per D5). Negative control on the same tree without `--bun`: `check c3-negative-control-skip: 0 …1796412815805-631137.log` — `renderer-sweep: skip (base e1d6ca76…)`, exit 0.

### Criterion 4 — no trigger + Bun listed everywhere → one line naming the base, exit 0 ✔ (three near-misses + control)

Each scenario: stdout captured separately (`2>` to file), asserting exactly one stdout line and exit 0:
- 4a `.claude/skills/dev-render-satellite/SKILL.md` comment edit (inside the skill dir, outside every trigger class): `check c4a-near-miss-skill-md: 0 …1796412876858-655690.log` — `exit=0 stdout-lines=1`, content `renderer-sweep: skip (base 1e8e7373…)`.
- 4b `site-address-binding.test.ts` comment edit (same directory as the sweep entry, import direction one-way — the strongest near-miss): `check c4b-near-miss-binding-test: 0 …1796412887728-661736.log` — one line `renderer-sweep: skip (base c473b9ca…)`, exit 0.
- 4c `docs/reference-index.md` comment edit (plain control): `check c4c-near-miss-docs: 0 …1796412898378-666392.log` — one line `renderer-sweep: skip (base e488a606…)`, exit 0.
The c3-negative-control above doubles as the pristine-tree control. A gate keying on directory rather than closure fails 4b; a gate missing the closure classes passes 4 but failed criterion 2 — the cross-criterion contrast is the case set.

### Criterion 5 — base unset / unknown ref / diff failing → sweep runs ✔ (three sub-proofs)

- 5a unset: `check c5a-base-unset: 0 …1796412938943-666882.log` — 27.9 s. `env -u AKROGON_BASE`: `renderer-sweep: run (base unset): base-unset`, sweep green.
- 5b unknown ref: `check c5b-unknown-ref: 0 …1796412970840-685131.log` — 27.9 s. `AKROGON_BASE=00000000…`: `renderer-sweep: run (base 00000000…): diff-failed`, sweep green.
- 5c diff failing with a parseable base: `check c5c-diff-failing: 0 …1796413051931-711816.log` — 29.7 s. Real base sha but `git` on PATH replaced by a broken stub exiting 128: `renderer-sweep: run (base e488a606…): diff-failed`, sweep green (57 PASS lines — the sweep itself needs no git). This is a genuine diff failure distinct in cause from 5b's unknown ref, which 5b alone could not show.

### Criterion 6 — unchanged-diff scheduling record + broken-binding failure ✔

Static scheduling record (leaf head `32b9f2a897`): `framework:verify:rest-d` holds `test:renderer-sweep-gate` at the sweep's old position; `test:render-satellite` in `framework:core-lane-a` still covers `site-address-binding.test.ts`; `test:satellite-fixture-network` stays in `framework:verify:cheap` — all quoted from the committed `package.json`; `verify-on-demand.txt` holds the `record-expectations.ts` entry.

Behavioral records:
1. `bun run framework:verify:cheap` green on the leaf worktree — `check cheap: 0 implementation/check-cheap-1796413156938-747094.log` — 35.1 s (timings); includes `test:satellite-fixture-network` pass rows and the full `test:wiring-checks` pass, i.e. the satellite end-to-end run executed and the wiring state is consistent. The `akrogon verify` receipt below reran the same on a fresh checkout (38.1 s, timings).
2. Loop-skip separation, unchanged diff (`scratch-rst-c6`, base = head `626219cf…`):
   - Corruption of one byte in `renderers/1.0.0/render.js` left UNCOMMITTED → `check c6a-loop-skips-unchanged-diff: 0 …1796413083992-736818.log`: 2 pass, 11 expects, `criterion-6 sweep loop: skip (no trigger)`. Exit 0 is impossible if the loop ran — the loop rehashes exactly that byte — and the 11-expect count shows the newest-version assertions did execute in the same run.
   - The same corruption COMMITTED (diff now touches `renderers/` → trigger) → `check c6a-loop-catches-committed-drift: 1 …1796413099247-743902.log`: exit 1, `(fail) … every earlier frozen file keeps its closure bytes behind the sweep gate`, 23 expects (loop ran), naming the drift at line 462. The pair proves both halves of "moved behind the gate" plus the loop's continued catching power when triggered.
3. Broken binding (`scratch-rst-c6b`, no git needed): one-line plant in `site-dist.ts` neutralizing the positional rewrite (`if (newOrigin === null || newOrigin === ownOrigin || true) return payload;`) → `check c6b-broken-binding-fails: 1 …1796413207860-789135.log` — 2.7 s, exit 1, exactly the four live-source newest-version binding tests fail: `write-site-domain then the orchestrated build` (criterion 1+2), `criterion 2: a provider URL sharing the old origin`, `criterion 2: … equal to the old site root`, `no ledger name + per-site domain override` (criterion 5) — the emitted JSON-LD keeps the old host verbatim in the log. Internal control: the frozen-bundle arms (`the same steps through the frozen new release`, criteria 3, 4, 7, the halt cases) all pass, proving the red comes from the planted mechanism break, not the harness.

The merge-run skip evidence (the leaf's own land run skipping the frozen sweep) will be cited by the reviewing seat from the merge logs when they exist; criterion 4 proves the skip behavior pre-merge per the plan.

## Checks receipt

`akrogon verify` on committed head `32b9f2a897`: `verify setup: 0` (check-setup-1796413237502-790481.log), `verify cheap: 0` (check-cheap-1796413275621-790481.log, 38.1 s) → **`verify leaf 32b9f2a897b29989a341e16784ffc6d98c00fcb4: green`**. No red retries needed, no known-red judgment invoked. No `merge_checks` run (the land run owns them).

## Known limitations

- Recorded in plan.md N2 and unchanged: dependency upgrades (`package.json`/`bun.lock`) and non-closure data inputs (homepage-chain seed content) do not trigger the sweep; variable-only dynamic imports are scan notes, never edges. All shrink toward over-triggering or are the locked decision's own scope.
- `--bun` is decision-only; the sweep child always runs on the real Bun (D5, by design — criterion 3's exact wording requires this).
- The gate scans on demand per invocation; scan cost inside `test:render-satellite` is sub-second (measured inside the 446 ms `-t` run).

## Unverified criteria

None. All six done-criteria are proven with the citations above.
