---
name: remediation-coverage
parent_skill: test-verify
inputs:
  required:
  - key: phase_handoff_path
    type: path
    description: Handoff JSON for the phase being verified
  optional:
  - key: previous_phase_handoff_path
    type: path
    description: Previous phase handoff when verification needs upstream context
  - key: existing_url_inventory_path
    type: path
    description: Canonical crawled-200 URL inventory.
  - key: approved_redirect_map_path
    type: path
    description: Frozen approved redirect map.
  - key: public_redirects_path
    type: path
    description: Source public/_redirects file.
  - key: dist_root
    type: path
    description: Freshly rebuilt Astro dist directory.
  - key: redirect_coverage_report_path
    type: path
    description: Destination for coverage-report.json.
  - key: wrangler_config_path
    type: path
    description: Optional Wrangler static-assets config when deployment prep already exists.
---

# Remediation Coverage

Read:
- `phase_handoff_path`
- `execution_plan_path` from `phase_handoff.inputs`
- the apply-phase handoff at `phase_handoff_path` for `log_path` and `output_path`
- `affected_files` from the `## Affected Files` section of the apply-phase execution log at `log_path`; this is the serialized form of a required structured contract and must contain one relative path per line with no prose

Evidence hierarchy:
- execution plan = truth
- project files on disk = proof
- execution log = claim ledger (cross-check only, never sufficient by itself)

Cross-reference:
1. COVERAGE CHECK
   - Parse execution-plan entries into a checklist of `(finding_id, action, expected_surface)`.
   - Read `affected_files` from the apply-phase execution log.
   - For each entry:
     - Verify the `expected_surface` file exists in `affected_files`.
     - Read the file on disk and verify the claimed change is present.
     - Optionally cross-check against the execution log for supporting evidence.
     - FAIL with per-entry citations if any entry has no matching file change.
   - FAIL citing the unverifiable entry if any execution-plan entry is too vague for deterministic verification or names an ambiguous surface.
2. INTEGRITY CHECK
   - Run this stage only if coverage passes.
   - Collect the affected route targets: pass each `affected_files` entry that is a page file (under `src/pages/`, ending `.astro`, `.md` or `.html`) to the verifier as the source path itself, for example `src/pages/foo/index.astro`; add any explicit route targets the execution plan specifies unchanged, as public URL paths. Keep the two forms distinct — a flattened route spelling can collide with a public path that names a different page.
   - FAIL unless the execution plan specifies explicit route targets when any affected file cannot be mapped to a route deterministically, including shared components, layouts, middleware, or data files.
   - Run `npm run build` in the project directory. Build failure is an immediate FAIL with the build error output.
   - On a static runtime (deploy.yaml `worker.runtime` absent or `static`), run `bun .claude/skills/_shared/libraries/form-delivery/verify-form-delivery.ts <dist>` over the built dist; findings FAIL the verification.
   - Run `bun .claude/skills/test-verify/scripts/verify-schema-required.ts <dist> <target>...` over the collected targets; a non-zero exit FAILs with the script's output.
   - Sample rendered HTML for each affected route.
   - Verify expected content strings derived from execution-plan entries.
   - Verify removed or replaced content is absent.
   - FAIL with route-level citations on any route verification failure.

PASS threshold:
- PASS only if coverage is 100%, the build succeeds, and every affected route passes verification.

FAIL threshold:
- FAIL if any execution-plan entry is unverified or unverifiable, any route mapping is ambiguous without explicit targets, the build fails, any affected route fails content checks, or the schema-required check exits non-zero.

coverage_basis: scope=census; surface=every execution-plan entry and every affected route; renditions=files on disk plus rendered HTML

EmDash branch: when deploy.yaml has `worker.runtime: emdash` and L7's `import-receipt.json` exists at `.spec/workspaces/<ws>/deliverables/development/emdash/<project>/import-receipt.json`, `owner: emdash` rows are proven by `scripts/verify-content-fix-receipt.ts`, not `affected_files` or build; those rows are planned by `scripts/run-content-fix-plan.ts` and applied by `scripts/run-content-fix-apply.ts`, stored values never touch `src/data` while code and generator fixes stay on the file path.
