# Map A: output-path-guards

Destination: skill outputs land inside the spec tree where the next reader looks, and Bash writes to skill output paths reach the same verdict as Write.

## Forks

### F1 Content-quality report dir (seed 28)
Evidence: `content-quality-core.ts:99-106` splits the absolute content root on `/` and calls `join(...segments)`, which drops the empty first segment and yields a repo-relative `home/...` path. `outputs.report_dir` bypasses the bug when present (line 100). Options: (a) fix the derivation by taking the workspace root as a substring and joining from it, plus a regression test with an absolute root; (b) make `report_dir` a required output and delete the derivation. Recommend (a): the derivation is what the blueprint handoff relies on today and the fix is one line. Pitfall: the same split-then-join shape may exist in sibling scripts under test-content-quality/scripts; grep before closing.

### F2 Bash mutation classifier gaps (seed 31)
Evidence: `classify-spec-bash-mutation.ts:62` `MUTATION_COMMANDS = ['tee','cp','mv']`; line 873 returns ALLOW when `.spec/` is absent from the command text; parenthesised segments fail `simpleCommand`; no `cd` tracking. The hook receives no working-directory context beyond `process.cwd()`. Three sub-questions: (Q1) which in-place editors join the recognized set (`sed -i`, `perl -pi`, `ed`, `truncate`, `install`, `sort -o`, `tee` already); (Q2) how `cd` is handled: track `cd <path>` within a segment chain and resolve later relative targets against it, or refuse any chain that `cd`s into the spec tree and then writes; (Q3) grouping: strip leading `(`/`{` before `simpleCommand` and route an unparseable segment that touches a guarded tree to the existing unresolved-mutation backstop. Recommend Q1 the named set with a test per editor; Q2 track `cd` per chain (refusing all `cd` into the spec tree would block legitimate read-only chains); Q3 as stated. Pitfall: text-signal early return at 873 is a performance guard for every Bash call; replace it with a cheap signal that also matches a `cd` into the spec tree rather than removing it.

### F3 Impeccable audit artifact paths (seed 33)
Evidence: qa lane `validate-spec-path.ts:159-169` accepts only `<date>-<task>.md` and `.gitkeep`; JSON is accepted only for handoffs, hook state, checksums and browser runs. The skill writes `<run_root>/impeccable-audit.{json,md}` (SKILL.md:29-31,112); `run_root` is defined by no blueprint (grep over .claude yaml/json found none); consumers read the file by name (`design-create-mockup/…/visual-validation.md:105-106`). Options: (a) model a per-run directory in the qa lane: `qa/<category>/<YYYY-MM-DD>-<task>/impeccable-audit.{json,md}` and define run_root as exactly that directory in the skill and its callers; (b) change the skill to write `qa/<category>/<date>-<task>-audit.md` only and embed the JSON. Recommend (a): the two downstream validators read the JSON by name, and a run directory is what the existing browser-automation lane already does. Pitfall: the declared-output window authorizes writes beneath run_root, so run_root must be the run directory itself, not its parent.

## Pitfalls
- F2 touches the guard every Bash call passes; the fixture suite `classify-spec-bash-mutation` must keep every existing ALLOW case.
- F3 changes a lane; the root-scope twin at lines 271-281 must change the same way.

## Off route
- Seed 32 (stale windows) is fixed by SubagentStop completion; a stricter per-path window is a new intake if wanted.
- The harness's Bash permission prompts.
