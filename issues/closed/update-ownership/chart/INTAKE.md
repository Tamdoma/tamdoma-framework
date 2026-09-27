# Intake: update-ownership

## Scope
Updater ownership (#45 deletions, #66 project-owned paths). Reopens the 2026-09-21 ownership lock.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#45
- GitHub: Tamdoma/tamdoma-framework#66
- Operator 2026-09-23: "Look at all the issues that came in. Lets consolidate and chart them out. Use slot B, its in the next pane."
- Operator 2026-09-25: Q3 A (six-chart split). Q6 "6a - but if the bugs are a result of bad design, fix the core bad design. Discuss with consultants"

## Source: Tamdoma/tamdoma-framework#45

# framework:update deletes consumer files inside framework-owned top-level directories

Source: Tamdoma/tamdoma-framework#45
URL: https://github.com/Tamdoma/tamdoma-framework/issues/45

Unverified intake.

## Observation

`bun run framework:update --check` on a consumer repository reports 52 files changed, 114 insertions, 13194 deletions. The deletions include consumer-authored files that live inside top-level directories the release also ships.

Observed in `admin-factory-update/scripts/run-factory-update.ts`:

- `computeOwned()` (around line 185) calls `git ls-tree --name-only <installed>` and `git ls-tree --name-only <incoming>` without `-r`, so `installedTop` and `incomingTop` hold top-level entry names only (`.claude`, `.github`, `.gitignore`, `integrations`, `shared`, `docs`, `learnings`, `package.json`, `bun.lock`, ...).
- `owned = union.filter(name => headSet.has(name) || incomingSet.has(name))` is therefore a list of top-level names.
- Around line 393, `git checkout --no-overlay <incoming> -- ...owned` runs against that list. `--no-overlay` removes files absent from the source tree, recursively.

Paths reported for deletion on the affected repository:

- `.gitignore` (-13 lines) — consumer ignore rules, including an entry keeping a credential-bearing root file untracked. With the entry gone that file is untracked and un-ignored.
- `.github/workflows/deploy.yml` (-36 lines) — the consumer project's own deploy workflow.
- A consumer-authored subdirectory under `integrations/` (8 files of business correspondence). `integrations` is a top-level entry in the release; the release contains no such subdirectory.
- `.claude/services/browser-automation/` (~10000 lines across 30 files), `shared/annotation-fingerprint/index.ts`, `shared/html-entities/index.ts`.

Top-level directories present only in the consumer repo and absent from both the installed and incoming trees were not listed for deletion.

The same `.gitignore` lines were also lost during the immediately preceding `admin-fetchmerge` merge to `661df5789` and were restored by hand before this check was run.

Script line ~335 rejects an incoming tree containing top-level `.spec` or `issues`.

## Location

Skill `admin-factory-update`, script `.claude/skills/admin-factory-update/scripts/run-factory-update.ts`, invoked through `bun run framework:update`. Functions `computeOwned()` (~line 185) and the checkout at ~line 393.

## Reproduction

On a consumer repository whose working tree is clean and whose framework is merged to `661df5789`:

```bash
bun run framework:update --check
```

Exit status 0. The diff stat and local-edit list name the paths above. Reproduced twice with identical output. The destructive path was not run, so it is not established whether a bare `bun run framework:update` without `--overwrite` stops at exit 2 before applying the deletions.

## Expected behavior

Not provided by the reporter beyond the implicit expectation that consumer-authored files are not removed by a framework update. Noted for context: the retired `admin-fetchmerge` resolved `.spec/**` consumer-preferred and `.claude/**` upstream-preferred, and routed six protected root artifacts through a connector that preserved local-owned content (it preserved `@shopify/storefront-api-client`, `dotenv` and `sharp` in `package.json` during the same migration).

## Urgency

Affects any consumer repository holding its own files inside a shared top-level directory. `.gitignore` and `.github/workflows/` have no alternative location in a consumer project, so the `.gitignore` case recurs on every update. On the affected repository the lost ignore entry left a credential-bearing file untracked and un-ignored, which a subsequent `git add -A` would commit to a GitHub remote.

Workaround: run `--check` before every update, and restore affected paths from the pre-update commit afterwards. With all work pushed, `git reset --hard origin/<branch>` recovers the tree.

## Source: Tamdoma/tamdoma-framework#66

# Snapshot updater: no way for a consumer project to keep project-owned paths inside framework-owned top-level entries

Source: Tamdoma/tamdoma-framework#66
URL: https://github.com/Tamdoma/tamdoma-framework/issues/66

Unverified intake.

## Observation
Feature request. The snapshot updater treats every top-level entry in the release tree as framework-owned (`.claude`, `.github`, `docs`, `shared`, `CLAUDE.md`, `package.json`, `bun.lock`, and the rest). With `--overwrite` it replaces each of those entries wholesale via `git checkout --no-overlay`.

A consumer project that keeps its own content inside those entries has no way to declare that content as project-owned. Examples: custom skills and workspaces under `.claude/`, deploy workflows under `.github/workflows/`, project docs under `docs/`, project scripts in `package.json`, project sections in `CLAUDE.md`.

The result: every run stops with exit 2 and lists that content as local edits, and `--overwrite` would delete it.

Observed on 2026-09-23, on the first run after the transition merge to release `44612466`, with no `.claude/installed-release` marker present yet. `bun run framework:update --check` listed 58 project files (about 12,800 lines) across `.claude/skills`, `.claude/workspaces`, `.github/workflows`, `docs/`, `shared/`, `CLAUDE.md`, `package.json` and `bun.lock`.

## Location
`admin-factory-update` / `bun run framework:update` (`.claude/skills/admin-factory-update/scripts/run-factory-update.ts`: owned-set computation, local-edit detection and the `--overwrite` checkout), in a consumer repository.

## Reproduction
1. In a consumer repo that adds project files under framework-owned top-level entries (custom skills in `.claude/skills`, workflows in `.github/workflows`, docs in `docs/`, extra `package.json` scripts, extra `CLAUDE.md` sections), pull release `44612466` with the previous updater.
2. Run `bun run framework:update --check`.
3. Every project addition is listed as a local edit. A plain run stops with exit 2 on every attempt, and `--overwrite` would remove those files.

Frequency: every run, for any consumer that keeps project content in those entries.

## Expected behavior
A consumer project can declare its own paths inside framework-owned entries so they survive updates. For example, a consumer-side list of project-owned paths or globs that the updater's ownership, local-edit detection and checkout all respect. Alternatively, ownership limited to the files the framework actually ships.

## Urgency
Blocks framework updates for consumer repos that customize those entries: the snapshot updater can't complete without `--overwrite`, and `--overwrite` deletes project content. Workaround: merge each release by hand, or move project content out of owned entries where possible (not possible for `.github/workflows`, `package.json` scripts or custom `.claude` skills).

## Agent findings
Territory map and peer exchange: issues/chart/satellite-network-simplify/slots/map-merged.md, map-rebuttal-B.md.
- The updater replaces top-level entries wholesale with git checkout --no-overlay (run-factory-update.ts, #66 seed).
- run-factory-update.ts:263 treats changes inside shared files as local edits. Listing files does not keep consumer additions inside package.json or resolve collisions between an incoming file and a consumer directory (B D5).
