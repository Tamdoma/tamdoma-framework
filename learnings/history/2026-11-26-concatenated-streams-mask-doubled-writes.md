# Concatenated stdout+stderr test assertions mask doubled writes

## Case

Consumer-path-take review (slot A), 2026-11-26. The leaf moved factory-update failure text to one stderr write. In `genesis.fixtures.ts` an assertion checked that the genesis-failure output names a second commit besides the genesis SHA by stripping one copy of the genesis SHA and matching another 40-hex in `result.stdout + result.stderr`. Under the single-write contract that check could never pass: the first failing read is `git ls-tree` on an unreachable genesis, which prints `fatal: not a tree object` naming no SHA at all. On the base it passed only because `failBoth` wrote the line once per stream, duplicating the genesis SHA inside the concatenation. The assertion was dropped in `c9e48edaa0` with the reason recorded; filed as Tamdoma/tamdoma-framework#933.

## Evidence

`git ls-tree -r -z b8026b2b444f4c860851be637ad91b706f0a4ac7` on an absent object prints `fatal: not a tree object` (verified directly). The base fixture concatenated both captures; the leaf reads stderr alone. The 932 intake independently shows the doubled line `refusal: .claude/skills/admin-mini-blueprint/SKILL.md consumer-path` printed twice.

## Learning

Never assert output text on concatenated stdout and stderr. Assertions read the single stream the contract assigns — stderr for non-zero exits, stdout for exit-0 output — because a write duplicated across both streams is indistinguishable from two correct lines, and presence checks pass regardless of which stream carries the text.

Report: https://github.com/Tamdoma/tamdoma-framework/issues/933
