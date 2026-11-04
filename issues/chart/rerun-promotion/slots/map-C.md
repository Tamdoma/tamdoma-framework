# Map C: rerun-promotion (#541)

Read 2026-11-04. Destination source `shared-promotion.ts` is byte-identical to the consumer's release 2b0ad8e4; `posttool-core.ts` differs only in blueprint-identity and gate fields. The reported paths are live.

## 1. Material forks

F1. What a passing re-run does when the shared root exists with a record naming this local root.
- O1a (pick): replace. If the local root holds output (any entry other than `promotion.yaml` and `promoted-to.txt`), delete the shared root, rename local over it, write the marker, carry the old record's `consumers` entries into the new `promotion.yaml` with a fresh `promoted_at`. If the local root is marker-only, keep today's repair path (`alreadyPromoted`). Reason: the expected behavior in the intake, one filesystem predicate decides, no new state or command. Cost: the old pack is gone; `.spec/` is gitignored (#217) so there is no recovery.
- O1b: block with a visible stale notice and leave the move to the operator. Meets the "or warn" half only and taxes every re-run.
- O1c: keep the old pack beside the new one (`<name>.previous`). Adds files and a cleanup problem; rejected.

F2. Verification order on a re-run. Today `validatedPromotionRoots` returns roots whenever the record matches, and `remappedObligationPath` then checks every obligation and placeholder scan against the shared root. On a re-run that is the stale pack, so the new local output is never verified. Any replace built on top of today's probe would promote unverified files.
- O2a (pick): the same "local root holds output" predicate lives in `shared-promotion.ts` and `validatedPromotionRoots` returns null when it is true, so verification runs on the local files and the promote step replaces. One predicate, two consumers, no posttool change beyond the notice.
- O2b: verify both roots. Doubles checks and still passes if either copy is fine; rejected.

F3. Replace mechanics.
- O3a (pick): `rmSync(shared)` then the existing rename path. A cut-off between the two leaves shared missing and local full, which the existing first-promotion path repairs on recheck; a cut-off after the rename is the existing marker repair. No new recovery state.
- O3b: rename shared aside, rename local in, delete aside. Three steps, one more partial state; rejected.

F4. Shared root without a readable record (the state the reporter actually saw).
- O4a (pick): keep refusing (test "bare shared root folder is never proof", signpost 4a). The operator's workaround of writing `promotion.yaml` by hand then unlocks O1a on recheck. Note the consumer blueprint `technical-seo-fix` enumerates packs by reading `promotion.yaml`, so a record-less pack is already invisible to it.
- O4b: replace anyway when local holds output. Overwrites a possibly foreign folder; rejected.

F5. Visibility. The INFO `shared-promotion-complete` line goes to stderr via `emit`, which Claude Code hides at exit 0. The passed notice is the only line the operator reads.
- O5a (pick): the replace path emits `shared-promotion-replaced` with consumer count, and the completion notice for a shared output names promoted or replaced. Small.
- O5b: leave the notice as is; rejected, the intake asks for a visible signal.

## 2. What each option could break or invite later

- O1a deletes a pack a consumer may be mid-way applying. `consumers` entries survive but point at content that changed under them. Later invite: operators re-run to "fix" a pack and lose the one a website blueprint already acted on. Mitigation is the O5a count in the notice, nothing more.
- O2a changes which root verification reads for every shared skill, not only this one. The predicate must treat only the two marker files as "no output" or a stray editor file flips verification back to local on a repaired promotion. Tests 328-363 in `promotion-recheck.test.ts` and 369 in `shared-promotion.test.ts` pin the marker-only states and must stay green.
- O3a has a window where the shared root is absent. A consumer reading at that instant fails loudly instead of reading stale, which is the right failure.
- O4a leaves the reporter's exact state blocked until the record is written by hand. The intake's "passed with no warning" cannot come from that branch (it returns an error that blocks), so that state is not what this fix targets.

## 3. Practitioner questions, pitfalls, external operations

- Q1. Which branch ran for the `-rerank` handoff. Two silent routes exist besides `alreadyPromoted`: the invocation carried no handoff (then `isSharedOutput` is false and the disposition is `skip`, reported as passed) or ownership resolved `workspace` (a route other than `analysis`; the skill has no `output_scope`, so only the two `validation/spider-findings-*` subroutines declare `shared`). The consumer's handoff file and PostToolUse `additionalContext` answer this. Not needed to build the fix, needed to close the issue.
- Q2. Why the first shared root had no `promotion.yaml`. Automation always writes it before the rename (since 2026-10-12 commit 2b49c667b1). A hand move or an older release explains it, and it decides whether O4a is acceptable to the reporter.
- Q3. Is losing the previous pack acceptable, or does any consumer need the old findings count for diffing. I assume replacement is fine.
- Pitfall: `promotion.yaml` is parsed with `yaml.load` and rewritten by string join. Carrying `consumers` forward needs a structured round trip, not a regex over prose (signpost 4a).
- Pitfall: `resolveDeliverable` in `paths.ts` returns the local root when it exists without a marker, so during the re-run readers see the new local pack and after promotion the shared one. No change needed, but the test for O2a should assert it.
- External operations: none. Everything is filesystem rename, remove, read and write. No proof call needed before handoff.

## 4. Evidence

| tier | file, function | what it shows |
|---|---|---|
| better-than-training | `shared-promotion.ts`, `promoteSharedDeliverableForHandoff` | record-match branch checks obligations against shared, writes marker, returns `alreadyPromoted`; never reads local output |
| better-than-training | `shared-promotion.ts`, `ensureSharedPromotion`, `writePromotionMetadata` | refuses an existing shared root; record always written before rename |
| better-than-training | `shared-promotion.ts`, `validatedPromotionRoots`; `deliverable-verification.ts`, `remappedObligationPath`, `obligationSatisfied` | with a matching record every obligation path is rewritten to the shared root |
| better-than-training | `posttool-core.ts`, `evaluateVerificationDisposition` | probe before verification; `alreadyPromoted` is `finalize-ready`; no handoff or non-shared ownership is `skip` |
| better-than-training | `skill-completion.ts`, `formatCompletionNotice`, `processDirectSkillCompletion`; `hook-logger.ts`, `emit` | passed notice omits promotion; `emit` writes stderr only |
| better-than-training | `test-audit-technical-seo/SKILL.md` routes; `validation/spider-findings-triage.md`, `spider-findings-ingest.md` | only the `analysis` route declares `ownership: shared`; skill has no `output_scope` |
| better-than-training | `technical-seo-fix.md`, deliverable-discovery | consumer enumerates packs by `promotion.yaml` and appends consumer records to it |
| better-than-training | `promotion-recheck.test.ts` 328-415, `shared-promotion.test.ts` 328-400 | cut-off repair, bare root refusal, consumers preserved on repair |
| operator | INTAKE.md, verification.md step 6 | expected behavior, recheck command, filesystem-only promotion |
| model-knowledge | Claude Code hook output rules | PostToolUse stderr at exit 0 is not shown inline |

## 5. Fog

- The reported run passed with no warning, yet every existing-shared-root branch either blocks or returns `alreadyPromoted` after writing the marker. The intake does not say whether the local root still had `promoted-to.txt` after the re-run, which would separate `alreadyPromoted` from the two skip routes in Q1. Until a consumer artifact is read, the fix addresses the code path the intake names, not a proven reproduction.
- Whether any other shared-owned skill relies on a re-run being a no-op (writing nothing new locally and expecting `alreadyPromoted`). I found no such caller, but subroutine `ownership: shared` declarations across skills were not enumerated.
