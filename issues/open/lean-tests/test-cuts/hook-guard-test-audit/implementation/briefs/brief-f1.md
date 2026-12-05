# Unit brief F1: fixtures, wiring, runner, docs

`<leaf>` = `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-guard-test-audit`.

## 1. Goal

Finish the leaf's non-test surfaces after every deletion has landed: fixture orphans and trims in the two assigned folders (D12, brief A6), the `package.json` tokens of deleted files (D14), the runner `test-satellite-network-paths.ts` if verdicted for deletion (D15), and doc lines naming deleted files (D16). One commit with script-written trailers (D13).

## 2. Acceptance criteria

1. Orphans: (a) every fixture folder or file under `.claude/hooks/tests/fixtures/` whose only readers were test files or cases this leaf deleted (the leaf diff `git diff --name-status <AKROGON_BASE>...HEAD` shows the deletions; at planning-time known: `fixtures/motion-probe-judgment/` if `motion-probe-judgment.test.ts` is deleted) is deleted after `git grep` over the whole repo shows no other reader (design: the leaf owns "the fixtures they alone read"); (b) a tracked file in `.claude/hooks/tests/fixtures/context-delivery/` or `.claude/hooks/tests/fixtures/video-intake/` that no tracked file reads any more (`git grep` over the whole repo for its relative path, its basename and its folder name; read each hit) is deleted. Each folder's deletion run: every reader test file run before and after, green both times, same pass counts (junit), through run-check.
2. Trims: each of the three files over 512 KB is cut to the entries its readers use, so that it is at most 524,288 bytes:
   - `context-delivery/recordings/new-site/transcript.jsonl` (935,078 bytes),
   - `video-intake/recordings/quality-acceptable/child-transcript.jsonl` (626,877),
   - `video-intake/recordings/quality-degraded/child-transcript.jsonl` (673,701).
   Readers of the folders (from planning; recheck with `git grep`): `context-delivery.test.ts`, `context-delivery-recordings.test.ts`, `stop-refusal.test.ts`, `subagent-stop-handler.test.ts`, script `.claude/workflow/scripts/check-context-acceptance.ts`; `video-intake-recordings.test.ts`, `media-intake-spine.test.ts`, script `.claude/workflow/scripts/record-mockup-video.ts`, capture script `video-intake/scripts/record.ts`. Every reader test: same passes, same failures (none), same `expect` counts before and after. Get expect counts from junit `assertions` attributes. Each reader script that consumes the file in a non-capture mode: same output before and after (diff of its output, if it has a check mode that reads committed data; if it only records live, say so and skip). Recording stamps (`meta.json`, `README.md`, `recordings.json`) are not hand-edited, unless a stamp lists a byte size or hash of the trimmed file that a reader checks; then the reader decides, and you report it.
   - Also check whether any stamp or test pins the trimmed file's hash or line count. If trimming would break a reader whose only reader-side fix is editing a test, do not trim that file: report it with its reader for `verify-root-collapse` (fixtures 3a exception list) if that reader waits for lean-walk-control or N1, else as an open limitation.
3. Size scan green: `git ls-files -z .claude/hooks/tests/fixtures/context-delivery .claude/hooks/tests/fixtures/video-intake | xargs -0 stat -c '%s %n' | awk '$1>524288{print; bad=1} END{exit bad}'` exits 0 (run-check), or every remaining line is reported under criterion 2's exception.
4. Wiring (D14): if `.claude/hooks/tests/blueprint-resolution.test.ts` is deleted, remove only its path token from `test:wiring-checks` and its `--path-ignore-patterns=…` token from `hooks:selftest`. Then confirm no `package.json` script names a deleted file: `git grep -n` each deleted basename in `package.json`. Do not edit `.claude/hooks/selftest-timings.json`.
5. Runner (D15): if `t2-u6.md` gives `.claude/hooks/tests/test-satellite-network-paths.ts` a delete verdict, and `git grep` shows no reader outside its own script line, delete the file, its `test:satellite-network-paths` script and its token in `framework:verify:rest-a`. If verdicted `KEEP`, change nothing.
6. Docs (D16): for each deleted test file, `git grep -n <basename> -- '*.md' ':!issues' ':!learnings'`; edit only lines that name a deleted file (candidates: `.claude/docs/validation.md`, `.claude/skills/_template/SKILL.md`, `.claude/skills/meta-create-skill/kit/partitioned-skill-template.md`, `.claude/skills/meta-create-skill/subroutines/phases/whole-skill-default.md`, `.claude/hooks/tests/fixtures/audit-phase-inputs/ia.md`). Keep sentences true; drop the reference rather than invent text.
7. One commit `chore(lean-tests): hook-guard-test-audit F1 — fixtures, wiring and docs after the audit`. Stage, run `python3 <leaf>/implementation/hgta-trailers.py F1 "<fixture trim, readers unchanged | orphan fixture, no reader>" <leaf>/implementation/verdicts/*.md` and paste the output as the final trailer block. If paths need different reasons, run it once per reason with only those paths staged and combine the lines, one per path.

## 3. Read-first list

- `<leaf>/plan.md`: D12-D16, N4, N5.
- `<leaf>/implementation/verdicts/*.md`, especially `t2-u2.md` (fixture files each case reads).
- The reader test files and scripts above. `.claude/hooks/tests/fixtures/video-intake/README.md` and `.../context-delivery/recordings/recordings.json`.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Files and ownership

You own: the two fixture folders, `package.json` tokens per criteria 4-5, `test-satellite-network-paths.ts` per criterion 5, doc lines per criterion 6. Nothing else; never a test file. Wave 7, alone, after every executor. Worktree: `/home/ivan/.akrogon/worktrees/framework/hook-guard-test-audit-u16`, created at commit CREATED_AT.

## 5. Do-not, reasons and exceptions

- No test file edits, including readers in other leaves. Reason: tests are locked and those files belong to other leaves. Exception: none; a reader needing a test edit means the file is not trimmed (criterion 2).
- Do not trim `media-intake-spine` inputs it reads (`verdict.json`); it is a kept spine. Reason: protected spine. No exception.
- Never `git stash` (shared stash). WIP commits, then `git reset --soft <creation commit>` and one returned commit.
- Unattended commands only, no kills by pattern, no agents. `waiting for … land` is another leaf's lock: wait.
- Exception for scope changes: a revised brief from A.

## 6. Ordered steps

1. Recheck readers of both folders with `git grep`. Run each reader test once (junit) as baseline.
2. Orphans: find and delete, rerun readers.
3. Trims: for each big file, read how readers parse it, cut to what they use, rerun readers and compare.
4. Size scan.
5. Wiring, runner, docs.
6. Stage, trailers, commit, report.

Advisory size: under 40 turns.

## 7. Commands

From your worktree, all through `akrogon run-check --name f1-<label> -- …`:
- reader runs: `bun test --isolate ./<path> --reporter=junit --reporter-outfile=$TMPDIR/f1-<short>-<before|after>.xml`
- size scan in criterion 3.

## 8. Done-when, evidence and report

Changed files and reasons: <commit id; files deleted, trimmed (bytes before and after), package.json and doc edits>
Tests run: <check citations; reader pass and assertion counts before and after>
Known limitations: <files not trimmed and their readers, or none>
Unverified criteria: <criterion and why, or none>
