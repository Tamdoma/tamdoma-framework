# Leaf review brief: built-output-gates

You are a consultant on a chart door. Your slot letter is in the prompt that sent you here. Work read-only: edit no repo file and no draft, only your own return file.

## Task

Review every leaf draft under `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/90a34b50-e34e-481a-9c16-c97ed8b6709e/scratchpad/leaves/` (six issues, seven leaves: `brief.md`, `design.md`, `readiness.yaml`, `state.yaml`, and each `ISSUE.md`) as the implementer who will build it. The binding picks are in `/home/ivan/Work/infra/tamdoma/framework/issues/chart/built-output-gates/forks/gate-evidence.md` (Taken) and `slots/final-shape.md`, `final-shape-r2.md` and `final-shape-r3.md`; do not re-argue them.

List only defects, with evidence (tier, path, date): a done-criterion that cannot pass inside the leaf's owned files, a criterion that names a test file, assertion or test count, a missing consumer of changed state, a binding pick with no home in a leaf, a wrong path or function name, a cross-leaf promise with no owner, a proof that does not reach a key part a criterion rests on, or wrong `sources`. You may re-read code at head. If a leaf has no defect, write "<leaf>: none".

Keep it short: under 700 words.

## Return and report

1. Write your return to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/built-output-gates/slots/leaf-review-<your slot letter>.md`.
2. Then run: `hc send t1xr "done <your slot letter>: <your return path>"`
