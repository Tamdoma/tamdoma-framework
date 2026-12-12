# Design: lens-round-keeps-all-comments

## Binding decisions, verbatim

### Signposts (A's picks under Full autopilot, 2026-12-12, not operator words; source issues/chart/satellite-live-anchors/forks/signposts.md)

1a What the client sees or sent wins: the next run copies it into the record once, word for word, and every later step reads the record. 2a Client material shows in the pull's own output that every reader sees. 3a not applicable (no text check). 4a A fix keeps its red-before and green-after run as the record and adds at most one step to an existing kept test, only under the keep rule; dead test helpers found on the way are deleted. 5a A low-confidence warning about live client data gets one read-only look at a real client repo before it is dropped.

### Round record keeps every comment (forks/round-record.md, Taken)


A's pick under Full autopilot, 2026-12-12, not operator words: 3a, in this final shape. Decided by signpost 1a (the record holds what the client sent) and the evidence above.

1. `lens pull` with no `--status` fetches the project, calls `status=open`, then `status=resolved`, then fetches the project again. When the project's `annotations_updated_at` differs between the two project reads, the pull fails with a typed error and writes no snapshot (a comment changed state or was added during the pull). Otherwise it writes one snapshot holding both responses, each comment with its own `status`, and `filters.status: all`. (C, second check, replacing the earlier one-row-per-id rule: no call order covers both resolve and reopen.)
2. `--status open` or `--status resolved` makes the one filtered call as today. Any other value fails before any call, naming the value. (B, C)
3. A call that returns 500 rows (the Lens page cap, `handlers/annotations.ts` `LIMIT 500`) fails the pull with a typed error naming the status and the cap, writing no snapshot. (C)
4. Readers act only on open comments: `whole-skill-mockup-refine.md` Step 2 selects `status: open` before any disposition, and its coverage rules ("Never silently drop an annotation", "Every annotation in the snapshot appears in the round block") say every open annotation; `apply-site-annotations.md` Step 1 selects open annotations (in batch mode, those of them listed in `repair.items`) and Step 3's "exactly one established disposition per annotation" says per open annotation; `local-business-website.md` `site-client-review` step 2 puts the round's open annotation ids in `items`. (B, C)
5. No edit to `connectors/resolve.md`: its pre-upgrade recovery replays snapshots pulled with the old `open` default. `resolve.ts` is unchanged. `connectors/pull.md` Step 2 stays a byte-identical copy; `target` stays verbatim.

Rejected: 3b (stale `open` on merged rows), 3c (files pile up, latest still incomplete), 3d (blocks new comments), one unfiltered call (500-row cap across both states drops old open comments silently).

Cost stated: a project that reaches 500 resolved comments cannot pull until Lens adds paging (Stopsol holds 137 after its rounds). A pull that races a client edit fails and is rerun.

Avoidance mechanisms, binding: the project-stamp comparison; the 500-row typed failure; `--status` limited to two values; open-only selection in every comment reader named above; proof by recorded runs of the real `pull(ctx)` with stubbed fetch.

Standing dissent: none on the shape. B's dissent on the leaf split is in CHART.md `## Autopilot`.

```
3a  pull ─> project(stamp1) ─> open[] ─> resolved[] ─> project(stamp2)
         stamp1≠stamp2 or any page = 500 ─> FAIL, no file
         else ─> latest.json {filters.status: all, open + resolved}
               ─> round-NNN/annotations.json (byte copy)
               ─> refine / apply-site act on status: open only
```

### Excluded: client images (forks/client-image-output.md, forks/built-site-images.md)

The image-reading function, the `clientImages` result field, the `- Client images (N):` line and apply-site's image rule belong to lens-pull-shows-client-images, a parallel leaf.

### Standing design

/home/ivan/.akrogon/releases/5d5312427a4438c717aaf3db9a46ff1bc753ec84/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: criteria 1 to 4 are mechanical and take a recorded run first: a throwaway script outside the worktree, through `akrogon run-check`, calling the real `pull(ctx)` from the leaf worktree with `globalThis.fetch` stubbed per request URL as the existing `describe('lens pull')` case does. Red on the base: criterion 1 (the base sends `status=open` and the resolved comment is absent), 3 (the base writes 500 rows), 4 (the base sends `status=all`). Criterion 2's stamp check is new behavior: red shown by the base writing a snapshot. The existing `lens pull` case's annotations stub (it returns all five mixed-status rows for any status) and its assertion that the URL ends `annotations?status=open` are false expectations after this change and are rewritten, the stub filtering by `status` over the four-request sequence, with that reason (B). A lasting step joins that case only under the keep rule (reason to weigh: a later pull edit drops resolved comments again, every check stays green, and a round loses the client's closed comments and their uploads, #1061). Criterion 5 is skill text: B reads the edited sections.

## Leaf architecture

- Owned: `integrations/lens/commands/pull.ts` (status handling, the call sequence, the stamp and cap failures), `integrations/lens/shared.ts` (a new typed pull error class if placed beside `LensHttpError`; `filters.status` typing or `writeLensArtifacts` if needed) (B), `integrations/tests/lens.test.ts` (the `lens pull` case's fetch stub and URL expectation (B); at most one step under the keep rule), `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md` (Step 2 selection, the "Never silently drop an annotation" hard rule, the manifest rule "Every annotation in the snapshot appears in the round block"), `.claude/skills/dev-build-astro/subroutines/targeted/apply-site-annotations.md` (Step 1 selection with batch mode, Step 3 disposition rule), `.claude/workspaces/website/blueprints/local-business-website.md` (`site-client-review` step 2 `items`).
- Interfaces: a new typed error class (for example `LensPullError`, following the per-domain pattern of `LensClosureProofError` and `LensSchemaDiscoveryError`; `LensHttpError` is for non-2xx responses only) carries a failure code plus the offending `--status` value, the status and the cap (500), or both `annotations_updated_at` values (B); no snapshot file is written on any failure. The project's stamp comes from `parseLensProject` `annotationsUpdatedAt` (Lens computes `MAX(updated_at)` over the project's comments, `workers/api/src/handlers/projects.ts`; seen live in the 2026-12-12 probe result as `annotationsUpdatedAt`). The cap is the Lens list query's `LIMIT 500` (`workers/api/src/handlers/annotations.ts`, Lens 8b8b402); the constant names that source.
- State it changes: `annotations.latest.json` now holds resolved comments by default, and so does each `round-NNN/annotations.json` copied from it. Consumers: the three skill texts above (changed here); `integrations/lens/commands/resolve.ts` (reads by id, ignores status, unchanged); `mockup-paragraph-coverage/scripts/lib/pairing.ts` (checks only the path, unchanged); `connectors/resolve.md` pre-upgrade recovery (replays snapshots pulled before this change with the open default, unchanged); `buildLensMarkdown` `groupAnnotations` (already sorts open before resolved).
- Not covered and harmless: a comment deleted during the pull may leave the stamp unchanged, so the snapshot holds a comment that no longer exists; nothing the client sent is lost. A project with no comments reads `null` twice, which compares equal (C).
- Open for the plan: whether `url` filtering combines with both calls (it should apply to each call as today).
- Exclusions: Lens API paging (Tamdoma/lens, recorded Off route); `connectors/pull.md` (byte copy unchanged); `connectors/resolve.md`; client images (lens-pull-shows-client-images).
- Dependencies: none. Parallel with lens-pull-shows-client-images over the same four files; whichever lands second rebases.
