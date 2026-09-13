# Preflight

Validate before mutation: required env vars, pinned Wrangler version, `wrangler whoami --json` account fingerprint, project-count forecast, current ledger state, build hash freshness against the ledger `phase_log` baseline, and Leaf 12 `08-domain/purchase_log.json` readiness.
