# Brief: ignored-path-reader

## What

`checkout-guard-shared.ts` gains one pure parser of `git status --porcelain=v1 -z` output that returns `{ xy, relPath }` rows and consumes a rename or copy row's source field. `readPorcelain` in `run-with-checkout-guard.ts` and `snapshotIgnoredEntries` both use it. `snapshotIgnoredEntries` runs `git status --porcelain=v1 -z --ignored`, so ignored names with spaces or other quoted bytes reach `lstat` as-is, and it throws when git fails instead of returning an empty set.

## Why

Tamdoma/tamdoma-framework#356: `hooks:verify` failed at `hooks:selftest` with `ENOENT ... lstat '<root>/".temp/Dr. Joon Lee Headshot.jpg"'` because `snapshotIgnoredEntries` read porcelain without `-z` and git quoted the path. The sibling reader already used `-z`; the defect came from two copies of one reader. An empty set on git failure lets a guard compare two empty sets and pass with its sensor off.

## Done-criteria

1. In a git repo whose root path contains a space and which holds pre-existing ignored files that git lists individually, named with a space, a tab and a non-ASCII character, the checkout guard and the root-state guard with `--check-scratch` each run a child that changes nothing and exit 0. Proven by the leaf's own guard tests, red on the base.
2. In the same repo, a child that creates an ignored file named with a space makes each guard exit non-zero with a message naming that file's path.
3. With a staged rename whose source file name begins `!! `, the checkout guard and the root-state guard with `--check-scratch` each pass a child that changes nothing, so the rename's source field never enters the ignored snapshot. (B,C)
4. When `git status` or `git rev-parse --show-toplevel` fails for the ignored snapshot, including a cwd that is not a git repo, the root-state guard with `--check-scratch` exits non-zero before running the child, naming the git command and its error.
