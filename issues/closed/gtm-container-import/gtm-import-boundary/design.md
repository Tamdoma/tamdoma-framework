# Design: gtm-import-boundary

## Binding decisions, verbatim
### gtm-container-import/forks/export-boundary.md · Taken
Operator 2026-09-18: "4 - There will be different variables In different situations, the list must not be hard coded. Every client has a different need. | 5a"
Q4: built-ins derived per container from actual references; no hard-coded per-client list. The only fixed table is Google's catalog of built-in variable types (a Google constant, not a client list). Q5: schema-directed export at the single boundary, source templates fixed, real-export fixture, disposable-workspace import as release evidence, Merge instruction in the guide. Foreclosed: desired-state declaration list, string post-processing.
### gtm-container-import/forks/naming-convention.md · Taken
Operator 2026-09-18: "6a - But make it as enforceable as it it can be without being deterministic too much. I don't want to overcomplicate it. Look at our core values. This is important but not that important to increase the mental model and the complexity. But I would still like it to happen most of the time, if not all of the time."
Advisory, applied by default: the generator always emits convention names, so generated containers follow it every time; the verifier warns on deviation and never fails an import. No rename migration, no regex gate. Foreclosed: blocking gate.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md
Interpretation: non-browser flow; the real invocation is the serializer and verifier run over fixtures, artifact is the generated file and verifier report. Negative tests: unresolved reference, invalid enum position, malformed click condition, envelope defects. The disposable-workspace Merge import is operator-owned release acceptance inside the leaf. Agent-owned otherwise.

## Leaf architecture
Owned surfaces: `arch-create-analytics-config/scripts/{serialize-gtm-import.js,verify-gtm-import.js,gtm-import-rules.js}`, `scripts/fixtures/gtm-import/`, `kit/gtm-templates/*.json`, `kit/contracts.md`, `libraries/goal-event-mapping.md`, `subroutines/planning/generate-desired-state.md` (naming and `import_requirements.public_id`), `kit/schemas/desired-state` schema if one validates `_metadata`, `kit/templates/implementation-guide.md.j2`, `subroutines/output/write-deliverables.md`.
Interfaces: `buildGtmImport(desiredState) -> importJson` with `publicId` from `_metadata.import_requirements.public_id`; verifier exit code and report.
Exclusions: SPA/MPA fixture semantics (astro-mpa-generation); API push path (`execute-api-sequence.md`); renaming existing resources.
Dependencies: none.
Credentials: none for scripted checks. Acceptance uses the operator's own GTM login and a throwaway workspace the operator names.

