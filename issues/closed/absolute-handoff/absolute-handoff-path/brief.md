# Brief: absolute-handoff-path

## What

`resolveRepoPath` in `.claude/hooks/infrastructure/handoff.ts` resolves an absolute path under `repoRoot()` or `rootSpecDir()`, matched on a directory boundary, to itself before the leading-slash repo join. Realpath containment then checks the root that matched, where today it checks `repoRoot()` only. Convention paths `/seo/...` and `/.spec/...` resolve as before. An OS-absolute path outside both roots still falls to the leading-slash join, which resolves to a missing file. The LESSONS.md line for `learnings/history/2026-10-29-seeded-handoff-path-must-be-repo-relative.md` is retired in the same diff.

## Why

`resolveRepoPath` treats every leading-slash path as repo-relative before its absolute branch, so an in-repo absolute path doubles (`<repo>/home/...`) and `parseHandoffFile` returns null. The handoff record silently disappears (#673). `batch-lane.ts` `emitHandoffs` prints absolute paths that `posttool-skill.ts`, `recheck-completion.ts` and `effort-evidence-reconcile.ts` take directly.

## Done-criteria

1. `parseHandoffFile` returns the same handoff for one file given as an absolute in-repo path, as a repo-relative path and as a slash-rooted convention path. Proof: own test, red before for the absolute spelling and green after.
2. With `TAMDOMA_TEST_SPEC_ROOT` set outside the repo, an absolute path under that spec root resolves to its file. Proof: own test.
3. A sibling-root prefix path (`/tmp/repo2/...` beside `/tmp/repo`) and a symlink that escapes the matched root both make `parseHandoffFile` return null. Proof: own test.
4. The LESSONS.md line for `2026-10-29-seeded-handoff-path-must-be-repo-relative` is removed, and that history file ends with `Applied <date> by .claude/hooks/infrastructure/handoff.ts (resolveRepoPath): in-repo absolute paths resolve to their file`, the same-diff form used in eed335d93c. Proof: the diff.
