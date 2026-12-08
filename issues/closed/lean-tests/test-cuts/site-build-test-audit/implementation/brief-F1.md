# Worker brief F1 — finalization: script lines, runners, fixtures, images

Worktree: `/home/ivan/.akrogon/worktrees/framework/site-build-test-audit-f1` (created detached at the lane HEAD named in the launch message, after X1-X3 landed).

## 1. Goal

Plan D11, D11b, D12, D12a, D13, D15, D18 of leaf `site-build-test-audit`; done-criteria A6 and A8: wire `package.json` and the on-demand list to the surviving test set, dispose of delete-verdict runners, remove orphan fixtures, generate the oversize social image at run time, and bring `hero.jpg` under 512 KB.

## 2. Acceptance criteria

1. **package.json (D12).** For every script line feeding a test file the executors deleted whole, delete only that file's token from explicit-list lines. A line whose whole test set (and, for runner lines, its runner) is gone is cut with its lane token in the verify lanes. Before cutting any line or token, `git grep` tracked tests and `package.json` for the script name: a reader in another leaf's list (or a composition alias you cannot follow) means the line stays, recorded for `verify-root-collapse`. Composition aliases are never hand-edited. Never edit `test:script-execution-gate`. A cut line whose surviving files remain invocable puts those paths in `.claude/hooks/tests/verify-on-demand.txt` (one path per line, with a comment naming this leaf), per the file's existing format.
2. **Runner verdicts (D13).** Delete-verdict runners after the objection pass: `test-verify/scripts/verify-invariant-adherence-fixtures.ts` (NOFAIL, U4), `design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js` (TEXT, U9), `design-create-components/scripts/verify-ecommerce-coverage.ts`, `verify-local-business-coverage.ts`, `verify-stem-sampling.ts` (TEXT, U9), `verify-markdown-field-coverage.ts` (NOFAIL, U9), `design-create-mockup/scripts/verify-variant-plan.ts` (NOFAIL, U9). Re-read each row in `verdicts/U4.md`, `verdicts/U9.md` first; a row reading `code: KEEP` now is not a delete. Per runner: cut its script line or segment (rule 1). Delete the runner file only when no surviving test or script imports it, no recording stamp (`meta.json`, `evidence.json`, `PROVENANCE.md`) names it, and no tracked file outside the leaf references it (`git grep`); otherwise leave the file and record the disposition. Fixtures only that runner reads go with it (rule 3). `test:variant-plan` is edited, not cut: `refine-freshness.test.ts` survives in its folder scan.
3. **Orphan fixtures (D11c).** After all deletions, a fixture under a leaf test or runner folder that no surviving tracked file reads is deleted. Known candidates: consent-ad-signals duplicate `*-pass` fixture folders (reject-pass, reject-expand-pass, accept-scope-pass, legacy-pass, and any other `*-pass` whose case X1 removed — check against the live `CASES` array), `test-audit-design-impeccable` `variant-review-fixtures/exe-refused/` and `ttf-allowed/`, fixtures read only by deleted runners or deleted cases. Proof per deleted folder: `git grep` for its name over the whole repo showing no reader, and every surviving reader of the parent folder run green before and after (`akrogon run-check`), counts recorded.
4. **og-image (D12a).** Delete `.claude/skills/dev-build-astro/scripts/fixtures/sitemap/social-oversize/dist/og-image.jpg`. In `.claude/skills/dev-build-astro/scripts/verify-sitemap.js`, for the `social-oversize` case only: copy the fixture tree to `fs.mkdtempSync(os.tmpdir()/...)`, generate `dist/og-image.jpg` there with `sharp` (already imported) from random noise as baseline JPEG quality 100, check the encoded size exceeds `SOCIAL_MAX_BYTES`, throw a named error if not (no silent pass), verify the copy, remove the temp dir after. Nothing writes into the tracked tree. Keep the og-image reference the fixture's HTML already has (same path and name). The case still yields exactly `SOCIAL_IMAGE_LARGE`. Proof: `bun run test:sitemap-shape` before (committed fixture) and after, through `akrogon run-check`; the outputs match apart from temp path prefixes.
5. **hero.jpg (D11b).** Recompress `.claude/skills/dev-build-astro/test/remote-image/site/src/assets/hero.jpg` (570,450 bytes, 1600x900) with `sharp` to under 524,288 bytes at the same dimensions. Proof: `bun run test:remote-image` green before and after with identical PASS/FAIL lines, recorded.
6. **Size scan.** No tracked file under `test/`, `tests/`, `fixtures/`, `recordings/`, `snapshots/` in the leaf skill folders (`arch-create-analytics-config`, `design-bootstrap-image-slots`, `design-create-components`, `design-create-compositions`, `design-create-design-system`, `design-create-mockup`, `dev-build-astro`, `test-audit-design-impeccable`, `test-verify`) exceeds 524,288 bytes, test source files excluded: `git ls-files -z <dirs> | xargs -0 stat -c '%s %n' | awk '$1>524288'` filtered to those segments prints nothing. A file that cannot go under is reported (not hidden) with its reader.
7. **Docs (D18).** `git grep` `docs/`, the leaf skill folders and `.claude/README.md` for each cut script name and deleted runner path; fix a doc line that names one, in the same commit. Record the grep either way.
8. **Wiring check.** After the edits: `bun run framework:verify:cheap` passes (it holds the verify-alias and on-demand checks), run through `akrogon run-check`. A failure from your edits is yours to repair; a failure unrelated to the diff is reported with its log.
9. **Commits and trailers (D15).** Commit in the worktree (one or a few commits). Every deleted or modified path classified as a test file by `/home/ivan/Work/infra/akrogon/src/test-files.ts` (fixtures and runners under `test/`, `tests/`, `fixtures/` included; read the file for the exact rule) gets one `Test-Change: <exact path> <code or reason> — <citation>` trailer line in the commit that touches it, written by a python one-off from `git diff --cached --name-status`. One trailer per line, never wrapped. No `Co-Authored-By`.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/site-build-test-audit/plan.md` D11-D13, D12a, D15, D18 (binding detail).
- Verdict tables `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/site-build-test-audit/implementation/verdicts/U*.md` — `| scriptline:` annotations and `## runner:` sections.
- `package.json` verify lanes; `.claude/hooks/tests/verify-on-demand.txt`; the on-demand section of `.claude/hooks/tests/verify-aliases.test.ts`.
- `.claude/skills/dev-build-astro/scripts/verify-sitemap.js` (social-oversize case, `SOCIAL_MAX_BYTES`); `.claude/skills/dev-build-astro/test/remote-image/run.js`.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths: `package.json` script lines named above, `verify-on-demand.txt`, the delete-verdict runner files and their sole fixtures, orphan fixture folders, `verify-sitemap.js` social-oversize branch, the og-image file, hero.jpg, doc lines naming cut commands. `sharp` is a dependency.

## 5. Do-not, reasons and exceptions

- Never touch protected test files `dev-build-astro/test/lighthouse-floor.test.ts`, `section-reader.test.ts`, `test-verify/test/site-capture-reuse.test.ts`. No exception.
- Never edit a surviving test case or runner behavior beyond criterion 4 (wiring 2a: survivors stay as written). No exception.
- Never edit `test:script-execution-gate` or any script line owned by another leaf (a reader outside this leaf's list keeps the line). No exception.
- Never run any `git stash` subcommand (shared stash). Set work aside with WIP commits; before returning, squash to the commits you report (`git reset --soft <creation commit>` then commit).
- Never `pkill`/`killall`/pattern-kill; use `akrogon stop-run <run-id>`.
- Commands unattended: no prompts, no poll/sleep loops, slow runs once in the foreground with an adequate timeout; a harness denial is re-expressed in-grant or returned as a mismatch with the denial text verbatim; no env file paths on command lines. `test:remote-image:live` is never run.
- Run `akrogon run-check` with `--leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/site-build-test-audit`.
- Scope conflicts are mismatches with evidence; exception: a revised brief from A.
Reasons restated: protection, survivors as written, sibling ownership, shared stash, host-wide kills, unattended runs, no live calls.

## 6. Ordered steps

1. Install deps if missing: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Before-runs: `test:sitemap-shape`, `test:remote-image`, readers of fixture folders you plan to delete.
3. Runner dispositions and package.json edits (criteria 1-2), on-demand list.
4. Orphan fixtures (3). 5. og-image (4). 6. hero.jpg (5).
7. After-runs, size scan, doc grep, `framework:verify:cheap`.
8. Trailers, commit.

Advisory size: ~25-40 turns.

## 7. Commands

`bun run test:sitemap-shape`, `bun run test:remote-image`, `bun test --isolate ./<path>` for readers, `bun run framework:verify:cheap`, all through `akrogon run-check`. Never `akrogon verify`, never whole verify lanes other than cheap.

## 8. Done-when, evidence and report

Report: each package.json change (line, before, after, reason); runner dispositions (deleted or left, with the grep result); deleted fixtures with reader proof; og-image before/after comparison; hero.jpg sizes and run comparison; size-scan output; doc grep; cheap result; commit ids.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
