# Emit Deploy Config

Run `scripts/run-prep.ts` for production behavior. The action writes `.spec/workspaces/<workspace>/infrastructure/deploy.yaml`, emits `wrangler.jsonc`, and verifies that the Phase A Wrangler config contains no `routes`, `custom_domains`, or `workers_dev` keys.
