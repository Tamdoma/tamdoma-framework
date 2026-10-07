# docs-identity final shape r2 (after Round 20b)

Operator 2026-10-06 verbatim: "1a - unban WebFetch, there's no point in having it banned. Use that one too | 2 - the helpers should have access to everything necessary |"

Builds on slots/docs-identity-final-shape.md with its B check applied (F3, F4 accepted).

## Shape changes
1. WebFetch unbanned for framework work. Docs pages are read by WebFetch, plain HTTP with honest identity, or connectors/browser-automation, whichever the agent judges fits the page. Edits: .claude/workflow/orchestrator.md:67-73 (tier 3 drops WebFetch), .claude/docs/browser-default.md:99,114, .claude/hooks/infrastructure/default-browser-policy.ts:114,176,263,268 (scanner stops flagging WebFetch), tests default-browser-policy.test.ts, browser-path-policy.test.ts, browser-policy-hooks.test.ts, fixtures scanner-positive/webfetch-prescription.md, scanner-negative/webfetch-guidance.md, scan-snapshot.json. The other tier-3 bans (personal-browser MCP, UA spoofing, direct browser engines) stay; the operator named only WebFetch.
2. Lookup skills declare WebSearch and WebFetch: arch-create-analytics-config, dev-build-astro, dev-cf-workers-deploy.
3. Workers get what a lookup needs: dev-assemble-batch and meta-batch-slot-1..10 allowed-tools add WebSearch and WebFetch. Parent injects subject identity facts (package name, installed or planned version, repository + directory, API revision) so the worker can judge identity without reading undeclared files. The worker runs the same lookup as the parent (Context7, identity pick, honest version label, web search when the version is not established, DOCS_UNAVAILABLE + return to owner when nothing is acceptable). The lookup-turn budget (dev-assemble-batch SKILL.md:57-61) grows to fit search plus fetch.

## Ask B
Check against HEAD 09f8b8047 and write disagreements with evidence (or 'none') to issues/chart/analytics-setup/slots/docs-identity-final-check-r2-B.md:
- Q1: Complete edit list to unban WebFetch. Does the scanner or any test protect something besides WebFetch that must survive?
- Q2: Is meta-batch-slot allowed-tools the effective worker tool list (context-build.ts:319-340)? Anything else (hooks, pretool guards on worker reads/writes, slot model effort) that would block a worker's WebSearch/WebFetch?
- Q3: What lookup-turn budget fits search plus fetch without breaking the worker's turn contract (turn 1 read, write turn)? Name the lines that change.
- Q4: Anything still needing an operator choice?

## B check applied
- F1-F4 accepted (A,B). No operator choice left.
