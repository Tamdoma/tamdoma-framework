# Brief: release-producer

## What
Delete `muse-audit.md` from the framework and from any tracked index that names it. Prove the producer's tracked blobs are line-ending clean: no indexed CRLF or mixed endings in any text file under the release paths (everything except `issues/`), empty and no-newline files accepted. If the check finds CRLF, renormalize exactly those files with `git add --renormalize -- <paths>` in a separate whitespace-only commit; if it finds none, record the evidenced no-op. (B: P1, P2) Leave `.github/workflows/release-branch.yml` unchanged. The architecture document change moves to snapshot-updater. (B: P4)

## Why
The snapshot updater makes consumer framework paths byte-identical to the release, so producer blobs must be the canonical bytes. `muse-audit.md` was temporary and becomes the first retired top-level path the updater removes.

## Done-criteria
1. `git ls-files --eol -z -- . ':(exclude)issues'` shows no entry whose index column is `i/crlf` or `i/mixed`. Output recorded in the implementation report, before and after any renormalization, with the no-op stated when nothing changed. (B: P2)
2. `muse-audit.md` is absent from the tracked tree; `git grep -n muse-audit -- . ':(exclude)issues'` returns nothing. (B: P3)
3. If a renormalization commit exists, `git diff -w --stat <parent> <that commit>` is empty; the deletion commit is verified separately by criterion 2. (B: P3)
4. `bun run hooks:verify` and `bun run contracts:verify` pass. Verification commands may read this checkout's own spec sentinel; the leaf's diff contains no path under the spec tree or `issues/`. (B: P5)

Credentials: none. Human-only prerequisites: none.
