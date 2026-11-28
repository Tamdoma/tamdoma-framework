# Final-shape check: slot C

Two disagreements. Everything else in the five `## Taken` sections checks out on main, including the F2 evidence against my own rebuttal (agent-authored gates genuinely need the log guard, so 1a over 1b is right) and the F5 `.temp/` placement (`.gitignore` line 5 covers it).

## D1 F1: the site-wide allowlist refuses facts that are landable on real pages

The binding mechanism says `check-editorial-direction.ts` runs `unknownProperNoun` on each required fact "against the site-wide allowlist (site list plus `siteRegionNames`)". That list is strictly smaller than what individual pages carry. Per-page allowlists add:

- topic-fact publishers: `page-brief.ts:pageBrief` passes `factsEntry.facts.map(f => f.publisher)` as the `extra` param into `buildPageProperNounAllowlist`, and `assemble-page.ts` (the union at lines 324 to 330) rebuilds the same. These enter no site-wide list.
- capitalized entities of the page title and dilutor title runs: `extractPageSubjectEntities` plus dilutor handling in `content-weaver-contract.ts:buildPageProperNounAllowlist`, again per-page only.

Consequence: a required fact naming a citation publisher is refused at prep, yet `kit/quickref.md` section "Writing brief" makes exactly that the designed shape — a topic fact may be stated "only in prose naming its publisher". The fact is landable on every page whose `topic_facts` cite that publisher, which is where it is relevant, and prep.md says required facts are "stated where relevant". The correct test is existential (landable on at least one page), not universal (landable site-wide); the fork's mechanism implements the universal one. As written, prep refuses a designed fact shape and the agent responds by narrowing the fact, reproducing #876's harm (weaker local statements) through the gate that was meant to fix it.

The leaf needs the check run against the union of per-page allowlists, or needs the over-refusal cost stated and accepted in `## Taken` with the publisher case named. Neither the fork nor the proposal mentions it.

## D2 F5: the taken mechanisms never establish that a fork may write to `outputs.scratch_dir`

Write admission is not generic over handoff `outputs` keys. `buildDeclaredOutputAuthority` (`.claude/hooks/infrastructure/hook-state-tracking.ts` line 2190 area) builds coverage from exactly two sources: `outputs.log_path` as an exact path and `outputs.deliverable_dir` as a directory root. `windowCoversPath` (same file, line 2651) matches only those two lists. Batch worker writes to page bodies and evidence are admitted per work item through `handoffWritePaths` (line 1461), which reads only `work.items[].output_path` and `path`. A new `outputs.scratch_dir` key therefore confers no write coverage at all, and no work item will ever name it.

Consequence: the leaf as specced either silently relies on `.temp/` being unguarded for fork writes (possible, but unproven and unstated) or the worker's first scratch write hits whatever gate covers repo paths, and the proof "existing handoff schema and orchestrator-work tests pass" cannot catch it because no existing test exercises a write to the new path. The leaf must either extend `buildDeclaredOutputAuthority` with the scratch root (and say so in the binding mechanisms) or demonstrate that fork Write and Bash to `.temp/batch-scratch/` pass every write gate without admission, with the admission question itself added to the done-criteria proof, not just "orchestrator-work tests pass".

Note this also corrects my rebuttal R2: I claimed `outputs.scratch_dir` "inherits the same admission" as the other outputs. It does not; admission is hard-coded per key. The merge's undeclared-output cost was pointing at a real gap, even though the declared-output framing in it was imprecise.
