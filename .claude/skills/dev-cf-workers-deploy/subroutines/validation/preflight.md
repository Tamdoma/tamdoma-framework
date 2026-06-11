# Preflight

Validate the handoff, deploy registry, project deploy config, required environment variables, and pinned Wrangler version before external mutation. Workers Builds requires a user-scoped API token; missing env halts with `MISSING_ENV`.
