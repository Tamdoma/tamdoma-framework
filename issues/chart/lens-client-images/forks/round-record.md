# Round record keeps every comment

## Question

### Q3 · How does the round file keep everything the client sent?

`connectors/pull.md` Step 2 copies `annotations.latest.json` byte-identically over `round-NNN/annotations.json` on every pull, and `pull.ts` defaults `status` to `open`. In #1061, after the operator resolved 53 of 57 comments, a re-pull in the same round left only the 4 open ones and the closed comments' uploads were recoverable only with `--status resolved`.

- 3a (recommended) The pull fetches both states by default and writes one snapshot, each comment with its `status`; the readers that act on comments select the open ones.
- 3b The copy-out merges each new pull into the existing round file by id. An open-only pull cannot tell "resolved" from "gone", so merged comments keep a stale `open`.
- 3c Archive the previous round file before overwriting. Files pile up and the latest file still lacks the resolved comments.
- 3d The copy-out refuses to overwrite. New comments in the same round cannot be pulled.

### Carries

Signposts 1a (what the client sent wins, copied into the record once), 4a. Related: [client image output](client-image-output.md), [built-site images](built-site-images.md).

## Findings

- Research: better-than-training · Lens `workers/api/src/annotationFilters.ts` `parseAdminAnnotationFilters` keeps `status` only when exactly `open` or `resolved`; `workers/api/src/handlers/annotations.ts` GET `ORDER BY created_at DESC LIMIT 500`, no paging; Lens 8b8b402, 2026-11-21 (A; cap found by C).
- Readers acting on comments: `whole-skill-mockup-refine.md` Step 2 and its coverage rules ("Never silently drop an annotation", "Every annotation in the snapshot appears in the round block"), `apply-site-annotations.md` Step 1 and Step 3 ("exactly one established disposition per annotation"), and `local-business-website.md` `site-client-review` step 2 ("Put the round's annotation ids in `items`"). None selects by status (B, C). `integrations/lens/closure-proof.ts` `DISPOSITIONS` has no resolved disposition (B). `resolve.ts` reads the snapshot by `annotationId` and ignores status (B).
- `connectors/resolve.md` `### Pre-upgrade mockup recovery` replays saved snapshots of rounds made before the manifest upgrade; all were pulled with the `open` default, so they hold open comments only (A, answering B and C's replay findings).
- Slots: 3a (A, B, C). Corrections adopted after rebuttal and two focused checks: two calls instead of one unfiltered call (C, the 500-row cap), typed failure on a full page (C), open-then-resolved order with one row per id (B, C), `--status` limited to `open|resolved` (B, C), coverage rules scoped to open comments (B, C), batch ids limited to open (B), no replay edit (A).
- Merged notes: [slots/forks-merged.md](../slots/forks-merged.md); rebuttals and checks: `slots/forks-rebuttal-{B,C}.md`, `slots/final-shape-check-{B,C}.md`, `slots/final-shape-2-check-{B,C}.md`.

## Charting proofs

- operation: `GET /v1/projects/{projectId}/annotations` with a status value other than `open`/`resolved`
- command: `akrogon run-check --holder <chart>/direct --name lens-status-all -- sh -c "cd /home/ivan/Work/personal/Stopsol && bun run integration lens pull --status all"`
- identity: Stopsol's own Lens project key (`LENS_PROJECT_API_KEY_PROD`, `LENS_PROJECT_ID_PROD` in Stopsol's `.env`, read by the runner itself, never printed)
- target: Lens production API, project 85714b0a-22c4-4c27-b8aa-8a83d51244b3 (Stopsol)
- version: Lens source 8b8b402 (2026-11-21); deployed worker version not read; Stopsol's installed integration from framework 7887c2c78
- date: 2026-12-12T01:42:56Z
- result: exit 0; 137 comments, all `resolved`; the earlier default pull's snapshot held the same 137 as `open`. 4 comments carry 6 images in `target.replacement_images` with keys `url, format, width, height, source_mime, source_size, final_size, uploaded_at`; 0 carry `replacement_image`. Log `direct/check-lens-status-all-1797039776822-4005656.log`.
- cleanup: Stopsol's `annotations.latest.json` and `.md` restored from a backup taken before the call; sha256 of both matched the originals.
- limits: free, read only. Shows that a non-`open` status value returns resolved rows and the live image shape. Does not show open rows (the project had none), behavior past 500 rows, or the `status=open` / `status=resolved` calls the leaf makes (those are today's documented filters, `--status resolved` used by the #1061 agent per the intake).

- operation: `GET /v1/projects/{projectId}/annotations?status=resolved`
- command: `akrogon run-check --holder <chart>/direct --name lens-status-resolved -- sh -c "cd /home/ivan/Work/personal/Stopsol && bun run integration lens pull --status resolved"`
- identity: Stopsol's own Lens project key, as above
- target: Lens production API, Stopsol project 85714b0a-22c4-4c27-b8aa-8a83d51244b3
- version: as above
- date: 2026-12-12
- result: exit 0; 137 comments, all `resolved`, `filters.status: resolved`. Log `direct/check-lens-status-resolved-1797040271006-73519.log`.
- cleanup: snapshot files restored from backup, sha256 matched.
- limits: free, read only. `status=open` is today's default call; its live form is the earlier Stopsol snapshot (137 rows `open`, `filters.status: open`) pulled before resolution, not re-run now since it would return 0 rows. Behavior past 500 rows is shown by source only.

## Taken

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
