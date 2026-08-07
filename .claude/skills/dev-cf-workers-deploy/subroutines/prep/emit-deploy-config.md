# Emit Deploy Config

Run `scripts/run-prep.ts` for production behavior.

## Procedure

1. Prove that `root_directory` contains the byte-exact sitemap finalizer/config pair and that `build_command` resolves to a package script invoking `astro build`.
2. Read the existing project deploy config. Treat only `ENOENT` as greenfield. For an existing artifact, require every manifest region whose presence policy is `required`, omit absent optional regions, and validate every present owned region against its schema fragment.
3. Halt before installing the review wrapper when the existing YAML or any owned region is malformed.
4. Merge the validated downstream-owned projection into a fresh producer baseline without mutating either input.
5. Install the review wrapper, derive the preview-safe Wrangler config, and validate the complete current project config before either target config write.
6. Write `wrangler.jsonc`, then atomically replace `.spec/workspaces/<workspace>/infrastructure/deploy.yaml` through the schema-validating YAML writer.

The Phase A Wrangler config contains no `routes`, `custom_domains`, or `workers_dev` keys.
