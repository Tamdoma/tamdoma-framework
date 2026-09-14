# Review B: frontmatter-evidence-inputs

Base: `1b033431059ad5a9fb4ff483c9bf68164ba5acec` — Reviewed head: `066351cd31770f0f9ad1d62ba0080270afce82a2`

## Verification evidence

- `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` — 274 pass, 0 fail (rerun by B).
- `bun test ./.claude/hooks/tests/scan-skill-shape.test.ts` — 55 pass, 0 fail (rerun by B).
- `bun run hooks:selftest` — 1338 pass, 0 fail (rerun by B).
- `bun run skills:scan` — exit 0, compliant=79, failures=0 (rerun by B).
- `bun run hooks:parity` — 13 pass, 0 fail (rerun by B).
- `bun run contracts:verify` — `contracts: ok` (pre-existing `outputs_written` warnings on test-audit-backlink-portfolio, unrelated).
- `git diff --stat -- .claude/workflow/skill-dependencies.yaml` — `last_updated` only (generated change, criterion 6 satisfied).
- `resolveEffectiveInputManifest('test-verify', ['verify/proper-noun-consistency'])` — required lists `phase_handoff_path`, `previous_phase_handoff_path`, `proper_noun_evidence_path` (live probe by B).
- `resolveEffectiveInputManifest` on the `remediation` route — required lists `phase_handoff_path`, `execution_plan_path` (live probe by B; see F1).

## Findings

### Fix

**F1 — `execution_plan_path` declared `required` on the wrong handoff.** `.claude/skills/test-verify/subroutines/verify/remediation-coverage.md` declares `execution_plan_path` in `inputs.required`, but the doc itself reads it `from phase_handoff.inputs` — the producer (apply-phase) handoff, not the test-verify handoff. The blueprint (`technical-seo-fix.md:95,106,141`) passes `execution_plan_path` on the Phase 3 apply handoff; the verify phase handoff carries only `phase_handoff_path`. Result: every `remediation`-route dispatch now fails validation with `Missing required input: execution_plan_path` — a reproducible defect against done-criterion 1's intent (evidence inputs the subroutine reads *from its own handoff*). Repair: remove `execution_plan_path` from `remediation-coverage.md` `inputs.required` and drop it from the `LEAF_DECLARED_INPUTS` row for `test-verify/verify/remediation-coverage` in `validate-handoff-schema.test.ts`.

### Nits

**N1 — `image-coverage` under-declares optional path inputs.** The runner (`_shared/libraries/image-slot-coverage/scripts/lib/handoff.ts`) reads `render_coverage_report_path`, `image_slots_path`, `component_library_path`, `composition_maps_path`, `dist_path`, `project_path` from the test-verify handoff when present; the subroutine declares only `phase_handoff_path` + `previous_phase_handoff_path`. Optional reads, so nothing blocks — but the brief's "declare each path-typed input it reads" is incompletely applied here. The array inputs (`known_external_allowlist`, `approved_image_sources`, `local_provenance_exceptions`) were correctly excluded as non-path.

**N2 — `site_url`→`project_name` swap in `handoff-resolver.test.ts` is unnecessary.** `site_url` remains required on `phases/whole-skill-default`; the original assertion would still pass. The swap works but changes a test for no reason. Cosmetic.

**N3 — `previous_phase_handoff_path` now required on five test-verify routes.** `content-writing-coverage`, `css-output-coverage`, `meta-content-coverage`, `nav-render-coverage`, `report-coverage` declare it required (content-dependent read condition → required per rule B). This makes it mandatory on `default`, `render`, `render-minimal`, `fixture-final`, `writing`, `mockup-content`, `report-coverage` dispatches. Intended per the plan's open limitation, but operators should know the orchestrator must now always supply it on those routes.

**N4 — `test-content-quality` `writing` route now requires `proper_noun_evidence_path` unconditionally.** `run-content-quality` reads it only when authored qualifying candidates exist — a content-dependent condition, so rule B makes it required. Consistent with the design, but every `content-quality-check` dispatch must now supply the evidence path even when no proper nouns exist.

**N5 — Full skill-manifest merge into subroutine blocks.** The worker merged each skill's complete `inputs:` (including unrelated optionals like `existing_url_inventory_path` on `proper-noun-consistency`) into every routed subroutine. Harmless for validation (undeclared inputs aren't rejected) and arguably the safest reading of "complete effective contract", but it bloats 171 files and propagates `type: object` entries into `KNOWN_OBJECT_INPUT_DEFECTS`. Recorded as a style note, not a defect.

## Verdict

**fix** — F1 is a wrong-behavior defect: the `remediation` route cannot dispatch.
