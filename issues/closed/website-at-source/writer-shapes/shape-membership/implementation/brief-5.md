# Brief 5 — U5: components-step hero declaration + block-shape evidence

## 1. Goal
The components step declares `consumes_shape: ["hero"]` on components built for hero sections, and shape-merge records stem members' block-shape labels as evidence, never a halt (plan D4, D5). Worktree: `/home/ivan/.akrogon/worktrees/framework/shape-membership-u5`.

## 2. Acceptance criteria
- `design-create-components/kit/contracts.md` states that every component built for a hero section declares `consumes_shape: ["hero"]` — the literal string `["hero"]` must appear (a row in the Local-Business Coverage Contract table or a sentence in the `consumes_shape` field section ~L200).
- `subroutines/phases/whole-skill-default.md` (Step 4c/Step 6 area) instructs: the merged inventory records `block_shapes`, the `blocks[].type` labels of each stem's members drawn from the sampled `shape-manifests/<unit>.yaml`, as evidence for the components step; it is never a halt condition. Both literal strings `block_shapes` and `evidence` must appear.
- `subroutines/analysis/shape-merge.md` documents `block_shapes` as an output field of `_section-inventory.yaml` entries.

## 3. Read-first
- `.claude/skills/design-create-components/subroutines/phases/whole-skill-default.md` Steps 4b-4c (~L180-205)
- `.claude/skills/design-create-components/subroutines/analysis/shape-merge.md` (whole file, short)
- `.claude/skills/design-create-components/subroutines/prep/content-shape-extraction.md` (manifest `blocks[].type` source)
- `.claude/skills/design-create-components/kit/contracts.md` L120-135, L195-205, L330-340
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Changes and interfaces
Owns: the three files above. Blocks on: nothing (prose). Created at commit: `a17689d334897d49411ab1dac8f9c56068ec2e56`.

## 5. Do-not
- Do not add scripts, halts, or gates — evidence only; the design forbids new halt paths for labels.
- Do not edit canonical-sections files or any test.
- Never `git stash`; WIP commit then `git reset --soft a17689d334897d49411ab1dac8f9c56068ec2e56` into one commit.

## 6. Steps
1. Add the `["hero"]` declaration to contracts.md where `consumes_shape` is specified.
2. Amend whole-skill-default.md Step 4c (or the map-write step) for hero declaration and `block_shapes` evidence.
3. Amend shape-merge.md's output schema with `block_shapes`.
4. Run section 7.

## 7. Commands
- `bun test --isolate ./.claude/hooks/tests/shape-membership-contract.test.ts` — `["hero"]`, `block_shapes`, and `evidence` assertions pass; the two `canonical sections` assertions stay red (U6 pending — not a mismatch).

## 8. Done-when / report
One commit; report commit id and results.

Changed files and reasons: <>
Tests run: <>
Known limitations: <>
Unverified criteria: <>
