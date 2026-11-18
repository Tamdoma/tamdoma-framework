F1: none.

F2: Two changes need clarification. First, “otherwise the strings compare exactly” breaks wildcard IDs. Preserve the existing wildcard matcher before applying URL equality to literal IDs. Second, skipping an unresolved ID does not skip a relationship that needs that ID. The relationship loop separately resolves both endpoints and reports `SCHEMA_PLANNED_CONTENT_MISSING` if either is unbound. That contradicts the promised exit 0 for a route-fact-only token. Exercise a relationship with such an endpoint: mark only that comparison unproven, while still failing a broken relationship whose endpoints are resolved.

Evidence: better-than-training, 2026-11-18, `.claude/skills/dev-build-astro/scripts/verify-schema-conformance.js:65–72,196–221`.

F3: none.

F4: none.

F5: none.

F6: none.

F7: none.

F1 ok
F2 block: Preserve wildcard matching and do not report unprovable relationship endpoints as missing content.
F3 ok
F4 ok
F5 ok
F6 ok
F7 ok
