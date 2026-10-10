# Brief 2 — finished-site-review U2: review subroutine + skill/blueprint wiring

## 1. Goal

Implement plan D1/D4/D8/D11-partial: the agent-facing rendered-review subroutine `verify/finished-site-review` in `test-verify`, its registration on the `render` and `render-minimal` routes, and the `development-render-verify` blueprint `inputs:` wiring on the three website blueprints and the advertising-landing blueprint.

## 2. Acceptance criteria

1. `.claude/skills/test-verify/subroutines/verify/finished-site-review.md` exists, declares `parent_skill: test-verify`, its `inputs:` (required `phase_handoff_path`, `previous_phase_handoff_path`, `dist_root`; optional `component_library_path`, `composition_maps_path`, `design_system_path`, `page_mockups_path`, `project_path`) and `outputs:` (`repairs` at `dirname(outputs.log_path)` plus `site_review` at `dirname(outputs.log_path)/site-review/`), and describes the full process below.
2. `test-verify/SKILL.md` routes `render` and `render-minimal` each end with `verify/finished-site-review`; the `## Subroutines` catalog gains a row for it; `context_loading.targets.subroutines` gains `verify/finished-site-review: {libraries: []}`; `inputs.optional` gains the four optional keys (descriptions matching their `skill-dependencies.yaml` semantics).
3. `development-render-verify` in `.claude/workspaces/website/blueprints/local-business-website.md`, `ecommerce-website.md`, `national-brand-website.md` gains `inputs:` carrying `component_library_path`, `composition_maps_path`, `design_system_path`, `page_mockups_path` at `/.spec/workspaces/[workspace]/deliverables/design/{components,compositions,systems,page-mockups}/[project]/` respectively; `advertising-landing-page.md` gains the same minus `page_mockups_path` (landing resolves the page-level authority from `composition_maps_path` alone).
4. Each blueprint's phase-boundary contract table gains one row per blueprint: `<blueprint>-finished-site-review | development-page-assembly-finalize | development-render-verify | - | - | test-verify | verification-phase | development-render-verify | PCC-<PFX>-<next-free> | .claude/skills/test-verify/subroutines/verify/finished-site-review.md` (LBW/ECOM/NBW/LAND prefixes; pick the next unused PCC number per blueprint).
5. The subroutine text covers: startup (Step 0/1 contract as sibling subroutines), capture via `bun .claude/skills/test-verify/scripts/run-site-capture.ts --handoff <path> --out <log_dir>/site-review/capture`, a `DIST_ROOT_*` or `BROWSER_UNAVAILABLE` exit being the only `HALT:` paths, the five judgment kinds (`colors`, `rhythm`, `missing-action`, `shape-fit`, `status-page`) with their evidence inputs (PNG + measured JSON + section_surfaces/action_inventory vs component library, mockup or composition, tokens), finding schema `{route, judgment, producer, evidence, summary}`, producer table (`dev-assemble-batch` for rendered page surface/assembly defects, `design-compose-batch` for missing actions the composition never declares, `write-batch` for writer-side structure flattening, `operator` otherwise), verdict rules (fail iff an unsanctioned batch-producer finding exists; pass otherwise including operator-only), `site-review.json` shape including required `unproven: string[]`, findings→emit through the Step-4 epilogue with `kind: rendered_review` and page-unit derivation per `verify/render-coverage.md` (spec_path resolution identical), and `coverage_basis` line.
6. `bun run contracts:verify` passes; `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` still passes (U3 adds the spec-contract rows — do not touch hooks tests).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/composition-contract/finished-site-review/plan.md` D1/D4/D8/D11
- `.claude/skills/test-verify/subroutines/verify/render-coverage.md` — the subroutine shape, input blocks, repairs-mapping table, page-unit derivation text to copy
- `.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md` — frontmatter + dist_root input block
- `.claude/skills/test-verify/SKILL.md` — Step 3 sanctions, Step 4 epilogue, routes map, context_loading
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-variant-review.md` — rendered-review method phrasing (P1 judgments, evidence fields)
- `.claude/skills/_shared/libraries/image-slot-coverage/INDEX.md` and `render-coverage.md` repairs mapping — conventions
- The four blueprint files under `.claude/workspaces/{website,landing-pages}/blueprints/` — phase YAML at `development-render-verify`, PCC tables near the end

## 4. Change list and needed interfaces

Owned paths:

- `.claude/skills/test-verify/subroutines/verify/finished-site-review.md` (new)
- `.claude/skills/test-verify/SKILL.md` (route lists, catalog, context_loading, optional inputs)
- `.claude/workspaces/website/blueprints/local-business-website.md`, `ecommerce-website.md`, `national-brand-website.md`, `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` (phase `inputs:` + one contracts-table row each)

Interfaces a sibling worker produces that you reference by name only (do NOT create them): `run-site-capture.ts` CLI (`--handoff`, `--out`; stderr `DIST_ROOT_*`/`BROWSER_UNAVAILABLE`), `capture-manifest.json` shape `{routes:[{url_path, captures:[{width,png,measured_json,png_sha256}]}]}`, measured JSON fields `action_inventory`/`section_surfaces`, finding `kind: rendered_review` accepted by `gate-repairs.ts` (U3 adds it — name it in your doc text and the repairs mapping; the emit will validate once U3 lands).

Consumed by: U4 (recordings + replay test read your subroutine text for the dispatch contract). Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not add the subroutine to `default`, `writing`, `foundation`, `fixture-final` or any other route — the design wires it into `development-render-verify` only (render + render-minimal).
- Do not remove or alter `repairs_with: dev-assemble-batch` on the blueprint phases, and do not add a new phase — the review runs inside the existing phase.
- Do not add `merge_checks`, contrast (declared-surfaces-contrast's), action function checks (action-function-checks'), click census, or status-page generation logic — this leaf owns form judgments only; scripted checks stay with their owners.
- Do not introduce a `HALT` for any review finding; halts are input/browser failures only.
- Do not write `findings.json` shape deviations: keep the Step-4 envelope contract (`gate_handoff_id`, `blueprint`, `route`, `output_dir`, `verdict`, `findings` with `unit_id`, `kind`, `items`, `path`, `spec_path`, `producer`, `judgment`, `evidence` passthrough).
- Do not edit `gate-repairs.ts`, `batch-lane.ts`, hooks tests, or batch skills — U3 owns those. Your doc names `rendered_review` as the emitted kind; if U3 hasn't landed yet, `gate-repairs emit` on a real handoff will reject it — that's the wave's known ordering, not your defect.
- Do not create `.claude/skills/_shared/libraries/finished-site-review/` files or fixtures — U1 owns them.
- Mismatch rule: if a contract-table row, route key or input name conflicts with live code, return a mismatch with evidence and the smallest correction; exception is a revised brief from A.

Reasons restated: scope isolation between waves, and findings never halt because form judgments route to producers (design surfaces 2a / brief criterion 3).

## 6. Ordered steps

1. Read the read-first files; draft `finished-site-review.md` using `render-coverage.md`/`meta-content-coverage.md` frontmatter and `composition-slot-audit`'s repairs-mapping table style.
2. Edit `test-verify/SKILL.md`: append `verify/finished-site-review` to `render` and `render-minimal` route arrays, catalog row, `context_loading.targets.subroutines` entry, four optional inputs.
3. Edit each blueprint: add `inputs:` block to `development-render-verify` (values as in criterion 3) and one PCC row.
4. Run `bun run contracts:verify` and `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts`; paste results.

Advisory size: about 6 files; ~15 turns.

## 7. Commands

`AKROGON_BASE=286235e6e7d27ff78da601d7eb83c551466aa106; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`

Plus: `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts`. Run `bun install` in your worktree first if commands fail on missing deps.

## 8. Done-when, evidence and report

Criteria green with pasted outputs; commit only your owned paths on your detached worktree (`U2: finished-site-review subroutine + blueprint wiring`); new files need no trailer — `SKILL.md`/blueprints aren't `src/test-files.ts` matches, no trailer needed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
