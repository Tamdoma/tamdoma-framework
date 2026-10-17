# Brief: prep-docs

## What
The deploy docs and the blueprint seed give `output_dir` one base, the halt says which base, and deploy.yaml is documented as machine-written:
- Every description of the `output_dir` input (dev-cf-workers-deploy `SKILL.md` front matter, `subroutines/prep/emit-deploy-config.md`, `subroutines/prep/resolve-deploy-target.md`, `subroutines/validation/preflight.md`) and the `kit/quickref.md` example say the path is inside the connected repo clone, counted from the clone root, with the subfolder example `repo_subdirectory: website`, `output_dir: website/dist`. Prep then writes wrangler `assets.directory` relative to `repo_subdirectory`, as today.
- The deploy.yaml seed in `.claude/workspaces/website/blueprints/local-business-website.md` shows that form in its `output_dir` placeholder.
- The `INVALID_CONFIG` halt for an `output_dir` outside `repo_subdirectory` says `output_dir` is counted from the repo clone root. When `output_dir` is a plain relative path whose join with `repo_subdirectory` stays inside it, the halt also shows that joined value as the expected one. Otherwise it names the base and the two given values with no suggestion. (A,C)
- `emit-deploy-config.md` and `kit/quickref.md` say deploy.yaml is machine-written: prep and later deploy actions rewrite it whole, comments are not kept, and notes belong in workspace docs.

## Why
Tamdoma/tamdoma-framework#176 and the `output_dir` and comments parts of Tamdoma/tamdoma-framework#254: a site in a repo subfolder halted prep because the seed and the input description suggested `dist` where prep needs `website/dist`, and the halt did not say which form is expected. Operator comments in deploy.yaml disappeared on the next prep run with no documentation saying the file is machine-written. The meaning of `output_dir` itself is locked by the closed leaf workers-subfolder-deploy and does not change.

## Done-criteria
1. Prep with `repo_subdirectory: website` and `output_dir: dist` still halts `INVALID_CONFIG`, and the halt message says `output_dir` is counted from the repo clone root and shows `website/dist`. Shown failing on the base revision first. Prep with `output_dir: ../shared-dist` halts the same code with no suggested value. (A,C)
2. Each `output_dir` description named above, the quickref example and the blueprint seed placeholder state the repo-clone-root base and the `website/dist` subfolder example, and none says or implies a base of `repo_subdirectory`.
3. `emit-deploy-config.md` and `kit/quickref.md` state that deploy.yaml is rewritten whole by deploy actions, that comments are not kept, and where notes belong.
