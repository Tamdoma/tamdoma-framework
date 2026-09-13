# Liveness

Wait for the custom domain to resolve through the system resolver, polling every 5 seconds until `infrastructure.liveness_settle_timeout_sec` (default 1800) elapses. Unresolved past the deadline halts with `LIVENESS_SETTLE_TIMEOUT`. Once DNS resolves, fetch the live URL over HTTPS with `infrastructure.liveness_check_attempts` (default 60) bounded retries. On `skip_liveness_check`, write deploy evidence and halt with `LIVENESS_SKIPPED` without renaming `09-deploy/` or advancing to `live`.
