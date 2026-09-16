# Brief: scripted-round-evidence

## What
Document, inside the existing round contract of `dev-build-astro/subroutines/targeted/apply-site-annotations.md`, how a scripted global fact correction and an image replacement are recorded and verified, without adding any new manifest shape (B). Two worked examples in that subroutine: a global content correction recorded as `applied_content` with `applied_text` and per-entry `edit_evidence` (`paths`, `present`, `absent`, :59-75), where `paths` lists the Astro source owners of that literal and `absent` is captured by the script before mutation (:45); and an image replacement recorded as `applied_design` with the old and new `src` literals as `absent`/`present` on the owning file. State that a script may produce the round when the producer appends it atomically (:59), pre-edit evidence is captured before mutation, the build gate passes (:53), and `touched_files` stays Astro-root bounded (:41). Verification semantics stay as `integrations/lens/closure-proof.ts:396-405` defines them: each `present` literal occurs in at least one evidence path, each `absent` literal in none (B). Files outside the Astro root are outside this round and are named as such.

## Why
A consumer applied a global fact correction across 572 files and swapped images with a script, then had to guess how to record it. The existing contract already supports it; the guidance does not say so, and the seed shows both rounds resolved successfully once recorded.

## Done-criteria
1. `apply-site-annotations.md` contains both worked examples using only fields defined at :59-75 and `closure-proof.ts:37-41`; `grep -c "edit_evidence"` on the file increases and no new top-level key appears in the JSON examples.
2. Test against the proof verifier in `integrations/lens/closure-proof.ts` with fixture files, no live resolve call (B): a fixture round with the content-correction entry across three source files and the image-swap entry passes.
3. Negative tests on the same verifier: a content entry whose `present` literal occurs in none of its `paths` fails with `LENS_CLOSURE_EVIDENCE_PRESENT_ABSENT`; an entry whose `absent` literal survives in one path fails.
4. `bun run hooks:parity && bun run contracts:verify` exit 0.
