# log-facts: A view (before reading B)

HEAD 09f8b8047, 2026-10-06.

## Facts
- Scripts read two facts from logs: Route (which route ran, validate-log-route.ts:1-16) and Coverage (complete or residue, skill-completion.ts:152 stops advance on residue). Deliverable verification also parses bullets under ## Deliverables Created (deliverable-verification.ts:36-90).
- Function rules: a Route value that resolves, one Coverage value that is complete or residue with an obligation. Form rules: the ## Summary heading, Coverage being the last non-empty line, Route before ## Summary.
- Each template restates the contract by hand. 10+ templates drifted (#136, #142, intake findings).
- Handoffs already carry declared outputs: route outputs_written contracts and outputs.deliverable_dir (validate-handoff-schema.ts:267-330).

## Q1
- 1a (recommended): the hook checks function only (one resolvable Route, one valid Coverage value anywhere in the body). The heading and last-line rules go. The Route/Coverage contract is rendered once from a shared source into every skill and worker (context-build.ts), and templates stop restating it.
- 1b: fix each template, keep the hook. Next new template drifts again.
- 1c: move Route and Coverage into log frontmatter fields. Strict and machine-friendly, but rewrites every log writer and reader.

## Q2
- 2a (recommended): verification reads declared outputs (resolved outputs_written plus deliverable_dir), not log prose. The log's deliverables section is free text for people. A blocked verification is shown to the operator at the checkpoint (the gate arms in a blocked state and says why), never a background WARN.
- 2b: keep parsing bullets, made tolerant (first backticked path, prose bullets ignored). Still depends on log wording.
