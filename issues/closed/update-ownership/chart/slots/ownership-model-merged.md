# Ownership model and root files, merged (A, B, Fable)

Inputs: ownership-model-A.md, ownership-model-B.md, ownership-model-fable.md. HEAD e12399723. U = .claude/skills/admin-factory-update/scripts/run-factory-update.ts.

## Withdrawn
- (A) Three-way merge with the installed release as base (git merge-tree). Withdrawn: the standing mechanism lock issues/closed/framework-update-snapshot/chart/forks/mechanism.md:10 "Snapshot at current paths ... Foreclosed: merge with protected paths" and the local-edit lock local-edits.md:16 (stop-and-list, `--overwrite`) were not reopened by Q35. Fable P4 names the same foreclosure. Only ownership.md:10 is reopened.

## Q1 · Ownership unit
- (A, B, F) The unit is a file path listed in a release tree. Owned = files of installed ∪ incoming (`ls-tree -r -z`), intersected with HEAD ∪ incoming as at U:200. No table, no consumer list. The two release trees are the table. Consumer files in `.claude/skills`, `.github/workflows`, `integrations/`, `shared/`, `docs/` are never touched.
- (A, B, F) Relocating consumer state is rejected. `.claude/skills`, `.github/workflows` and `.gitignore` have one address.
- (F) Retirement keeps the lock's round-2 rule at file granularity. Git empties directories itself. Two of #45's `shared/` deletions were correct retirements (upstream 1289d17ab).
- (F) Paths travel by `--pathspec-from-file --pathspec-file-nul`. The release has 4740 files, 411,960 bytes of paths, above the E2BIG at U:423. `git diff` and `git status` lack the flag, so they run whole-tree and filter in-process.
- (B, F) Path-type collisions: measured by Fable on git 2.55, `checkout --no-overlay` exits 0 in both directions (renames a tracked consumer file into an incoming dir, deletes a tracked consumer dir for an incoming file). Refusal must happen before checkout. `checkCollisions` (U:203-262) widens its candidates from `??`/`!!` to tracked files.
- (F) The marker leaves the owned set on its own. `MARKER_EXCLUDE` (U:13, :264) and the U:401-403 workaround go.
- Held (B vs F): a release newly shipping a path the consumer already tracks (absent from installed).
  - (F) It shows as a local edit: stop, seed, `--overwrite` replaces.
  - (B) It is a collision: refuse, and `--overwrite` cannot seize a consumer path.
  - A: B. `--overwrite` is for discarding edits to framework files, not for taking consumer files. One set term: HEAD files absent from installed that incoming adds.
- Held (B vs F): first run with no marker (U:170 sets installed = incoming).
  - (F) List differing framework files. One `--overwrite` adopts the release. #66's 58-file list shrinks to framework files that actually differ.
  - (B) Differing overlaps need an identified old release. Stop if none.
  - A: F. There is no trustworthy baseline to require, the list is now exact, and the operator reviews it.

## Q2 · Shared root files
- (A, B, F) Per-file ownership alone does not keep consumer additions inside `.gitignore`, `package.json` or `CLAUDE.md`.
- (F) Recommended: no file has two owners. Three classes, chosen by format:
  1. Managed block: `CLAUDE.md` and `.gitignore`. The framework owns the text between its markers, the consumer owns the rest. `CLAUDE.md` already has markers (CLAUDE.md:1, :31). `.gitignore` gets a begin/end marker pair. The updater replaces the block and keeps the rest. A missing or duplicate marker stops with exit 1 (B's refusal on ambiguous boundaries, F).
  2. Seed-once: `.mcp.json` and `README.md`. Created when absent, never overwritten or retired.
  3. Strictly owned: `package.json`, `bun.lock`, tsconfigs, `biome.json`, `bunfig.toml`, `akrogon.yaml`, `.gitattributes`, `.env.example`, `.claude/settings.json`. Rule stated once in the CLAUDE.md block: project scripts and dependencies go in the project's own package.json. The frozen install (U:285) stays.
- (F) admin-project-init/SKILL.md:54 wraps existing consumer content inside the markers. It must prepend the framework block and leave consumer content outside.
- Alternatives:
  - (B) `.gitignore` consumer-owned after seeding. Framework root-rule changes need a migration. A: the block does this without migrations, and consumer lines after the block still override.
  - (B) `CLAUDE.md` consumer-owned with an `@` import of a framework file. A: sound, but it needs a migration of every consumer file, while the markers already exist.
  - (B) `package.json` three-way key merge plus staged lock resolution. (F) rejects: it un-pins dependency resolution per consumer, needs network resolution, and the ownership lock foreclosed JSON merging. A: F. Cost stated below.
- Cost of F's package rule: #45's consumer kept `@shopify/storefront-api-client` and `sharp` in root package.json, and #66 lists package.json scripts and bun.lock. Those consumers move them into their project package once. Fable found no consumer on this machine with root additions (E7).

## Deletes
MARKER_EXCLUDE and its uses, the top-level `ls-tree` ownership calls, argv pathspecs (U:204, :264, :362, :373, :393), the 400 KB recovery strings (U:292, :297), harness `ownedTops` (fixture-harness.ts:194).

## Rebuttal disposition (slots/ownership-model-rebuttal-B.md)
- D1 accepted: release-derived paths run under `git --literal-pathspecs` (B measured `fw[1].txt` deleting consumer `fw1.txt`).
- D2 accepted as an operator question (Q37): markerless adoption conflicts with refusing takeover of consumer paths.
- D3 accepted: block files need a one-time adoption rule. `.gitignore` has no markers today, and admin-project-init put consumer prose inside CLAUDE.md markers.
- D4 accepted: Bun resolves `.claude/skills` and `integrations` imports only from root node_modules (B measured, Bun 1.4.2). "Deps go in the site package" breaks consumer skills. package.json becomes its own operator question (Q39).
- D5 accepted: git commands exclude the protected root paths by fixed pathspecs before in-process filtering.
- D6 accepted: the marker path is reserved, and a release tree that contains it is refused.
