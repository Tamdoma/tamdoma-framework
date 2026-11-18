# Map, slot A: state-field-bugs

Written before reading any other seat's map. Head 84fd038548.

## #631 anchors charged twice

- Reproduces at head by inspection. `network-plan.ts` `runPlan` builds `usedByPeers` from every peer's recorded `drawnAnchors` and passes it as `usedSoFar`. `assignSiteAnchors` subtracts it inside `deficit()`, then subtracts `peerCapacity.rank + peerCapacity.footer` again in `poolLeft` and `peerCapacity.rank` in `brandedLeft`, and `peerCapacity.home` in `partialLeft`. On a fresh plan every site is affected, so `peerCapacity` is zero and the second subtraction is a no-op; on an update cycle it double-charges. Seed numbers give `poolLeft = max(0, 1 - 3 - 3) = 0`.
- Mechanism: peer spend has two representations (recorded summary and placement counts). Fix: peers count once, through `usedSoFar`. Delete the `peerCapacity` subtractions. The comment "Peers spent deficit in doc order" describes the removed model.
- Could break later: a peer whose recorded `anchor_summary` is missing or older than 0.2.0. Check what `peers.get(id).drawnAnchors` holds for a peer without a recorded plan before relying on it. Also `anchor-allocation.md` must say the same rule.
- Fork F1: when the affected set cannot reach the desired mix because peers overspent a type (peers drift from the mix), halt or place the nearest placeable type? Pick: place by the affected sites' placement rules and record the shortfall; a halt here strands a live network with no workaround (#631, #624). This needs a check of what anchor-allocation.md promises.

## #634 finalize flips units to pending and exits 0

- Reproduces at head by inspection. `finalize-network.ts` recovery block assembles every keep-set evidence file without a `generation` stamp via `assembleMain`, rewriting page and evidence files recorded in each unit's `artifact_revision`. `unit-outcomes.ts` `revisionsMatch` then fails, `readOutcomes` sets `current = false`, and `batchLaneMain(['sync', manifestPath])` writes those units pending. Finalize checks only `sync.code`, not the pending count, and continues to write outputs and exit 0.
- Mechanism: a step rewrites files that a completion record hashes, without being the record's writer. Two fixes remove the class differently:
  - (a) Delete finalize's recovery assembly. Completion refuses a page unit whose evidence lacks a generation stamp, so the batch lane re-dispatches the unit and the record stays the only judge. Breaks: a hand edit after assembly now costs a paid re-dispatch instead of a free recovery. The writer brief must then say evidence is never edited after assembly.
  - (b) Keep recovery, and finalize records a fresh outcome for each unit it assembles. Breaks: finalize becomes a second writer of the outcome store, the class the seed shows.
  - Pick (a), with finalize refusing to exit DONE when sync reports any pending unit (a loud stop at the point of harm, using sync's own output, not a new check).
- Overlap: issues/chart/framework-model-judgment (judgment-unit-close) changes how batch phases close on a recorded model judgment. Check its leaves for `unit-outcomes.ts` and `batch-lane.ts` ownership before writing this leaf.

## #649 template-family pages cannot be batched

- Reproduces at head by inspection of `batch-lane.ts` `validatePartition` (refuses two units with the same `path`) against `page-assembly.md` Page File Strategy Gate (one dynamic route per family). Not run.
- Mechanism: a unit's `path` is treated as "the one file this unit writes", while a family member writes into a shared route plus its own data. The conflict is a contract choice, not a bug.
- Fork F2: what is a template-family unit?
  - (a) One unit per member whose `path` is the member's own data or binding file; the dynamic route file is written once by a family-route step outside the member units. Schema facts referenced by path from a per-family data file, not inlined per unit.
  - (b) One unit per family with schema facts by reference, so the unit fits the size limit.
  - (c) Allow units to share a path in the batch lane. Breaks the collision guard that protects parallel writers.
  - Pick (a): keeps one writer per file, keeps units small and parallel, and matches page-assembly's one-route rule. Needs the implementer to know where member bindings live (`.page-bindings.json`?) — open for the map merge.
- Risk: this is the largest seed here and touches dev-build-astro prep, page-assembly and dev-assemble-batch. It may deserve its own chart if the map shows more than one outcome.

## #652 crawl manifest read as a unit manifest

- Reproduces at head: `skill-completion.ts` runs `evaluateAttempt` whenever a handoff skill has a string `inputs.manifest_path`. 30 subroutine docs mention `manifest_path`.
- Mechanism: one key name carries two meanings (batch unit manifest and a skill's own input). Options:
  - (a) Batch evaluation keys on an explicit batch marker the batch lane writes (for example the manifest file's own schema with a `units` array and `request_manifest_path`), and the hook parses the file at the boundary before any write. Breaks: none known; guessing is replaced by a parse that fails closed without writing.
  - (b) Rename the batch key everywhere. Large rename across skills and hooks.
  - (c) Rename the SEO skill's input. Fixes this instance, leaves the trap for the next skill.
  - Pick (a) with no write when the parse fails. Also `verification-gates.ts` reads the same key, so both readers share one parser.

## #673 absolute handoff_path drops records

- Reproduces at head: `handoff.ts` `resolveRepoPath` routes every `/`-prefixed path into the repo-join branch before the `path.isAbsolute` branch, which is unreachable on POSIX. `parseHandoffFile` returns null and catches every error.
- Mechanism: the repo-relative convention `/seo/...` and real absolute paths share a spelling. Fix: a path that already starts with the real repo root is returned as is (after the same boundary check), else repo-join. Removes the trap for every caller.
- Lesson: learnings/history/2026-10-29-seeded-handoff-path-must-be-repo-relative.md, LESSONS.md line for 2026-10-29. The leaf delivers the complete stop, so it owns a retirement done-criterion naming that history path.

## External operations and pre-existing key parts

None. All proofs are fixture tests in the repo. Pre-existing key parts: the recorded peer `anchor_summary` shape (#631), `batch-lane.ts sync` output (#634), the batch manifest schema (#652).

## Proposed split

One issue, five independent leaves (no blocked-by unless #634 and #652 share `unit-outcomes.ts` edits; they do not edit the same function):

1. peer-anchor-spend (#631)
2. finalize-owned-outcomes (#634)
3. family-route-units (#649), unless the map finds it is its own chart
4. batch-manifest-identity (#652)
5. absolute-handoff-path (#673)
