# Brief: project-wrangler

## What

Root `package.json` gains devDependency `wrangler: 4.54.0` (exact), with `bun.lock` regenerated. One shared module in `.claude/skills/_shared/libraries/` gives the binary path `<root>/node_modules/.bin/wrangler` and one probe that takes a root and an environment and reports `missing` (no `<root>/node_modules/.bin/wrangler`), `failed` (it exited non-zero, with stderr and status) or `ok` (the parsed version). The pages runner (`createWranglerRunner`) and pages `assertWranglerVersion` in `.claude/skills/dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts` run `<repoRoot()>/node_modules/.bin/wrangler` through it; the workers runner and its `assertWranglerVersion` use it with their `project_root` and keep their messages and halt codes; `stageLive` in `.claude/workflow/scripts/run-satellite-update-replay.ts` uses it with the consumer copy's root. Pages reports `missing` as a new halt `WRANGLER_NOT_INSTALLED` naming the path and `bun install --frozen-lockfile`, and `failed` or a different version as `WRANGLER_VERSION_MISMATCH` with stderr and status, or expected and actual. `dev-cf-pages-deploy/data/wrangler-version.txt` stays the record of the tested version (4.54.0).

## Why

Tamdoma/tamdoma-framework#590: the pages deploy finds wrangler only through the shell's PATH, nothing installs it, so a mise node switch removed it and every site halted, reported as a version mismatch although the binary was missing. The workers lane already resolves wrangler from its project; three callers now find wrangler two ways.

## Done-criteria

1. With a PATH that holds node and bun and no wrangler anywhere, pages preflight's wrangler step passes, running `<repo root>/node_modules/.bin/wrangler` and reading 4.54.0.
2. With no binary at that path, pages preflight halts `WRANGLER_NOT_INSTALLED` naming the path and `bun install --frozen-lockfile`.
3. A binary at that path that prints another version halts `WRANGLER_VERSION_MISMATCH` with expected and actual; one that exits non-zero halts `WRANGLER_VERSION_MISMATCH` carrying its stderr and status.
4. With no wrangler on PATH and a fake wrangler at the fixture root's `node_modules/.bin`, pages deploy, pages shutdown and `stageLive` run that fake and never a PATH wrangler; a dry run still touches no binary. (A,C)
5. The workers lane's missing-binary and version-mismatch halts keep their codes and messages byte for byte. (A,B,C)
6. A consumer updated by the updater to a release holding this leaf's head with the real root `package.json` and `bun.lock` has `node_modules/.bin/wrangler`, and it prints 4.54.0 with a PATH that holds no global wrangler.
