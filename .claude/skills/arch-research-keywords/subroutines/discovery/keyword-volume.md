# Keyword Volume

## Purpose

Pull Google Ads keyword ideas for every planned area, cut them to the candidate terms, and read the volumes the ideas left out. Every task carries the plan's Ads language code, or no `language_code` when Google Ads does not list the search language; the plan step's log line then says there is no Ads language filter. Saved answers count only when they are in the plan's Ads language, so a changed language or keyword list is paid again under the usual cost cap, and an unchanged task reuses its saved answer at $0.

## Procedure

`<max>` is `max_cost_usd_per_call.value` from `.claude/skills/arch-research-keywords/data/settings.yaml`.

The integration runner reads paths as plain filesystem paths, not as project paths. Run its commands from the project root, and pass `<rel>`: the run folder `<run>` with its leading `/` removed (`/.spec/workspaces/...` becomes `.spec/workspaces/...`).

A homepage-only plan (`plan.yaml` holds `homepage_only: true`) skips the keyword-ideas pull in step 1. Step 3 (`cut-ideas.ts`) then plans region volumes only: `candidates.yaml` holds `terms: []` and `volume-tasks.json` holds only the region phrases at the area code. Step 5 reads volumes only for those region tasks.

1. Pull keyword ideas:

```bash
cd "$(git rev-parse --show-toplevel)" && bun run integration dataforseo keyword-ideas --input <rel>/ideas-tasks.json --out <rel>/answers --max-cost <max>
```

2. Copy the command's cost line to the execution log. Saved answers are reused at $0 on a rerun.
3. Cut the ideas to candidates:

```bash
bun "$(git rev-parse --show-toplevel)/.claude/skills/arch-research-keywords/scripts/cut-ideas.ts" --plan <run>/plan.yaml --answers <run>/answers --out <run>
```

4. Exit 0 writes `<run>/candidates.yaml` and `<run>/volume-tasks.json`. Stdout prints `candidates: N` and `volume tasks: N`. City phrases ride `volume-tasks.json`.
5. When `<run>/volume-tasks.json` is not `[]`, read the missing volumes and copy the cost line to the log:

```bash
cd "$(git rev-parse --show-toplevel)" && bun run integration dataforseo search-volume --input <rel>/volume-tasks.json --out <rel>/answers --max-cost <max>
```

6. When it is `[]`, make no `search-volume` call.

## Output

`<run>/answers/`, `<run>/candidates.yaml`, `<run>/volume-tasks.json`, and one cost line per DataForSEO command in the log.
