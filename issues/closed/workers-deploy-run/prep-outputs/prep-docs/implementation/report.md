# Implementation report: prep-docs

Mode: serial-solo (every wave in plan.md holds one unit). Base: `7190ac4b6`; head: `9e3f1a9de` on branch `prep-docs`.

## Changed files

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `assetsDirectoryFor` halt message names the repo-clone-root base; context gains `expected_output_dir` only when the join of `repo_subdirectory` + `output_dir` resolves inside `repo_subdirectory` (`43f60ae6e`).
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` — `output_dir` input description: repo-clone-root base, `website/dist` example (`9e3f1a9de`).
- `.claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md` — same description + step 7 states deploy.yaml is rewritten whole, comments are not kept, notes belong in workspace docs (`9e3f1a9de`).
- `.claude/skills/dev-cf-workers-deploy/subroutines/prep/resolve-deploy-target.md` — same description (`9e3f1a9de`).
- `.claude/skills/dev-cf-workers-deploy/subroutines/validation/preflight.md` — same description (`9e3f1a9de`).
- `.claude/skills/dev-cf-workers-deploy/kit/quickref.md` — deploy.yaml example now pairs `output_dir: website/dist` with `repo_subdirectory: website`; added the base note and the machine-written/notes sentence (`9e3f1a9de`).
- `.claude/workspaces/website/blueprints/local-business-website.md` — seed placeholder now says `output_dir` counts from the repo clone root and includes `repo_subdirectory` when not `/`, e.g. `website/dist` (`9e3f1a9de`).
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — planned test coverage committed at plan.synthesis (`3f257929d`, `Test-Change` cites #176).

## Commands run

- `akrogon run-check --name criterion1 -- bun test --timeout=30000 -t escape ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` → `check criterion1: 0` (4 pass, 0 fail; both new cases green). Log: `implementation/check-criterion1-1792131535127-91867.log`. Head: `9e3f1a9de`.
- `akrogon run-check --name criterion2-3-docs -- grep -rln "repo clone root" <six doc files + deploy-core.ts>` → `check criterion2-3-docs: 0`; all six doc files matched. Log: `implementation/check-criterion2-3-docs-1792131541822-96116.log`.
- `akrogon verify` → `verify leaf 9e3f1a9ded...: green`, `verify cheap: 0`. Log: `implementation/check-cheap-1792131574885-98533.log`.

## Criterion proofs

- Criterion 1 (escape halt names base and shows `website/dist`; `../shared-dist` gets no suggestion): proven by the planned test pair, green on head `9e3f1a9de` — thrown `DeployHalt` message contains the repo-clone-root base and the `(expected output_dir website/dist)` suffix; `context.expected_output_dir === "website/dist"`; persisted `workers-deploy-error.json` carries the same `error_code`, message wording and context; for `../shared-dist` the message carries no suggestion and `expected_output_dir` is absent from thrown context and record. Red-first evidence: `implementation/check-criterion1-red-1792131331669-4189379.log` (both cases failed the new assertions at base).
- Criterion 2 (descriptions, quickref example, seed placeholder state the repo-clone-root base): prose criterion; changed lines quoted:
  - SKILL.md: `description: "Cloudflare Workers Builds static-assets directory counted from the connected repo clone root, including repo_subdirectory when it is not \`/\` (for \`repo_subdirectory: website\`, \`output_dir: website/dist\`); prep emits wrangler assets.directory relative to repo_subdirectory."`
  - emit-deploy-config.md: same sentence wrapped over two lines (front matter `output_dir` description).
  - resolve-deploy-target.md: `description: Cloudflare Workers Builds static-assets directory counted from the connected repo clone root, including repo_subdirectory when it is not \`/\` (for \`repo_subdirectory: website\`, \`output_dir: website/dist\`); prep emits wrangler assets.directory relative to repo_subdirectory.`
  - preflight.md: same single-line description as resolve-deploy-target.md.
  - quickref.md example: `output_dir: website/dist` / `repo_subdirectory: website`, plus `\`output_dir\` counts from the repo clone root and includes \`repo_subdirectory\` when it is not \`/\` — for a site in \`website/\`, \`website/dist\`.`
  - Blueprint seed: `output_dir: <directory counted from the repo clone root; includes repo_subdirectory when it is not \`/\`, e.g. \`website/dist\`>`
  - The only remaining `repo_subdirectory` mention in descriptions is the `assets.directory` emission, which is its real meaning. Mechanical existence check above confirms all six files.
- Criterion 3 (deploy.yaml machine-written, comments not kept, notes belong in workspace docs): prose criterion; changed lines quoted:
  - emit-deploy-config.md step 7: `deploy.yaml is machine-written: prep and later deploy actions rewrite the file whole, comments are not kept, and notes belong in workspace docs under \`.spec/workspaces/<workspace>/\`.`
  - quickref.md: same sentence appended after the example note.

## Known limitations / unverified criteria

None. Out of scope by design: the `runPrep` `project_root`/`output_dir` join defect is filed as Tamdoma/tamdoma-framework#270.

## Refresh record

Opening refresh: branch already at origin/main `7190ac4b6` (`AKROGON_BASE`); test commit `3f257929d` on top, then `43f60ae6e`, `9e3f1a9de`. No conflicts.
