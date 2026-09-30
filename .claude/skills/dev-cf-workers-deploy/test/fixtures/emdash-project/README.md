# emdash-project fixtures

Starter tree and captures for `test/emdash-profile.test.ts`. Tests copy this tree
into a fresh `mkdtemp` root before editing; never mutate these files at run time.

Provenance: hand-shaped per plan C5 and D6 literal field rules (subscription entries
match on `rate_plan.id`, `product.name`, `state`; sender entries are
`{subdomain, enabled}`). Reconciled against live captures during criterion 5.

- `starter/` - complete good emdash project: receipt resolves to
  `dist/server/wrangler.json`, `main` is `dist/server/entry.mjs`, `src/worker.ts` present.
- `receipts/` - good and bad `.wrangler/deploy/config.json` bodies.
- `dist-configs/` - production (good), drill (no EMAIL binding) and missing-main
  variants of `dist/server/wrangler.json`.
- `captures/` - Cloudflare envelope bodies for account subscriptions and email
  sending subdomains.
- `env/empty-secret.env` - env line with an empty value for the empty-secret case.
- `dry-run/deploy-dry-run.txt` - `wrangler deploy --dry-run` stdout sample.
