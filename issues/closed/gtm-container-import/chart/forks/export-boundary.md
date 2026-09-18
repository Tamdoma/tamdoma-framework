# Export boundary

## Question
Q4. Derive `builtInVariable` from the references the container uses, or require a second manually maintained declaration in desired state?
Q5. Serialize by a schema at the one export boundary, or post-process strings (uppercase every `type`, map names)?

### Carries
- `write-deliverables.md:79-100` is the single boundary; extend it, do not add a postprocessor.
- #18 consumer code (INTRINSIC_VARIABLE_NAMES, BUILTIN_VARIABLE_TYPES) is report evidence with the wrong key spelling.

## Findings
- better-than-training (B): GTM API tag reference (developers.google.com/tag-platform/tag-manager/api/reference/rest/v2/accounts.containers.workspaces.tags), read 2026-09-18: `oncePerLoad`, `needed`; API schema is not the export schema.
- practitioner artifact (B): GTM4WP maintainers' export, gtm4wp-ga4-container-elements-20260810.json, read 2026-09-18: uppercase export enums, `builtInVariable`, `{{_event}}` conditions, container descriptor. One valid shape, not a grammar.
- better-than-training (B): Google import/export guide (support.google.com/tagmanager/answer/6106997): Overwrite removes existing resources; Merge still overwrites same-name conflicts.
- Q4 recommendation (both): derive from references with one vetted symbol table distinguishing user variables, supported built-ins and intrinsics like `_event`; reject unresolved.
- Q5 recommendation (both): schema-directed serialization for supported resource kinds, source contracts repaired at the source, a real-export fixture, and a disposable-workspace import as release evidence. Do not uppercase template ids or parameter values.

## Taken
Operator 2026-09-18: "4 - There will be different variables In different situations, the list must not be hard coded. Every client has a different need. | 5a"
Q4: built-ins derived per container from actual references; no hard-coded per-client list. The only fixed table is Google's catalog of built-in variable types (a Google constant, not a client list). Q5: schema-directed export at the single boundary, source templates fixed, real-export fixture, disposable-workspace import as release evidence, Merge instruction in the guide. Foreclosed: desired-state declaration list, string post-processing.
