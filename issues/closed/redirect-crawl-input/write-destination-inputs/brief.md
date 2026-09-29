# Brief: write-destination-inputs

## What
Add `path_class: write-destination` to the handoff manifest vocabulary. A required path input with that class is checked by forward-path validation (path security only) instead of an existence check. Label the 6 destination keys of the 5 redirect-continuity steps with it:
- `test-audit-technical-seo/subroutines/prep/redirect-inventory.md`: `existing_url_inventory_path`
- `dev-build-redirects/subroutines/phases/propose-map.md`: `proposed_redirect_map_path`, `mapping_decisions_path`
- `dev-build-redirects/subroutines/phases/review-and-freeze.md`: `approved_redirect_map_path`
- `dev-build-redirects/subroutines/phases/emit-map.md`: `public_redirects_path`
- `test-verify/subroutines/verify/redirect-continuity.md`: `redirect_coverage_report_path`

## Why
Each of these steps requires, as an existing file, the path it is about to create, so the gatekeeper refuses dispatch on a fresh workspace and the extension can never start (#105).

## Credentials
None.

## Done-criteria
1. `MANIFEST_PATH_CLASSES` in `.claude/hooks/types/contracts.ts` contains `workspace-artifact-root` and `write-destination`, and each of the 6 keys declares `path_class: write-destination` while staying required.
2. (A,B) A hook test starts from a fresh temp workspace and validates the 5 redirect-continuity phase handoffs in order. Before each handoff, only the earlier phases' outputs that it reads as ordinary inputs are supplied, and that phase's own destination files stay absent. Every handoff is accepted.
3. The same test proves: a destination file that already exists is accepted (rerun), a missing ordinary required input on the same handoff is still refused, and (A,B) a `write-destination` path that fails the existing `validatePathSecurity` rules (`.claude/hooks/infrastructure/path-security.ts:80-95`), such as `..` traversal, is refused. No new workspace-containment policy is added.
4. (A,B) A real `pretool-skill` invocation on each of the 5 handoffs, set up the same way as criterion 2, allows dispatch, and one with a missing ordinary required input is refused. Outputs are saved to a file under the test's temp directory, and the implementation report names that path.
5. `verified_inputs` handling does not re-impose an existence check on the 6 keys, shown by criterion 2 and 4 passing through the full gatekeeper path.
6. `KNOWN_REQUIRED_OPTIONAL_CONFLICTS` (`.claude/hooks/tests/validate-handoff-schema.test.ts:1585`) is updated if any listed entry changes, and its stale check (:2416) passes.
7. `bun run hooks:verify`, `bun run contracts:verify` and `bun run test:redirect-continuity` exit 0.
