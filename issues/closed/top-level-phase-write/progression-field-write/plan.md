# Plan: progression-field-write

Source: `brief.md` + `design.md` (Taken `phase-writer.md`, picks 1a + 2a + the 2026-11-20 extent correction). No operator questions; no env needed (`akrogon status`: `env_names: []`, no `Missing:` lines).

## Decisions

- D1. `advanceFromChecked` and `rewindChecked` drop the two unanchored `.replace(/current_phase_index:\s*\d+/)` and `.replace(/phase:\s*\S+/)` calls and write `current_phase_index`, `phase`, `active_skill`, `phase_entered_at` through `upsertProgressionField`, in the same order (index, phase, active_skill, phase_entered_at). `reconcileChecked` and `enterBlueprintChecked` already use `upsertProgressionField` and keep their calls.
- D2. `upsertProgressionField(frontmatter, key, renderedValue)` keeps signature and append-when-absent behavior. Old-value extent ("every line of the old value", and nothing else):
  - The replaced key line's extent starts at flow depth = bracket count of the value text on that same line (`[`/`{` open, `]`/`}` close), scanned outside quoted spans (`'...'` with `''` escape, `"..."` with `\"`) and outside `#` comments (`#` after whitespace or at line start, outside quotes).
  - A continuation line is: (a) a substantive line indented at column >= 1; (b) a substantive line at column 0 starting `-`; (c) any substantive line while depth > 0 (flow continuation, including its closing `]`/`}` at column 0).
  - A blank or comment-only line is *pending*: it is dropped only when the next substantive line continues the old value (interior blank/comment inside a block value); it is emitted byte-identical when the next substantive line ends the value (the comment/blank that follows the field) or at end of frontmatter.
  - Every other line (other keys at column 0: unquoted, `"quoted"`, hyphenated; and all lines after the old value's end) survives byte-identical.
  - Known limitation kept: `#` after a bare `#` inside a plain-scalar middle-word edge, and duplicate top-level occurrences of the replaced key (all are rewritten); neither is reachable through the four writers' managed fields.
- D3. Proof surface: one new file `.claude/hooks/tests/progression-field-write.test.ts` on the `phase-advance-decisions` in-process harness (own temp root, `writeState`/`readState`/`blueprintState`, `runDecide`/`runReconcile`/`runEnter`/`runApprove`, `withLeaseLock(withProgression(...))`), with three fixture blueprints written in `beforeAll`: `test-pf-manual` (m1/m2/m3 manual checkpoint phases then w1), `test-pf-plain` (w1, w2), `test-pf-bind` (`bindings: [network_id]`, phases b1, b2). Skill fixture `test-pa-worker`/`test-pa-bound` copied from the decisions harness.
- D4. No second production file changes. `select-mockup.ts`'s `upsertField` copy stays as the design's known remaining loss (Off route). Script-side `startsWith('phase:')` record-*.ts writers stay excluded. No reader changes (`parseWorkspaceStateSnapshot` parses YAML; validators anchored or YAML).
- D5. Run shape: serial-solo (single unit, see Waves).
- D6. Doc checklist: no agent or human doc asserts the old unanchored-replace or continuation-drop behavior (searched `.claude/hooks/AREA.md`, `.claude/hooks/README.md`, `.claude/workflow/`, `docs/`); only the `upsertProgressionField` code comment is updated inside D2's change. One line: no doc is affected.

## Read-first list

- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` — `upsertProgressionField` (~line 678), `advanceFromChecked` (~880), `reconcileChecked` (~1086), `rewindChecked` (~1219), `enterBlueprintChecked` (~942), `renderProgressionField`, `renderBlueprintBindings`.
- `.claude/hooks/infrastructure/frontmatter-utils.ts` — `splitFrontmatter`, `rewriteFrontmatter`, `parseYamlObject`.
- `.claude/hooks/tests/phase-advance-decisions.test.ts` — harness to clone (lines ~40-620: temp root, `writeBlueprint`, `writeState`, `seedRecord`, `runDecide`, `runReconcile`, `runEnter`, `runApprove`).
- `.claude/hooks/tests/manual-phase-close.test.ts` — checkpoint-gate seeding shape and `rw` rewind case naming.
- `.claude/hooks/AREA.md` — test conventions (`bun test --isolate`, one file per module, `bunfig.toml` spec-sandbox preload).
- `.claude/hooks/infrastructure/phase-actor.ts` — `parseWorkspaceStateSnapshot` (reader, unchanged).
- `.claude/hooks/infrastructure/session-lease.ts` — `withLeaseLock(null, …)` semantics.
- `.claude/workflow/scripts/reconcile-phase.ts`, `advance-phase.ts` (`decide`), `rewind-phase.ts` — CLI seams the tests reach through `reconcileChecked`/`decide`/`rewindChecked`.

## Interfaces

- `upsertProgressionField(frontmatter, key, renderedValue)` — unchanged signature; extent per D2. Private to `hook-state-checkpoint.ts`.
- `advanceFromChecked(from, phases, snapshot, content)` / `rewindChecked(state, snapshot, content, target)` — unchanged signatures; internals per D1.
- Test seams (already exported): `withProgression`, `resolveCheckpointGate`, `enterBlueprintChecked`, `reconcileChecked`, `rewindChecked`, `advancePhase` via `../infrastructure/hook-state`; `decide` via `../../workflow/scripts/advance-phase`; `parseWorkspaceStateSnapshot`, `parseYamlObject`.

## Waves

| Wave | Unit | Owned paths | Shared test resource | Lands first |
|------|------|-------------|----------------------|-------------|
| 1 | U1 writer fix | `.claude/hooks/infrastructure/hook-state-checkpoint.ts` (after test commit: `.claude/hooks/tests/progression-field-write.test.ts` landed by this pass) | none | tests committed |

Every wave holds exactly one unit → **serial-solo**: A implements the plan itself, no workers.

## Done-criteria → proof mapping

### Criterion 1 (nested `phase:`/`current_phase_index:` + `entry_phase:`; only root tuple moves; approve, posttool/decide advance, advance-phase.ts and rewind; second Approve accepted)

- Test file: `progression-field-write.test.ts`; command `akrogon run-check --name pf-write -- bun test --isolate ./.claude/hooks/tests/progression-field-write.test.ts`. Size: seconds. Rerun trigger: the file or `hook-state-checkpoint.ts` changes.
- T1 `approve advances only the top-level tuple and a second approve is accepted`: state.md frontmatter orders `url_indexing_status:` nested map (holding `phase: <nested>` and `current_phase_index: <n>`) above top-level `phase: m1` + `current_phase_index: 0`, plus a top-level `entry_phase: m2` decoy. Seed `checkpoint_gate` for m1 via hook state (manual-phase-close `armCurrentGate` equivalent: `mutateHookStateStrict` setting `state.checkpoint_gate` for `test-pf-manual`, phaseIndex 0). Run `resolveCheckpointGate({action:'approve'})` → resolved, top-level `phase: m2`, `current_phase_index: 1`, `active_skill: ` cleared, fresh `phase_entered_at`, gate re-armed for m2 (gate arming = normal transition effect). Read back: nested `url_indexing_status` lines byte-identical (compare `splitFrontmatter` lines slice), `entry_phase: m2` byte-identical. Second `resolveCheckpointGate({action:'approve'})` → resolved to m3. Base: first replace hits nested `phase:`/`current_phase_index:` and `entry_phase:` first → top-level tuple unmoved → second approve invalid-gate. **Red at base.**
- T2 `decide and rewind move only the root tuple`: same nested frontmatter on `test-pf-plain` at w1 index 0; seed one completed w1 dispatch (`seedRecord` shape). `decide({from:'w1'})` advances; nested lines byte-identical; top-level `phase: w2`, `current_phase_index: 1`. Then `rewindChecked` to w1 (re-seed at w2 with nested lines): rewound; nested byte-identical. Base: unanchored replaces corrupt nested/decoy lines. **Red at base.**
- Conditions checked (traced per skill rule): (a) *nested above top-level must not be touched* — covered: nested `phase:`/index sit above top-level in T1/T2 and byte-identity asserts the violation. (b) *name-prefix decoys (`entry_phase:`) must not match* — T1 asserts byte-identity. (c) *later fields must still move* — gate re-arming and second-approve acceptance assert the tuple actually advanced. All three cases fail at base through the missing top-level write.

### Criterion 2 (comment, blank, quoted key, hyphenated key after each replaced field survive byte-identical, line-ending-normalized)

- Same file/command. Assertions compare `splitFrontmatter(normalized).frontmatter.split('\n')` before/after; trap lines asserted by exact string equality.
- T3a `traps after written fields survive advance`: frontmatter `… phase: w1\n# trap comment\n\n"quoted-key": x\nhyphen-key: y\ncurrent_phase_index: 0\n# trap\n\n"q2": z\nhk2: v\nactive_skill: test-pa-worker\n# trap\n\n"q3": z\nhk3: v\nphase_entered_at: 1\n# trap\n\n"q4": z\nhk4: v\nblocked: false`; completed w1 record; `decide` advance; assert all 12 trap lines present in the after-frontmatter. Base: `active_skill`/`phase_entered_at` upserts drop their traps → red; `phase`/index traps survive at base → temp break E1 (route index/phase writes through the old upsert) shows them red too.
- T3b same traps through `rewindChecked` (seed at w2, rewind w1). Same base/temp-break status as T3a.
- T3c traps after `current_phase_index` and `phase_entered_at` through `runReconcile` (stale index 0 → realign to saved phase index with entered_at present so only index is written… plus entered_at fresh-entry variant seeded without `phase_entered_at` so it appends — traps checked after `current_phase_index` only in the non-fresh case). Base: upsert drops traps → red.
- T3d traps after every `managedFields` entry through `runEnter` (19 fields of D-architecture list; seed a state.md whose frontmatter lists every managed key followed by the 4 trap lines). Base: upsert drops them → red. **All T3 red at base except the regex-written phase/index traps (temp break E1).**
- Conditions: *each named line-kind must survive* — one case per field×kind via the four trap lines per field; *across every writer* — covered by T3a–T3d spanning all four callers.

### Criterion 3 (every line of old value removed; result parses, same other keys)

- Same file/command.
- T4a `entry clears multi-line old values`: seed state.md where `selected_extension_ids` holds a column-0 block sequence (`- ext-a`), `extension_selection_log` holds a flow list closed by a column-0 `]`, `selection_log` holds `ids: [`-style flow with column-0 items (`"x",` / `"y"` / `]`), `blueprint_bindings` holds an indented block with an interior blank line and interior comment; `runEnter({blueprint:'test-pf-bind', bindings:{network_id:'net-b'}})`; assert: no stale item lines remain, `parseYamlObject` on the result holds `custom_field` and all managed keys (`selected_extension_ids: []`, bindings `network_id: net-b`). Base-green → temp break E2 (`upsert` never skips continuations) shows red.
- T4b same four shapes on fields the other writers touch: `active_skill` and `phase_entered_at` take the four old-value shapes on advance (decide) and rewind; `current_phase_index` takes the four shapes on reconcile (saved index unreadable as number → snapshot null → `reconcileChecked` still realigns by phase name). Base-green → E2 red.
- Conditions: *every line removed, nothing else removed, still parses* — the four named shapes per writer; *same other keys* — `parseYamlObject` equality on non-written keys.

### Criterion 4 (`renderBlueprintBindings` output replaces cleanly on re-entry)

- Same file/command.
- T5 `re-entry replaces the indented bindings block`: enter `test-pf-bind` with `{network_id:'net-a'}`, then `runEnter` again with `{network_id:'net-b'}`; assert one `blueprint_bindings:` block remains, `net-a` absent, `net-b` present, `parseYamlObject` holds `blueprint_bindings.network_id === 'net-b'`. Base-green → temp break E2 shows red.

### Criterion 5 (corrupted workspace: reconcile realigns index by saved name, nested left as-is)

- Same file/command.
- T6 `reconcile leaves the overwritten nested value alone`: state.md at `phase: m1` (saved name, index 0) but `current_phase_index: 2` (advanced index), nested `url_indexing_status.phase: m3` (the overwritten value), `phase_entered_at` present. `runReconcile()` → realigned, top-level `current_phase_index: 0`; nested block byte-identical (`phase: m3` still wrong — restoring is the operator's). Base-green → temp break E3 (reconcile writes index via unanchored `.replace`) shows red.
- Conditions: *index realigns by name, nested never restored* — both asserted; *no migration* — byte-identity of the nested block is the assertion.

## Temp breaks used for base-green cases (E1–E3)

- E1: in `advanceFromChecked`, route `current_phase_index`/`phase` through the current upsert after the regexes → T3a/T3b trap-after-phase/index cases go red.
- E2: `upsertProgressionField` never drops continuations → T4a/T4b/T5 go red.
- E3: `reconcileChecked` writes index via `.replace(/current_phase_index:\s*\d+/)` → T6 goes red.
- All temp edits are made, run, recorded, and reverted before the test commit; recorded below next to each criterion.

## Criterion → observation table (mechanical behavior, real boundary, failure caught)

| Crit | Observation | Command | Size | Rerun |
|------|-------------|---------|------|-------|
| 1 | approve/decide/rewind outcomes + frontmatter lines | `bun test --isolate ./.claude/hooks/tests/progression-field-write.test.ts` | seconds | writer or test change |
| 2 | byte-identical trap lines in after-frontmatter | same | seconds | same |
| 3 | removed old-value lines + `parseYamlObject` same keys | same | seconds | same |
| 4 | re-entered bindings block | same | seconds | same |
| 5 | realigned index + untouched nested block | same | seconds | same |

Red evidence at planning (recorded; all runs `bun test --isolate ./.claude/hooks/tests/progression-field-write.test.ts` through `akrogon run-check`):

- Base run (`check pf-write-base: 1`, log `implementation/check-pf-write-base-1795207309601-77174.log`): 4 pass / 5 fail — C1 approve (`phase: m1` stayed, second approve blocked by nested overwrite), C1 decide/rewind (same), T3a advance/rewind traps after `active_skill`/`phase_entered_at` dropped, T3c reconcile traps dropped, T3d all 76 entry traps dropped. Criterion-3 removal cases, T5 and T6 pass at base (old upsert drops continuations for entry-written fields).
- E1 run (`check pf-write-E2`→`check-pf-write-E1-1795207295126-70291.log`): temp edit routing `phase`/`current_phase_index` through the current upsert inside advance/rewind → `traps after phase` fails with the four trap lines replaced by `current_phase_index:` etc. Reverted.
- E2 run (`check-pf-write-E2-1795207302640-72973.log`, plus `-1795207298498-71596.log` for T5): temp edit `!skipContinuation || true` (never drops) → `old value line - item-one removed` fails in T4a, `advance removed old-value line inner_one: "v1"` fails in T4b, `old binding gone` fails in T5. Reverted.
- E3 run (`check-pf-write-E3-1795207305101-74907.log`): temp edit reconcile writing index via unanchored `.replace` → top-level `current_phase_index` stays `2` (nested line took the write), `Expected: 0, Received: 2`. Reverted.
- No failing check outside the planned criterion reds appeared; nothing retried.

## Notes for review

- Design wins over the brief on one framing point (already aligned): the brief names `upsertProgressionField` as the top-level writer and the design's correction fixes the extent outcome; the plan follows the corrected outcome.
- `select-mockup.ts` `upsertField` remains a known unfixed copy (chart Off route); not touched here.

## Implementation notes

- 2026-11-20 — Brief criteria 2 and 3 require preserving a following hyphenated key while removing bare sequence items. In D2, a column-zero dash is a sequence indicator when followed by space, tab, or end of line.
