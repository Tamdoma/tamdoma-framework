# Gate activation and packaging checklist drift

Date: 2026-10-08
Case: deferred-gates-enable, slot B check.review, head 7d7b27ce61070d904311346a6f87ff3d2185361d.

Evidence: The post-build procedure correctly consumes the live registry, but its schema checklist still describes a single JSON-LD script/graph. The schema verifier classifies multiple blocks and graph packaging as review findings while checking planned entities, relationships, IDs, and tokens across blocks. Its --self-test exits 0 for the double-jsonld fixture with SCHEMA_REVIEW:DOUBLE_JSONLD:/.

Mechanism: Registry-driven launch stays current automatically, while nearby manual report checklists retain older blocking rules.

Learning: On gate activation, inspect both the generic launch procedure and the manual checklist against the live verifier's functional verdicts. A handcrafted permissive fixture establishes drift, not a real reader-induced failure. Keep it a Nit until a real producer/integration output and reader trace establish the blocking consequence. Here the activation tests pass and the plan excludes edits to post-build-gate.md.
