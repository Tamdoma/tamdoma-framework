# Sub-brief U3: recorded-network refresh docs

Worktree: /home/ivan/.akrogon/worktrees/framework/recorded-citation-refresh-u3 (detached at the leaf head; no install needed — markdown only).

## 1. Goal

Plan decision D9 / brief criterion 7: the operator-facing docs state the recorded-network refresh route — citations refresh first, then `finalize/dilutor-fit`, then `finalize/topic-facts`, then rerun the remedy — and describe what `--check`/build do on a recorded network.

Binding facts to write (do not paraphrase into vagueness):

- A network is **recorded** once its ledger carries a completed `network-plan` entry.
- On a recorded network `build-pools.ts --check` validates `citations.json` only and runs the `dilutor-eligibility.json` and `topic-facts.json` verdicts plus the fit shortage gate; it never checks `pools/` sizes or redraws.
- On a recorded network `build-pools.ts` (build mode) appends new probed citation observations to `citations.json` — deduped case-insensitively, probe-gated — and writes nothing else (no `pools/` rebuild).
- Refresh order: `discovery/search-pools-citations` (citations only — no `EMPTY` condition, no other pool kinds) → `finalize/build-pools-file` (the append build) → `finalize/dilutor-fit` → `finalize/topic-facts` → rerun the remedy.

## 2. Numbered acceptance criteria

1. `.claude/skills/arch-discover-providers/SKILL.md`: the `discovery/search-pools-citations` row's "use when" gains the recorded refresh (no EMPTY condition; citations only); the `finalize/build-pools-file` row mentions the recorded append; Process step 4 gains the recorded reading (only `citations` entries); the Process step 2 exit-4 text notes the verdicts also report on recorded networks, so the route covers the post-append STALE.
2. `.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md`: a short recorded-network block — when the network is recorded, only the `citations` array is collected (other arrays written empty in the output file), the same probe rule applies, and the build appends instead of building pools.
3. `.claude/skills/arch-discover-providers/subroutines/finalize/build-pools-file.md`: the exit-1 and build paragraphs gain the recorded readings (`--check` validates `citations.json` only; the build appends accepted new citations, nothing else is written).
4. `.claude/skills/arch-discover-providers/kit/quickref.md`: the flow/halts text gains one line on the recorded readings (check validates `citations.json` only; build appends new citations).
5. `.claude/workspaces/seo/satellite-network/runbook.md`: the `rebalance_dilutors` widen-fit sentence gains the recorded-network order (citations refresh → `finalize/dilutor-fit` → `finalize/topic-facts` → rerun `rebalance-dilutors.ts`); the `predeploy_dilutor_swap` paragraph gains the same order for its `PREDEPLOY_NO_CANDIDATES` halt (citations refresh → `finalize/dilutor-fit` → `finalize/topic-facts` → rerun the swap).
6. Existing wording elsewhere in those files is preserved; edits are additive sentences/bullets in the same style, not rewrites.

## 3. Read-first

- The five files above, in place.
- `.claude/skills/arch-discover-providers/SKILL.md` for the subroutine-table style.
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Markdown only, five files listed in criterion order. Nothing else is owned; no code, no tests.

## 5. Do-not, reasons and exceptions

- Do not invent behavior — write only the binding facts in section 1; a statement about code behavior that is not listed there is a mismatch back to A.
- Do not weaken existing exit-code tables or halt descriptions — edits are additive; a contradiction with a listed fact is a mismatch.
- Do not touch `rebalance-dilutors.ts`, `predeploy-dilutor-swap.ts`, or any script — this unit is docs only.
- Do not mention "update cycles" mechanics in the docs — the recorded marker is the ledger `network-plan` completion; cycle detail adds noise.
- Restated: additive facts only, no code, no invented semantics; conflicts return as mismatches.

## 6. Ordered steps

1. Read all five files.
2. Edit them per criteria 1–5, smallest honest sentences in the local style.
3. Re-read each edited paragraph once for accuracy against section 1's binding facts.
4. Commit one commit on the detached worktree.

Advisory size: 5 files, ~12 turns.

## 7. Commands

- `bun test --isolate ./.claude/skills/arch-discover-providers/test/build-pools.test.ts` — guards the subroutine's named tokens (`qa_questions`, `POOL_COUNT_INSUFFICIENT`, `POOL_DRAWS_FAILED`, `POOLS_SOURCE_REJECTED`, `probe-source.ts`); must stay green. Run `bun install --frozen-lockfile --backend=copyfile` first if `node_modules` is absent.

## 8. Done-when, evidence and report

All five files carry the recorded-refresh facts; the guard test stays green; one commit on the detached worktree with only `.md` changes.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
