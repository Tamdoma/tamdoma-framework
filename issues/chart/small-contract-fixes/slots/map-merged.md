# Merged map: small-contract-fixes

Sources: slots/map-A.md, map-B.md, map-C.md. Tags name the slots that wrote the line.

## State on main (01b06a57e2)

- #949 reproduces. C ran the draft live: `inputs.workspace: "website"` emitted for dev-cf-workers-deploy go-live (C). A validated it: go_live passes without the key and fails with it (A). `createDraftHandoff` writes it for every skill (A,B,C).
- #952 reproduces by code read: `writeManifest` hard-codes `status: 'complete'`, `url_count` counts rows including status 0, `pull.ts` and `resolve.ts` both return `ok: true`, `latest.json` moves on every non-list crawl, doctor has no DNS/HTTP step (A,B,C). `resolve.ts` shares `executeCrawlAndFetch` (B,C).

## Fork 1: resolver-workspace (#949)

- Readers of `inputs.workspace`: (1) skills whose receiving manifest declares `workspace` in the active variant (deploy prep, admin-create-resume-state, dev-build-emdash, others) (B,C); (2) the `[workspace]` substitution in route subroutines' `outputs_written` paths, read by the dispatch validator and deliverable verification, which is why #451 added the write (A,C). `resolveReceivingManifest` does not include `outputs_written` (A, checked `subroutine-registry.ts`).
- Closed `inputs` schemas without `workspace`: deploy review_deploy/bring_up/go_live (A,B,C), dev-lens-connector and cast-draft-changelog (A,C; both `additionalProperties: false` at `properties.inputs`, verified by A with a JSON read).
- Options:
  - 1a write `inputs.workspace` only when the receiver reads it: the active receiving manifest declares `workspace`, or a route entry's `outputs_written` path holds `[workspace]`; both read through the functions the validator already uses (`resolveReceivingManifest`, `resolveRouteEntries`, `loadSubroutineOutputsWrittenResult`). Keeps `--workspace` interpolation and `WORKSPACE_BINDING_CONFLICT` when a value is already present (C pick; A's outputs-only rule and B's manifest-only rule are each half of it).
  - 1b manifest-only gate (B pick). Breaks #451's dev-build-astro page-assembly-prep case (resolver test T4): forms-provision templates `[workspace]` but the receiving manifest omits it (C,A).
  - 1c outputs-only gate (A pick). Breaks skills that declare `workspace` as an input but do not template it (C,B).
  - 1d widen the closed schemas (rejected A,B,C: keeps the class, signpost 5b).
  - 1e envelope field (rejected A,B,C: two sources or full migration of recorded handoffs).
- Pitfalls: `:1182` provenance push and `:1213` agreement check assume the key exists; gate them on the same helper (C). Doc `.claude/workflow/orchestrator/handoff-drafting.md` states the unconditional write; update in the same leaf (B,C). Variant not yet active when `deploy_action` is unresolved: gate on the active variant only, never "any variant" (C). A skill reading `workspace` from prose without declaring it loses it; leaf greps first (B).

## Fork 2: crawl-outcome (#952)

- Q1 artifacts on a no-reach crawl: write the manifest with a non-complete status, leave `latest.json` unmoved, return `ok: false` so the runner exits 1 (A,B,C). Rejected: throw before writing (loses evidence) (B,C); flip `ok` only (latest points at a failed crawl) (A,B).
- Q2 rule: failed when internal_all.csv has no row whose `Status Code` is an HTTP status (zero rows and missing file included) (A,B,C). Rejected: a share of failed rows (no named source) (B). CSV must be parsed with header and quoting, BOM stripped (B,C); B names `.claude/skills/_shared/libraries/parse-csv.ts` and asks whether an integration may import from the skills tree.
- Q3 list and skip-crawl: apply the same rule (A,C); B: decide in the leaf with one case each way.
- Q4 doctor DNS/HTTP step: cut while N1 is pending; the derived outcome catches the failure class, including DNS breaking between doctor and pull (A,B,C).
- Q5 status vocabulary: `failed` (A,C) or `no_response` (B). One value either way.
- C2 prose in `whole-skill-crawl.md` reads the pull result / manifest status and states no rule of its own (B,C). Five readers already compare `status !== "complete"` and need no change (B,C).
- Test: `seo-spider.test.ts` asserts a hand-copied `status: 'complete'`, `url_count: 3`; the fixture export drives the expected status (B).

## Split

Two independent leaves, no shared file, no order (A,B,C).

## Where slots differ

- Fork 1 gate: 1a (C) vs 1b (B) vs 1c (A). A now takes 1a: each single-reader gate breaks a real reader.
- B said lens and changelog schemas do not close `inputs`; A's read shows both do (`additionalProperties: false` under `properties.inputs`).
- Q3 list mode: uniform (A,C) vs case-by-case (B).
- Q5 vocabulary: `failed` (A,C) vs `no_response` (B).
- CSV parser source: skills-tree import (B) vs a local parser (C, not named).
