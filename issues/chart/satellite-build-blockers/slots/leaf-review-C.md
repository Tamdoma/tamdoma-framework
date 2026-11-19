# Leaf review: satellite-build-blockers (Slot C, 2026-11-18, framework `c16a8faeb4`)

## `snapshot-page-reuse`

- **Path:line drift at `c16a8faeb4` (`design.md:10`)**: `.claude/skills/arch-discover-providers/SKILL.md:106` is now the no-route paragraph; the `finalize/build-pools-file` row stating recorded networks append citations instead of rebuilding pools is at `.claude/skills/arch-discover-providers/SKILL.md:103` (and `:112`). No objection to `brief.md` or the remaining design.

## `headed-launch-first`

- **Factual error / contradiction between `brief.md:6`, `design.md:8`, and Criterion 2 (`brief.md:15`)**:
  - `brief.md:6` and `design.md:8` (from `forks/headed-launch-order.md:39`) require `.claude/skills/_shared/subroutines/connectors/browser-automation.md` to state that *"any command other than `launch` with no running browser starts one headless"*, while Criterion 2 (`brief.md:15`) requires every launch statement to match `blepsis 324776f` (`blepsis:scripts/cdp-core.mjs`).
  - In `blepsis 324776fa2b`, `quit` (`blepsis:scripts/cdp-core.mjs:3267-3280`), `stop` (`:3422`), prefix target ops without `pages.json` (`:3435-3437`, `:3205-3209`), and isolated `render_*` ops (`blepsis:scripts/render.mjs`) **never** call `getWsUrl()` (`:464-529`) or `launchBrowser()` (`:734`). Only control ops that connect to the dedicated browser (`list_tabs` `:3256`, `open_tab` `:3321`, 32-hex target ops `:3182`, daemon attach `:2547`) auto-launch headless. Narrow `brief.md:6` and `design.md:8` to control ops that connect to the dedicated browser so Criterion 2 is satisfiable.
- **Binding decision 2 incomplete in `brief.md:6` and `design.md:22`**:
  - Binding decision 2 (`forks/headed-launch-order.md:39`, `design.md:8`) requires correcting **both** `browser-automation.md:147` (`chrome_not_found`) and `:162` (`invalid_port_file`, which references `chrome_not_found` and `dead_candidates` — neither exists in `/home/ivan/Work/infra/blepsis/scripts/`). `brief.md:6` and `design.md:22` name only the `chrome_not_found` row and omit `:162`.

## `probe-html-accept`

- **Factual behavior error in Criterion 1 (`brief.md:15` and `design.md:10`)**:
  - Criterion 1 states the server *"reads live through the dilutor liveness check and through the sourcing probe. Before the change it reads dead with status 500 after 2 attempts."*
  - `.claude/skills/arch-discover-providers/scripts/probe-source.ts:5-11,25-39` makes **1** request (no retry) and prints `{ url, http_status, final_url, fetched_title, probed_at }` with no `live`/`dead` field (before: `http_status: 500` in 1 attempt; after: `http_status: 200`), and `design.md:23` keeps its output contract unchanged. Only `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:1172-1195` emits `live`/`dead` and retries `500` to `2` attempts. State `http_status: 200` (vs `500` before) for `probe-source.ts`.
