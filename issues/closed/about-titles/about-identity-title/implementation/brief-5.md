# Brief W3.U2a — 07-build re-render + pooled renderer expectations (leaf about-identity-title)

Worktree: `/home/ivan/.akrogon/worktrees/framework/about-identity-title-u5`
(run `bun install --frozen-lockfile --backend=copyfile` there first).

## 1. Goal

Plan D8 + D9's non-package half: re-render all four fixture sites'
`07-build` through the real renderer (`renderSites`, never
`record-model-artifacts.ts`'s synthetic HTML), and re-record the
`renderer-expectations` files whose site entries drift on the new
about titles — every pooled version BELOW `PACKAGE_MIN_RENDERER`
(1.12.0); package-mode files belong to the sibling unit (brief-6).

## 2. Numbered acceptance criteria

1. `sites/site-{1..4}/07-build/` holds fresh real-renderer output
   (dist + build-record.json) produced by `renderSites` at
   `RENDERER_VERSION` (1.14.0) over the lane's new `04-content` bytes
   (W3.U1 landed them); about pages carry the identity `about_title`
   in `<title>` and the rendered heading.
2. Every `test/fixtures/renderer-expectations/<v>.json` for
   `v < 1.12.0` whose recorded entry disagrees with a fresh render is
   re-recorded through `record-expectations.ts --record <v>` — the only
   sanctioned writer; never hand-edited.
3. `bun .claude/skills/dev-render-satellite/test/record-expectations.ts`
   (verify mode) exits 0 for every non-package version afterward.
4. `07-project/` is untouched (it is deploy-prep scaffold output, not
   renderer output).

## 3. Read-first list

- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` —
  `renderSites(networkId, siteIds, { dev_source: true })` (:535),
  `RENDERER_VERSION` (:81).
- `.claude/skills/dev-render-satellite/test/fixture-ctx.ts` —
  `buildFixtureSites` (:469, seeds a run root from the committed
  fixture: config + 00-network copies + real init/provider/pool/plan/
  weave-copy), `activateRunRoot` (:161), `makeRunRoot`, `linkOrSandboxClaude`.
- `.claude/skills/dev-render-satellite/test/record-expectations.ts` —
  `--record <v>` (:992-1010), `verifyVersion` path (:880-900), package
  gate `packageModeFor` (:59,:94), `PACKAGE_SITE_IDS` (:69).
- `.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/build-record.json`
  — shape of the recorded pin file (renderer version, hashes).
- `.claude/skills/dev-render-satellite/test/jsonld-slot-fill.test.ts`
  — a working `buildFixtureSites` + `renderSites` call pattern
  (:309-322).
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

Chunks that must land first: W3.U1's committed `04-content` bytes
(lane HEAD `c18fcb9a73`-or-later lineage; your worktree is created from
the lane after it lands).

Paths this unit owns:

- `.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-*/07-build/**`
- `.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/*.json`
  — only files for versions `< 1.12.0` (non-package).

Re-render recipe (write a throwaway script under `$TMPDIR`, run it,
never commit it):

```ts
import { join } from 'node:path';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import {
  makeRunRoot, linkOrSandboxClaude, buildFixtureSites, activateRunRoot,
} from '<worktree>/.claude/skills/dev-render-satellite/test/fixture-ctx';
const REPO = '<worktree>';
const ctx = makeRunRoot(mkdtempSync(join(tmpdir(), 'fixture-render-')));
linkOrSandboxClaude(ctx, REPO, null);
await buildFixtureSites(ctx, REPO, ['site-1','site-2','site-3','site-4']);
activateRunRoot(ctx);
const { renderSites } = await import(REPO + '/.claude/skills/dev-render-satellite/scripts/render-sites.ts');
await renderSites('fixture-network-2026-q1', ['site-1','site-2','site-3','site-4'], { dev_source: true });
// then copy each site's 07-build/ tree into REPO's fixture sites/ and commit
```

Verify the exact import shape and call signature from `fixture-ctx.ts`
and the test at :309-322 before writing — names above are the shape,
not gospel. The copy-back carries the whole `07-build/` tree
(`dist/` + `build-record.json`).

Expectation re-record: for each `<v>` in
`ls test/fixtures/renderer-expectations/` with `v < 1.12.0`, run
`akrogon run-check --name exp-<v> -- bun .claude/skills/dev-render-satellite/test/record-expectations.ts <runRoot> --record <v>`
when the file's recorded entries disagree (check by running the verify
path first — `bun ... record-expectations.ts` with no `--record` runs
verification; see the usage block at :15-23). `--record <v>` writes
the file itself; diff must move only site entries the titles touched.

## 5. Do-not, reasons and exceptions

- Do NOT run `record-model-artifacts.ts` — synthetic HTML is
  superseded (plan D8). Exception: none.
- Do NOT hand-edit any `renderer-expectations/*.json` or `07-build`
  byte — `--record` and `renderSites` are the writers. Exception: none.
- Do NOT touch versions `>= 1.12.0` (package mode) or
  `homepage-chain/**` — sibling unit owns both. Exception: none.
- Do NOT edit test files. `record-expectations.ts` is machinery
  (already edited by W2.U2 on the lane); test `.ts` files are off
  limits — a red test that needs a test edit is a mismatch. Exception:
  none.
- Do NOT kill by process pattern — `akrogon stop-run <run-id>` only.
- Keep command output through `akrogon run-check --name <label>`.
- Return a mismatch instead of widening scope; the exception is a
  revised brief from A.

Restated: real renderer + `--record` only; non-package versions only;
no hand edits, no test edits; mismatches returned.

## 6. Ordered steps

1. `bun install` in the worktree.
2. Re-render the four `07-build` trees (recipe above). Spot-check one
   about page: `grep -l "about_title value"` in the new dist — the
   identity title must appear where the titleized slug used to.
3. Commit the four `07-build` trees.
4. Verify-mode pass over non-package expectations; for each drifted
   file `--record <v>` it, then `git diff` it — only the affected site
   entries may move.
5. Commit the drifted expectation files with a message listing which.
6. Return with check lines + diffs summary.

Advisory size: 4 site trees + up to ~26 expectation files; several
minutes-class commands (frozen-bundle renders are the slow part).

## 7. Commands

- The throwaway render script (bun, from the worktree).
- `akrogon run-check --name exp-verify -- bun .claude/skills/dev-render-satellite/test/record-expectations.ts <runRoot>` per version or the
  aggregate mode the script offers — read the usage at :15-23 for the
  exact no-flag form.
- `akrogon run-check --name exp-record-<v> -- bun .claude/skills/dev-render-satellite/test/record-expectations.ts <runRoot> --record <v>` per drifted version.

Cite each `check <name>: <exit> <path>` line. Do NOT run `akrogon
verify` or the spine — A owns those.

## 8. Done-when, evidence and report

- `07-build` commits + expectation commits listed; rendered about
  title evidence pasted (grep excerpt).
- Every non-package expectation verify exit 0.
- Commit messages: `feat(about-identity-title): re-render fixture
  07-build with about titles` and `feat(about-identity-title):
  re-record non-package renderer expectations`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
