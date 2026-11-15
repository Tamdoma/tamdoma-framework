# Keyword Volume

## Purpose

Pull Google Ads keyword ideas for every planned area, cut them to the candidate terms, and read the volumes the ideas left out.

## Procedure

`<max>` is `max_cost_usd_per_call.value` from `.claude/skills/arch-research-keywords/data/settings.yaml`.

1. Pull keyword ideas:

```bash
bun run integration dataforseo keyword-ideas --input <run>/ideas-tasks.json --out <run>/answers --max-cost <max>
```

2. Copy the command's cost line to the execution log. Saved answers are reused at $0 on a rerun.
3. Cut the ideas to candidates:

```bash
bun "$(git rev-parse --show-toplevel)/.claude/skills/arch-research-keywords/scripts/cut-ideas.ts" --plan <run>/plan.yaml --answers <run>/answers --out <run>
```

4. Exit 0 writes `<run>/candidates.yaml` and `<run>/volume-tasks.json`.
5. When `<run>/volume-tasks.json` is not `[]`, read the missing volumes and copy the cost line to the log:

```bash
bun run integration dataforseo search-volume --input <run>/volume-tasks.json --out <run>/answers --max-cost <max>
```

6. When it is `[]`, make no `search-volume` call.

## Output

`<run>/answers/`, `<run>/candidates.yaml`, `<run>/volume-tasks.json`, and one cost line per DataForSEO command in the log.
