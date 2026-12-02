# Brief: record-step-from-handoff

## What

`record-design-step.ts` takes one argument, `--handoff <path>`, and reads everything else from that handoff: the network (log location), the site, the revision and the step. `--network`, `--site`, `--revision`, `--step` and `DESIGN_LOG_PATH` are removed. The two workflow callers (`record-homepage-chain.ts` `recordStep`, `run-satellite-live-replay.ts` `recordDesignStep`/`recordDesignSteps`) pass only the handoff and drop their own copies of the derivation. `design-satellite-homepage/SKILL.md` `## Phase lane` step 4 prints the full command `bun .claude/skills/design-satellite-homepage/scripts/record-design-step.ts --handoff <path>`, which runs as written.

## Why

Tamdoma/tamdoma-framework#950: the command step 4 shows exits 2 ("no log destination") because it lacks `--network`, which no framework file supplies. The handoff the command already receives holds every value the flags carried, and the same derivation is copied in two workflow scripts and done by hand in step 4. One reader of the handoff removes the failing flag and the copies (signpost 5a).

## Done-criteria

1. The step 4 command, run with its working directory inside a git repo and no `DESIGN_LOG_PATH`, on a site handoff shaped like `design-prep.ts` `siteHandoff` output that has an effort-evidence record, exits 0 and appends one row to `<repo>/seo/satellite-network/<inputs.network_id>/00-network/homepage-design-log.jsonl`. Proven by the leaf's own test of the script.
2. The script classifies a handoff in this order: `route: network-plan` → plan; else `skill: write-satellite-content` → display-copy; else a site unit (B). Each kind logs these values (one right answer each), proven by the leaf's own test over handoffs shaped like the producer's output:
   - plan (`route: network-plan`): `step: plan`, `site: network-plan`, `revision: null`;
   - display-copy (`skill: write-satellite-content`): `step: display-copy`, `site: <site id>`, `revision: null`;
   - site unit without `inputs.repair` (create, redesign): `step: design`, `site: <site id>`, `revision: <n>` from the id's `-c<cycle>-r<n>` tail;
   - site unit with `inputs.repair` (repair, rebind): `step: repair`, same site and revision rule.
3. A handoff file that does not parse, or lacks `inputs.network_id`, `work.items[0].unit_id`, or (for a site unit) the `-c<cycle>-r<n>` id tail, exits non-zero with a message naming the missing field, and writes no log row. Proven by the leaf's own test.
4. Any argument other than `--handoff <path>` exits 2 with the usage line. Proven by the leaf's own test.
5. `record-homepage-chain.ts` `recordStep` and `run-satellite-live-replay.ts` `recordDesignStep`/`recordDesignSteps` pass the script `--handoff <path>` only and hold no revision or step derivation for it; reading the site for their own event ids stays (B). For `run-satellite-live-replay.ts` this is proven by the existing test of `recordDesignSteps`, whose handoffs then carry `inputs.network_id`; for `record-homepage-chain.ts`, a granted paid script that signpost 7a keeps from running, by the diff and typecheck (B,C).
6. No file under `.claude/` reads or sets `DESIGN_LOG_PATH`.
