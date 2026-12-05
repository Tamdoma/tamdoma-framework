# Focused check: bench final shape (slot C)

Disagreements with `[C1]`–`[C6]` against cost, meaningfulness, `forks/signposts.md` `## Taken`, and `forks/bench.md` `## Taken`:

## [C1] Costs more than needed — two traps in the example cases

1. **`seo-planning-buffalo` is the most expensive SEO-planning capture.** Across existing `~/.claude/projects/-tmp-akr-run-run-*ia-spine-seo-planning-*` captures (`claude-opus-5-5`):
   - `seo-planning-buffalo` (n=5): `$2.31–$2.99`, `6.3–8.7 min`, `52k` output, `4.8M` cache-read.
   - `seo-planning-ecommerce` (n=4): `$1.64–$1.68`, `3.8–4.3 min`, `24–27k` output, `2.1–2.5M` cache-read.
   - `seo-planning-national` (n=6): `$1.50–$1.98`, `3.5–4.5 min`, `22–28k` output, `1.7–3.1M` cache-read.
   Switch the SEO-plan job to `seo-planning-ecommerce` (or `national`): ~40% cheaper, 2x faster, and tighter baseline spread.
2. **`website-writing-brief` `unique-pages` runs 3 separate Claude sessions per capture dir**, not 1 step. Verified on `-tmp-akr-run-run-6fiEDG-website-writing-brief-YYqRZl-unique-pages-sonnet-5-5-high-consumer`: `write-content` (`$1.03`) + `meta-batch-slot-6` (`$0.58`) + `test-verify` (`$0.69`) = `$2.30/run`. Explicitly pin the page-brief job to **one single skill step** (`~$0.85–$1.03/run`), not the 3-session chain.

## [C2] Conflicts with signposts 3a and blows the cap (per-leaf + plumbing over-run)

- **Conflicts with signposts 3a (`forks/signposts.md` `## Taken`)**: For `plumbing`, 3a requires *"existing replays + one thin real run per touched blueprint, early"* — not 5 bench runs per leaf. Charging 5 bench runs to plumbing leaves burns 4–5x more than 3a asks for.
- **Per-leaf blows `[C4]`'s 60-run cap**: Charts 4, 5, 7, 8, 9, 10, 11, and 12 will produce ~25–50 leaves touching plumbing or model-read text. Rerunning 5 runs × touched jobs per **leaf** easily reaches 100–200+ runs and stalls the session early.
- **Fix**: Run the 5-run bench **once per chart (at chart close, not per leaf)** for charts that change model-read text or runtime behavior, on touched jobs only. Keep individual `plumbing` leaves on 3a (replays + at most 1 thin smoke run). Total session spend then fits inside ~45–60 runs (15 baseline + 10 walk-slice before/after + ~25–35 chart-close runs).

## [C3] Pin the Claude Code binary for bench runs instead of paying twice

- Captures already drifted `2.1.331/332 -> 2.1.334` in 4 days. Without pinning, routine Arch/Omarchy package bumps force rerunning the `before` side (10 runs/job instead of 5) on nearly every chart, doubling cost.
- **Verified feasible on this machine**: `/usr/bin/claude` already sets `DISABLE_UPDATES=1` and execs one self-contained 398 MB ELF executable (`/usr/lib/claude-code/claude`). Copying it once (`cp --reflink=auto` to a bench-only path, run through the same account wrapper env) pins `2.1.334` across system upgrades while strictly obeying `forks/bench.md` `## Taken`. Rerun `before` only if Anthropic stops accepting the pinned binary or if model/effort changes.

## [C4] + [C6] A bare run-count cap hides 10x cost differences per run; report real scale

- Counting `[C6]` multi-phase walk slices (`~$6–$10/run`) identically to a single page-brief step (`~$0.90/run`) makes a "60 runs" cap ambiguous to the operator's subscription question.
- **Concrete scale from measured captures**:
  - 15-run baseline (with tighter `[C1]`: `$1.67` ecommerce SEO plan + `$0.90` single brief + `~$3.00` 3-page batch, ×5): **`~$28` API-equivalent** (`~270–350k` output tokens, `~25–30M` cache-read; `~1.4x` seat B's whole `framework-lean` charting session in `issues/chart/framework-lean/USAGE.md`).
  - 60 mixed runs (50 step/batch + 10 walk-slice): roughly **`$110–$180` API-equivalent** (`~1.3–2.0M` output, `~120–160M` cache-read; `~6–10x` seat B's session).
- **Fix**: Keep the 60-run cap **and** track cumulative output tokens / API-equivalent USD beside run count (or split the cap into `<= 50` step/batch runs + `<= 10` walk-slice runs) so the operator can confirm both volume and spend.

## [C5] No disagreement

Running each job on its real walk model and effort (`claude-sonnet-5-5/high` for `write-content`, `claude-opus-5-5` for SEO planning) is necessary for the numbers to mean anything.
