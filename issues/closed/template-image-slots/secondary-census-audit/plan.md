# Plan: secondary-census-audit

Scope: the design's locked decision Q1→1a. `assign` makes template membership binding, the validator writes `<output_path>/_secondary-units.txt` unconditionally, the audit resolves it from `compositions_dir` and drops `inputs.secondary_path`. Brief/design conflict: none found.

## Read-first

- `.claude/skills/_shared/scripts/image-slot-assignment.ts` — `assignImageSlots` membership block, `main` CLI.
- `.claude/skills/_shared/scripts/family-membership.ts` — `resolveFamilies`/`loadSecondary`/`loadWriterManifest`, error shape `{error, unit, producer, detail}`. Reused unchanged.
- `.claude/hooks/tests/image-slot-assignment.test.ts` — `makeFixture`/`run` helpers; the new CLI tests go here.
- `.claude/hooks/tests/media-intake-spine.test.ts` — stage 3a/3b + the two-member family test; owns the SECONDARY-page spine assertions.
- `.claude/hooks/tests/fixtures/image-slot-assignment/pack/` — fixture pack staged by stage 3b and `capture.ts`.
- `.claude/hooks/tests/fixtures/image-slot-assignment/scripts/capture.ts` — `seedPack`, `stageAudit`, `stageRepair` (edited, not run).
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md` — Inputs row + Step 0 + HALT list.
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` — Gate 0 `--secondary` bullet.
- `.claude/hooks/tests/fixtures/image-slot-assignment/recordings/audit/inputs/phase-handoff.json` — recorded input seed carrying `secondary_path`.
- `learnings/LESSONS.md` — leaf artifacts live in the registered checkout (done), replayed recordings are never hand-patched (model outputs untouched; the handoff input seed is patched, it is not model output).

## Interfaces

- `assignImageSlots(input: AssignInput)` — throws on membership failure; `AssignInput` unchanged (`writer_manifest_path?`, `secondary_path?`).
- CLI `assign` flags unchanged: `--compositions`, `--writer-manifest`, `--secondary`, `--pool-map`.
- Resolver errors print to stderr as the JSON `{error, unit, producer, detail}[]` list (same JSON the resolver CLI prints to stdout); stderr keeps `main`'s single catch channel.
- Missing-input errors (flag absent with templates present, or file unreadable) throw `Error` naming the input; `main` prints to stderr, exit 1.
- `_secondary-units.txt` — fixed filename at `compositions_dir` root; `.txt` is invisible to `loadDocs`/`listJson` (filters `.json` in `custom/`/`templates/` only).

## Decisions

- **D1.** `assignImageSlots` resolves membership only when `loadDocs` reports `templates.length > 0`. Both inputs are then required: an absent flag value throws `assign: templates require --writer-manifest` / `--secondary`; an unreadable file throws `assign: input not found: <path>` (checked via `existsSync` before `loadWriterManifest`/`loadSecondary`). Custom-only trees never touch census inputs (criterion 4).
- **D2.** When templates exist, `resolveFamilies` runs before any composition normalization or manifest write. `ok === false` throws `Error` carrying `JSON.stringify(errors)`; the resolver's own load errors propagate. The `try/catch` and ignored `ok: false` are deleted.
- **D3.** No flag changes. `--writer-manifest`/`--secondary` stay optional in `parseFlags`; the templates-present rule is the runtime contract. Usage line gains the note `(required when templates/ exists)` for both.
- **D4.** Validator Gate 0: `--secondary` is `<output_path>/_secondary-units.txt`, the fixed name, written every run even when empty (build it from `ia_path` SECONDARY rows there; the "stage it under `output_path` if it does not already exist" hedge is deleted).
- **D5.** Audit subroutine: `secondary_path` resolves to `<compositions_dir>/_secondary-units.txt` when the file exists; the `inputs.secondary_path` sentence is removed. Step 0 appends `--secondary` only when resolved (same conditional pattern as `--writer-manifest`), and any `assign` exit 1 halts `VALIDATION_BLOCKED: anti-ai-design-smell: <stderr>` covering membership, missing input, and unreadable input. The "template slots then surface as gaps" sentence is deleted.
- **D6.** Spine stage 3b uses `<compositions_dir>/_secondary-units.txt` (committed pack seed, `privacy` listed). The later two-member test's `--secondary` points at the same file in its temp copy; `pack/secondary.txt` is deleted.
- **D7.** `capture.ts` `seedPack` drops the `secondary.txt` copy row (the pack's `_secondary-units.txt` already lands inside `compositions`); `stageAudit` drops `inputs.secondary_path` and `stageRepair` points `--secondary` at `COMP_REL + '/_secondary-units.txt'`. `recordings/audit/inputs/phase-handoff.json` drops `secondary_path` — it is a recorded input seed, not model output; `findings.json`/`repairs.json`/transcripts stay byte-identical, and the 3a replay property (findings == `check` output) is unaffected since `check` takes no census input.
- **D8.** The existing test `unresolvable writer manifest still assigns custom pages; template slots stay gaps` encodes the removed behavior and is deleted for that reason (its custom-page coverage survives in the criterion-4 test). The CLI test `a missing photo map is an empty pool…` keeps its property and gains `--writer-manifest`/`--secondary` since its fixture has a template.
- **D9.** Pack gains a SECONDARY unit: `pack/content/manifest.yaml` `privacy` (`page_type: secondary`, `pages/privacy.md`), new `pack/content/pages/privacy.md`, and `pack/compositions/_secondary-units.txt` containing `privacy`. `pack/compositions/manifest.yaml` is the planner manifest over composition units only — untouched.

## Criterion proofs

| # | Observation | Command | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | `assign` CLI exit 0 over template family + writer manifest + `_secondary-units.txt` with the SECONDARY unit; manifest slots cover family members | `akrogon run-check --name c1 -- bun test .claude/hooks/tests/image-slot-assignment.test.ts -t 'template composition expands'` | seconds | any edit to `image-slot-assignment.ts`, `family-membership.ts`, or the test |
| 2 | `assign` CLI exit 1, stderr `UNASSIGNED_PAGE` naming `privacy`, all composition files + `assignment-manifest.json` byte-identical | `akrogon run-check --name c2 -- bun test .claude/hooks/tests/image-slot-assignment.test.ts -t 'UNASSIGNED_PAGE'` | seconds | same |
| 3 | `assign` CLI exit 1 naming the input (flag absent with templates; flag path missing) and writes nothing | `akrogon run-check --name c3 -- bun test .claude/hooks/tests/image-slot-assignment.test.ts -t 'missing input'` | seconds | same |
| 4 | `assign` CLI exit 0 on a custom-only tree with no census flags; manifest written | `akrogon run-check --name c4 -- bun test .claude/hooks/tests/image-slot-assignment.test.ts -t 'custom-only'` | seconds | same |
| 5 | Contract text: validator names `<output_path>/_secondary-units.txt` + "written even when empty"; audit resolves `secondary_path` from `compositions_dir`, halts `VALIDATION_BLOCKED` on `assign` exit 1, and no `inputs.secondary_path` remains in the audit doc | `akrogon run-check --name c5 -- sh -c "grep -n '_secondary-units.txt' .claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md .claude/skills/test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md && ! grep -n 'inputs.secondary_path' .claude/skills/test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md"` | seconds | edits to either doc |
| 6 | Stage 3b: `assign` exit 0 expands `plumbing` via the SECONDARY-listed `privacy`; refusal exit 1 stderr `UNASSIGNED_PAGE` + `privacy` when `privacy` is dropped from the units file | `akrogon run-check --name c6 -- bun test .claude/hooks/tests/media-intake-spine.test.ts -t 'stage 3b'` | seconds | edits to `image-slot-assignment.ts`, `family-membership.ts`, pack, or the test |

Model-facing inputs of the replayed stage 3a: the audit subroutine doc changes, but stage 3a replays only recorded findings through `check`, which takes no census input — the replay property is unaffected; no fresh capture (design's recorded audit stage note, (A) decision; B's held disagreement noted there).

### Recorded runs

- `check c1: 0` — template expansion preserved (green pre- and post-fix; preserved behavior, not missing). Red for its condition under the temporary `secondaryUnitIds: []` edit: `check cond-d2-secondary: 1` (exit became the UNASSIGNED_PAGE refusal — the edit surfaced the now-real error channel).
- `check c2: 1` at planning — old code exited 0. Green post-fix inside the full-file run `check c1: 0` (26/26).
- `check c3: 1` at planning — old code exited 0 and assigned. Green post-fix.
- `check c4: 0` — custom-only preserved. Red for its condition under `if (true)` membership: `check cond-d1-customonly2: 1`.
- `check c5: 0` — doc contract greps pass.
- `check c6: 1` at planning — bug reproduced: swallowed UNASSIGNED_PAGE left plumbing unexpanded. `check c6: 0` post-fix.
- `check spine-full: 0` — full media-intake-spine file, 18/18.
- `bun run hooks:typecheck` — clean.
- Test commit `345182faf`, product/doc commit `4a3547a6a` on `secondary-census-audit`.

## Condition checks on decisions

- D2 write-order condition (criteria 2–3): no composition file nor `assignment-manifest.json` may change when resolution fails. Case: criterion-2 and criterion-3 tests hash `custom/*.json`, `templates/*.json`, `assignment-manifest.json` before and after the failing run. Red at planning: current code still writes the manifest and exits 0 (verified by running the new tests pre-fix).
- D1 census-input condition (criterion 4): custom-only trees never read census inputs. Case: criterion-4 test passes no flags; a decision that required the flags unconditionally fails it. Temporary-edit red: made the membership branch unconditional — C4 test red (`assign: templates require --writer-manifest`) — discarded.
- D2 secondary-input condition (criterion 1/6): dropping the secondary list must produce `UNASSIGNED_PAGE`, not silent assignment. Temporary-edit red: `secondaryUnitIds: []` — C1 red — discarded.
- D5 halt condition (criterion 5): the audit doc must carry `VALIDATION_BLOCKED` covering assign exit 1 and no `inputs.secondary_path` row; checked by the c5 grep over the doc text. Cannot be broken by product code.
- D9 secondary-page condition (criterion 6): `privacy` present as writer unit + `_secondary-units.txt` entry but no composition. Case: spine negative run removes `privacy` from the staged file only — refusal still `UNASSIGNED_PAGE`, proving the positive run's success came from the file, not a missing artifact (`UNIT_NO_ARTIFACT` would name the page file, a different error).

## Waves

Every unit shares `image-slot-assignment.test.ts` or `media-intake-spine.test.ts` (same owned paths / same fixture pack), so the run is serial-solo — one unit, implemented by A.

- **U1 (serial).** All edits:
  - Tests + fixtures (commit first, red for criteria 2–3): `image-slot-assignment.test.ts` (delete obsolete test, add c1–c4 cases, fix `a missing photo map` to pass census flags), `media-intake-spine.test.ts` (stage 3b positive expansion + negative refusal; two-member `--secondary` repoint), pack additions (`manifest.yaml`, `pages/privacy.md`, `_secondary-units.txt`), delete `pack/secondary.txt`, `recordings/audit/inputs/phase-handoff.json` drop `secondary_path`.
  - Product + docs: `image-slot-assignment.ts` D1–D3, `composition-validator.md` D4, `composition-slot-audit.md` D5, `capture.ts` D7.

## Affected docs

- `composition-validator.md` — Gate 0 `--secondary` bullet (D4).
- `composition-slot-audit.md` — Inputs row, Step 0, HALT list (D5).
- `recordings/README.md` — no change needed (describes directories, names no secondary path).
- `kit/contracts.md` (dev-build-astro, design-create-compositions) — no change; neither names `secondary_path` nor `assign` inputs.
- `image-prop-wiring.md` — no change; it runs `check`, not `assign`.
