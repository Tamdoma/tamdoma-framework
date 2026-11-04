# Plan: unit-inventory-reconcile

## Decisions

- **D1 — reconcile subcommand.** `batch-lane.ts reconcile <manifest> <assignments> --retire <id>[,<id>...] --add <spec-path>[,<spec-path>...] --skill <worker>` changes a closed inventory atomically. `--retire` and `--add` accept comma-separated lists (same parse as `--units`); at least one list must be non-empty (usage, exit 2). `--skill` is required: it is the worker skill the internal `fit` check renders (`write-batch` on the write-content route; no default is guessed).
- **D2 — rewrite set source.** The rewrite set is `manifest.rewrite.unit_ids` verbatim (top-level mark written by init-manifest Rewrite Mode, hashed out of `requestIdFor` already). Reconcile never accepts rewrite ids as an argument.
- **D3 — successor units[].** Retired ids are removed from `units[]`. Each `--add` spec becomes a manifest row built from the spec (`unit_id`, `unit_type`, `output_relpath` → `path`, `route`, `title`, `inputs.voice.sources` + `voc.research_path` → `source_paths`, spec file path as written → `spec_path`, `status: pending`), mirroring init-manifest Step 1–2 extraction; `group`/`batch_type` carry through when the spec declares them. Rewrite-set members keep their rows; their `status` is set `pending` (they are being rewritten). Every other row is byte-preserved; `total_units`, `batching.total_batches`, `updated` are refreshed, `inventory_generation` becomes `(present ? n : 0) + 1`.
- **D4 — successor assignments.** Retired ids leave every `batches[].unit_ids`; emptied batch rows are removed. Added units are chunked into new rows `<prefix>-g<generation>-<n>` (prefix = longest shared leading non-digit run of existing batch_ids, else `b`; n counts up), grouped by each unit's `group`, capped at `resolveUnitsPerBatch(manifest)` — the same group and cap rules `validatePartition` enforces. `batch_type` on the new row when the added unit declares one. `config.total_units`/`total_batches` are rewritten to match.
- **D5 — spec `batch:` blocks.** After `fit` passes, each added spec gains/updates `batch: {batch_id: <row id>, sequence: <0-based>}` and each added manifest row gains `batch_id`/`batch_sequence` — the init-manifest Step 8.3/8.4 shape.
- **D6 — link guard.** For every retained unit (not retired, not added, not in the rewrite set), the spec at its manifest `spec_path` is read; any `inputs.internal_links[].to_route` equal to a retired unit's manifest `route` refuses `RETAINED_LINKS_TO_RETIRED:<unit>:<route>` and nothing is written. Units in the rewrite set are exempt: init-manifest re-specs them before reconcile runs, and criterion 2's refusal names only retained non-rewrite units. Added specs are not checked — the design names only the retained-unit guard.
- **D7 — publication order.** Refusals write nothing: all validation, the successor manifest and assignments are staged beside the targets (`manifest.yaml.reconcile-next`, `<assignments>.reconcile-next`), `fit` runs against the staged pair, then `transferInventory(manifest, staged-successor, rewriteSet)` runs inside its own store lock, then the staged files are renamed over the originals, then the added spec `batch:` blocks are written, then each retired unit's `path` and `spec_path` files are deleted (absPath resolution), then stdout prints one added unit id per line (`--add` order) followed by each rewrite-mark id (mark order), deduplicated; a retire-only change prints nothing.
- **D8 — successor rewrite mark.** The successor's `rewrite.unit_ids` is set to the printed set (add ids then mark ids, dedup order). `requestIdFor` ignores the mark; a fresh `init-manifest` rewrite run replaces it. A retire-only reconcile rewrites `rewrite.unit_ids` to `[]` and drops `rewrite.prep_run`.
- **D9 — open-for-plan answer: selection transport.** `check-review-edit.ts` gains `--units <id>[,<id>...]` after `<target>` for both `record` and `check`, website lane only. The unit ids resolve to scan keys (`pages/<id>` path forms) through `manifest.yaml` beside the target (the writer's `output_path`); an unknown id or a missing manifest refuses exit 1 before any scan. `recordLane(lane, target, selection?)` filters the scanned file list; `record` fails closed when a selected page file is absent. `compareLane` already iterates only recorded pages, so `check --units` re-validates the selection but effectively compares the recorded subset. No selection → identical record keys and check behavior as today.
- **D10 — extract-unit-specs Rewrite Mode.** Every `rewrite_unit_ids` id must still map an IA page (HALT `REWRITE_UNIT_UNKNOWN` otherwise); an id the IA maps but that has no existing spec is an add: the spec is written new (Steps 0–5 produce its `batch:`-less spec; reconcile writes the `batch:` block). Specs that exist keep their `batch:` block verbatim.
- **D11 — init-manifest Rewrite Mode.** Optional inputs `add_unit_ids` and `retire_unit_ids`. After writing the `rewrite` mark it runs `reconcile <manifest> <published _batch-assignments.yaml> --skill write-batch` with `--add <spec_path>/<id>.yaml` per `add_unit_ids` entry and `--retire` per `retire_unit_ids`, then reports the printed ids as the rewrite dispatch set; an empty set means the caller skips `batch-lane.ts rewrite --units`. Step 4.5 (candidate fit) stays unused in rewrite mode — reconcile runs fit itself.
- **D12 — apply-change handoff.** A unit-lifecycle change ends with the prep handoff carrying `retire_unit_ids`, `add_unit_ids`, `rewrite_unit_ids` (never LOG_RESIDUE as the unit-change signal). Doc-only contract; the orchestrator owns the dispatch.
- **D13 — review selection.** `lanes/website.md` tells the reviewer: when the handoff carries a unit selection, resolve each id's page through the manifest beside the pages dir, batch only those pages, and pass `--units` to both `record` and `check`; no selection → unchanged.

## Read-first paths

- `.claude/skills/_shared/scripts/batch-lane.ts` — subcommand dispatch, `validatePartition`, `loadDeclaredBatches`, `fit` internals, `sync` patcher (line-range YAML edits precedent).
- `.claude/skills/_shared/scripts/unit-outcomes.ts` — `transferInventory`, `requestIdFor` (`inventory_generation`), `resolveOutputDir`, `unfinishedUnits`.
- `.claude/skills/_shared/scripts/batch-size-fit.ts` — `batchItems`, `createBatchItems`/`rewriteBatchItems`, `fitSlot`/`probeFit`/`refusalLine`, `HandoffFields`.
- `.claude/skills/_shared/scripts/repairs-envelope.ts` — `resolveUnitsPerBatch` (units_per_batch, else config.units_per_agent_per_round, else 8).
- `.claude/skills/write-review-copy/scripts/check-review-edit.ts` — `scan`, `recordLane`, `compareLane`, CLI shape.
- `.claude/skills/write-content/subroutines/prep/init-manifest.md` — Rewrite Mode, Step 4.5.
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` — Rewrite Mode rules 1–4, spec template (`inputs.internal_links`, `batch:` block), :888 immutability sentence.
- `.claude/skills/write-content/subroutines/targeted/apply-change.md` and `.claude/skills/_shared/subroutines/targeted/apply-change.md` — end-state contract.
- `.claude/skills/write-content/SKILL.md` — `rewrite_unit_ids` input.
- `.claude/skills/write-review-copy/subroutines/lanes/website.md` — lane text + exit command.
- `.claude/hooks/tests/unit-outcome-transfer.test.ts`, `.claude/hooks/tests/batch-lane-rewrite.test.ts` — fixture/harness patterns (createScratchRepo, evaluateAttempt seeding, run()).
- `.claude/hooks/tests/harness/scratch-repo.ts` — scratch repo with symlinked `.claude` (makes `workerPoolCapacity('write-batch')` resolve).
- `issues/chart/content-unit-change/forks/inventory-route.md` — Taken decision + both Corrections (authoritative scope).
- `learnings/LESSONS.md` 2026-10-29 — a recovery must be legal from the state where it is needed (reconcile runs while the closed lane's handoffs/logs still exist).

## Interfaces

- `batch-lane.ts`: `reconcile(args)` dispatch branch; reuse `absPath`, `relPath`, `loadYaml`, `fail`, `validatePartition` (indirectly via `fit`), `loadDeclaredBatches`, `resolveUnitsPerBatch`, `groupKey`, `selectUnits`-style list parsing, `transferInventory` (import from `unit-outcomes`), `resolveOutputDir`. Fit called internally by building `HandoffFields` + `probeFit`/`fitSlot` like `fit()` does, or by `loadDeclaredBatches` + the `fit` loop extracted.
- `check-review-edit.ts`: `recordLane(lane, target, selection?: ReadonlySet<string>)`; CLI `--units` parsing for `record`/`check`; manifest lookup `<target>/manifest.yaml` → `units[].path` → key join.
- `unit-outcomes.ts`: `transferInventory(manifestPath, successorPath, rewriteUnits)` — already exported.
- Spec YAML (from extract-unit-specs): `unit_id`, `unit_type`, `output_relpath`, `route`, `title`, `group`, `batch_type`, `inputs.internal_links[].to_route`, `inputs.voice.sources`, `inputs.voc.research_path`, `batch: {batch_id, sequence}`.
- Manifest rows: `unit_id`, `unit_type`, `path`, `route`, `title`, `spec_path`, `source_paths`, `status`, `batch_id`, `batch_sequence`, optional `group`/`batch_type`; top-level `rewrite.unit_ids`, `inventory_generation`, `total_units`, `batching`, `updated`, `skill`, `blueprint`, `output_dir`.
- Assignments: `batches[].batch_id`/`unit_ids`/`unit_count`/`batch_type`, `config.total_units`/`total_batches`/`units_per_agent_per_round`.

## Waves

### Wave 1

- **U1: reconcile subcommand.** Owns `.claude/skills/_shared/scripts/batch-lane.ts` and `.claude/hooks/tests/batch-lane-reconcile.test.ts` (new). Implements D1–D8. Test fixture: scratch repo, 3-unit completed manifest (a, b, c) with `rewrite.unit_ids: [a]` and `inventory_generation: 1`, seeded complete attempt via `evaluateAttempt`, added spec `d`.
- **U2: review selection.** Owns `.claude/skills/write-review-copy/scripts/check-review-edit.ts` and `.claude/hooks/tests/check-review-edit-selection.test.ts` (new). Implements D9, D13's script half. Disjoint paths, disjoint fixtures, no shared test resource — parallel with U1.

### Wave 2

- **U3: route instructions.** Owns `.claude/skills/write-content/SKILL.md` (input description), `subroutines/prep/init-manifest.md` (inputs + Rewrite Mode reconcile call + printed-ids dispatch note), `subroutines/prep/extract-unit-specs.md` (Rewrite Mode add rule + Step 3 batch note + :888 immutability sentence + frontmatter `add_unit_ids` if declared there), `subroutines/targeted/apply-change.md` (prep handoff end-state), `_shared/subroutines/targeted/apply-change.md` if the handoff note lives at shared level, `.claude/skills/write-review-copy/subroutines/lanes/website.md` (selection instruction). Depends on U1/U2 so the text matches shipped command shapes.

Serial note: U1 and U2 are independent (wave 1, 2 units); U3 follows (wave 2, 1 unit). Not serial-solo.

## Done-criteria proofs

### Criterion 1 (publish + transfer + print + delete)

- Test: `batch-lane-reconcile.test.ts` "reconcile publishes the successor and carries retained outcomes" — builds the 3-unit fixture, runs `reconcile --retire b --add <d.yaml> --skill write-batch` with `rewrite.unit_ids: [a]`.
- Observation: real `reconcile`/`fit`/`create`/`rewrite`/`sync` CLIs + `readOutcomes`/`unitStatus` over the fixture. Asserts: exit 0; stdout lines `d`,`a`; published manifest units {a,c,d}, `inventory_generation: 2`; b's page and spec gone, a/c/d's files intact; `fit` exits 0; `create` emits exactly {a,d} (its partition check passed on publish — create could not emit otherwise); `rewrite --units d,a` emits a handoff covering {a,d} (the route's real dispatch call); `sync` prints `1 complete\n2 pending`; `unitStatus(c) === 'complete'`, `a`,`d` pending; the transferred record carries `carried_from`.
- Command: `bun test ./.claude/hooks/tests/batch-lane-reconcile.test.ts`
- Red at planning: `check reconcile-tests: 1` — all 7 cases fail on `usage: batch-lane.ts <create|rewrite|repair|fit|sync> ...` exit 2 (subcommand absent); log `implementation/check-reconcile-tests-1793715364186-338784.log`.
- Size: seconds (fixture) to ~1 minute. Rerun: `batch-lane.ts`, `unit-outcomes.ts`, `batch-size-fit.ts`, `repairs-envelope.ts`, `context-build.ts` change.
- Condition trace: D7's "fit before publish" is proven by C2's fit-refusal case (publish-before-fit would publish then refuse = criterion broken); "transfer before publish" is what `c complete` asserts — publish-then-transfer carries nothing (`carried: []` on a non-live predecessor) and C1 fails; "print added+rewritten" is the stdout assertion; "delete b's files" is the absence assertion. `a pending` requires the rewrite-set exclusion inside `transferInventory` — covered by the C1 assertion.

### Criterion 2 (refusals write nothing; retire-only prints nothing)

- Tests in `batch-lane-reconcile.test.ts`, one fixture dir per case:
  - retained c's spec `inputs.internal_links` → `/retired-route/` and c not in the rewrite set → exit 1, stderr names the retained unit and route; manifest, assignments, every spec and page byte-identical after (snapshot before, compare after).
  - `--add` a spec whose `unit_id` is already a manifest unit → exit 1, nothing written.
  - `--retire` an id absent from `units[]` → exit 1, nothing written.
  - `--add` a spec whose rendered manifest row blows the slot fit (`title` field of ~60KB → `handoff-over-limit`/`line-over-page`/`context-over-limit`, multi-item reason verbatim) → exit 1, stderr carries `reason=`, nothing written (D7 ordering proven: publish-then-fit would leave the successor live).
  - `--retire b` with an empty/absent `rewrite` mark → exit 0, stdout empty, b's files deleted, c carried complete (proof the retire-only path emits no dispatch set; the route's "skipped when none" is D11 doc + the empty-print assertion).
- Observation boundary: same real CLI over the same fixture kind. Byte-snapshot diff catches any premature write.
- Command: same file run.
- Red at planning: every case red while `reconcile` does not exist (usage exit 2 for all invocations — the retire-only case needs exit 0 + empty stdout, so it is red too).

### Criterion 3 (review selection)

- Test: `.claude/hooks/tests/check-review-edit-selection.test.ts` — fixture pages dir `out/` with `core-pages/a.md`, `core-pages/b.md` + `manifest.yaml` (a,b rows with `path`). `record website out --units a` → record holds only `core-pages/a.md`. Change b's frontmatter + add `core-pages/e.md`, then `check website out --units a` → exit 0 (b's drift and the new page invisible to the selection). `check` without a selection against an unselected-page drift → exit 1 `REVIEW_EDIT_FINDING` (today's whole-dir behavior intact). `record --units zzz` (id not in manifest) → exit non-zero, no record file.
- Command: `bun test ./.claude/hooks/tests/check-review-edit-selection.test.ts`
- Red at planning: `check review-selection-tests: 1` — `record --units` records both pages (flag ignored today) and `record --units zzz` exits 0 instead of refusing; the no-selection whole-directory test passes now and stays green; log `implementation/check-review-selection-tests-1793715367447-345804.log`.
- Size: seconds. Rerun: `check-review-edit.ts` changes.
- Condition trace: "records only those pages" = keys assertion; "checks only those pages" = b-drift + e-add tolerated under selection but failing without it; "no selection = as today" = the unselected check failing; "unknown selection fails closed" = `zzz` case. The website lane text half is doc (criterion 4).

### Criterion 4 (instruction consistency + existing instruction checks)

- Observation: doc state — the route steps named consistently in `init-manifest.md` (reconcile invocation, `--skill write-batch`, retire/add args, printed-set dispatch, empty-set skip), `extract-unit-specs.md` (add-id rule), `apply-change.md` (handoff fields), `SKILL.md` (inputs), `website.md` (selection + `--units`), `check-review-edit.ts` usage text (real `--units` spelling). Verified by `git diff` review + the shipped command forms.
- Existing checks pass — the doc-adjacent suites that read these files or contracts: `bun test ./.claude/hooks/tests/apply-change-routes.test.ts`, `bun test ./.claude/hooks/tests/custom-page-registration.test.ts`, `bun test ./.claude/hooks/tests/thin-admission.test.ts`, `bun test ./.claude/hooks/tests/capture-purchase-facts.test.ts`, `bun test ./.claude/hooks/tests/parallel-execution-mandate.test.ts`, `bun test ./.claude/hooks/tests/deliverable-verification.test.ts` (each reads write-content manifests/text; new optional inputs must not become required). Plus `akrogon verify --attempt <id>` at merge under the brief's standing verification (merge_checks configured).
- Size: minutes (suites are file-local). Rerun: any touched doc or SKILL frontmatter changes.

## Blockers / env

None. `env: []` in config; `akrogon status` shows no `Missing:` lines. No grants, no produces, no model or paid runs. Limitation carried from design: no write-content prep recording exists, so criterion 4's doc text is not replayed against a model — stated here as the standing-design limit.

## Doc checklist

- `.claude/skills/write-content/SKILL.md` — `rewrite_unit_ids` description + (optional) `add_unit_ids`/`retire_unit_ids` if surfaced at skill level (decision: keep them subroutine-level; SKILL.md gets the route sentence only — resolved in U3 against `loadSubroutineInputs` constraints).
- `.claude/skills/write-content/subroutines/prep/init-manifest.md` — frontmatter optional inputs + Rewrite Mode reconcile step + printed-ids dispatch.
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` — Rewrite Mode rule 1 add branch, Step 3 batch note, :888 immutability sentence, frontmatter `add_unit_ids` if declared.
- `.claude/skills/write-content/subroutines/targeted/apply-change.md` — prep-handoff end-state paragraph.
- `.claude/skills/_shared/subroutines/targeted/apply-change.md` — same contract if the shared skeleton carries it.
- `.claude/skills/write-review-copy/subroutines/lanes/website.md` — selection instruction + `--units` in the exit command note.
- `.claude/skills/_shared/scripts/batch-lane.ts` — usage header line for `reconcile` (top-of-file usage block).
- `.claude/skills/write-review-copy/scripts/check-review-edit.ts` — usage line for `--units`.
- No changes needed: blueprint files (walk path already sanctioned), `writer-brief.md`, kit contracts (no schema change), agent docs.

## Implementation notes

- 2026-11-03 check.repair: extract-unit-specs enters Rewrite Mode for any lifecycle delta field, writes specs for the union of rewrite_unit_ids and add_unit_ids, and writes nothing for a retire-only selection; this completes the brief's write-content route and the design's prep handoff correction without changing the rewrite mark's meaning.
