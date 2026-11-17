# 2026-09-14: generate-checksums.ts emits directory-walk order, not sorted order

## Case

`typed-parallel-validation` review (slot A): regenerating `.claude/hooks/checksums.json` after the leaf's edits produced a diff that moved six pre-existing entries (`infrastructure/gates.ts`, `hook-state*.ts`, `extension-registry.ts`, `blueprint-resolution.ts`, `tests/gates.test.ts`, `tests/extension-verify-gates.test.ts`, `tests/blueprint-resolution.test.ts`) to new positions, in addition to the three touched files.

## Evidence

- `generate-checksums.ts` builds `checksums.files` by iterating `getTsFiles(HOOKS_ROOT)`, which is `fs.readdirSync` recursion order — per-directory alphabetical, not globally sorted.
- Base `checksums.json` already had out-of-order entries (files added by earlier leaves landed at the end of their directory's walk); the new run re-walked the tree and emitted them in walk position.
- Nothing consumes the file's ordering: the runtime integrity registry is `.spec/checksums.json` via `checksum-utils.ts`; `.claude/hooks/checksums.json` is a manifest only.

## Learning

A `checksums.json` diff that reorders untouched entries is generator noise, not tampering or a missed file — verify by recomputing the SHA-256 of the touched files against the recorded hashes. If review signal matters, the fix is sorting `files` keys in the generator, not hand-editing the JSON.

Applied 2026-11-17 by 70cb76dfcc: removed generate-checksums.ts and the hooks checksums manifest
