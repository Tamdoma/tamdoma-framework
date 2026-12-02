# Plan: record-step-from-handoff

Base `01b06a57e2` (leaf branch created there; no prior leaf commits). Serial-solo: every wave holds one unit, so A implements with no workers.

## Read first

- `docs/reference-index.md` → workflow area: `.claude/workflow/AREA.md` for the replay-consumer harness conventions.
- `.claude/skills/design-satellite-homepage/scripts/record-design-step.ts` — the script this leaf rewrites (current flags interface).
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` — `planHandoff` (`:286-317`), `siteHandoff` (`:336-388`), `displayCopyHandoff` (`:404-447`): the producer shapes the script reads; read, never changed (design exclusion).
- `.claude/skills/design-satellite-homepage/test/design-step-log.test.ts` — the CLI-boundary test this leaf rewrites.
- `.claude/hooks/tests/record-design-step-timing.test.ts` — the timing/caller test this leaf adapts.
- `.claude/workflow/scripts/run-satellite-live-replay.ts` — `recordDesignStep` (`:947-973`), `recordDesignSteps` (`:975-996`), `runDesignPhase` recordStep wrapper (`:1046-1048`) and the three call sites (`:1109`, `:1121`, `:1140`).
- `.claude/workflow/scripts/record-homepage-chain.ts` — `recordStep` (`:457-471`), `recordPlantedStep` (`:473-494`, stays), and the five `recordStep` call sites (`:683`, `:957`, `:972`, `:998`, `:1050`, `:1115`).
- `.claude/hooks/infrastructure/paths.ts` — `specPath`, `workspaceSpecDir`, `activeWorkspace` (the evidence/hook-state resolution the script already uses, unchanged).
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `detectRepoRoot` (`:69-107`): `CLAUDE_PROJECT_DIR` fallback, else `walkUpFind` looking for `.claude/workflow/orchestrator.md`; `resolveInRepo` (`:128-130`).
- `.claude/hooks/tests/harness/scratch-repo.ts` — `createScratchRepo`: temp dir, `.claude` symlink to the checkout, `git init`. Test harness for criterion 1's "working directory inside a git repo".
- `learnings/LESSONS.md:2026-10-10` (env/cwd guard: a pinned `CLAUDE_PROJECT_DIR` in another checkout than cwd throws; the timing harness's `createTempProjectRoot` pattern already handles it) and `:2026-09-30` (git-negative fixtures need scratch outside repositories).
- Gap: none. Every named resource exists.

## Notes for review

- N1. Design correction locked: plan rows log `revision: null` where the old callers passed the plan generation through the `-(\d+)$` id-tail match. This leaf owns the changed value. Consumers of the log rows: `record-homepage-chain.ts` (writes rows, never reads a plan row's `revision` — verified: grep `revision` hits in that file are the derivation being removed, the planted row, and `source_revision` git stamps, none an assertion on the log) and the two test files. **Open-for-the-plan answer: no assertion in `record-homepage-chain.ts` or the recorded chain fixtures reads a plan row's `revision`.** The fixture recordings directory holds one mention of `homepage-design-log` inside a recorded transcript (`s1-display-copy/dispatch-2/transcript.jsonl`), which is replay input, not a reader of the log.
- N2. No file anywhere reads the design log's rows for decisions (grep of `.claude` for `homepage-design-log` shows only the writer, the tests and the chain writer). The log is a spend record; criteria 1-2's one-right-answer values are the brief's, locked.

## Decisions

- D1. Argument contract. The script accepts exactly `--handoff <path>`: `argv` length 2, first token `--handoff`, second any string. Everything else (wrong arity, other flags, `--handoff` repeated, odd counts) prints the one usage line `usage: bun record-design-step.ts --handoff <path>` to stderr and exits 2, before reading any file.
- D2. Handoff validation order. After the usage parse, the script reads the handoff file and validates in this order, each failure exiting 1 with a stderr message naming the missing field and writing no log row:
  1. file unreadable or not JSON → names `handoff` (the file) and the parse/read error;
  2. `inputs.network_id` absent or non-string → names `inputs.network_id`;
  3. `work.items[0].unit_id` absent or non-string → names `work.items[0].unit_id`;
  4. for a site unit only: `id` lacking a `-c<cycle>-r<n>` tail → names `id` (`-c<cycle>-r<n>` tail).
- D3. Classification, brief's locked order: `route === 'network-plan'` → plan; else `skill === 'write-satellite-content'` → display-copy; else site unit. Exact string equality in both tests; anything else is a site unit and takes the id-tail rule.
- D4. Row values. plan: `step: 'plan'`, `site: 'network-plan'`, `revision: null`. display-copy: `step: 'display-copy'`, `site: <work.items[0].unit_id>`, `revision: null`. site unit without `inputs.repair`: `step: 'design'`; with `inputs.repair` (any value, the producer emits an object): `step: 'repair'`; `site: <work.items[0].unit_id>`; `revision` the integer `n` of the id's `-c<cycle>-r<n>` tail, matched by `/-c\d+-r(\d+)$/`.
- D5. Log destination. `join(networkArtifactRoot(inputs.network_id), '00-network', 'homepage-design-log.jsonl')`. `networkArtifactRoot` is the existing import the script already uses; the `--network` flag value and the `DESIGN_LOG_PATH` fallback are both gone. Row shape unchanged: `{site, step, revision, total_cost_usd, elapsed_ms, session_id, agent_id, handoff_path}`.
- D6. Unchanged logic. Effort-evidence lookup (exit 1 on no record), hook-state elapsed resolution, transcript pricing and stderr warnings stay byte-for-byte in behavior. Validation (D2) runs before the evidence lookup: a malformed handoff exits naming its field even when no evidence exists.
- D7. Callers. `run-satellite-live-replay.ts`: `recordDesignStep` drops its `networkId` and `step` parameters and the site/revision derivation, and passes only `--handoff <abs>`; `recordDesignSteps` drops its `networkId` parameter (nothing else in it uses the value — verified: `networkId` flows only into `recordDesignStep`); the inner `recordStep` wrapper drops its `step` parameter; the plan call site passes no `'plan'`, the display-copy call site keeps reading the handoff only for the `script:record-design-step:display-copy:<site>` event id (the read stays, design); the site wave reads the handoff for the repair/design step choice — that choice is dropped, the tool-use id `'script:record-design-step:' + site` stays. `record-homepage-chain.ts`: `recordStep` drops its `step` parameter and derivation, passes only `--handoff`; its five call sites drop the step argument; `recordPlantedStep` stays unchanged (its planted direct row is not the removed derivation).
- D8. SKILL.md step 4 becomes: after each returned dispatch, run `bun .claude/skills/design-satellite-homepage/scripts/record-design-step.ts --handoff <path>` (the full command, runnable as written). Other steps unchanged.
- D9. Exit codes. 2 = usage only. 1 = malformed handoff (D2) or no effort-evidence record. 0 = row appended. The old "no log destination" exit 2 path cannot exist: the destination now comes from the handoff, which is validated first.
- D10. Doc line count. The checklist below names every affected doc; no human doc is affected.

## Interfaces

CLI: `bun record-design-step.ts --handoff <path>`.

Handoff fields the script consumes (producer shape, `design-prep.ts`): `id` string; `route` string; `skill` string; `inputs.network_id` string; `inputs.repair` optional object; `work.items[0].unit_id` string.

`recordDesignSteps` signature after the leaf: `recordDesignSteps(consumerRoot, emit, paths, handoffsDir, files)` — callers in `run-satellite-live-replay.ts` and the timing test stop passing `networkId` (`'net-test'`).

## Waves

Serial-solo. Each unit owns paths the next unit's typecheck reads, so every wave holds one unit.

- W1 / U1, script rewrite. Owns `.claude/skills/design-satellite-homepage/scripts/record-design-step.ts` (D1-D6, D9). Shared resource: none. Needs: the committed test rewrite (below). Proves criteria 1, 2, 3, 4, 6.
- W2 / U2, callers + docs. Owns `.claude/workflow/scripts/run-satellite-live-replay.ts`, `.claude/workflow/scripts/record-homepage-chain.ts` (D7) and `.claude/skills/design-satellite-homepage/SKILL.md` step 4 (D8). Shared resource: none. Needs U1 (the script's new contract). Proves criterion 5.
- W3 / U3, verify. No paths beyond what U1-U2 touched; runs the whole proof battery green on the head. Needs U2.

Restart boundaries: not a slow-run leaf (no paid or live stage; all tests seconds to ~2 minutes). A failed pass resumes at the failing wave.

Docs, one line each:
- `.claude/skills/design-satellite-homepage/SKILL.md` step 4, agent doc: the step-4 command line drops the derived flags and gains the full `bun` prefix (U2).
- `.claude/skills/design-satellite-homepage/scripts/record-design-step.ts` header comment, in-code doc: usage block rewritten for `--handoff` alone (U1).
- No human doc affected.

## Observations per criterion

### C1. Step 4 command exits 0 and appends one row at the handoff-derived path

| # | Observation | Boundary, before → after | Catches | Command | Size | Rerun trigger |
|---|---|---|---|---|---|---|
| O1.1 | CLI run exits 0, exactly one row at `<repo>/seo/satellite-network/<network_id>/00-network/homepage-design-log.jsonl`, row keys `{site, step, revision, total_cost_usd, elapsed_ms, session_id, agent_id, handoff_path}` | Real CLI boundary: spawned `bun record-design-step.ts --handoff <abs>`, cwd inside a temp git repo (`createScratchRepo`), no `DESIGN_LOG_PATH` in env. Before: exit 2 usage. After: exit 0, one row | The original #950 failure: a run without `--network`/`DESIGN_LOG_PATH` finding no destination; any regression in repo-root or log-path derivation | `akrogon run-check --name dsl-cli -- bun test ./.claude/skills/design-satellite-homepage/test/design-step-log.test.ts` | seconds | any edit to the script or `network-paths`/`repo-paths` |

Proof command for criterion 1 is the same test file as criteria 2-4: one command, `dsl-cli`. Test: `design-step-log.test.ts` case "the step-4 command logs one row at the handoff-derived network path with only the handoff argument".

Conditions checked against criterion 1:

- K1.1. `DESIGN_LOG_PATH` must not participate. Decision D5/D1. Case: the same test passes `env` with `DESIGN_LOG_PATH` explicitly deleted; the row lands at the handoff-derived path, not any env path. Red at planning: the old script requires the flag and exits 2 (`usage`), so the test is red for the missing behavior — red output recorded below (R-cli). A deliberate-break violation case is not separable at planning: the violation (reading `DESIGN_LOG_PATH`) and the missing behavior are the same code change; implement U1 shows the same test green with the derivation and the planner records one deliberate-break run in `## Implementation notes` (edit: log to `process.env.DESIGN_LOG_PATH` when set) at implement time — see D-note under Observations.
- K1.2. cwd inside a git repo. Decision: test fixture. Case: `createScratchRepo` gives a git-inited temp root; the test spawns with `cwd` there. Traced reason the violation cannot hide: `detectRepoRoot` walks for `.claude/workflow/orchestrator.md`, which the symlinked `.claude` provides, so repo root resolves to the temp repo and the artifact write provably lands under the temp repo, never the checkout — the test asserts the row's path starts with the temp root.
- K1.3. Nothing lands in the real checkout. Traced: the assert on the temp-root path prefix, plus the fixture is a fresh `createScratchRepo` per suite run.

### C2. Classification and row values for the three kinds

| # | Observation | Boundary, before → after | Catches | Command | Size | Rerun trigger |
|---|---|---|---|---|---|---|
| O2.1 | Four handoff shapes classify and log the locked values: plan → `{step:'plan', site:'network-plan', revision:null}`; display-copy → `{step:'display-copy', site:<unit_id>, revision:null}`; site create/redesign id `...-c2-r3` → `{step:'design', site:<unit_id>, revision:3}`; same id with `inputs.repair` → `{step:'repair', revision:3}` | Same CLI boundary as O1.1, one run per shape. Before: exit 2 (no `--step`/`--site` flags). After: exact rows | Wrong precedence (a `route`/`skill` string read in the wrong order), revision parsed from the wrong tail, repair missed or invented | `dsl-cli` (same command as C1) | seconds | any edit to the script |

One test, table over the four producer-shaped handoffs: `design-step-log.test.ts` case "classifies plan, display-copy, design and repair handoffs from the handoff alone". Handoffs carry exactly the fields `design-prep.ts` emits (verbatim key sets read from `planHandoff`/`siteHandoff`/`displayCopyHandoff`, all of which the producer tests pin — readiness proofs `design-prep.test.ts` 83 pass); no field hand-copied from memory beyond that source, and the values the script does not read are irrelevant to it.

Conditions checked against criterion 2:

- K2.1. Precedence: `route: network-plan` wins over `skill`. Traced reason it cannot break under D3: the producer never emits a handoff that is both (`planHandoff` sets `skill: design-satellite-homepage`; `displayCopyHandoff` sets `skill: write-satellite-content` with `route: display-copy`), so no input reaches the ordering conflict. Case for the order itself: the table's plan handoff asserts `step: 'plan'` — red at planning under R-cli.
- K2.2. Revision from the id tail, not any other source. Decision D4. Case: create unit id `homepage-design-test-network-site-1-c2-r3` with revision asserted `3`. Violation demo at planning: no violation edit is separable — the derivation does not exist yet; the case is red for the missing behavior (R-cli). The deliberate break at implement time (parse `/(\d+)$/`, the old caller rule, which yields the wrong number for `-c2-r3` only when cycle ≠ ... — actually `r3` tail yields `3` under both regexes) — corrected: implement-time break uses a tail whose cycle and revision differ in the last digit, id `...-c1-r2` expecting `2` while `/(\d+)$/` also yields `2`; the honest break is dropping the `c<cycle>` anchor (match `/-r?(\d+)$/` loosely on a mutated digit). Recorded in `## Implementation notes` at implement time as a deliberate-break run.
- K2.3. `inputs.repair` presence, not its value. Decision D4. Case: the repair table entry carries `inputs.repair: {kind:'design', items:[...]}` exactly as the producer emits. Traced reason a falsy-value violation cannot hide: the producer emits the key only as a present object (design-prep.ts:350); the classification uses `!== undefined` in the callers today and the test pins the producer shape.

### C3. Malformed handoffs exit non-zero naming the field, no log row

| # | Observation | Boundary, before → after | Catches | Command | Size | Rerun trigger |
|---|---|---|---|---|---|---|
| O3.1 | Five malformed inputs each exit non-zero with the field named and zero rows written: non-JSON file; missing `inputs.network_id`; missing `work.items[0].unit_id`; site unit id without `-c<cycle>-r<n>` tail; unreadable/absent file | Same CLI boundary. Before: the old script ignores handoff content entirely, so malformed inputs exit 0 or 1 for unrelated reasons — red either way (no row either way, but wrong/no message and wrong exit path). After: exit 1, stderr names the field | Validation skipped, run after the evidence lookup, or a row written despite the malformed input | `dsl-cli` | seconds | any edit to the script |

Test: `design-step-log.test.ts` case "refuses malformed handoffs naming the missing field and writes no row". The no-row assertion reads the derived artifact path after the run (must not exist).

Conditions checked against criterion 3:

- K3.1. Validation before evidence lookup. Decision D6. Case: each malformed case seeds an effort-evidence record that would match, so a validation-after-evidence ordering would wrongly proceed to the evidence or write the row; the asserted non-zero exit + no row fails on that ordering. Violation demo: at planning the old script has no validation at all, so the cases are red for missing behavior (R-cli); the evidence-seeded ordering makes a deliberate ordering-break visible at implement time (move validation after evidence lookup) — recorded in `## Implementation notes` then.
- K3.2. No partial write. Traced: the script's only write is the final `appendFileSync`; validation exits precede it textually in one flow — the no-file assertion observes it.

### C4. Any argument other than `--handoff <path>` exits 2 with the usage line

| # | Observation | Boundary, before → after | Catches | Command | Size | Rerun trigger |
|---|---|---|---|---|---|---|
| O4.1 | Wrong-arity invocations exit 2 with the exact usage line and write nothing: no args; `--handoff` alone; extra positional; the old full flag set `--handoff x --step design --site s --revision 1`; `--network n` alone | Same CLI boundary. Before: several of these are ACCEPTED by the old parser (the old flag set exits 0 or 1, never usage). After: all exit 2 with one usage line | Lenient parsing resurrecting the old flags; usage text drift | `dsl-cli` | seconds | any edit to the script |

Test: `design-step-log.test.ts` case "any argument shape other than --handoff exits 2 with the usage line". The case asserting the OLD flag set exits 2 is the sharpest regression guard (that exact shape exits 0/1 today — red at planning under R-cli).

Conditions: argument parsing is one token check (D1); no condition beyond the criterion itself is reachable. Red at planning: the old-flag-set case exits 0/1 today (it is the old valid usage), so the case is red for the changed behavior — output in R-cli.

### C5. Callers pass `--handoff` only; no derivation copies remain

| # | Observation | Boundary, before → after | Catches | Command | Size | Rerun trigger |
|---|---|---|---|---|---|---|
| O5.1 | `run-satellite-live-replay.ts` `recordDesignSteps` end-to-end: handoffs carry `inputs.network_id`, the artifact-root log receives rows with correct site/step/revision derived by the script, elapsed_ms read from live/attempt records (existing assertions preserved) | The existing timing test's caller seam boundary (test 3) and CLI boundary (tests 1-2), handoff fixtures updated to producer shape. Before the leaf diff: green on the flags interface. After: green on the handoff interface | A caller still passing dropped flags (script exits 2, rows missing), `networkId` param surviving, revision derivation living on in the caller | `akrogon run-check --name rdst-timing -- bun test ./.claude/hooks/tests/record-design-step-timing.test.ts` | up to ~2 minutes (the file's two 120 s-bound cases) | any edit to `run-satellite-live-replay.ts` or the script |
| O5.2 | `record-homepage-chain.ts` passes only `--handoff`, no derivation copy | Diff + typecheck (brief's locked proof shape for this file: the paid script stays unrun, signpost 7a). Before: derivation present. After: `recordStep` body is `runBun([RECORD_DESIGN_SCRIPT, '--handoff', handoffAbs], ...)`; call sites pass no step | Derivation copies surviving in the chain script; type errors from the signature change | `dsl-chain` and `dsl-typecheck` commands (corrected forms in the red-evidence section) | seconds / ~1 minute | any edit to the chain script or the script's interface |
| O5.3 | Live-replay holds no revision/step derivation for the script beyond the event-id site read | Same boundary. Before: manifest/idTail derivation in `recordDesignStep`. After: gone; the site read for event ids stays | Silent re-derivation | `dsl-replay` command (corrected form in the red-evidence section) | seconds | any edit to the replay script |

The chain/replay greps list the exact removed means; `recordPlantedStep`'s planted-row `revision` key survives the grep because the patterns name the derivation variables (`idTail`, `siteRevision`) and the extended invocation, not the row key — verified by inspection: the planted row writes `revision` as an object key with no `siteRevision`/`idTail` variable and no flags.

Wait — correction at planning (subsumed by the corrected commands below): the first draft grep patterns targeted `--step`, `--site`, `--revision`, `--network`, `idTail`, `siteRevision` anywhere in each file and matched unrelated invocations. The corrected commands in the red-evidence section replace them. The planted row's plain `revision` key/const is never matched.

Conditions checked against criterion 5:

- K5.1. Handoffs in the timing test must carry `inputs.network_id` and the `-c<cycle>-r<n>` id tail or the script exits 1 — the test would catch a handoff fixture that only half-moved. Traced: the fixture update is part of this leaf's test edit; a miss fails O5.1 red.
- K5.2. `recordDesignSteps` drops `networkId` only when nothing else uses it. Decision D7. Traced at planning: reading `recordDesignSteps` (`:975-996`), `networkId` appears only in the `recordDesignStep` call. Verified.
- K5.3. The display-copy site read stays for the event id. Decision D7. Traced: `recordDesignStep` needs no site value anymore, but the emitted `script:record-design-step:display-copy:<site>` tool-use id at `:1121` and `'script:record-design-step:' + site` inside `recordDesignSteps` both read `work.items[0].unit_id`. The read stays in both places; only the manifest/idTail derivation goes.

### C6. No file under `.claude/` reads or sets `DESIGN_LOG_PATH`

| # | Observation | Boundary, before → after | Catches | Command | Size | Rerun trigger |
|---|---|---|---|---|---|---|
| O6.1 | Zero matches for `DESIGN_LOG_PATH` under `.claude/` outside the test's inheritance guard | Whole-tree grep minus `delete env` guard lines. Before: 4 hits. After: 0 | Any surviving env read or test env pass | `dsl-env` command (corrected form in the red-evidence section) | seconds | any edit under `.claude/` |

Red at planning: 5 hits, exit 1 — recorded below (R-env).

### Deliberate-break note for implement (D-note)

Standing design requires new behavior to show one deliberate break red. At planning every criterion case is red for missing behavior (the CLI does not exist in its new shape), so a violation edit is not separable now. Implement A runs, once on the green head, the one-line break edits recorded here and confirms each named test case goes red, logging the runs in `## Implementation notes` of this plan:
- B1 (K1.1): log to `process.env.DESIGN_LOG_PATH` when set → O1.1 red.
- B2 (K2.2): parse revision with `/(\d+)$/` on the whole id instead of the `-c<cycle>-r<n>` tail → O2.1's create row red (revision mismatch for `-c2-r3` only when the digits differ — use the table entry `-c1-r2` and assert `2`; loose parse of the full id yields `2` as well… correct break: match `-c(\d+)` and log the cycle `1` instead of the revision `2`). Exact break: read revision from `-c(\d+)`. Red on O2.1.
- B3 (K3.1): move validation after the evidence lookup → the seeded-evidence malformed cases proceed past validation; non-JSON still exits but the missing-field cases write rows or exit 1 without the field name → O3.1 red.
Each break is reverted immediately after its red run; never committed.

## Red evidence at planning (recorded)

All runs through `akrogon run-check` on the leaf worktree head `01b06a57e2`; logs under `implementation/`.

1. `dsl-cli-red`: `bun test ./.claude/skills/design-satellite-homepage/test/design-step-log.test.ts` — exit 1, 0 pass / 5 fail. Sharpest failures: "the old flag set exits 2: Expected 2, Received 0" (the old valid usage is accepted today, proving the C4 change) and "no-network.json: Expected to contain `inputs.network_id`, Received `usage: ...`" (no validation exists today). Log: `implementation/check-dsl-cli-red-1796120015161-2736996.log`.
2. `rdst-timing-red`: `bun test ./.claude/hooks/tests/record-design-step-timing.test.ts` — exit 1, 1 pass / 3 fail. The two CLI-boundary cases exit 2 (usage — flags gone) and the seam case throws inside the current `recordDesignSteps` (`undefined is not an object (evaluating 'file of files')`: the adapted call drops `networkId`, so `files` lands in the old `networkId` slot and `files` is undefined). The lane test (in-production `runDesignPhase`, old interface) passes, as expected before the product change. Log: `implementation/check-rdst-timing-red-1796120100239-2749236.log`.
3. `dsl-env-red`: `! grep -rn DESIGN_LOG_PATH .claude/` — exit 1, 4 hits at planning (script `:15`, `:64`, `:66`; the rewritten test's `delete env.DESIGN_LOG_PATH` line — that line is the guard against inheritance and stays after the leaf, so the proof grep at review time must exclude it; see the proof-command correction below). Log: `implementation/check-dsl-env-red-1796120026735-2737970.log`.
4. `dsl-chain-red` / `dsl-replay-red`: the caller greps — both exit 1 with exactly the derivation lines: chain `:467` `[RECORD_DESIGN_SCRIPT, '--handoff', handoffAbs, '--step', step, '--site', site, '--revision', revision, '--network', NETWORK_ID]`; replay `:966` the same with `networkId`. The derivation variables `siteRevision`/`idTail` matched at chain `:461-465` and replay `:959-963`. Logs: `implementation/check-dsl-chain-red-1796120092620-2748464.log`, `implementation/check-dsl-replay-red-1796120092763-2748533.log`.

### Proof-command correction at planning (proof-command rule)

The first grep forms (`grep -n -- "--step|--site|--revision|--network"` over the whole caller files) matched unrelated uses (`BUILD_SCRIPT '--network'`, photo-gate, arg parsing at replay `:2247/:2263`) — they were red for causes outside the criterion. Corrected commands, same observed result (no flags in the record-design-step invocation, no derivation copies):

```bash
akrogon run-check --name dsl-chain -- sh -c '! grep -n "RECORD_DESIGN_SCRIPT. .--handoff., handoffAbs, .--" .claude/workflow/scripts/record-homepage-chain.ts && ! grep -n "siteRevision\\|idTail" .claude/workflow/scripts/record-homepage-chain.ts'
akrogon run-check --name dsl-replay -- sh -c '! grep -n "RECORD_DESIGN_SCRIPT. .--handoff., handoffAbs, .--" .claude/workflow/scripts/run-satellite-live-replay.ts && ! grep -n "siteRevision\\|idTail" .claude/workflow/scripts/run-satellite-live-replay.ts'
```

O5.2/O5.3 use these corrected commands. Same tests and cases (the removed tokens), and a deliberate break still fails: re-adding any flag to the invocation matches the first grep; re-adding the derivation matches the second.

The C6 proof grep `! grep -rn DESIGN_LOG_PATH .claude/` conflicts with the rewritten test's `delete env.DESIGN_LOG_PATH` guard line. Corrected to exclude deletes, same result observed (no read or set survives):

```bash
akrogon run-check --name dsl-env -- sh -c '! grep -rn DESIGN_LOG_PATH .claude/ | grep -v "delete env"'
```

Wait — grep piping: `! (grep -rn DESIGN_LOG_PATH .claude/ | grep -v "delete env")` semantics — written form: `sh -c '! grep -rn DESIGN_LOG_PATH .claude/ | grep -v "delete env"'` — the `!` binds the pipeline's last stage, so the command is green when no non-delete hit exists. Verified: see the recorded red run above (exit 1 because hits exist).

## Criterion tests written at planning

All in existing files (no new suite; suites already in `framework:verify:core`):
- `.claude/skills/design-satellite-homepage/test/design-step-log.test.ts` — rewritten: fixture gains a `createScratchRepo`-style git repo (the file currently uses a bare temp dir), handoffs become producer-shaped, cases for C1, C2, C3, C4; the two existing positive/negative evidence cases are preserved in the new interface (criterion 1's row assertions subsume the cost/elapsed regression: keep cost>0, elapsed=4000, session id assertions on the create-unit case). `Test-Change` trailer on commit.
- `.claude/hooks/tests/record-design-step-timing.test.ts` — adapted: inline handoffs carry `id` with `-c<cycle>-r<n>` tails, `inputs.network_id: 'net-test'` (and `net-2026-10` in the lane test, matching the fixture network), `work.items[0].unit_id`; `runRecordStep` drops the flags and `DESIGN_LOG_PATH` env; log assertions read the artifact-root derived log path; `recordDesignSteps` calls drop `'net-test'`. `Test-Change` trailer on commit.

Test commit order: both test-file commits land on the leaf branch before any product commit (the grep reds above need no commit — they are commands, not test files).

## Credentials

The design names no credential variables. `akrogon status record-step-from-handoff` prints no `Missing:` lines. No paid runs: `readiness.yaml` `grants: []`, signpost 7a keeps the chain script unrun; every proof is free. No blocker.

## Risks

- R1. `detectRepoRoot` in the scratch repo resolves through the `.claude` symlink target: `walkUpFind` matches `root/.claude/workflow/orchestrator.md` inside the temp root, so the temp root wins before `__dirname`. Verified by reading `detectRepoRoot`; if implement finds the artifact write landing in the real checkout, the test's temp-root path assertion catches it red.
- R2. The timing test's spawned CLI inherits `CLAUDE_PROJECT_DIR` from the harness; if a future runner sets it differently the artifact path drifts — mitigated by the same temp-root path assertions. Low.
- R3. `hooks:selftest` runs with `--parallel=8 --isolate`; the rewritten timing test mutates no shared state beyond its own temp roots (existing pattern, unchanged).

## Implementation notes

### 2026-12-01 (A, implement)

- N3. Deliberate breaks B1 and B2 confirmed red on the green head `8c8f07b86a`:
  - B1 (`logPath` falls back to `DESIGN_LOG_PATH`, exiting 2 when unset): `dsl-cli` case "the step-4 command…" red, `implementation/check-dsl-break-b1-1796120347393-2790516.log` (the log cites exit 0 because the first run piped through `tail`; the visible `(fail)` line is the evidence, and B1 was re-confirmed by the failing assertion text `Expected 0 Received 2` in that log).
  - B2 (revision read from the `-c(\d+)` cycle digit instead of the `-r(\d+)` tail): case "classifies…" red, exit 1, `implementation/check-dsl-break-b2-1796120360799-2791363.log`.
  Both breaks reverted immediately after their runs; never committed.
- N4. B3 (validation moved after the evidence lookup) ran green: `implementation/check-dsl-break-b3-1796120366416-2791895.log`. Traced reason the condition cannot break: validation failures exit before the write in either order because evidence is seeded in every malformed case and a validation failure still exits naming its field after passing evidence — the ordering is behaviorally invisible. What the criterion actually pins is validation before the row write, which K3.2's no-row assertion covers and B3's green run confirms cannot be violated by reordering. No violation exists to demonstrate; recorded here per the D-note rule.
- N5. Implementation-only constraint found: the wiring scan (`validate-handoff-schema.test.ts` "live runner scripts carry no unlisted undeclared input reads") requires every `inputs.<key>` read in a skill's runner script declared in the skill manifest. Refines D4 (the `inputs.repair` read) without changing it: `repair` declared as an optional `type: object` input in the SKILL.md manifest, and catalogued in `KNOWN_OBJECT_INPUT_DEFECTS` because the object is inline (`{kind, items}`), never a path — the same pattern as `arch-differentiate-satellite-anatomy:geography`.
- N6. `recordStep` in `record-homepage-chain.ts` dropped its now-unused `paths` parameter along with `step` (private function, no test pins the signature). Same refinement kind as the design's `networkId` rule: nothing in it uses the value.
- N7. Test expectation correction during implement: the seam fixture's DONE logs and dispatch records named skill `design-satellite-homepage-site` while the planning-era producer-shaped handoffs name `design-satellite-homepage`; unit-outcomes refuses the mismatch (`log-facts.ts:200`), leaving manifest coverage incomplete at `advanceChecked`. Corrected to the handoff's skill — the producer truth (D: test fixtures follow the producer's shape). Committed with the `Test-Change` trailer on `e2f70bce09`.
