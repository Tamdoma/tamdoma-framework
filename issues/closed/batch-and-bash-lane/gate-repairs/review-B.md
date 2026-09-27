# Review B: gate-repairs

Base: `c537b316dc603a61bf259a506c3009df3b5bb916`. Reviewed head: `692e717b8`. Blind review; peer review not read. No `AREA.md` in the diff, so no area-path listing applies.

## Verification evidence

- Reran at head: `bun test ./.claude/hooks/tests/gate-repairs-adapter.test.ts` 12/12 green; every route block labeled `adapter:`.
- Report's check evidence accepted for the rest (hooks:typecheck, hooks:verify, contracts, scans, skill suites all green at the committed head; worktree was clean at commit).
- Real-run artifacts confirmed on disk at all six reported `.temp/gate-repairs/<route>/repairs.json` paths; mockups `summary.json` mtime precedes `repairs.json` (criterion 4 ordering holds live).
- End-to-end proof sampled: content-quality `repairs.json` entry keys `[items, kind, path, spec_path, unit_id]` ride into the repair handoff `work.items` (`spec_path` present beside `repair: {kind, items}`).
- Composition replacement checked against the live contract: all eight pass-1 rules carry `blocks_phase: false` (five advisory, three requires-calibration), so the bypassed default audit could never fail on findings; the dropped judgment is verdict-neutral.
- Composition manifest keys checked against `page-planner.md`: units carry `content_files`, `component_map_path`, `tokens_path`, nullable `wireframe_path`; the slot doc's verbatim copy works in production. Write-content manifests live at `[output_path]/manifest.yaml` and carry per-unit `spec_path`, so the content-quality manifest-dir fallback and spec passthrough resolve correctly.
- `run-fixtures.ts` diff contains zero `expect` changes (harness-only update). Checksums diff touches only the five leaf-touched hooks-tree files. No remaining 8-arg repair callers (grep over tests and docs).

## Fixes

- F1: `parallel.md:95` and `:176` claim repair units carry "no spec path". False: `batch-lane.ts repair` spreads every envelope field into `work.items`, every gate in this leaf emits `spec_path`, and the leaf's own real run proves it end to end. Cites done criterion 2 (entries carry the unit's input keys, including `spec_path`, per the batch-lane-module envelope example). Remedy: reword both sentences to say repair units carry `repair: {kind, items}` plus passthrough keys such as `spec_path`.
- F2: `image-coverage.md` maps `IMAGE_COVERAGE_NO_DIST` to `failing_checks` in its table but calls it unmappable in the paragraph below. A unitless finding can never be a valid `failing_checks` entry (emit requires `unit_id`), so the table instructs an agent down the schema-error path instead of the named `UNMAPPABLE_FINDING` path. Cites criteria 2/3. Remedy: change that table row to `unmappable`.
- F3: `batch-scripts.test.ts` (`repair emits repair units and full units, no spec_path on repair units`) asserts `repair unit must not carry spec_path`. This pins the negation of the envelope contract; it passes only because its skill fixture is fictional (`test-batch-skill`, no reads), while every production repair path requires `spec_path` for repair reads (`check-batch-reads` fails on a missing key). Cites done criterion 2. Remedy: add `spec_path` to the `u2` repairs entry and assert it rides along.

## Nits

- N1: the composition phase branch returns before the default document's process, so future default-process evolution (e.g., a later hard-fail rule) silently skips composition phases. Reason: branch-and-return bypasses the whole document rather than extending it. Verdict-neutral today per the contract check above.
- N2: the five `claude --print` prompts in `.temp/gate-repairs/dispatch-commands.txt` are summarized with `<prompt: ...>` placeholders, not verbatim, and `dispatch.log` files hold stdout only. Reason: weakens independent re-verification of criterion 8. Remedy: paste the full prompt strings from the worker transcript into the commands file during the repair round.

## Verdict

`fix` — three concrete defects, each citing a done criterion, all small and mechanical.
