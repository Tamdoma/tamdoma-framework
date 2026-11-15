# Leaf review brief: framework-check-review (seven leaves)

You are a consultant reviewing draft leaf contracts as their implementers would. Find what would make an implementer guess, fail, or build the wrong thing. Return disagreements with evidence only; do not restate what is fine.

Read:
- Drafts: /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-check-review/slots/leaf-drafts/ — `humanizer-retirement/` (ISSUE.md, humanizer-refusals/brief.md, design.md, readiness.yaml, state.yaml) and `check-review/` (ISSUE.md and six leaf folders: selection-writer-message, phase-contract-tables, parity-test-fold, recorder-local-probe, review-promise-alignment, skill-deps-remnant).
- Decisions and proofs: /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-check-review/forks/named-removals.md (sections Taken, and the Findings paragraphs "Final-shape check" and "Charting proofs") and /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-check-review/forks/selection-guard.md (sections Findings and Taken). Destination and Off route: /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-check-review/CHART.md.
- Live code at HEAD of /home/ivan/Work/infra/tamdoma/framework, for each owned surface the designs name.
- The contract rules: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md (whole file) and /home/ivan/.claude/skills/chart-issues/assets/shapes.md section "Leaf files".

Reading rule: locate a section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once. A section you have not read, content changed since you read it, and content lost to compaction stay readable; the full source is allowed when the source is the subject of the work (the drafts and the code above are).

Operator instructions in force: "The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant." Do not read .env files or tokens. No paid call, no model launch, no repo edit, no block-ledger write (do not run a Bash command from a helper agent that names `select-mockup.ts`).

Check especially:
1. Each done-criterion is an observable outcome the leaf owns and can prove within its ownership, and names no test file, assertion or test count.
2. Facts in each design hold at HEAD (functions, files, halt codes, package.json scripts, which tests run what).
3. Each operator decision is copied and nothing in a draft goes beyond it (for example: 1a changes only the message; 2a keeps rule texts as advice; 4a keeps the copied humanizer SKILL.md identical; 2b caps at USD 1.50 with no paid retry).
4. Humanizer leaf: every holder that names the deleted validator parts, halt codes or blocking audit wording is listed, kept parts are right, and criterion 5's stopped-run branch is workable. Also the open pass-1 artifact question: decide it if you can, with evidence.
5. Anything an implementer needs that should be decided now instead of `Open for the plan:`.

Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-check-review/slots/leaf-review-<your slot letter>.md: numbered findings `R1 ...`, each naming the leaf, the draft line, the evidence (path and function or section), and the fix you propose; or the single line `none`. Under 80 lines. Edit no repo file.

Report step: after writing the file, run `hc send t3k "done <your slot letter>: <return path>"`.
