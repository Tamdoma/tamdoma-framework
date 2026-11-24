# Worker brief R1: resolve --business-root through the repo-path convention

## Scope

One file: `.claude/skills/dev-build-astro/scripts/emit-site-chrome.ts`. Nothing else.

## Problem (review F1)

`shared-data-prepass.md` documents `--business-root "$(git rev-parse --show-toplevel)/.spec/shared/business/"`, but the bound handoff value is the repo-root-relative form `/.spec/shared/business/` (see `.claude/workflow/skill-dependencies.yaml` `shared_business: /.spec/shared/business/` and `.claude/hooks/infrastructure/handoff-resolver.ts` canonical-path resolution). `parseArgs` passes the string through as a filesystem path; `/.spec/shared/business/` is not one, so `recordedOffices` returns [] and the script deletes scalar `contact.phone`/`contact.address` and emits an empty offices list on a normal handoff.

## Repair

In `emit-site-chrome.ts`, resolve the `--business-root` argument through `resolveRepoPathField` from `.claude/skills/_shared/libraries/repo-paths` (already vendored in-repo; other skill scripts import it). That resolver handles all three shapes: `/.spec/...` through the spec root (honoring `TAMDOMA_TEST_SPEC_ROOT`), absolute paths unchanged, bare relative paths repo-rooted. Keep `businessDir()` as the no-flag default. The prepass doc already passes the bound value; update it only if it constrains the flag to the absolute form — it does not, so expect no doc edit.

## Constraints

- Do not touch test files, fixtures, or `plan.md`.
- Do not change `patchSiteChrome`, `recordedOffices`, or the `SITE_CHROME_MISSING` refusal.
- Follow repo style: tabs, single quotes, strict types.
- Minimal diff.

## Verify

```
cd .claude/skills/dev-build-astro && bun test test/emit-site-chrome.test.ts
```

All 5 tests must pass, including the new `resolves the repo-root /.spec/... business root the handoff binds` (currently red). Then `bun run hooks:typecheck` from repo root must stay clean.

## Commit

One commit: `fix(footer-offices): resolve --business-root through repo path convention` with trailer `Issue: offices-from-records`. Use `git -c commit.gpgsign=false`.

## Return

Commit sha, diff stat, test result.
