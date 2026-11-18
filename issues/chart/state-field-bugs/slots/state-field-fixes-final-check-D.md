# Final-shape check D: state-field-fixes, round 1

Three problems. All other [corrected] lines hold against the code I read.

## P1 · Q5 line "under `repoRoot()` or `rootSpecDir()` ... then the existing realpath containment applies" conflicts with itself

The existing containment in `resolveRepoPath` (.claude/hooks/infrastructure/handoff.ts, the `path.isAbsolute` branch) compares only against `fs.realpathSync(repoRoot())`. `rootSpecDir()` returns `path.resolve(TAMDOMA_TEST_SPEC_ROOT)` when the override is set (`specBaseDir` in .claude/skills/_shared/libraries/repo-paths/index.ts), which can sit outside the repo. An absolute path under an overridden spec root would match the new branch and then fail the existing containment, returning null. The "spec-root override" test in the same section would fail as written.

Correction: containment checks the root that matched (repo root or spec root), not the repo root alone.

## P2 · Q4 "both reads in `verification-gates.ts`" leaves a third reader of the key, against the proof line

The proof requires that a non-batch completion "writes and reads no store". `manifestDirForRecords` in .claude/workflow/scripts/advance-phase.ts takes the first non-repair record with any string `inputs.manifest_path` as the manifest dir "for evaluator reads", and `unitsProvenComplete` reads the store there. After a spider run the crawl folder is still picked as the evaluator dir at phase close.

It writes nothing, so the seed's harm is gone without it. The trap is that an implementer proves "no read" at the hook and misses this path. Correction: either name `manifestDirForRecords` as a third user of the predicate, or narrow the proof line to "no write, and no read in the completion hook and gates".

`manifest-enforcement.ts` (enforcement/rules) also reads the key, but only together with `inputs.unit_id`. No change needed there.

## P3 · Q2 "the shared body-hash helper lives under `_shared/libraries/`" needs the existing helper named

Two body-hash computations exist at head:

- `pageBodySha256(pagePath)` in .claude/skills/write-satellite-content/scripts/content-weaver-contract.ts, used by `pageHash` in prepare-briefs.ts.
- `sha256(finalBody)` in assemble-page.ts, which writes `generation.body_sha256`.

The line does not say which one moves. A new third helper would break the "no second hash convention" point from the merged notes. Correction: the leaf moves `pageBodySha256` to `_shared/libraries/` and its first test proves it equals the stamp `assemble-page.ts` writes for the same page. If they differ, the stamp's computation is the one to share.

content-weaver-contract.ts is a write-satellite-content script. Check at plan time that the open `satellite-spread-copy` leaf does not edit it.
