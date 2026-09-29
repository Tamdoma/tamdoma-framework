# Intake: redirect-crawl-input

## Scope
The redirect-continuity crawl phase dispatches on a fresh workspace without a pre-existing inventory file.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#105
- Operator: 2026-09-29 "ok, let's chart them out and cover them."

## Source: Tamdoma/tamdoma-framework#105
# redirect-inventory-crawl requires its own output file as a pre-existing input

Source: Tamdoma/tamdoma-framework#105
URL: https://github.com/Tamdoma/tamdoma-framework/issues/105

Unverified intake.

## Observation
The redirect-continuity phase `redirect-inventory-crawl` (skill `test-audit-technical-seo`, subroutine `prep/redirect-inventory`) cannot be dispatched on a fresh workspace. The subroutine declares `existing_url_inventory_path` as a required path input, and `pretool-skill` requires it to be listed in `verified_inputs` and to exist on disk ("Input path \"existing_url_inventory_path\" references non-existent file"). That file is the crawl's own output. The orchestrator cannot create a placeholder: the Write hook blocks it with "[orchestrator-write] Cannot write to skill output path; use Skill tool". Moving the path to `outputs` fails with "Missing required input: existing_url_inventory_path".

## Location
`.claude/extensions/redirect-continuity/extension.yaml` phase `redirect-inventory-crawl`; `.claude/skills/test-audit-technical-seo/subroutines/prep/redirect-inventory.md` inputs; `pretool-skill` handoff validation.

## Reproduction
Select the `redirect-continuity` extension on `local-business-website`, reach `redirect-inventory-crawl`, and dispatch `test-audit-technical-seo` route `prep` with `existing_url_inventory_path` in inputs. Reproduced 2026-09-29, every attempt.

## Expected behavior
The crawl phase dispatches without a pre-existing inventory file, since it produces that file.

## Urgency
Blocks the whole redirect-continuity extension. Workaround: the operator creates an empty `{}` file at the inventory path by hand before dispatch.

## Source: operator 2026-09-29
ok, let's chart them out and cover them.

## Agent findings
Territory map 2026-09-29, single slot (A), inspected code.
- `.claude/extensions/redirect-continuity/extension.yaml:7-15` crawl phase passes `existing_url_inventory_path`. `test-audit-technical-seo/subroutines/prep/redirect-inventory.md:7-13` declares it a required `path` input described as "Destination for existing-url-inventory.json".
- Validator: `.claude/hooks/validation/validate-handoff-schema.ts` `validateManifestInput` (:864-887) requires a required path input to exist (`validatePathInput` :772-787, error :783). Exemptions: an earlier in-phase subroutine's `outputs_written` (:345-375), skipped phases (:1397-1411), value equal to `outputs.deliverable_dir` (:879-883). Optional path inputs without `path_class` are not existence-checked (:739-750).
- Same pattern in every write phase of the extension: `dev-build-redirects/phases/propose-map.md` (`proposed_redirect_map_path`, `mapping_decisions_path`), `phases/review-and-freeze.md` (`approved_redirect_map_path`), `phases/emit-map.md` (`public_redirects_path`), `test-verify/subroutines/verify/redirect-continuity.md` (`redirect_coverage_report_path`). Fixing the crawl alone moves the block to the next phase.
- The tests already allowlist these keys as known conflicts: `KNOWN_REQUIRED_OPTIONAL_CONFLICTS` in `.claude/hooks/tests/validate-handoff-schema.test.ts:1585` (:1599, :1605, :1660-1664). No contract check compares a subroutine's inputs with its outputs (`contracts-verify.ts:211-228` checks `outputs_written` shape only).
- `target_url` is absent from extension.yaml but is operator-supplied at handoff resolution by design (`extension.md:5`). Not a defect.
- A real crawl runs `bun run integration seo-spider pull --url <target_url>` (redirect-inventory.md:25-31), an external operation needing the SEO Spider identity and a live old origin.
- History: added `17e307085` (2026-07-24), later frontmatter sweeps only. No open or closed chart fixes it.
