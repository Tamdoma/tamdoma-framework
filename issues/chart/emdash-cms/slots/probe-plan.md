# Probe plan

Identity: Tamdoma account (`TAMDOMA_*` env names), admin `hello@tamdoma.ai`, sender `sendemail.tamdoma.ai`. Every resource is named `emdash-probe-*` and deleted at the end. Results go into the fork that names the call.

S1 Local, no identity: starter project on emdash 1.0.1, `emdash seed --validate`, `astro dev`, `GET /_emdash/api/setup/dev-bypass?token=1`, `$media` from a local image server, dropdown value-label pairs, per-offer block `allowedTypes`, seed `redirects`, `emdash site export`.
S2 Cloudflare, deploy token: D1 create/info, R2 bucket, bucket lock and refused delete, `wrangler deploy --dry-run`/`deploy`/`versions upload`, `secret put`, `IMAGES` and `send_email` bindings, cron, Access app, policy and service token create/read/delete on `destination: worker`, anonymous redirect proof, `d1 export`, Time Travel bookmark.
S3 Deployed EmDash, admin identity (operator GitHub OAuth app and one sign-in): `setup/status`, GitHub first admin, admin API token, `site import --analyze`/`--plan --confirm` through Access with `EMDASH_HEADERS`, receipt, content GET/compare/PUT/publish with stale revision and draft, content create, redirects API, invite and email send, email plugin activation, cache and tag headers, sitemap tag purge, image transform headers, toolbar off, `wrangler tail` cron run, `migrate --check`, `SETUP_COMPLETE` after gate removal.
S4 GitHub and Builds: throwaway repo, push, Builds trigger create, build status, trigger disable, custom domain on a `tamdoma.ai` subdomain with `EMDASH_SITE_URL` switch.
S5 Analytics: GTM add-without-removing on a throwaway container (identity to be found in the analytics skill).
Cleanup: every resource deleted and read back as gone.
