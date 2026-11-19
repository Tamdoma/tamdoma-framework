# Brief 4: U4, fixture regeneration (D11)

## 1. Goal

Regenerate the three recorded ia-spine page plans with the new stamp, then re-cut the five plan copies that later stages replay on:
- `evidence/<case>/scope.yaml` for buffalo, national and ecommerce
- `wireframes/buffalo/inputs/scope.yaml`
- `wireframes/buffalo/inputs/scope-first.yaml`

The README's hand edits are reapplied, and the README notes that the plan is stamped. Decision D11 is in `/home/ivan/Work/infra/tamdoma/framework/issues/open/page-plan-carries-identity/page-plan-carries-identity/plan.md`. U1 (already on this worktree's base) added `.claude/skills/arch-create-ia/scripts/stamp-page-plan.ts --ia <ia.md> --plan <page-plan.yaml>`. It rewrites the plan in place, adding `name`, `type`, `page_type`, `keyword` and `tree_parent` to each entry.

All paths below are under `.claude/hooks/tests/fixtures/ia-spine/`.

## 2. Numbered acceptance criteria

1. `ia/{buffalo,national,ecommerce}/run/page-plan.yaml` is each the output of `bun .claude/skills/arch-create-ia/scripts/stamp-page-plan.ts --ia ia/<case>/run/ia.md --plan ia/<case>/run/page-plan.yaml`, run once on the committed file. Rerunning the stamp leaves the bytes unchanged.
2. `evidence/{buffalo,national,ecommerce}/scope.yaml` is each written by `bun .claude/hooks/tests/fixtures/ia-spine/scripts/cut-scope.ts --case <case>`.
3. `wireframes/buffalo/inputs/scope.yaml` is the new `evidence/buffalo/scope.yaml` with the hand edit applied: the `/locations/buffalo-ny` entry's `locks` becomes `[Wasp removal service, Termite control service]`. Before the change, `git diff <base> -- evidence/buffalo/scope.yaml wireframes/buffalo/inputs/scope.yaml` shows this is the only difference. Confirm that on the base first.
4. `wireframes/buffalo/inputs/scope-first.yaml` is that `scope.yaml` without the `/cockroaches` and `/cockroaches/buffalo-ny` entries.
5. Criteria 3 and 4 are written with js-yaml `dump(value, { lineWidth: -1, noRefs: true })`, the same options cut-scope uses. Write them with a throwaway script in `$TMPDIR` and delete it afterwards. Commit no script.
6. `README.md` Stage 4: the "Run files are byte for byte" line gets an exception. `run/page-plan.yaml` is the session's plan stamped by `.claude/skills/arch-create-ia/scripts/stamp-page-plan.ts`. A change to the stamp alone reruns the stamp and `scripts/cut-scope.ts`, then reapplies the `wireframes/buffalo/inputs/` edits, with no re-record. Keep it to one or two sentences. Name the recut in the Stage 5 or Stage 6 lines only if they would otherwise be wrong.
7. `bun test ./.claude/hooks/tests/page-identity.test.ts -t "pci-c1"` passes. `-t "pci-c2"` passes too, now that the recorded plans are stamped.

## 3. Read-first list

- `.claude/hooks/tests/fixtures/ia-spine/README.md` Stage 4 (`:75-113`), Stage 5 (`:114`) and Stage 6 (`:146-168`).
- `.claude/hooks/tests/fixtures/ia-spine/scripts/cut-scope.ts`.
- `.claude/hooks/tests/page-identity.test.ts`, the `[pci-c1]` describe block. It is the acceptance test, locked.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths, all under `.claude/hooks/tests/fixtures/ia-spine/`:
- `ia/{buffalo,national,ecommerce}/run/page-plan.yaml`
- `evidence/{buffalo,national,ecommerce}/scope.yaml`
- `wireframes/buffalo/inputs/{scope.yaml,scope-first.yaml}`
- `README.md`

Shared test resource: the ia-spine fixtures. Prerequisites: U1 has landed. Worktree created at commit: `2933f5962ebf2324405dac088bc657b1934e495e` (worktree `/home/ivan/.akrogon/worktrees/framework/page-plan-carries-identity-u4`).

Do not touch the recorded copies under `wireframes/*/run/` or `wireframes/buffalo/first/`. They are session outputs.

## 5. Do-not, reasons and exceptions

- Do not edit any test file, product script or the `session/` captures. Tests are locked, scripts belong to U1 and U2, and captures are recordings.
- Do not hand-edit `ia/<case>/run/page-plan.yaml`. Only the stamp writes it, so the fixture is the real output.
- The full ia-spine suite will be red until U2 lands. U2 moves plan-units off `--ia` and stamps the test's hand-built plans. Report which ia-spine tests are red, but do not fix them. Run it once for information: `akrogon run-check --name u4-ia-spine -- bun test ./.claude/hooks/tests/ia-spine.test.ts`.
- If pci-c1 is red for a reason in the stamp's output format, return a mismatch with the diff. Do not patch the fixture.
- Never run any `git stash` subcommand, because every worktree shares one stash. To set work aside, make a WIP commit. Before returning, `git reset --soft <creation commit>` and make one commit for the unit.
- Reasons and exceptions: the fixtures must be the real stamp output, and other files belong to other units. The exception is a revised brief from A. The stash ban has no exception.

## 6. Ordered steps

1. Install, then confirm criterion 3's base difference.
2. Stamp the three plans (criterion 1). Run the stamp a second time and confirm `git diff` shows no change from the second run.
3. Run cut-scope for the three cases (criterion 2).
4. Rebuild the two wireframe inputs (criteria 3, 4, 5).
5. Write the README note (criterion 6).
6. Run pci-c1 and pci-c2 (criterion 7) and the informational ia-spine run, then make one commit.

Advisory size: 9 files, under 20 turns.

## 7. Commands

Install first: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.

- `akrogon run-check --name u4-c1 -- bun test ./.claude/hooks/tests/page-identity.test.ts -t "pci-c1"`
- `akrogon run-check --name u4-c2 -- bun test ./.claude/hooks/tests/page-identity.test.ts -t "pci-c2"`
- `akrogon run-check --name u4-ia-spine -- bun test ./.claude/hooks/tests/ia-spine.test.ts` (informational)

## 8. Done-when, evidence and report

All criteria above are met. Paste the `check <label>: <exit> <path>` lines and short excerpts. List the ia-spine failures by test title, with the first error line of each. The commit message has no co-author line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
