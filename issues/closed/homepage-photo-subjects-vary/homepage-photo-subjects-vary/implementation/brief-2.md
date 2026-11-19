# Brief 2 (U2): verify routes converged home photos to photo repair

Worktree: `/home/ivan/.akrogon/worktrees/framework/homepage-photo-subjects-vary-u2`, created at `5986802b7ddd4d804d3a8d3bedb0069a570603c7`. Prerequisite: U1 has landed (variety findings 1.1.0 parser, `VarietyFindings["homepage_photos"]` type). Wave 2, alone.

## 1. Goal

Make verify send a converged home-photo group that holds a site without approved home photos to `PHOTO_REPAIR_REQUIRED` before any design write. When every site in a group is approved, verify prints one line per group instead (plan D6–D11). Owned paths:
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts`
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md`

## 2. Acceptance criteria

1. Approved home photos means the exported `hasApprovedHomePhotos(networkId, siteId, homeSlug): Promise<boolean>` returns true. It works like this:
   - The site root is `siteArtifactRoot(networkId, siteId)`. The snapshot is `currentSnapshot(networkId, siteId)` from `.claude/workspaces/seo/satellite-network/lib/deployed-snapshot.ts`.
   - `currentSnapshot` checks the tree hash and halts `SNAPSHOT_INVALID` by itself. Do not catch that halt.
   - A `null` snapshot means false.
   - Otherwise, every current `loadPhotosFile(siteRoot, siteId)` entry with `page === homeSlug` needs two things:
     - (a) an entry with the same `page` and `file` in `loadPhotosFile(snapshot.tree_root, siteId)`.
     - (b) equal sha256 of `06-images/pages/<homeSlug>/<file>` under the site root and under the tree root.
   - `alt`, `decorative`, `placement`, `target` and page copy are never compared.
2. The home slug is the `slug` of the sitemap row with `page_kind === "home"`. Reuse the pages verify already reads in the `sitemapKinds` loop: keep each site's pages in a map there instead of reading the sitemap a second time.
   - A missing home row or slug halts `GateHalt("SITEMAP_INVALID", "site=<id> path=<sitemap path>: no home row with a slug")`.
   - Never fall back to a default slug. The planning draft's `?? "home"` must not be copied.
3. The routing goes inside the `if (siteIds.length >= 2)` variety block, after the `same_design` collection loop, before `mergeSites`/`mergeVarietyFindings` and before every `design-review-request.json` or `homepage-design-blocked.json` write.
   - For each `findings.homepage_photos.groups` entry, compute the unapproved members in group order.
   - If any group has an unapproved member, throw `GateHalt("PHOTO_REPAIR_REQUIRED", text)`. The text is:
     - the first line `home photos converge`.
     - then one line per halting group: `subject="<subject>" change=<unapproved csv> context=<approved members csv, or none>`. Use `JSON.stringify(subject)` for the quoted subject.
     - the last line is the route: give the change sites new home photos first (photo-gate generation plan or a new drop), new placements second (`photo-gate --reply done --placements`), then rebuild and rendered review.
   - The `change=` and `context=` tokens are fixed references that the tests parse.
4. When no group halts, write one line per converged group through `process.stdout.write`. Never use `console.log`, because the tests capture `process.stdout.write`. Each line contains:
   - the subject.
   - `sites=<csv>`.
   - a note that every member has approved (deployed) home photos and nothing halts.
5. Nothing verify writes on a halt is read as approval. The only approval input is the deployed snapshot.
6. `rendered-review-verify.md`:
   - `## Network variety` gains a numbered check between Staleness (3) and Merge (4), and the later items renumber. The new check covers: the home-photo convergence route, the approved fact (criterion 1, by path), the halt text, and the printed line. It also states the bound by path: `.claude/skills/dev-render-satellite/scripts/photo-generate.ts:51` `MAX_REQUESTS_PER_JOB = 2` per job per approved plan hash, the operator's plan-hash approval and photo-gate reply as the human gate that ends the loop, and that a new plan hash starts a new count. The leaf adds no bound. Also state that a run with both a converged halt and `same_design` pairs writes no design request that run.
   - The intro sentence listing the schema fields also names `homepage_photos`.
   - `## Halts`: the `PHOTO_REPAIR_REQUIRED` entry also names the home-photo convergence halt.
   - If the doc has a frontmatter `version`, bump it (minor).

The planned tests are already committed and green on the planning draft. Run them with `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'photo convergence'`, which has six cases:
1. A never-deployed converged network with a same_design pair halts with `change=site-1,site-2`. Neither the first run nor the rerun writes a design request, a blocked row or `repairs.json`.
2. A deployed group passes and prints the line, also after an alt and copy edit.
3. Changed bytes under the same name halt with `change=site-2 context=site-1`.
4. A partial repair halts with `change=site-3 context=site-1,site-2`.
5. A not_converged call passes.
6. A missing block halts `VARIETY_FINDINGS_INVALID` naming `homepage_photos`.

All six must be green, and the existing suites in section 7 must stay green.

## 3. Read first

- `verify-rendered-review.ts`: imports (lines 14–76), `mergeReviewFindings` (~623–690, the existing `PHOTO_REPAIR_REQUIRED`), `sitemapKinds` (~938–949), the variety block (~995–1059), then `mergeSites` and the design writes.
- `.claude/workspaces/seo/satellite-network/lib/deployed-snapshot.ts:19-103` (`currentSnapshot` returns `{ tree_root, ... } | null`).
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` re-exports `loadPhotosFile`, which verify already imports.
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/homepage-photo-subjects-vary/homepage-photo-subjects-vary/implementation/planning-temp-impl.patch`, the third section (verify). It is a reference draft that passed the planned cases. Copy its behavior except the `?? "home"` fallback, and read the sitemap once (criterion 2).
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`: search `photo convergence` to see what the cases stage and assert.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Changes and interfaces

- Add an import of `currentSnapshot` from `../../../workspaces/seo/satellite-network/lib/deployed-snapshot`.
- Add the exported `hasApprovedHomePhotos` beside the other helpers.
- Keep the per-site pages map from the `sitemapKinds` loop.
- Add the routing block (criteria 3–4).
- Make the doc edits (criterion 6).
- U1 gave you the input `findings.homepage_photos: HomepagePhotos`, a discriminated union on `call`. `groups` is empty when `not_converged`, so iterating over the groups is enough.

## 5. Do-not, reasons and exceptions

- Do not edit any test file. Tests are locked. A planned case red with correct code is a mismatch you return to A with the output.
- Do not edit records, schema, docs other than `rendered-review-verify.md`, or `photo-generate.ts`. Other units own them, and the bound stays as it is (design decision 7).
- Add no fallback slug, no `try/catch` around `currentSnapshot`, and no approval ack file. Plan D6 and D7 require loud failure, and the snapshot as the only approval input.
- Never run any `git stash` subcommand, because every worktree shares one stash. To set work aside, make a WIP commit. Before returning, run `git reset --soft 5986802b7ddd4d804d3a8d3bedb0069a570603c7` and make one unit commit.
- Stop no process by command-line pattern.
- Do not add a co-author trailer.

Reasons and exceptions: the locked design and plan fix these. The only exception is a revised brief from A.

## 6. Ordered steps

1. Run `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Edit `verify-rendered-review.ts` (criteria 1–5).
3. Run the section 7 commands.
4. Edit `rendered-review-verify.md` (criterion 6).
5. Commit once: `feat(satellite-review): route converged home photos to photo repair`.

Advisory size: 2 files, under 12 turns.

## 7. Commands

Run each through `akrogon run-check --name <label> -- <cmd>`:
- `u2-convergence`: `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'photo convergence'`
- `u2-verify-suite`: `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'variety'`
- `u2-photo-suite`: `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'photo'`
- `u2-unit`: `bun test ./.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts ./.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts ./.claude/hooks/tests/satellite-review-spine.test.ts`
- `u2-typecheck`: `bun run skills:typecheck`

## 8. Done-when, evidence and report

You are done when all commands exit 0 and the single commit exists. Paste each `check` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
