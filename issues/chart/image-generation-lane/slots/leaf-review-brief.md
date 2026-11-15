# Leaf review brief: photo-generate (image-generation-lane)

You are a consultant reviewing a draft leaf contract as its implementer would. Find what would make you guess, fail, or build the wrong thing. Return disagreements with evidence only; do not restate what is fine.

Read:
- Drafts: /home/ivan/Work/infra/tamdoma/framework/issues/chart/image-generation-lane/slots/leaf-drafts/image-generation/ (ISSUE.md, photo-generate/brief.md, design.md, readiness.yaml, state.yaml).
- Decisions and proofs: /home/ivan/Work/infra/tamdoma/framework/issues/chart/image-generation-lane/forks/producer-shape.md (sections Taken and Charting proofs) and slots/producer-shape-final.md.
- Recorded fixtures: slots/p3/ (raw response JSON and JPEGs; the key was never printed; do not read any .env file).
- Live code at HEAD of /home/ivan/Work/infra/tamdoma/framework: `.claude/skills/dev-render-satellite/scripts/photo-gate.ts`, `photo-image.ts`, `subroutines/phases/photo-gate.md`, `.claude/skills/_shared/libraries/secret-env/index.ts`, and the repo's existing photo-gate tests.
- The contract rules: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md (whole file) and /home/ivan/.claude/skills/chart-issues/assets/shapes.md section "Leaf files".

Reading rule: locate a section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once. A section you have not read, content changed since you read it, and content lost to compaction stay readable; the full source is allowed when the source is the subject of the work (the drafts and the code above are).

Operator instructions in force: "The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant." Do not read .env files or tokens.

Check especially:
1. Each done-criterion is an observable outcome the leaf owns and can prove without a live paid call, and each cites no test file.
2. Facts in design.md hold at HEAD (functions, halts, step numbers, secret-env exports, test helpers that exist).
3. Correction D1 (constraint line and placement face rule) is coherent with the relevance rule and the recorded P3 prompts.
4. Anything missing an implementer needs (plan file shape, approval binding, where files live) that should be decided now instead of `Open for the plan:`.

Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/image-generation-lane/slots/leaf-review-<your slot letter>.md: numbered findings `R1 ...`, each with the draft line, the evidence (path and function or section), and the fix you propose; or the single line `none`. Under 50 lines. Edit no repo file.

Report step: after writing the file, run `hc send t3k "done <your slot letter>: <return path>"`.
