# Design: write-destination-inputs

## Binding decisions, verbatim
### redirect-crawl-input / fix-scope
2026-09-29 operator: "1a"
The fix covers every redirect-continuity step whose required path input is the file it creates: redirect-inventory (`existing_url_inventory_path`), propose-map (`proposed_redirect_map_path`, `mapping_decisions_path`), review-and-freeze (`approved_redirect_map_path`), emit-map (`public_redirects_path`) and verify redirect-continuity (`redirect_coverage_report_path`). Files that exist on a rerun are still accepted. Reason: the extension must run start to finish on a fresh project. Foreclosed: crawl only.

### redirect-crawl-input / destination-mechanism
2026-09-29 operator: "1a" (after asking for context twice: "elid, keep structure, I need to make a good decision", "I still don't understand in what context are we doing this.")
A new `path_class: write-destination` value joins `MANIFEST_PATH_CLASSES`. The checker routes a labeled required path through the existing forward-path validation (security only, no existence check). The 6 destination keys from fix-scope carry it. The key stays required, and an existing file on rerun still passes. The leaf confirms `verified_inputs` handling does not re-impose existence for these keys. Reason: smallest change on existing machinery, reusable by any producer. Foreclosed: moving destinations to optional, self-exemption through `outputs_written`.

### redirect-crawl-input / class-check
2026-09-29 operator: "2a" (the round mislabeled the question 1 with options 2a-2c; 2a is the recommended regression test)
One test validates all 5 redirect-continuity phase handoffs as a fresh workspace, with none of the output files existing, and fails if any is refused for a missing destination. `KNOWN_REQUIRED_OPTIONAL_CONFLICTS` is updated if the fix changes any listed redirect key. Reason: reliable and simple, and the `write-destination` label makes the right way easy for future steps. Foreclosed: a heuristic cross-skill detector, no test.

### redirect-crawl-input / proof-level
2026-09-29 operator: "1a"
Done-criteria run the real `pretool-skill` gatekeeper on all 5 redirect-continuity phase handoffs as a fresh workspace: all 5 start, and a truly missing ordinary input is still refused. No SEO Spider crawl, no live origin, no credentials, so no external-operation proof is needed. Reason: it tests exactly what changed. Foreclosed: a real crawl.

## Standing design
`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

Interpretation: auth and secret rules do not apply, and no credentials are used since no crawl runs. The gatekeeper and validator run for real on real temp workspaces. Negative and edge cases are mandatory: fresh workspace with predecessor outputs supplied (accepted), rerun with existing file (accepted), missing ordinary input (refused), `..` traversal (refused), unknown `path_class` (still malformed). The non-browser end-to-end check is real `pretool-skill` invocations with saved output as the artifact. No operator step.

## Leaf architecture
Owned surfaces:
- `.claude/hooks/types/contracts.ts:2`: extend `MANIFEST_PATH_CLASSES`.
- `.claude/hooks/validation/validate-handoff-schema.ts`: in `validateManifestInput` (:864-887), a required path entry with `path_class: 'write-destination'` goes through `validateForwardPathInput` (:789-795). The malformed-entry check (:422) keeps rejecting unknown classes and non-path types.
- The 5 subroutine files named in the brief: add `path_class: write-destination` to the 6 input manifest entries only.
- Any consumer of `path_class` or `verified_inputs` that re-checks existence (grep `path_class` and `verified_inputs` under `.claude/hooks/`).
- Hook tests next to `validate-handoff-schema.test.ts` and `pretool-skill.test.ts`.

Exclusions: no change to crawl, SEO Spider integration, `target_url` or extension config. No heuristic detector of self-referencing inputs.
