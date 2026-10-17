# Plan: prep-docs

Debate is off for this leaf (`debate: "no"`); this synthesis is written directly from brief, design and live surfaces. Read at base 7190ac4b6.

## Decisions

- D1 (deploy-core.ts `assetsDirectoryFor` halt, ~:413-418): keep the halt condition, code and phase as workers-subfolder-deploy D3 set them. Change the message and context only. New message: `"output_dir is counted from the repo clone root and must resolve inside repo_subdirectory"`. Context keeps `output_dir` and `repo_subdirectory` and adds `expected_output_dir` only when `worker.output_dir` is not absolute and `path.posix.relative(worker.repo_subdirectory, path.posix.join(worker.repo_subdirectory, worker.output_dir))` is neither empty nor starting with `..` — for `website` and `dist` that is `website/dist`. For every other escape (`../shared-dist`, an absolute path) no suggestion is emitted; the message plus the two given context values carry the failure.
- D2 (`output_dir` input descriptions): one wording, applied in `.claude/skills/dev-cf-workers-deploy/SKILL.md` front matter (:59-61), `subroutines/prep/resolve-deploy-target.md` (:80-82), `subroutines/prep/emit-deploy-config.md` (:86-89) and `subroutines/validation/preflight.md` (:80-82): `output_dir` is the static-assets directory counted from the connected repo clone root, including `repo_subdirectory` when it is not `/` (example `repo_subdirectory: website` → `output_dir: website/dist`); prep emits wrangler `assets.directory` relative to `repo_subdirectory`.
- D3 (`kit/quickref.md` example, :44-45): pair `output_dir: website/dist` with `repo_subdirectory: website` and add a one-line note that `output_dir` counts from the repo clone root and includes `repo_subdirectory` when it is not `/`.
- D4 (`kit/quickref.md` machine-written note, beside the deploy.yaml example block): deploy.yaml is rewritten whole by prep and later deploy actions; comments are not kept; notes belong in workspace docs under `.spec/workspaces/<workspace>/`.
- D5 (`subroutines/prep/emit-deploy-config.md` step 7): extend the step that writes deploy.yaml: prep rewrites the file whole, comments are not kept, notes belong in workspace docs.
- D6 (`.claude/workspaces/website/blueprints/local-business-website.md` seed, `output_dir` placeholder :1056 and following prose): state that `output_dir` counts from the repo clone root and carries the `repo_subdirectory` prefix — for a site in `website/`, `website/dist`.
- D7 (test coverage): the existing escape-halt case in `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` is extended (committed `3f257929d`, trailer cites #176) to capture the thrown `DeployHalt`, assert the repo-clone-root message wording, assert `context.expected_output_dir: "website/dist"`, and assert the persisted `workers-deploy-error.json` carries the same `error_code`, message wording and context; a second case with `output_dir: "../shared-dist"` asserts the same code and base wording with `expected_output_dir` absent from thrown context and persisted record. Nothing else matched the old message text (Open for the plan, answered: grep over `test/` finds no other matcher; only this case covers the halt).
- D8 (scope): `output_dir` meaning, `assets.directory` derivation and deploy.yaml persistence are unchanged. The `runPrep` `project_root`/`output_dir` join defect is #270, filed, out of this leaf. No env values are required (`env_names: []`, `akrogon status` shows no `Missing:` lines).

## Read-first paths

- `docs/reference-index.md` → `.claude/skills/AREA.md` skill conventions
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` `assetsDirectoryFor` (:409-420) and callers `wranglerConfigFromProject` (:773), `wranglerGoLiveConfigFromProject` (:789), `wranglerReviewConfigFromProject` (:800)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts` `DeployHalt`/`halt` (context is `Record<string, string|number|boolean|null>`)
- `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json` — `context` permits string/number/boolean/null scalars
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — fixture `createFixture` (:835), the extended escape cases (:2144+), error-file shape (:1923)
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` :59-61; `subroutines/prep/emit-deploy-config.md` :86-89 and Procedure step 7; `subroutines/prep/resolve-deploy-target.md` :80-82; `subroutines/validation/preflight.md` :80-82; `kit/quickref.md` :44-45
- `.claude/workspaces/website/blueprints/local-business-website.md` :1056 and prose after the seed block
- `learnings/LESSONS.md` lines on `bun test` `./`-prefix paths, full-sentence prose assertions (assert structured context, not whole sentences), missing `node_modules` in leaf worktrees (installed this pass)

## Interfaces needed

None new. `DeployHalt.context` already accepts the `expected_output_dir` string; `writeFailure` already persists context into `workers-deploy-error.json`; `runPrep` writes it before rethrowing (:2110).

## File/criterion checklist

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — D1 message + `expected_output_dir` context in `assetsDirectoryFor` (criterion 1)
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` — D2 (criterion 2)
- `.claude/skills/dev-cf-workers-deploy/subroutines/prep/resolve-deploy-target.md` — D2 (criterion 2)
- `.claude/skills/dev-cf-workers-deploy/subroutines/validation/preflight.md` — D2 (criterion 2)
- `.claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md` — D2 + D5 (criteria 2, 3)
- `.claude/skills/dev-cf-workers-deploy/kit/quickref.md` — D3 + D4 (criteria 2, 3)
- `.claude/workspaces/website/blueprints/local-business-website.md` — D6 (criterion 2)
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — D7, already committed as `3f257929d` on branch `prep-docs`

## Waves

- Wave 0 (done, plan.synthesis): test commit `3f257929d` — two red cases for criterion 1, recorded below.
- Wave 1, unit A: deploy-core.ts `assetsDirectoryFor` halt message/context (D1).
- Wave 1, unit B: the three identical front-matter descriptions in `resolve-deploy-target.md`, `preflight.md` and `emit-deploy-config.md`, plus emit-deploy-config step 7 machine-written sentence (D2, D5).
- Wave 1, unit C: blueprint seed `output_dir` placeholder and note (D6).
- Wave 2, unit D: SKILL.md description (D2) and quickref.md example + both notes (D3, D4).

Waves 1 and 2 are ordered only to keep front-matter edits batched; all four units own disjoint paths and use no shared test resource, so they may run concurrently in practice — order irrelevant. Report writes per-leaf files under the leaf folder.

## Criterion proofs

### Criterion 1 — escape halt names the base and the joined value

- Test: `prep halts INVALID_CONFIG when output_dir escapes repo_subdirectory` and `prep escape halt offers no suggested output_dir for a non-joinable value` in `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`.
- Boundary: `runPrep` on a prep handoff with `repo_subdirectory: website` → `DeployHalt` from `assetsDirectoryFor` → `writeFailure` → `workers-deploy-error.json`.
- Observes: real product path — thrown error message/context and the persisted operator-facing record. Catches a halt that names no base, a wrong suggestion, or a suggestion emitted for a non-joinable value.
- Command: `bun test --timeout=30000 -t escape ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`
- Red proof at base (recorded): `check criterion1-red: 1` — log `/home/ivan/Work/infra/tamdoma/framework/issues/open/workers-deploy-run/prep-outputs/prep-docs/implementation/check-criterion1-red-1792131331669-4189379.log`; both cases fail `expect(escapeError.message).toContain("repo clone root")` against `"INVALID_CONFIG: output_dir must resolve inside repo_subdirectory"`. The intended red is the missing message/context.
- Size: seconds. Rerun trigger: any change to `assetsDirectoryFor`, `writeFailure` or the deploy-error schema.

### Criterion 2 — descriptions, example and seed state the base

- No test: prose criterion, proven per design by the implementation report quoting each changed line (four identical descriptions, quickref example+note, seed placeholder). Reviewer greps the quoted lines against HEAD; self-match risk is nil because grep targets doc lines, not test literals.
- Observation command (mechanical existence only, not the proof): `grep -rn "repo clone root" .claude/skills/dev-cf-workers-deploy/SKILL.md .claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md .claude/skills/dev-cf-workers-deploy/subroutines/prep/resolve-deploy-target.md .claude/skills/dev-cf-workers-deploy/subroutines/validation/preflight.md .claude/skills/dev-cf-workers-deploy/kit/quickref.md .claude/workspaces/website/blueprints/local-business-website.md` — must hit all six files.
- Size: seconds. Rerun trigger: any wording change in the named files.

### Criterion 3 — machine-written deploy.yaml note

- Same mechanism as criterion 2: report quotes the new sentences in `emit-deploy-config.md` step 7 and `quickref.md` beside the deploy.yaml example.
- Size: seconds. Rerun trigger: edits to either file.

## Docs affected

- `.claude/skills/dev-cf-workers-deploy/SKILL.md`, `subroutines/prep/emit-deploy-config.md`, `subroutines/prep/resolve-deploy-target.md`, `subroutines/validation/preflight.md`, `kit/quickref.md`, `.claude/workspaces/website/blueprints/local-business-website.md` — one doc statement each per D2–D6. No agent definition or other human doc is affected; deployment-intake/deployment-prep agents read the blueprint seed and input descriptions, which are the surfaces being fixed.

## Open limitations

- `runPrep` joins `project_root` + `output_dir` for the all-noindex scan, which reads the wrong folder under a `repo_subdirectory`; filed as Tamdoma/tamdoma-framework#270 and out of scope by operator choice.

## Cleanup

- `bun install` run under the `akrogon-install.lock` flock to restore `node_modules`; keep it, merge checks need it.
