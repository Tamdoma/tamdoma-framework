# Brief: main-session-writes

## What

The orchestrator write guard honors a live declared-output window for a main-session caller (no agent id) only when that window's dispatch skill is registry-inline. `technical-seo-fix` writes its manual plan at `.spec/workspaces/website/user/technical-seo-fix/<site-slug>/execution-plan.md` and names that path as the phase deliverable and handoff path; its `consumers:` append is deleted; deliverable discovery reads the root `promotion.yaml` and lists the site packs under it. `propose-map.ts` treats an absent decisions authoring file as zero decisions.

## Why

Seed #661. Inline `dev-build-redirects` cannot write `mapping-decisions.yaml` inside its own open window because the guard honors windows only for agent callers, and `propose-map.ts` exits ENOENT before the agent drafts the file. The manual `review-and-plan` step names a deliverables path the main session may not write. `consumption-finalize` appends to a shared `promotion.yaml` that nothing reads, and discovery globs `*/promotion.yaml` while promotion writes one root record, so no pack is found.

## Done-criteria

1. During an inline `dev-build-redirects` dispatch, the main session writes `mapping-decisions.yaml` inside the dispatch's open window (#661).
2. The main session is still refused inside a live window whose dispatch skill is forked, and outside any window.
3. `propose-map.ts` with no authoring file writes a proposal that marks each inventory source matching a static route `live-route` and every other source unresolved, and with an existing file keeps its decisions. (B,C,D)
4. The `technical-seo-fix` review-and-plan steps and handoffs name the `user/` plan path, and the main session can write it (#661).
5. `technical-seo-fix` deliverable discovery lists a promoted technical-seo-audit pack from the root `promotion.yaml`, and `consumption-finalize` writes nothing under `.spec/shared/`.
