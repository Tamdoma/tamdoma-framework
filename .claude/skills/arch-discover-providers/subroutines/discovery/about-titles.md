# About Titles

## Purpose

Write one About page title per site that draws fresh in this plan, and freeze the titles in `<output_path>/pools/about-titles.json`. The wording is your own choice. Ground each title in that site's config: `working_title`, `persona_angle`, `target_keywords`, `site_type`, `target_city` and the client's `industry`. A title never copies a catalog title or another network's title. `scripts/build-pools.ts` checks only function (see Script checks) and owns every halt.

Inputs: `network_config_path` and `output_path` (the network's `00-network` directory).

On initial discovery the pools are not frozen yet, so this step runs from `discovery/topic-ownership` after its step 1 stock freeze. On a planned or live network it runs directly on the exit-4 title verdict.

## Procedure

Run every command from the repo root.

1. Check. Run:

```bash
bun .claude/skills/arch-discover-providers/scripts/build-pools.ts --check --pages plan \
  --network-config <network_config_path> \
  --output-dir <output_path>
```

Each `MISSING about-titles.json <site>` line names a site to title. If the check reports `INVALID about-titles.json <detail>`, stop and report the frozen file path and verdict. The freeze preserves frozen titles, so editing the research file cannot resolve that verdict. No title verdict means there is nothing to write. Go to step 4.

2. Research file. Write `<output_path>/about-titles-research.json` matching `schemas/about-titles.schema.json`:

```json
{ "titles": { "<site_id>": "<title>" } }
```

An existing research file is a resume. Use its entries for the sites the check names and write titles for any of those sites still missing from research.

3. Freeze. Run:

```bash
bun .claude/skills/arch-discover-providers/scripts/build-pools.ts \
  --about-titles <output_path>/about-titles-research.json \
  --network-config <network_config_path> \
  --output-dir <output_path>
```

It prints `keep about-titles.json <site>` for a title already frozen, `append about-titles.json <site>` for a new title, and `wrote <path>`.

4. Rerun the step 1 check. No title verdict may remain. Other verdicts follow the caller's route.

5. Halts surface verbatim:
   - `HALT: ABOUT_TITLES_INVALID: <path>: <detail>` names the invalid file. If the path is `about-titles-research.json`, correct the named research entry and rerun step 3. If the path is `pools/about-titles.json`, stop and report the halt for the frozen file.
   - `HALT: ABOUT_TITLES_SCOPE_UNCERTIFIED: <missing inputs>` means the fresh sites cannot be computed. Stop and report the missing inputs.

## Script checks

The freeze checks function only:

- The file matches its schema, and every key is a config site.
- Every site that draws fresh has a title.
- A title is not empty and not a formula (`About`, `About Us`, `Our Story`, `About <name>`).
- Normalized, a title differs from every other title in the file and from the persona titles of sites that do not draw fresh (unaffected peers and kept deployed personas).
- Frozen titles carry over byte-identical and are never replaced.

No script judges wording.

## Output

The research file path, the freeze `keep`/`append` and `wrote` lines, the final check verdict, or the verbatim halt.
