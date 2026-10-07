# operation-capability final shape r2 (after Round 21b)

Operator 2026-10-06 verbatim: "1c - they're too good these days to do that. | 2a"

## Shape
1. No Bash PreToolUse blocks. Remove the Bash hook path end to end: pretool-bash-astro-init.ts (scaffolding B13, input/enforcement error blocks B11-B12), classify-spec-bash-mutation.ts (B1-B7 including the Bash side of the business gate), and the Bash applicability of engine rules variant-builder-no-browser (B8), integration-write-non-canonical (B9) and browser-path-policy (B10). Write/Edit/Skill/Read hooks are untouched (the question was about terminal commands).
2. Lens staging fork closed (2a). Carried into the leaf: how review-state functions are invoked (inline code now allowed), durable annotation snapshot per round (pull.md:33-43, resolve.md:63), serving set and cleanup (publish.md:51,61,89).
3. Docs state current behavior: Bash is not gated. orchestrator.md:36, architecture.md:80, validation.md:71-75, browser-default.md (Bash rule lines).

## Ask B
Check against HEAD 09f8b8047 and write disagreements with evidence (or 'none') to issues/chart/bash-capabilities/slots/operation-capability-final-check-r2-B.md:
- Q1: Exact removal inventory: settings.json Bash PreToolUse registrations, adapter, classifier module and only-its helpers, engine rule tool applicability (rules that also apply to Skill/Write must keep that), tests, fixtures, docs. Which shared modules must stay because Write/Edit/Skill use them (validate-spec-path, business-write-gate, browser-policy shell splitting)?
- Q2: Does any non-blocking Bash hook behavior (advisories, telemetry, logging, PostToolUse) depend on this path and must survive?
- Q3: Do other open charts under issues/chart/ (verifier-boundaries, log-contract, consumer-repo-health, workflow-point-repairs, placeholder-scope, csp-authority) assume a Bash block that this removes? Name the fork and line.

## B check applied
- F1-F6 accepted (A,B). No operator choice left.
