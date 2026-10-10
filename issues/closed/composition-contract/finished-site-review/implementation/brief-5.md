# Brief 5 — check.fix wave A: producer-specific unit mapping, writer input, dispatch docs, fixture reshape

## 1. Goal

Repair the check.repair handoff's code-and-doc half: rendered-review findings must resolve to their owning producer's real batch units (F2), the filtered-envelope recipe must carry per-producer `output_dir` (F2 consequence), `writer_content_path` must be a declared input (needed to resolve `write-batch` units and judge writer shape), the committed fixture dists must match shipped `format: 'file'` output (A-Fix-1 remainder prep), and the recording driver's producer tree must carry compose + writer manifests with finalize-owned status pages removed from the assembly manifest (F3/F4 proof prep). A separate unit (U6, later wave) runs the live sessions and extends the replay test — your job is everything it needs staged correctly.

## 2. Acceptance criteria

1. `.claude/skills/test-verify/subroutines/verify/finished-site-review.md` Step 3/4 unit-binding text resolves per producer, in one explicit block that replaces the single assembly derivation:
   - `dev-assemble-batch`: unchanged — the existing render-coverage derivation (assembly manifest, page slug → `unit_id`/`path` `src/pages/*.astro`, spec resolution as written today).
   - `design-compose-batch`: resolve through the composition phase's manifest — `manifest.yaml` under the compose output (`composition_maps_path`, else the compose side of `previous_phase_handoff_path` when it names a compose manifest); units keyed `unit_type: custom` → `unit_id` = page slug, `path` = `custom/<slug>.json`, `unit_type: <family>` for template pages → `path` = `templates/<family>.json`; `spec_path` = the same composition file; each repair entry carries the compose `reads.repair` fields (`content_files`, `component_map_path`, `tokens_path`, `wireframe_path`) copied from that manifest unit. `producer_output_dir` = the compose manifest's `output_dir` (the directory holding `manifest.yaml`/`custom/`/`templates/`).
   - `write-batch`: resolve through the writer manifest at `<writer_content_path>/manifest.yaml` (`writer_content_path` new optional input); units carry `unit_id`, `path` (e.g. `core-pages/<slug>.md`), `spec_path`, `route`; match the finding's route on unit `route` first, then slug-on-`unit_id`; `producer_output_dir` = `writer_content_path`. Writer entries carry `spec_path` + `path` (write-batch `reads.repair`).
   - `operator`: unchanged from B's `59bb740e3` text (token `unit_id`, route `path`, cited owning phase).
   - Each emitted finding gains `producer_output_dir` (envelope passthrough; batch producers only).
2. `.claude/workflow/orchestrator/parallel.md` step 4: filtered-envelope recipe now sets `output_dir` from the producer group's `producer_output_dir` values (all entries of one producer share it; mixed values → the producer's finding is defective, record as mismatch in report) and drops `producer_output_dir` from nothing else — keep verbatim-copy of everything else.
3. `writer_content_path` declared as optional input on `test-verify/verify/finished-site-review`, added to `test-verify` SKILL.md optional inputs and to the `inputs:` blocks of the four blueprints' `development-render-verify` (all four — landing included; `writer_content_path` exists in `skill-dependencies.yaml` input_producers already, verify pattern `deliverables/writing/pages/[project]/` survives `generate:deps`).
4. `validate-handoff-schema.test.ts` `LEAF_DECLARED_INPUTS` row gains `writer_content_path` in `optional`. Commit carries `Test-Change:` trailer.
5. Both committed fixture dists reshaped to shipped `format: 'file'` emit: `/` → `index.html` (root stays), `/services/drain-clearing` → `services-drain-clearing.html` (flat file, not `services/drain-clearing/index.html`), `/thank-you` → `thank-you.html`, `/404.html` → `404.html`. Delete the `services/` and `thank-you/` directories. Keep `.build-origin.json` `routes` unchanged (`["/","/404.html","/services/drain-clearing","/thank-you"]`); recompute nothing else — `build_id` values stay identical (they're fixture constants, both halves match already).
6. `site-capture.test.ts` and `file-format-capture.test.ts` updated only where the fixture layout changed paths (e.g. stub capture asserts `services-drain-clearing-360.png` still — file names derive from route slug, not layout). Any test editing an existing expectation: `Test-Change:` trailer.
7. `capture.ts` (the recording driver) updated: (a) `SLUGS` drops the fabricated `404.html` and `thank-you` assembly rows — status pages are finalize-owned (per the subroutine doc); the assembly manifest, `_batch-assignments.yaml`, unit-specs and `work.items` carry only `index` and `services-drain-clearing`. (b) A compose manifest `design/compositions/manifest.yaml` is fabricated (`skill: design-compose-batch`, `unit_type: custom`, `path: custom/<slug>.json`, `content_files`/`component_map_path`/`tokens_path`/`wireframe_path`/`mockup_path` per unit, `output_dir: /<lane>/design/compositions`, `batches[]`/`_batch-assignments` beside it). (c) A writer manifest `content/manifest.yaml` is fabricated (`skill: write-content`, units `unit_id: index`/`drain-clearing` with `unit_type: core-*`, `path: <page>.md`, `spec_path`, `route`, `status: complete`, `output_dir: /<lane>/content`, `batching.total_batches`). (d) The compose finding seed: `services-drain-clearing`'s composition JSON loses the contact `actions` array entirely AND the unacceptable dist keeps no contact action — so the finding resolves `design-compose-batch`; the `index` hero action stays declared but absent in unacceptable dist (`dev-assemble-batch` seed); a writer-owned flatten seed: the unacceptable `index` content shows a structure the page flattens — pick ONE concrete content structure in `content/index.md` (e.g. a services bullet list) rendered as flat prose in `unacceptable/dist/index.html` while `acceptable/dist/index.html` renders it as a `<ul>`; mark it so the model attributes writer-shape (`write-batch`). (e) status-page seed: `unacceptable/dist/404.html` gets one visible status defect (e.g. hardcoded foreign-locale line or missing site layout wrapper) so a `status-page` finding exercises the operator path on a manifest-less route. (f) `component_library_path` gains `_component-library.html` beside `_component-map.json` (a few `comp-*` HTML blocks matching the compositions' components) so component internals are judged. (g) `buildHandoff` gains `writer_content_path`. Keep the driver parameterized so U6 runs acceptable + unacceptable.
8. `bun test` on the touched test files green; `bun run hooks:parity && bun run contracts:verify` green; `tsc`/typecheck clean for edited TS.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `issues/open/composition-contract/finished-site-review/review-B.md` — F2/F3/F4 wording, `Handed to A` list
- `.claude/skills/test-verify/subroutines/verify/finished-site-review.md` — current text post-B (Step 3/4 binding rules)
- `.claude/skills/test-verify/subroutines/verify/render-coverage.md` — the shared assembly derivation being specialized
- `.claude/skills/design-create-compositions/subroutines/prep/page-planner.md` — compose manifest/unit shape
- `.claude/skills/write-content/subroutines/prep/init-manifest.md` — writer manifest shape
- `.claude/skills/{design-compose-batch,write-batch,dev-assemble-batch}/SKILL.md` — `batch.reads`/`repairs` contracts
- `.claude/skills/_shared/scripts/batch-lane.ts` `resolveOutdir` + repair unit mapping — why `producer_output_dir` is needed
- `.claude/hooks/tests/fixtures/finished-site-review/scripts/capture.ts` — the driver to parameterize
- `.claude/skills/test-verify/kit/fixtures/finished-site-review/{acceptable,unacceptable}/dist/` — current directory-format layout to flatten
- `.claude/skills/dev-build-astro/scripts/fixtures/archetype-intent/pass/dist/` — real `format: 'file'` emit shape

## 4. Change list and needed interfaces

Owned paths:

- `.claude/skills/test-verify/subroutines/verify/finished-site-review.md`
- `.claude/skills/test-verify/SKILL.md`
- `.claude/workspaces/website/blueprints/{local-business-website,ecommerce-website,national-brand-website}.md` + `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` (inputs only — do not renumber PCC rows)
- `.claude/workflow/orchestrator/parallel.md` (step 4 `output_dir` line)
- `.claude/workflow/skill-dependencies.yaml` (verify writer_content_path; regenerate only if changed)
- `.claude/hooks/tests/validate-handoff-schema.test.ts` (optional list)
- `.claude/skills/test-verify/test/site-capture.test.ts`, `file-format-capture.test.ts` (fixture-path edits only)
- `.claude/skills/test-verify/kit/fixtures/finished-site-review/{acceptable,unacceptable}/dist/**` (reshape)
- `.claude/hooks/tests/fixtures/finished-site-review/scripts/capture.ts` (driver changes)

Consumed by: U6 (live recording + replay). Shared resource: the committed fixtures — U6 reads them; your reshape must land first. Do not touch `recordings/` (U6 regenerates), `static-http.mjs`, `gate-repairs.ts`, `repairs-envelope.ts`, `batch-lane.ts`, `site-capture.ts` core logic (B's resolver already landed).

## 5. Do-not, reasons and exceptions

- Do not re-record sessions or edit `recordings/` — U6 owns live runs.
- Do not change emit/envelope/repair code — B's machinery is verified; your changes are doc contract + fixture shape + driver inputs.
- Do not weaken the seeded defects: every unacceptable defect must still be visible in the reshaped flat-file HTML.
- Do not touch `issues/` paths or `.env`.
- Mismatch rule: if a producer contract contradicts this brief (e.g. writer manifest has no `output_dir`), return a mismatch naming the contract and the evidence, not a workaround.

Reasons: per-producer manifest binding is the only way repair handoffs satisfy each batch's `reads` contract (B's F2); file-format fixtures are the only honest proof for the shipped template (A's Fix 1).

## 6. Ordered steps

1. Read read-first files; rewrite the subroutine's binding rules (criterion 1) and verify `writer_content_path` dependency entry.
2. Edit `parallel.md` recipe, `SKILL.md` optional inputs, four blueprint `inputs:` blocks.
3. Reshape both fixture dists; run `site-capture.test.ts` + `file-format-capture.test.ts`; fix only path-level fallout.
4. Update `capture.ts`: manifests, seeds (d/g/e/f above), `writer_content_path`, parameterize case selection (env `SITE_REVIEW_CASE=acceptable|unacceptable` defaulting to unacceptable is fine — U6 will drive both).
5. Update the schema-test `LEAF_DECLARED_INPUTS` row.
6. Run the commands in §7; paste results; commit `check.fix: producer-specific unit binding + file-format fixtures` on your worktree.

Advisory size: ~12 files; ~35 turns.

## 7. Commands

`AKROGON_BASE=286235e6e7d27ff78da601d7eb83c551466aa106; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`

Plus: `bun test ./.claude/skills/test-verify/test/site-capture.test.ts ./.claude/skills/test-verify/test/file-format-capture.test.ts ./.claude/hooks/tests/validate-handoff-schema.test.ts ./.claude/hooks/tests/finished-site-review.test.ts` — the last one is expected to fail on its stale recording assertions if you changed fixture paths inside recordings' cited layout; if so, note it (U6 regenerates recordings; do not edit them). `bun install` if needed.

## 8. Done-when, evidence and report

Criteria green or explicitly justified (e.g. replay test expected-red pending U6 — name it under Unverified, not a failure). Commit owned paths only; `Test-Change:` trailers on commits touching `validate-handoff-schema.test.ts`, `site-capture.test.ts`, `file-format-capture.test.ts`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
