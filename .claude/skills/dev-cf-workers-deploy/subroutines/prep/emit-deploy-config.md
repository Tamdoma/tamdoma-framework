# Emit Deploy Config

Run `scripts/run-prep.ts` for production behavior.

## Procedure

1. Prove that `project_root` (the workspace artifact root) contains the byte-exact sitemap finalizer/config pair and that `build_command` resolves to a package script invoking `astro build`.
2. When `analytics_config_path` is supplied, read `security.headers` from that analytics config and copy the header set verbatim into `public/_headers` under `project_root`, creating `public/` when needed. Ensure a `/*` block, replace same-name header lines inside it or append them, never duplicate a header name, and leave other rules untouched. A missing `security.headers` key logs and skips; a malformed shape halts `INVALID_CONFIG` naming the config path. An absent input writes nothing.
3. Read the existing project deploy config. Treat only `ENOENT` as greenfield. For an existing artifact, require every manifest region whose presence policy is `required`, omit absent optional regions, and validate every present owned region against its schema fragment.
4. Halt before installing the review wrapper when the existing YAML or any owned region is malformed.
5. Merge the validated downstream-owned projection into a fresh producer baseline without mutating either input.
6. Install the review wrapper, derive the preview-safe Wrangler config, and validate the complete current project config before either target config write.
7. Write `wrangler.jsonc`, then atomically replace `.spec/workspaces/<workspace>/infrastructure/deploy.yaml` through the schema-validating YAML writer.

The Phase A Wrangler config contains no `routes`, `custom_domains`, or `workers_dev` keys.
