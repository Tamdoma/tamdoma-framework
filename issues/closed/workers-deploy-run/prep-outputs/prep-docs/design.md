# Design: prep-docs

## Binding decisions, verbatim
Source chart: issues/chart/workers-deploy-run (CHART.md, INTAKE.md sources #176 and #254). Each binding that applies to this leaf follows verbatim. Line numbers inside the verbatim text are from 3bbc65b06; the plan locates each place by function or heading.

Exclusions for this leaf: the `_headers`, security header and noindex parts of #254 belong to leaf headers-single-writer, which carries the same sources. The `zone_id` and `custom_domains` lines in the same quickref example and blueprint seed belong to leaf no-zone-yet. The #177 half of the settled line below belongs to leaf prep-registry-check.

### CHART.md, Off route
- `output_dir` meaning change: locked by closed leaf workers-subfolder-deploy D3/D9 (repo-clone relative). Doc alignment at kit/quickref.md:44-45, subroutines/prep/emit-deploy-config.md:86-89, subroutines/prep/resolve-deploy-target.md:80-84 and the blueprint seed placeholder (local-business-website.md:1056) stays in scope (B,C leftovers 2026-10-16) (C map rebuttal R1).

### Fork: prep-carryover (issues/chart/workers-deploy-run/forks/prep-carryover.md)

#### Findings line settled without a round
- Settled, no round (B,C): #176 is doc alignment under the locked repo-clone meaning (CHART.md Off route), plus the `INVALID_CONFIG` detail at `deploy-core.ts:345` naming the expected repo-root form (C). #177 is implementation under systemic-structure 4a: prep reads the registry at the derived path `specRootForConfig(project_config_path)/shared/infrastructure/deploy-accounts.yaml` (`deploy-core.ts:1360-1361`), checks the `workers_dev_url` host against `<worker>.<workers_dev_subdomain>.workers.dev` (`:1064`) and halts `INVALID_CONFIG` on mismatch, never overwriting the URL or writing the registry (C); registry schema failures become typed `INVALID_CONFIG` like `readProjectConfig` (`:694-705`) so `writeFailure` replaces the old error file; a successful run clears a stale `workers-deploy-error.json` (B,C).

#### Taken (Q2)
Operator 2026-10-16: "1a, 2a, 3a, 4a"

Q2, 2a: deploy.yaml is machine-written. Reason: about 11 persist sites rewrite the validated object whole; keeping comments means rewriting persistence. Binding: `subroutines/prep/emit-deploy-config.md` and `kit/quickref.md` say comments are not kept and notes belong in workspace docs. No code change.

### Closed leaf workers-subfolder-deploy, plan D3 (issues/closed/workers-subfolder-deploy/workers-subfolder-deploy/plan.md)
- D3: `wrangler.jsonc` `assets.directory` is `output_dir` made relative to `repo_subdirectory` (`path.posix.relative`, empty result → `"."`). `output_dir` keeps its documented meaning: static-assets directory inside the connected repo clone. A new `assetsDirectoryFor(worker)` helper is shared by `wranglerConfigFromProject` and `wranglerGoLiveConfigFromProject`; when `output_dir` escapes `repo_subdirectory` (relative result starts with `..` or is absolute) it halts `INVALID_CONFIG` at `validation/preflight` naming both values. Root `/` preserves today's verbatim `output_dir` (`./dist` stays `./dist`).

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf:
- No live call, account or credential.
- Criterion 1 is proven by the existing prep escape-halt case in `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, extended to check the message. It is shown failing on the base revision first. A changed expectation in that case carries a `Test-Change:` trailer citing #176.
- Criteria 2 and 3 are prose. They are proven by the implementation report quoting each changed line, not by a test that copies doc text.

## Leaf architecture
Owned surfaces:
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` `assetsDirectoryFor`: the halt message and context only. The condition, code and phase stay as D3 set them. The message names the repo-clone-root base. It adds an expected value only when `output_dir` is a plain relative path whose join with `repo_subdirectory` resolves inside `repo_subdirectory` (for `website` and `dist`, `website/dist`). For any other escape (`../shared-dist`, an absolute path) a joined value such as `website/../shared-dist` is not a correction, so the message names the base and the two given values only. (A,C)
- `output_dir` descriptions: `SKILL.md` front matter, `subroutines/prep/emit-deploy-config.md` front matter, `subroutines/prep/resolve-deploy-target.md`, `subroutines/validation/preflight.md`. `kit/quickref.md` example block and its `repo_subdirectory` note.
- `.claude/workspaces/website/blueprints/local-business-website.md` deploy.yaml seed: the `output_dir` placeholder.
- Machine-written note: `subroutines/prep/emit-deploy-config.md` (beside the step that writes deploy.yaml) and `kit/quickref.md`.

Consumers of the changed state:
- The blueprint's deployment-intake and deployment-prep agents read the seed and the input descriptions to draft the prep handoff. No code parses the prose.
- Tests that match the escape-halt message: the existing prep escape-halt case. Open for the plan: any other test matching the old message text.
- `runPrep` reads the built site for the all-noindex check at `path.join(project_root, output_dir)`. That join likely reads the wrong folder in a subfolder project. It is filed as Tamdoma/tamdoma-framework#270 and kept out of this chart by operator choice (2026-10-16). This leaf changes no prep path logic.

Exclusions: no change to what `output_dir` means, to `assets.directory` or to how deploy.yaml is persisted.
