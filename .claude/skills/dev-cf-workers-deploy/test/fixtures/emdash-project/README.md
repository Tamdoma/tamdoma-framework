# emdash-project fixtures

Starter tree and captures for `test/emdash-profile.test.ts`. Tests copy this tree
into a fresh `mkdtemp` root before editing; never mutate these files at run time.

Provenance: adapter shapes are real output from `create-emdash` starter built
2026-09-30 with astro 7.3 plus `@astrojs/cloudflare` 14 (`bun run build` then
`wrangler deploy --dry-run`). Only the two absolute config paths in
`dist-configs/adapter-real.json` were sanitized to `<project-root>` (the checker
ignores them). Subscription and sender captures stay hand-shaped per plan C5 and
D6 literal field rules until the criterion 5 live capture reconciles them.

- `starter/` - complete good emdash project: receipt `configPath` resolves from
  `.wrangler/deploy/` to `dist/server/wrangler.json`, dist `main` is `entry.mjs`
  relative to `dist/server/`, `src/worker.ts` present.
- `receipts/` - good, bad and adapter-real `.wrangler/deploy/config.json` bodies.
- `dist-configs/` - production (good), drill (no EMAIL binding), missing-main
  and adapter-real variants of `dist/server/wrangler.json`.
- `captures/` - Cloudflare envelope bodies for account subscriptions and email
  sending subdomains.
- `env/empty-secret.env` - env line with an empty value for the empty-secret case.
- `dry-run/deploy-dry-run.txt` - real `wrangler deploy --dry-run` stdout tail.
