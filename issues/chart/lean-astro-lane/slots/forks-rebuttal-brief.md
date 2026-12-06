# Forks rebuttal brief: lean-astro-lane stops, runs, cleanup (slots B, C, D)

Read only `slots/stops-merged.md`, `slots/runs-merged.md` and `slots/cleanup-merged.md` in /home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-astro-lane/ (the merges of all four slots' blind notes), plus the repo lines you need as evidence. Do not read the other slots' own notes. Edit no file except your return file.

Return one disagreement-only rebuttal per fork: each line in the merge you think is wrong, misattributed, missing or unsupported, with your evidence (path:line or dated source). For each "Differ" item and each item under "For rebuttal", say whether the evidence in the merge changes your pick, and why, in one or two lines. The merger opened the repo to settle some contradictions (marked with the repo cite): accept those or show the line that proves otherwise. Name any material question the merges miss. Do not restate agreement. Under 60 lines in total.

Context since your notes: the operator wants slow tests gone (lean-tests forks/slow-tests.md, every test case and runner of 5 s or more deleted, except kept spines and the renderer sweep) and no seat runs a full framework:verify (lean-tests forks/seat-full-verify.md). Take both into account where a fork touches test cost or verify runs.

Write `/home/ivan/Work/infra/tamdoma/framework/issues/chart/lean-astro-lane/slots/forks-rebuttal-<your slot letter>.md`.

## Report step

After writing the return file, run: `hc send t4vv "done <your slot letter>: <absolute return path>"`.
