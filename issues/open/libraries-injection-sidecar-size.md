# Seeded Issue

## Observed Behavior

Every handoff gets a generated `<handoff-id>.libraries.md` sidecar ("BEGIN INJECTED LIBRARIES": domain principles, seo-conversion-blueprint, humanizer contract, reconciliation). For the execution handoffs it is 5,617 words, 87k bytes; for the prep handoff it was 141k bytes. Two effects:

1. The worker `cat`s the handoff and the sidecar together. The result exceeds the tool-result limit, so Claude Code spills it to `~/.claude/projects/<slug>/<session>/tool-results/<id>.txt` and the worker then `Read`s that file back. The same bytes enter context twice (once truncated, once in full). The four largest Read results in every execution transcript (39k to 61k bytes) are these spill files.
2. The sidecar content is identical for all five parallel workers and identical to the libraries the worker then loads again through `SKILL.md` `libraries.targets` (`seo-conversion-blueprint.md` 4,110 words, `humanizer-contract/INDEX.md`, `humanizer-seo-reconciliation.md`). The same library text is in context two or three times.

Five identical 87k sidecars were written for round 1, and there are eight `.libraries.md` files in the workspace handoffs folder for the day.

## Expected Behavior

Library text enters a worker's context once, in a form that does not overflow a single tool result.

## Where It Happened

Consumer project D & R Maintenance, every handoff of the day. Largest impact on `content-writing-prep` (141k) and `content-writing-execution` (87k times 5).

## Reproduction Context

Dispatch any `write-content` handoff. Compare `<id>.json` size to `<id>.libraries.md` size and count how many times its contents appear in the worker transcript.

## Urgency

High. Fixed cost per worker before any work starts, and it is duplicated by the skill's own library loading.

## Grounding Anchors

- `.claude/hooks/` — the code that writes `.libraries.md` next to the handoff (search "BEGIN INJECTED LIBRARIES")
- `.claude/skills/write-content/SKILL.md` — `libraries.mode: conditional`, `targets.subroutines.batch/batch-writer`
- `issues/open/2026-09-08/learnings/analytics/big-results.tsv` — spill-file Reads per worker
