# Emit Deploy Config

Run `scripts/run-prep.ts` for production behavior. Before writing config, the action proves that `root_directory` contains the byte-exact sitemap finalizer/config pair and that `build_command` resolves to a package script invoking `astro build`. It then writes `.spec/workspaces/<workspace>/infrastructure/deploy.yaml` with typed artifact authority, emits `wrangler.jsonc`, and verifies that the Phase A Wrangler config contains no `routes`, `custom_domains`, or `workers_dev` keys.
