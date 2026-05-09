# Post Deploy

Validate and atomically write `deploy_log.json`, update `09-network/deploy-index.json`, and patch the ledger site with Cloudflare assignment, project name, dist hash, live URL, and deploy log path before transitioning to `live`.
