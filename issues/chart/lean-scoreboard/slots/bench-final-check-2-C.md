# Second focused check: bench final shape (slot C)

Disagreements on B's newly adopted points and conflicts across `D1`–`D8` (`D1(c)` verified valid at `.claude/skills/_shared/scripts/repairs-envelope.ts:44-55`; `D2`, `D5`, `D6`, `D8`: no disagreement):

## 1. D3 — Conflicts with signposts 1a and 3a

- **Metric conflict (signposts 1a)**: D3 skips the bench when expected change is under `~12% output tokens`. Signposts 1a orders client metrics as **false stops and repair rounds first, then minutes with fan-out, then tokens**. Charts like `lean-batch-context` (cutting 781 `inject-context` spawns) or `lean-astro-lane` (cutting 226 KB context loads per dispatch) target **cache/input tokens, wall-clock time, and false stops** while leaving output tokens near 0%. Gating skip-logic on output tokens alone drops the bench for charts whose win is on higher-priority metrics.
- **Proof-level conflict (signposts 3a)**: For `"text a model reads"`, 3a requires paired runs to prove a cut **kept things working**, not only to claim a >12% efficiency drop. A consolidation chart (`lean-website-blueprint`, `lean-thin-skills`) expects ~0% token change; skipping the bench entirely under D3 leaves a risky model-read text cut without its 3a proof.
- **Fix**: Apply `"below bench resolution"` only when expected movement is below noise across **all** scoreboard dimensions (false stops, active minutes/fan-out, cache/input tokens, and output tokens), and when a chart editing model-read text still needs a 3a non-regression check, run a 1-run parity smoke check instead of 5 runs rather than skipping runtime proof completely.

## 2. D4 — Mandatory mid-session re-pin conflicts with D5 and blows D7's demand estimate

- **Pin mechanics verified**: `/usr/sbin/omarchy-agent-account-exec` resolves `claude` from `PATH` (skipping `~/.local/state/omarchy/agent-accounts/bin`) after exporting `CLAUDE_CONFIG_DIR`, and `/usr/bin/claude` already exports `DISABLE_UPDATES=1` before exec'ing `/usr/lib/claude-code/claude` (single 398 MB ELF). Prepending a bench-only wrapper pointing at a copied binary works cleanly.
- **Disagreement on planned mid-session re-pin**: Re-pinning after `lean-walk-control` and rerunning the `before` side adds **15–20 extra runs** (3 jobs × 5 + walk slice × 5, `~$30–$60` API-equivalent) purely for a patch bump. Note that B's own 70-run demand tally (`slots/bench-final-check-B.md`, C4) **omitted** those 15–20 re-pin runs; including them pushes demand to **85–90 runs**. It also breaks **D5's** session-wide baseline comparison ("The baseline stays the session-wide reference") because later charts run on a different Claude Code version than the baseline.
- **Fix**: Keep one pin for the session. Re-pin and rerun `before` **only** if Anthropic's API rejects the pinned binary, a chart specifically tests a newer host behavior (e.g., checking host same-name Skill serialization in `lean-batch-context`), or the operator asks to re-pin at a cap stop.

## 3. D7 — Cost scale note after adopting D1(a) and D4

- With D1(a) narrowed to a single page-brief step (`~$0.90–$1.03`, `~20–26k` output) instead of the 3-session `unique-pages` chain (`58k` output in B's C4 note), the 15-run baseline is lighter than B's `0.7M` estimate: roughly **`0.50–0.55M` output tokens, `~28–35M` cache-read, `~$28–$32` API-equivalent** (`~2.5x` seat B's charting session in `issues/chart/framework-lean/USAGE.md`).
- Without D4's planned mid-session re-pin, total estimated demand stays **55–70 runs** (15 baseline + 10 walk slice + 10 astro job + ~20–35 chart-close `after` runs); with the planned re-pin, report **75–90 runs** honestly to the operator before they set the cap.
