# Rebuttal B: review-binding merged notes

Six disagreements. None on Q3, the rejected homes, unedited pages or the proofs. Paths are under `.claude/`. Facts marked (agent) came from my lookup agent and I did not re-read them.

## D1. Writer: the hook option, and one sentence of the seal option

- The merged note says "No hook writes, so lock 2a holds" and that C's hook "holds only a call". The hook already holds such a call. `hooks/posttool/skill-completion.ts` runs `supersedeReviewedPages` when `verdict.outcome === 'passed' && skillName === 'write-review-copy'`. It reads `<log stem>.before.json`, returns early unless `before.lane` is `website`, and calls `supersedeReviewedArtifacts` in the outcome store. Its comment: "Any error blocks the pass instead of hiding behind it."
- So C's writer is a second lane in an existing branch. It still grows the hook, which lock 2a ("hooks keep hard safety and spend guards only") and the page-status rejection of Notify both name. A should decide this with the existing branch in view. Neither option's text mentions it.
- C's writer hashes the disk when the completion passes, not when the review exits. An `EFFORT_MISMATCH` result prints "recheck with" a command, so a pass can come later than the exit. `compareLane` cannot tell a review edit from a later repair edit of a body.
- The seal option's sentence "the blocked dispatch stops the phase from closing" does not cover every reader. Entries from a blocked review stand, and a build on a walk entered at `network-build` reads them (agent: `entry_phases` in `workspaces/seo/blueprints/satellite-network-v2.md`).
- Evidence: better-than-training, repo code, 2026-11-24. `skill-completion.ts` (the verdict chain and `supersedeReviewedPages`), `skills/_shared/scripts/unit-outcomes.ts` `supersedeReviewedArtifacts`.
- Consequence if C's writer is built as written: a review that is rechecked after a repair ran seals text it never read.
- Consequence if the seal is built as written: the leaf claims a guard it does not have for a walk that abandons a blocked review.
- Correction: keep the seal as the writer under the lock as worded. Its text states the two conditions it relies on: the scope is fixed by the dispatcher (Q3), and a re-review is dispatched under the phase whose close consumes it. It names the abandoned-walk case as accepted. If A reads lock 2a as allowing the existing branch to grow, C's writer needs the exit-time hashes from a seal file, not a hash taken at pass time.

## D2. Home: per-site files break the Q4 marker

- The Q4 marker (A,B) is "the network holds the file". With one file per site, the marker becomes one per site.
- A site whose file is missing then reads "no record" and is not checked, while the other sites of the same network are. The build passes site ids to the reader one network at a time (agent: `skills/dev-render-satellite/scripts/render-sites.ts` targets `siteIds ?? affectedSites`).
- Evidence: inference from the merged Q1 and Q4 text, 2026-11-24. I did not inspect whether a site can gain content after a network's first sealed review.
- Consequence if built as written with the marker: deleting or never writing one site's file unchecks that site silently.
- Correction: the network file. Per-site files work only with C's Q4 (D6), or with the added rule "a site with no file reads due once any site of the network has one".

## D3. Reader placement: `_shared/libraries/` needs what it cannot import

- The reader needs the body hash from `skills/write-satellite-content/scripts/content-weaver-contract.ts` and site roots from `workspaces/seo/satellite-network/lib/network-paths.ts` (`body-binding.ts` imports `siteArtifactRoot` from it).
- The comment C cites says `gate-repairs.ts` cannot import that workspace library and rebuilds the path "from the same segments". It limits this to "the inject-context module graph".
- The named readers are satellite scripts. `render-sites.ts` and both `resolve-gate.ts` files already import `body-binding.ts` (agent).
- Evidence: better-than-training, repo code, 2026-11-24. `skills/_shared/scripts/gate-repairs.ts` (the comment above `verifyNetworkId`), `body-binding.ts` imports.
- Consequence if built as written: a `_shared` reader duplicates the network path segments, which is a second home for them.
- Correction: beside `body-binding.ts`. A `_shared` home is needed only if the hook writes (D1), and I did not check whether `skill-completion.ts` runs in copies without the workspaces tree.

## D4. Swap brief: a repair brief on disk does not mean the page was assembled with it

- `skills/write-satellite-content/scripts/verify-network.ts` writes one repair brief per page with findings, before any repair runs, for every repair kind and not only swaps.
- A repair unit that fails or never runs leaves a brief the page was not assembled with. Under "prefer", `body-binding.ts` recomputes that page in swap mode, with no link injection, against a hash made with injection.
- `prepare-briefs.ts` already prunes `briefs/repairs` for dropped slugs (`pruneTargets`). C's added delete fires when prep rewrites a page brief. Prep writes every emitted unit's brief on each run. If the bytes are unchanged, the page stays complete under the page-status lock and is not reassembled.
- Evidence: better-than-training, repo code, 2026-11-24. `verify-network.ts` (the `atomicWrite` of `briefs/repairs/<slug>.json`), `prepare-briefs.ts` `pruneTargets` and the `briefWrites` loop, `assemble-page.ts` (`dilutor_swap_pending`, `dilutor_swap_count_mismatch`). Not run. I did not inspect whether a page brief's bytes change after its swap is applied.
- Consequence if built as written: a false `SATELLITE_BODY_BINDING_STALE` at build or approve for a page with an unapplied repair brief, review assembly findings the reviewer cannot clear on the same page, and a swap-form page left without the brief that assembles it after a full prep run.
- Correction: the record option. The producer writes the fact once, and no third script has to keep an inference true.

## D5. Covered text: body and meta description

- The satellite lane text does not contain the word "meta" (grep of `skills/write-review-copy/subroutines/lanes/satellite.md`, 2026-11-24). C's option therefore adds a review duty to the lane. #868 names bodies only.
- A hash over body and meta description is a second definition. It cannot be compared with `generation.body_sha256` or with `copy-evidence.json`.
- Evidence: better-than-training, repo text, 2026-11-24. Operator, INTAKE #868.
- Consequence if built as written: every meta-only repair makes a paid review of the whole page due for one changed sentence, and the first review after the change must read meta descriptions with no done-criterion behind that duty.
- Correction: body only. If the operator wants meta descriptions reviewed, it is a separate hash field with its own due reason and its own criterion, filed as a seed.

## D6. Walks in flight: fail-closed also blocks approve and reject, and the marker needs one refusal

- `skills/admin-satellite-approve/scripts/resolve-gate.ts` and `skills/admin-satellite-reject/scripts/resolve-gate.ts` both run `assertReviewedBuilds`, where the reader would sit (agent).
- The review lane has no partial mode. It scans every body under the network root.
- Evidence: better-than-training, repo code via agent and lane text, 2026-11-24. Operator, lock 8a.
- Consequence if C's option is built as written: a network that is built and waiting for approval when the change lands can be neither approved nor rejected until a full paid review runs. This is beyond the cost the merged note lists.
- Correction to the marker (A,B): the writer refuses to create the record from a scoped review. Otherwise a scoped dispatch on an old network creates a file with a few entries, and every other page reads due.
