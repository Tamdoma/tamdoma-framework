# Merged notes · verify-speed · Q1 elegance (A, B, C)

Sources: elegance-B.md, elegance-C.md, A's own view. Tags name the slots whose notes hold the line.

## Agreed
- Drop the dependency map. Neither hand-kept nor replayed (A,B,C). B revises its systemic pick (B). A missing map entry fails silent: red code merges green (C). The repo already runs one such map, `test-changed-ownership.json`, and it selected everything in 59/60 commits (C).
- Challenge to the premise: the single full run is not the problem. It is the integration proof that keeps main green with no map. The problem is paying for it once per leaf (A,B,C).
- The wait has two factors: minutes per run and runs per leaf (B,C). Batching cuts runs per leaf with 0 new maintenance points. It already exists in akrogon and is defeated by the `_generated` timestamp in `checksums.json` (`generate-checksums.ts:53-55`; 36 commits to that file since 10-01) (A,B,C).
- Batching does not shorten one lone change's run. If a single isolated change must be fast, batching alone cannot do it (B).
- Cheaper retained proof beats counting tests. The 4 browser suites are 76% of time (A,B,C). Pruning keeps the pile from regrowing but does not drain the current minutes (C).
- Practitioners: Rust rollups and Uber SubmitQueue keep the full run and share it over many changes. Google selects only by a generated build graph, never a hand-kept map. Nobody of the three maintains a test map by hand (B,C).

## Options with maintenance points (MP)
- **E1 · Batching holds** (A,B,C pick). MP 0 new. Fix the timestamp in the existing generator. Measure leaves per verify after (A,B,C). Before changing manifest entries, find its consumers. `.spec/checksums.json` used by checksum-utils is a different path (B).
- **E2 · Cheaper retained proof** (B,C). MP 1 review rule. Each moved check names its retained cheaper proof (B,C). C also keeps an admission rule (size and time declared, no file in two scripts, loud alias test). B says no new size/time manifest is needed (B).
- **E3 · Parallel lanes** (C now; B optional, unmeasured). C: MP 1, loud. A missing lane fails the alias test. A: zero new placement if lanes are the 4 heavy suites, one lane each, plus one "rest" lane that is today's list minus those 4. A new script goes into "rest" exactly as it goes into core today. emdash-kit order stays inside "rest" (A; C Q-E1 asks the same).
- **E4 · `bun test --changed` (native Bun 1.4.2)** (C). MP 0. Measured in scratch by C: follows imports only, misses runtime SKILL.md and package.json, and covers only the 29 `bun test` scripts of 129. Rejected at merge (C). Candidate later to replace the existing leaf-gate map instead of adding one (C Q-E2).
- Rejected: auto-derived static graph, MP ≥1 tool plus input rules, incomplete here (B). Runtime tracing, MP ≥2 components (B). Pre-merge proof reuse, needs a validity rule (B). Nightly, reopens 2a (B,C).

## Pitfalls and what removes each
- Timestamp gone, batches still conflict on adjacent hash lines → measure leaves per verify. If still low, take test files out of the manifest (C; B consumers check first).
- Manifest fix weakens integrity → keep real hash differences and genuine conflicts. Never auto-resolve as "ours" (B).
- Red batch of 7 dissolves all to solo → today's behaviour, never worse. Rarer if leaves run their heavy suite in-leaf (C).
- Batching read as faster single-change runs → state the lone-change limit up front (B).

## Where slots differ
- Lanes in this handoff: C yes. B optional, with speedup unmeasured. A yes, in the 4+rest shape.
- Admission rule: C yes, loud alias test. B no new manifest, review rule only.
- Measure batch failure causes first (B Q2) vs ship the timestamp fix and measure after (A,C).

## Open questions
- Which matters most: a lone change's wait, or leaves landed per hour (B Q1)?
- What does the hook manifest protect: runtime hook code only, or all hook files (C Q-E3)?
- Replace the leaf-gate map with `bun test --changed` later (C Q-E2)?
- Two-way batch split in akrogon before big batches are common (C Q-E4)?
