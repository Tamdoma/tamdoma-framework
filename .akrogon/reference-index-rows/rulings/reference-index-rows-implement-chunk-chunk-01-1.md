# Ruling: implementation-diff acceptance pathset

question: `.akrogon/reference-index-rows/questions/reference-index-rows-implement-chunk-chunk-01-1.md`
item: reference-index-rows
chunk: chunk-01
step: implement-chunk-chunk-01--advice
date: 2026-09-05

## Answer

Option 1. Amend the acceptance command to exclude the whole item directory `.akrogon/reference-index-rows/`, then assert that the only remaining path in the diff against the merge base is `.claude/docs/reference-index.md`.

The command in `chunk-01.md` `## Verification` becomes:

```
test "$(git --no-pager diff --name-only "$(git merge-base main HEAD)" -- . ':!.akrogon/reference-index-rows/')" = '.claude/docs/reference-index.md'
```

The owned write scope does not change. `.claude/docs/reference-index.md` stays the only implementation path the chunk writes.

## Reasons

1. The plan already scopes this check to implementation paths, not to every path. Chunk acceptance A7 reads "The implementation diff against its merge base contains `.claude/docs/reference-index.md` and no other implementation path." The item contract files are not implementation paths. The literal command in `## Verification` under-implements its own acceptance criterion by excluding one file, `chunk-01.md`, instead of the item directory that file sits in.

2. The plan requires more item-directory commits after this chunk, so a check that fails on any item-directory path contradicts the plan it is meant to enforce. `chunk-01.md` `## Must not change` says "The chunk's `## Completion` section is filled only when implementation lands", which is a further write to `.akrogon/reference-index-rows/chunk-01.md`. The question record and this ruling are also committed under that directory. A directory-level exclusion is the only form of the check that survives its own required writes.

3. Option 2 is refused because it destroys state the plan treats as established. `design.md` `### Grounding verified at creation` records the item's grounding against revision `587b98de`, and `## Binding decisions, verbatim` records the operator locks. Rewriting history to uncommit `brief.md` and `design.md` discards the committed item contract to satisfy a command whose own acceptance criterion never asked for it.

4. Option 3 is refused because nothing is actually blocked. The exact check's intent is stated unambiguously in A7 and in `design.md` `### Exclusions`: "No path outside `.claude/docs/reference-index.md` is written." That condition holds on this branch right now. Parking the chunk on a pathset expression defect converts a one-token command fix into a stall.

5. The narrower reading of `brief.md` done-criterion 7, "lists `.claude/docs/reference-index.md` and no other path", is not the controlling text. It is the brief's shorthand for the same condition that `chunk-01.md` A7 states precisely, and the chunk file is the execution contract for this step. Read literally against a branch that must carry its own packet, brief criterion 7 is unsatisfiable by construction.

## Plan text it follows from

- `.akrogon/reference-index-rows/chunk-01.md` `## Acceptance criteria`: "A7. The implementation diff against its merge base contains `.claude/docs/reference-index.md` and no other implementation path."
- `.akrogon/reference-index-rows/chunk-01.md` `## Owned paths`: "write: `.claude/docs/reference-index.md` only, for these five row edits"
- `.akrogon/reference-index-rows/chunk-01.md` `## Must not change`: "The chunk's `## Completion` section is filled only when implementation lands."
- `.akrogon/reference-index-rows/design.md` `### Exclusions`: "No path outside `.claude/docs/reference-index.md` is written."
- `.akrogon/reference-index-rows/brief.md` `## Done-criteria` 7: "`git --no-pager diff --name-only` against the merge base lists `.claude/docs/reference-index.md` and no other path."

## Verified state at ruling

Merge base `main`..`HEAD` is `587b98de`. `git --no-pager diff --name-only 587b98de -- .` lists:

```
.akrogon/reference-index-rows/brief.md
.akrogon/reference-index-rows/chunk-01.md
.akrogon/reference-index-rows/design.md
.akrogon/reference-index-rows/questions/reference-index-rows-implement-chunk-chunk-01-1.md
.claude/docs/reference-index.md
```

Every path except `.claude/docs/reference-index.md` is under `.akrogon/reference-index-rows/`, so the amended command's expected value is met.

spend: total=546722 tokens (input=24, cache-write=49948, cache-read=493703, output=3047), harness=Claude Code, field=message.usage summed over assistant messages in the session transcript `~/.claude/projects/-home-ivan-Work-infra-akrogon-repos-framework-issues-worktrees-reference-index-rows/e62ef9a4-9e05-432d-ad40-2ad87395ba5f.jsonl`. The harness records no cost field for this session, so no USD figure exists to report. Model claude-opus-5[1m], session e62ef9a4-9e05-432d-ad40-2ad87395ba5f, role=advice, seat=framework-consultant-0, attempt 1.
