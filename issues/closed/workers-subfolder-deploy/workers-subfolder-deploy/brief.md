# Brief: workers-subfolder-deploy

## What
Add `repo_subdirectory` so the connected repo may be the consumer monorepo while the build root stays the workspace artifact root.

## Why
`dev-cf-workers-deploy/scripts/deploy-core.ts:316-317` computes the local build root as `project_root + root_directory`, doubling the path for any non-root value, and `:364` accepts only bare `bun run` or `npm run`. The blueprint hard-blocks at deployment-prep for the layout the framework itself mandates.

## Done-criteria
1. The prep manifest declares `repo_subdirectory` (repo-relative path of the workspace artifact root, default `/`); `project_root` stays `path_class: workspace-artifact-root` and is the local build root.
2. The Cloudflare root-directory descriptor and `wrangler.jsonc` `assets.directory` are derived from `repo_subdirectory`; `deploy.yaml` carries it and bring-up wires the Workers Builds trigger with it. `root_directory` no longer participates in local path math.
3. The bare `<pkg> run <script>` build-command contract is unchanged.
4. Fixtures: a repo with the site under `website/` deploys with root-directory `website`; the doubled-path halt no longer reproduces; a root-level site still works.
