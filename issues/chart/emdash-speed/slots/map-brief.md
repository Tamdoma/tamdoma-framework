# Opening map brief: 9 new framework seeds (#260 to #268)

You are slot B or C, named in the one-line prompt. You are an independent charting peer for the chart-issues door run by slot A (pane wA:pMT). Work alone. Do not read the other slots' return files. Do not edit any repository file. Write only your return file.

## Return path

- Slot B writes: /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/map2/map-B.md
- Slot C writes: /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/map2/map-C.md

Write the whole file in one go when you finish. An empty or partial file reads as unfinished.

## Operator ask, verbatim

2026-10-15, first: "I want to chart all the pulled issues. Consolidate them and use slot B and C, they're already active agents, codex and anti-gravity. Find the simplest, easiest solution to implement that don't harm the system, that make it more efficient and faster."

2026-10-15, now: "Let's also do the consulting for the new issues that just came in. Map them out and consult with slot B and C so we can resolve those as well."

## Intake

Repository: /home/ivan/Work/infra/tamdoma/framework (registered key `framework`, main at 28d1f011c). Nine mirrored GitHub reports no chart or leaf owns yet:

/home/ivan/Work/infra/tamdoma/framework/issues/seeds/260-advertising-landing-page-copy-verify.md
/home/ivan/Work/infra/tamdoma/framework/issues/seeds/261-advance-phase-ts-refuses-to-close-a.md
/home/ivan/Work/infra/tamdoma/framework/issues/seeds/262-design-create-design-system-token.md
/home/ivan/Work/infra/tamdoma/framework/issues/seeds/263-emdash-sites-cache-pages-at-the-edge-for.md
/home/ivan/Work/infra/tamdoma/framework/issues/seeds/264-emdash-kit-serves-cms-uploads-as.md
/home/ivan/Work/infra/tamdoma/framework/issues/seeds/265-check-font-delivery-reads-font-family.md
/home/ivan/Work/infra/tamdoma/framework/issues/seeds/266-dev-cf-workers-deploy-mp4-assets-return.md
/home/ivan/Work/infra/tamdoma/framework/issues/seeds/267-redirect-continuity-inventory-script.md
/home/ivan/Work/infra/tamdoma/framework/issues/seeds/268-generated-scratch-and-fixture-installs.md

Reports cite consumer releases. Check each cited mechanism against current main before trusting it.

## Existing charts to compare before proposing a new one

Open charts written today from seeds #232 to #259 (no handoff yet). Read CHART.md and forks/ where a new seed may share the outcome:

- /home/ivan/Work/infra/tamdoma/framework/issues/chart/blueprint-walk (#258, #259 advertising-landing-page copy prep and execution). Compare with #260.
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/walk-resume (#240, #241: a walk can always close its phase, gate path binding, accepted residue). Compare with #261, #262.
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-launch (#234 to #239) and /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-live-adoption (#232). Compare with #263, #264.
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/workers-deploy-run (prep to client review, now with #251 _headers and #254). Compare with #266.
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/test-paths-with-spaces (framework:verify:core from a consumer checkout). Compare with #268.
- Other open charts are listed in /home/ivan/Work/infra/tamdoma/framework/issues/chart/*/CHART.md without a "Handed off", "Closed" or "Held" line.

Handed-off charts whose locked decisions bind related work:

- issues/chart/emdash-cms (runtime-shape: EmDash Cloudflare page cache; media fork). Binds #263, #264.
- issues/chart/mockup-delivery (font and media delivery, check-font-delivery). Binds #265.
- issues/chart/redirect-crawl-input (redirect-continuity extension inputs). Binds #267.
- issues/chart/phase-outcomes (phases close on current obligations). Binds #261.
- issues/chart/composition-contract (design_system_path and gate inputs). Binds #262.
- issues/chart/worktree-isolation, issues/chart/verify-speed (scratch and fixture locations). Bind #268.

Lessons: /home/ivan/Work/infra/tamdoma/framework/learnings/LESSONS.md. Reference index: /home/ivan/Work/infra/tamdoma/framework/docs/reference-index.md.

## Task

Produce your own territory map for these nine reports. Inspect the live code each report cites on current main and say whether the defect is still present.

Your file holds, in plain prose with path:line evidence:

1. Per report: still present on main (yes, no, partly) with the evidence line, the simplest fix you would defend, and its size (one-line, small, medium, large).
2. Grouping: the charts you would write, one per observable outcome, each with its reports. Say which reports fold into an existing open chart above instead of a new chart, and which are duplicates of locked work.
3. Material forks: each decision the operator must make that changes the outcome, with the options, your pick and reason, and what each option could break or invite later, not only now.
4. Pitfalls over the work's lifetime, each with what removes it.
5. Order: which charts unblock real runs first and which depend on another.
6. Anything surprising, contradictory or out of scope, flagged rather than dropped. Mark low-confidence items.

Favor the simplest change that removes the problem class without harming the system, per the operator ask. Prefer deleting a fragile part over guarding it. For outside behavior (Cloudflare caching, image transforms, Range requests), cite primary documentation with URL and date.
