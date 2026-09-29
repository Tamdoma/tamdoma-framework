# Destination mechanism

## Question
Q1. How does a subroutine declare a path it writes so the validator stops requiring it to exist?

### Carries
- fix-scope answer.

## Findings
- Existing exemptions: earlier in-phase `outputs_written` (`validate-handoff-schema.ts:345-375`), skipped phases (:1397-1411), `deliverable_dir` equality (:879-883).
- Options: declare `outputs_written` and treat a subroutine's own written path as write-only (validator change); move destinations to `optional` (manifest only, loses existence check on reruns where the key is a real input); carry destinations under handoff `outputs` (larger contract change).
- review-and-freeze and emit-map describe the key as "destination or input", so on reruns it is a real input.
Research: better-than-training · `.claude/hooks/validation/validate-handoff-schema.ts:864-887` and `:789-795` (read 2026-09-29) · a required path input already skips the existence check when it is a "forward path"; `validateForwardPathInput` runs only the path-security check · a forward-path route exists, it just has no way for a manifest to opt in.
Research: better-than-training · `validate-handoff-schema.ts:421-426` and `MANIFEST_PATH_CLASSES` · `path_class` is a closed vocabulary on `type: path` entries, today only `workspace-artifact-root` (71 uses) · a new value is a one-word manifest declaration using existing machinery.
Research: better-than-training · `validate-handoff-schema.ts:345-375` · the `outputs_written` exemption counts only earlier subroutines and deliberately drops a producer that also requires the key (:367-369) · self-exemption through `outputs_written` would reverse a designed guard, so it is not recommended.
- Moving destinations to `optional` loses required-ness: a handoff without the key would pass validation, then the script would have no `--output`.

## Taken
2026-09-29 operator: "1a" (after asking for context twice: "elid, keep structure, I need to make a good decision", "I still don't understand in what context are we doing this.")
A new `path_class: write-destination` value joins `MANIFEST_PATH_CLASSES`. The checker routes a labeled required path through the existing forward-path validation (security only, no existence check). The 6 destination keys from fix-scope carry it. The key stays required, and an existing file on rerun still passes. The leaf confirms `verified_inputs` handling does not re-impose existence for these keys. Reason: smallest change on existing machinery, reusable by any producer. Foreclosed: moving destinations to optional, self-exemption through `outputs_written`.
