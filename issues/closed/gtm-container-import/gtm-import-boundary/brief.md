# Brief: gtm-import-boundary

## What
Desired-state generation emits convention names and carries the target container's public id; `serialize-gtm-import.js` emits a GTM import file at the single export boundary: export-dialect enums, container descriptor with placeholder ids and `publicId`, `builtInVariable` derived from the references the resources use, condition operands `arg0` as `{{variable}}` and `arg1` literal, intrinsic `{{_event}}` accepted. Source templates carry valid API values. `verify-gtm-import.js` validates against a documented supported export schema corroborated by a real Google export fixture. The implementation guide tells the operator to import with Merge and review the preview.

## Why
Two reports share one cause: the exporter keeps API-dialect enums, omits the container descriptor and built-ins, halts on `{{_event}}`, and the verifier shares the blind spot, so the file is rejected or unusable (GitHub Tamdoma/tamdoma-framework#18, #20). Template values are wrong at the source.

## Done-criteria
1. `arch-create-analytics-config/scripts/serialize-gtm-import.js` writes `{exportFormatVersion, exportTime, containerVersion: {path, accountId, containerId, containerVersionId, container: {publicId, ...}, tag[], trigger[], variable[], builtInVariable[], ...}}` with enum positions in export dialect for every supported resource kind, and leaves template ids and parameter values byte-unchanged.
2. `builtInVariable` is derived per container from resolved references using one table of Google's built-in variable types in `scripts/gtm-import-rules.js` (existing file; a Google constant, never a per-client list); unresolved references fail with the reference name; `{{_event}}` and other intrinsics resolve without declaration.
3. The public container id reaches the serializer on the declined and API-disabled paths, where `subroutines/api/resolve-target.md:89-95` skips resolution: `_metadata.import_requirements.public_id` is produced by `subroutines/planning/generate-desired-state.md` from the operator-supplied container id, required by `requiredImportValues` (`serialize-gtm-import.js:82-101`), and tested without API credentials.
4. `kit/gtm-templates/ga4-config-tag.json:13`, `clarity-tag.json:17,19`, `kit/contracts.md:339-340,398` and `libraries/goal-event-mapping.md:64,81,98` carry `oncePerLoad`, `needed`, and `arg0` variable + `arg1` literal.
5. `subroutines/planning/generate-desired-state.md:198-218` generates `<Type> - <Subject>` names; the serializer resolves the GA4 configuration tag by role, not by the literal `GA4 Configuration` (`serialize-gtm-import.js:130`), and measurement-id substitution is tested with generated names; the verifier warns on deviation and never fails on names; re-serializing an unchanged desired state yields byte-identical names; existing imported resources are never renamed.
6. `scripts/fixtures/gtm-import/` holds a real export from the GTM UI with no client data plus the documented schema; `verify-gtm-import.js` validates against the schema; negative fixtures change specific enum, condition and envelope positions and fail; positive fixtures with camelCase literal parameter values and template identifiers pass.
7. `subroutines/output/write-deliverables.md:79-100` remains the only serialization call; `kit/templates/implementation-guide.md.j2` and `write-deliverables.md:110-128` gain the import instruction: Admin, Import Container, choose workspace, Merge, review the preview, never Overwrite.
8. `bun run test:gtm-import-gate` and `bun run hooks:parity && bun run contracts:verify` pass.
9. Release acceptance, owner operator: import the generated artifact into the operator-named disposable GTM workspace with Merge and retain the preview in the implementation report; the leaf is not done without it.

