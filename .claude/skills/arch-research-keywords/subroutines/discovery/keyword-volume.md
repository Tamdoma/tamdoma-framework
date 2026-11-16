# Keyword Volume

## Purpose

Pull Google Ads keyword ideas for every planned area, cut them to the candidate terms, and read the volumes the ideas left out.

## Procedure

`<max>` is `max_cost_usd_per_call.value` from `.claude/skills/arch-research-keywords/data/settings.yaml`.

The integration runner reads paths as plain filesystem paths, not as project paths. Run its commands from the project root, and pass `<rel>`: the run folder `<run>` with its leading `/` removed (`/.spec/workspaces/...` becomes `.spec/workspaces/...`).

1. Pull keyword ideas:

```bash
cd "$(git rev-parse --show-toplevel)" && bun run integration dataforseo keyword-ideas --input <rel>/ideas-tasks.json --out <rel>/answers --max-cost <max>
```

2. Copy the command's cost line to the execution log. Saved answers are reused at $0 on a rerun.
3. Cut the ideas to candidates:

```bash
bun "$(git rev-parse --show-toplevel)/.claude/skills/arch-research-keywords/scripts/cut-ideas.ts" --plan <run>/plan.yaml --answers <run>/answers --out <run>
```

4. Exit 0 writes `<run>/candidates.yaml`, `<run>/volume-tasks.json` and one `<run>/geo-volume-tasks-<n>.json` per geo file. Stdout prints `candidates: N`, `volume tasks: N`, then one `bun run integration dataforseo search-volume --input "<abs>" --out "<abs answers>" --max-cost <max>` line per geo file, with absolute paths. City phrases ride `volume-tasks.json`.
5. When `<run>/volume-tasks.json` is not `[]`, read the missing volumes and copy the cost line to the log:

```bash
cd "$(git rev-parse --show-toplevel)" && bun run integration dataforseo search-volume --input <rel>/volume-tasks.json --out <rel>/answers --max-cost <max>
```

6. When it is `[]`, make no `search-volume` call for it.
7. Run each printed geo line as given from the project root, one at a time, and copy each cost line to the log:

```bash
cd "$(git rev-parse --show-toplevel)" && <printed geo line>
```

## Output

`<run>/answers/`, `<run>/candidates.yaml`, `<run>/volume-tasks.json`, `<run>/geo-volume-tasks-<n>.json`, and one cost line per DataForSEO command in the log.
