# Path-guard regexes must run on `..`-resolved paths

Date: 2026-09-19
Leaf: bash-output-allowlist (review-A F1)

## Case

`isGuardedPath` regex-tested the string `normalizePath` returns, but `normalizePath` (`validate-spec-path.ts:394`) only strips the repo root and slices at `.spec/` — it never collapses `..`. A token spelling `.spec/admin/../admin/deliverables/x.md` failed the guarded regex while resolving at runtime to `.spec/admin/deliverables/x.md`, a guarded path. The command was classified unguarded, so the allow-list never ran and `sed -i`/`perl -pi`/`truncate`/`install` wrote into a skill output tree — the exact class the leaf exists to close.

## Evidence

```
sed -i 's/a/a/' .spec/admin/../admin/deliverables/x.md   → {"allowed":true}   # resolves into guarded tree
perl -pi -e 's/a/a/' .spec/admin/../admin/deliverables/x.md → {"allowed":true}
```

`cd` targets did not share the hole because `effectiveCwdChain` runs them through `path.join`, which resolves `..` — the same bypass, present in one path leg and absent in the other, is what made it easy to miss.

## Learning

Any guard that pattern-matches a normalized path must normalize `.`/`..` first (`path.posix.normalize`), on every leg that produces the path — direct tokens, cwd-joined tokens, and the hook `cwd` itself. A guard on an unresolved string is a guard on attacker-chosen spelling, not on the file that will be written.
