# Liveness

Fetch the custom domain over HTTPS with bounded retries. On `skip_liveness_check`, write deploy evidence and halt with `LIVENESS_SKIPPED` without renaming `09-deploy/` or advancing to `live`.
