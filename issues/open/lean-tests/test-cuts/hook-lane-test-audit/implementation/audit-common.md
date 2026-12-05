# Shared audit instructions: hook-lane-test-audit

This file is part of every audit and objection unit brief. It copies plan decisions D4, D5, D6, D9, D11 and D12 of the leaf plan. `<leaf>` = `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-lane-test-audit`. Read `<leaf>/plan.md` before starting.

## Verdict rules (binding)

Every test case of every owned file gets exactly one verdict row with a code and one non-blank line of reason. Codes:

- `DUP`: duplicate of a named test. Delete.
- `CAUGHT`: a kept end-to-end test catches the same defect. Delete.
- `TEXT`: every assert in the case reads framework source, docs, instruction Markdown or prompt text as strings (product source included) and checks wording or shape. A text assert inside a behavior case does not make the case `TEXT`. Delete.
- `GONE`: tests a product part that no longer exists. Delete.
- `NOFAIL`: no product change can turn the case red on the live contract. A case that is red or broken because its harness drifted is NOT `NOFAIL`: verdict `KEEP` and say in the reason that the harness is wrong. Delete.
- `KEEP`: keep. The reason names the outcome the case guards.

The operator's words for this leaf family: "focus on removing garbage". A case guarding nothing real gets a delete verdict, not a weak `KEEP`.

A case guarding a real past regression is `KEEP`, even when a plant shows another test also catches it. For every case you consider deleting, find its introducing commit and any fix commit or issue it names: `git log --follow --format='%h %ad %s' --date=short -- <file>`, `git log -S '<distinctive title words>' --oneline -- <file>`, then `git show <commit>`. A case written with or after a product fix for a recorded failure (a commit message naming a bug, review finding F<n>, a regression, a rescue, an issue number) guards a regression. Record what you found in `| regression: <commit and one line, or none found>`. The merged sibling leaf satellite-render-test-audit had five deletes restored in review for exactly this.

`DUP`/`CAUGHT` premises are checked against the real inputs (same seeds, same config, same code path), never assumed.

Walk-control hook tests (whose subject is phase walking, dispatch completion, unit outcomes, walk-control replays under `fixtures/unit-outcome/`) wait for lean-walk-control: verdict `KEEP` with reason "waits for lean-walk-control: <outcome>".

## Protected (D9), `KEEP` rows only, never edited

- `.claude/hooks/tests/batch-scripts.test.ts`, `gate-repairs-adapter.test.ts`, `review-copy-edit.test.ts` (C: caught a real defect).
- `.claude/hooks/tests/fixture-weave-recorder-repair.test.ts` (R and C): only unit R1 may change its recorded cause-fix lines.
- Hygiene cases holding runner second runs: `scratch-root-inventory.test.ts` cases `coverage fixture drivers leave no .tmp or generated files inside the committed fixture trees` and `script-execution gate self-test writes no report files under the committed fixture tree`, and `scratch-writer-isolation.test.ts`'s writer-loop case (`writer.name + ' routes scratch through os.tmpdir()' + …`).
- Never edit `.claude/workflow/scripts/lib/session-trace.ts`, `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts`, `.claude/hooks/tests/fixtures/ia-spine/scripts/capture-seo-planning.ts`.

## Catchers (D11)

A `DUP`/`CAUGHT` row may cite as catcher only:
- a case in the same file,
- a file in your own unit that you verdict `KEEP` for the cited case,
- a protected file or hygiene case above,
- a kept spine or kept end-to-end test owned by a kept-spine leaf (for example `.claude/hooks/tests/*-spine.test.ts`).

Never cite an unprotected file in another unit. That unit may delete it and break your proof.

## Risk areas (A2)

Mark a case `| risk: <area>` when it guards login and access, money and spend, data loss, or an outside service. Judge per case. Candidates: `site-media-publisher`, `republish` (outside service, data loss); `csp-compiler`, `csp-effective-policy` (access: served security headers); `photo-intake-optimizer`, `video-intake-optimizer`, `fixture-install`, `scratch-root-inventory`, `scratch-writer-isolation` (data loss); `test:cf-domain-purchase:fixtures` (money and spend).

Any delete with `risk:` needs a plant where the candidate goes red AND the catcher goes red. A risk-area case that no plant can turn red CANNOT be deleted. Keep it. `NOFAIL` with `risk:` is never a valid delete.

## Record format (exact, checked by `<leaf>/implementation/hlta-records.py`)

Your file: `<leaf>/implementation/verdicts/<unit>.md` (lower case, e.g. `u3.md`).

Print each owned file's case titles: `python3 <leaf>/implementation/hlta-records.py --inventory <repo path>`. Copy each printed title (after `- case: `) exactly into a verdict row. Computed titles print as their normalized source expression; copy that. Two cases with the same printed title get two rows.

```markdown
## file: .claude/hooks/tests/example.test.ts | resources: spawn
- verdict: exact test title one | code: KEEP | reason: guards that a traversal path is refused before any write | regression: 1a2b3c4d fix(path): refuse ../ (review F2)
- verdict: exact test title two | code: DUP | reason: same refusal through the same function and input as case one; plant removes the check in resolveSafe | catcher: .claude/hooks/tests/example.test.ts exact test title one | plant: implementation/check-plant-u3-example-1-candidate-….log implementation/check-plant-u3-example-1-catcher-….log implementation/check-plant-u3-example-1-control-….log | regression: none found
- verdict: exact test title three | code: TEXT | reason: reads SKILL.md as a string and matches one heading | regression: none found
```

- Header: `## file: <repo path>`, optional ` | resources: browser|server|build|spawn` for tests that start one. Runner rows (unit U2 only): `## runner: <package.json script name>` with one row titled `whole runner`.
- Optional fields on the row line: `| catcher: <path> <case title>`, `| risk: <area>`, `| plant: <log paths>`, `| regression: <…>`, `| fix: <one line>`. Never put a `|` inside field text.
- The objection units append `| objection: … | answer: …` later, and the `- objection: … | answer: …` line for all-keep files. You do not.
- Self-check before returning: copy your file alone into a temp dir and run `python3 <leaf>/implementation/hlta-records.py <tempdir>`. It reports "no section" for other units' files. Every other error for your sections must be gone except "delete without objection and answer" and "all-keep section without objection and answer", which the objection pass fills.

## Plant procedure (D6, binding)

1. One scratch per unit, from committed HEAD only: `mkdir -p <scratch> && git -C <your worktree> archive HEAD | tar -x -C <scratch> && ln -s <your worktree>/node_modules <scratch>/node_modules && cd <scratch> && git init -q && git add -A && git -c user.email=w@w -c user.name=w commit -qm base`. Scratch root: `/home/ivan/.akrogon/scratch-hlta-<unit>`.
2. Pick a REAL defect in the product source or input the deletion candidate exercises. Name it in the row's reason.
3. Apply it as an uncommitted edit in the scratch. Then, from your worktree:
   - candidate: `akrogon run-check --name plant-<unit>-<file>-<n>-candidate -- sh -c 'cd <scratch> && env -u NODE_ENV bun test --isolate ./<path> -t "<title regex>"'`, must exit non-zero;
   - catcher: same with `-catcher` and the catcher's path and title, must exit non-zero;
   - revert (`git checkout -- . && git clean -fdq` in the scratch), then control: the candidate command with `-control`, must exit 0.
   For a runner row, the candidate is `sh -c 'cd <scratch> && env -u NODE_ENV bun run <script>'`.
4. If the candidate stays green, it may not be deleted as `DUP`/`CAUGHT`. Re-judge it. If the catcher stays green while the candidate is red, the redundancy claim is false: `KEEP`.
5. `TEXT`/`GONE`/`NOFAIL` deletes need no plant unless `risk:` applies.
6. Never fake a plant. A plant you cannot run is not done: keep the case.

## Lessons that bind you

- `bun test` file args need `./` or they filter by name and run nothing green.
- Strip `NODE_ENV` in plant runs (`env -u NODE_ENV`).
- Multi-file `bun test` failures with no cause can be the CLAUDE_PROJECT_DIR load-order race. Rerun the single file with `--isolate` before judging.
- Read child per-case results from `--reporter=junit --reporter-outfile=<tmp>`, never console lines.
- Never any `git stash` subcommand.

## Do-not, reasons and exceptions

- Do not edit, delete or commit any test, fixture, product source or `package.json`. Audit only (R1's brief has its own exception). Reason: verdicts must pass objection review before deletion. Exception: a revised brief from A.
- Do not change scope or interfaces. Return a mismatch with evidence. Exception: a revised brief from A.
- Run commands unattended: nothing waits on a human; no poll or sleep loop; a slow command runs once in the foreground with the tool timeout above its run time. Re-express a harness denial inside the same grant (simpler command, configured runner, read/edit tools), never around a secret or rule; if nothing works, return a mismatch with the denial text verbatim. Name no env file path on a command line; an undeclared value you need is a mismatch. Reason: no human answers. No exception.
- Never stop a process by pattern (`pkill -f`, `killall`, `pgrep | xargs kill`). Use `akrogon stop-run <run-id>`. Reason: patterns hit other leaves' runs.
- Never `git stash`. Reason: one stash is shared by every worktree. To set work aside, commit a WIP commit.
- Never `akrogon verify` or the full suite. Those are A's.
- Do not start other agents.
- A `run-check` may print `waiting for <repo>/<leaf> land`: another leaf's land lock. Wait it out (foreground, long timeout). It is not a failure.
- If the Write/Edit tool is blocked by a project hook for paths under `<leaf>`, write the file with a shell heredoc or a short python script instead.

## Working environment

- Your worktree is a detached copy of the leaf HEAD. If `node_modules` is missing: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
- Every cited run goes through `akrogon run-check --name <label> -- <cmd>`, run from your worktree. Cite the printed `check <label>: <exit> <path>` line. Read logs back with `akrogon log <path>`.
- Baseline each owned file once: `akrogon run-check --name <unit>-base-<short> -- env -u NODE_ENV bun test --isolate ./<path>`.
- `akrogon flaky` lists rescued test titles. If one of your titles appears, say so in its reason.
- Delete your scratch root before returning.

## Report (your final message)

```
Changed files and reasons: <verdict file path; R1 also its commit>
Tests run: <check citations>
Known limitations: <anything incomplete>
Unverified criteria: <criterion and why, or none>
```

Plus verdict counts per code per file, and which files are whole-file delete, partial or all-keep.
