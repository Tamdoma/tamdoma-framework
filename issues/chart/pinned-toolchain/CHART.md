# Chart: pinned-toolchain

## Destination

After `framework:update`, every package the release trusts is fully installed in the consumer and no project bun shadows the system bun, so every `bun run <script>` works with no manual step; and the pages deploy runs the wrangler the repo's own lockfile installs, so a shell node change cannot halt it. Opening map: slots/map-merged.md.

Route: lifecycle

## Forks taken

- [Bun install in consumers](forks/bun-install.md): updater install runs trusted scripts on a fresh node_modules; bun pin and its checks removed; engines floor unchanged (A)
- [Pages wrangler from the project](forks/pages-wrangler.md): root exact wrangler 4.54.0 found through one shared resolver; text file stays the record; missing reported as not installed (A)

## Open forks

none

## Fog

## Off route

- Rewriting every bare `bun` spawn in hooks and scripts to `process.execPath` (B F8): once no project bun shadows the system bun, PATH bun is the one bun; no report needs it.
- `--ignore-scripts` in `root-files.ts` `buildStagedLock`: lockfile-only, installs nothing (A,B,C,D).
- The duplicate `wrangler-emdash-version.txt` in the workers lane (C R3): neither report touches it.
- Raising `engines.bun` to `>=1.4.3` (B, C): changes what blocks an update, the operator's (signpost 4a, N4); not needed for this chart's outcome. Recorded for the operator.
- A framework test tying root `package.json`'s wrangler to the pages text file (D) and a cheap-lane run of the bun repro (D): each adds a blocking condition (signpost 4a); withdrawn after the focused check.
- Clearing `NPM_CONFIG_IGNORE_SCRIPTS` in the updater's install spawn (C): no consumer is known to set it.
- Moving pages to wrangler 4.143.1: needs a recapture and a Cloudflare token; deploy-lane or new intake.

## Pending steps

none

## Mode record

- mode 2026-11-12T10:27:09Z t3k /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/79cf386a-b1cd-4f04-ab64-ea8db09fa08c.jsonl: on full autopilot (operator words in INTAKE.md, Source: operator 2026-11-12; A answers the signposts and every fork; approvals stay the operator's); handed form-delivery, pinned-toolchain, review-records, domain-lane, dispatch-contract, deploy-lane, link-final-url, review-capture, redirect-continuity, ecommerce-keywords, client-offboarding; consultants B codex gpt-6.1-sol high, C pi meta/muse-wonder-full-1.0 high (effort A's choice, the operator named none), D claude claude-fable-5-2 medium, all door-created
- handover 2026-11-12T10:48:28Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/pinned-toolchain/door-reset.log: handed form-delivery (waiting: N3, N4), pinned-toolchain, review-records, domain-lane, dispatch-contract, deploy-lane, link-final-url, review-capture, redirect-continuity, ecommerce-keywords, client-offboarding; next pinned-toolchain; consultants B t1d9, C t1db, D t1dc; signposts issues/chart/form-delivery/forks/signposts.md; instructions: (operator 2026-11-12, mid-turn, whole session) "The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant."; (operator 2026-11-12, session start, every handed chart) "When you're done with each individual issue/epic, chart it and nudge the w-framework tab agent pane to start the process." (w-framework pane is hc t6); (operator 2026-11-12, by denying a Bash call, whole session) do not read .env files or Formspark tokens
- mode 2026-11-12T10:49:18Z t3k /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/1bac839f-9e5f-4054-9b98-e1fad6dbb5a4.jsonl: continue autopilot (handover 2026-11-12T10:48:28Z)

## Autopilot

- switch-on: INTAKE.md, Source: operator 2026-11-12
- consultant: B t1d9 codex gpt-6.1-sol high, C t1db pi meta/muse-wonder-full-1.0 high, D t1dc claude claude-fable-5-2 medium, all door-created by this door
- consultant: restarted for this chart as B t1df, C t1dg, D t1dh (same recipes); all exchanges collected, none lost
- signposts: A — original in issues/chart/form-delivery/forks/signposts.md
- route: lifecycle
- handed off: pinned-toolchain/updater-install, pinned-toolchain/project-wrangler, pinned-toolchain/drop-bun-pin (blocked by updater-install); `akrogon status` shows all three at plan.synthesis
- main step: none; human step for consumers already broken (start the updater once with `bun .claude/skills/admin-factory-update/scripts/run-factory-update.ts`), owner the operator, recorded in forks/bun-install.md Taken and ISSUE.md, blocks no chart
- recorded only: the five charts left open by earlier door sessions (directions-duplicate-site, framework-check-review, humanizer-occurrence-count, image-generation-lane, topic-theme-fit) wait on the operator's own replies and are not in this handed list; skipped identities #576, #583, #595, #596 are owned by those open charts and stay open; flaky tests from `akrogon flaky` are outside the handed list

Handed off 2026-11-12
