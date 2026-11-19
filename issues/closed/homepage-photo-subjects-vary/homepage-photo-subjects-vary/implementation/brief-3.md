# Brief 3 (U3): model-facing docs for homepage photo variety

Worktree: `/home/ivan/.akrogon/worktrees/framework/homepage-photo-subjects-vary-u3`, created at `c0629539e46db84de7728d2e57ee3747595e38e8`. Prerequisites: none. Wave 1, beside U1 (code only, disjoint paths).

## 1. Goal

Make the variety unit write the `homepage_photos` block (plan D12), and add two photo-gate lines that spread home photo subjects across sites (plan D13). Owned paths:
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-variety.md`
- `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md`
- `.claude/skills/test-audit-design-impeccable/SKILL.md` (only the `phases/rendered-satellite-variety` row near line 81)

## 2. Acceptance criteria

1. `rendered-satellite-variety.md` has a step, before "Write the findings", that does the following:
   - Views every site's home captures and lists, per site, what each photo visible on the home capture shows. The list is `[]` when the home page shows none.
   - Makes one set-level call, `converged` or `not_converged`, with a non-blank reason that names what the captures show.
   - When the call is converged, names each group of two or more findings sites that share a subject, with that subject.

   The call is required even when fewer than two sites carry home photos. It is the unit's own judgment: no count, score or similarity threshold decides it.
2. The JSON example's `_schema_version` becomes `"1.1.0"`, and the example carries a `homepage_photos` block in this exact shape:
   ```json
   "homepage_photos": {"sites": [{"site": "...", "photos": ["..."]}], "call": "converged" | "not_converged", "reason": "...", "groups": [{"sites": ["...", "..."], "subject": "..."}]}
   ```
   The rules list gains the block's rules:
   - one `sites` entry per findings site.
   - a non-blank reason.
   - converged needs at least one group, and not_converged needs `groups: []`.
   - each group has two or more distinct findings sites and a non-blank subject.
   - the parser refuses anything else, and a 1.0.0 file is refused.

   Also bump the doc's own frontmatter `version` (minor). Check the repo convention first: look at how other subroutine edits bump it in `git log -p`.
3. Update the Purpose wording if it says the unit only judges pairs, so it also names the network home-photo call.
4. In `photo-gate.md`, add two lines:
   - In the step 3 "Optional generation producer" bullet, where `jobs[].subject` is described: spread home-page subjects across the plan's sites so no two home pages show the same kind of scene. Name varied business scenes: consultation, front desk, staff at work, equipment or product in use.
   - In "Placement agent instructions", beside the tie-break bullet ("Choose each placement by page fit..."): when choosing dropped photos for home pages, prefer a subject earlier sites' home pages do not already show, naming the same varied business scenes.

   Both are guidance only. No gate or check reads them.
5. The "photo relevance rule, version `1.0.0`" paragraph stays byte-identical. `bun run test:photo-relevance-rule` stays green.
6. In `SKILL.md`, the `phases/rendered-satellite-variety` row's purpose also names the network home-photo convergence call.

There are no planned tests for criteria 1–4 and 6. The reviewing seat reads them. Criterion 5 is guarded by the command in section 7.

## 3. Read first

- The three owned files in full: the variety doc, photo-gate.md lines 38–56, and the SKILL.md table.
- `.claude/skills/_shared/libraries/satellite-review-records.ts`, around 1099–1150. This is the shape that U1 is adding. The block interface is given in criterion 2.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Changes and interfaces

These are doc edits only. Block field names (U1 locks them): `homepage_photos.sites[].site`, `.sites[].photos`, `.call`, `.reason`, `.groups[].sites`, `.groups[].subject`. The verify behavior on a converged group is U2's, documented by U2 in `rendered-review-verify.md`. Do not document it here beyond one sentence saying that verify routes a converged group to photo repair.

## 5. Do-not, reasons and exceptions

- Do not edit the rule 1.0.0 paragraph. Design decision 6 keeps it, and `test:photo-relevance-rule` checks its bytes.
- Do not edit code, tests, `rendered-review-verify.md` or any other doc. Other units own those paths.
- Do not add any count, share or threshold for the convergence call. Design decision 1 makes it the model's recorded choice.
- Never run any `git stash` subcommand, because every worktree shares one stash. To set work aside, make a WIP commit. Before returning, run `git reset --soft c0629539e46db84de7728d2e57ee3747595e38e8` and make one unit commit.
- Stop no process by command-line pattern.
- Do not add a co-author trailer.

Reasons and exceptions: the locked design and plan fix these paths and rules. The only exception is a revised brief from A.

## 6. Ordered steps

1. Run `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Edit `rendered-satellite-variety.md` (criteria 1–3).
3. Edit `photo-gate.md` (criteria 4–5).
4. Edit the `SKILL.md` row (criterion 6).
5. Run the section 7 commands.
6. Commit once: `docs(satellite-review): homepage photo convergence call and varied home subjects`.

Advisory size: 3 files, under 12 turns.

## 7. Commands

Run each through `akrogon run-check --name <label> -- <cmd>`:
- `u3-photo-rule`: `bun run test:photo-relevance-rule`
- `u3-skills-scan`: `bun run skills:scan`

## 8. Done-when, evidence and report

You are done when both commands exit 0 and the single commit exists. Paste the `check` lines and a short excerpt of each new doc line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
