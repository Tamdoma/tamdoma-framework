# Brief: finalize-single-writer

## What

`.claude/skills/write-satellite-content/scripts/finalize-network.ts` no longer assembles pages. The recovery block that calls `assembleMain` and its `EVIDENCE_UNCOMMITTED` / `ASSEMBLY_FINDINGS` branch are removed, and finalize writes no page, body or evidence file. Before any write, finalize collects every keep-set slug whose evidence file (identified by file name, never by the `slug` inside it) has no `generation` stamp. It refuses with one halt, `EVIDENCE_UNSTAMPED`, listing those slugs in groups:

- units of the cycle's content manifest: re-enter at content-writing and re-dispatch them with `batch-lane.ts rewrite`, the halt printing the full command with its nine positional arguments resolved and `--units <ids>`;
- keep-set slugs outside that manifest whose `briefs/<slug>.json` and `bodies/<slug>.body.md` both exist: the printed `assemble-page.ts <spec> <body>` command for each;
- keep-set slugs outside that manifest missing either draft: the missing files, and the route: restore those drafts, or select the page in a new cycle and run content-prep and content-writing before finalizing.

`content-writing` joins `entry_phases` in `.claude/workspaces/seo/blueprints/satellite-network-v2.md`, and the frontmatter and the prose paragraph that restates the list change together. The `write-satellite-batch/SKILL.md` sentence saying finalize fails `FINALIZE_MANIFEST_SCHEMA_INVALID` on unstamped evidence is updated to the new halt.

## Why

Finalize re-assembles unstamped pages, which changes the bytes the completion record hashed. Its own `sync` then flips those units to pending, it still exits 0, and the phase advances with units pending (#634). Finalize becomes a second writer of batch work.

## Done-criteria

1. A keep-set manifest unit with unstamped evidence makes finalize halt before any write, naming `site/slug` and the rewrite recovery, with no page, body or evidence file changed. Running the printed recovery on the fixture (enter at content-writing, the printed `batch-lane.ts rewrite`, the worker's assembly, and the completion hook's `evaluateAttempt` on that rewrite attempt) leaves the unit complete in the outcome store, and the next finalize run completes with the unit still complete in the content manifest. Proof: own test, red before (finalize assembled and exited 0) and green after.
2. A retained keep-set page outside the manifest with unstamped evidence halts, naming its `assemble-page.ts` command when both drafts exist, and naming the missing files and the restore or update-cycle route when a draft is missing. Running the printed command in the first case makes finalize complete. Proof: own test, one case of each.
3. An unstamped draft named `page-01.json` whose `slug` field claims `other-page` halts naming `site-1/page-01`. Proof: own test.
4. `enter-blueprint.ts satellite-network-v2 --bind network_id=<fixture> --at content-writing` enters the phase instead of failing `ENTRY_PHASE_NOT_DECLARED`, and an undeclared phase still fails. Proof: own test in `v2-entry-phases.test.ts` style, plus `test-satellite-network-blueprint.ts` green.
5. content-review's re-run of finalize after a page edit (`lanes/satellite.md`) completes as before. Proof: `rework-content-review.test.ts`, `finalize-network.test.ts`, `client-voice-spine.test.ts`, `expected-work.test.ts` and `content-batch-negative.test.ts` green.
