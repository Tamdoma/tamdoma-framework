This round answers the operator's question (does a later landing offer joining a live site exist today?) and settles how it works for static builds, so the EmDash join sits on top of it. Paths under `.claude/`, read 2026-09-29.

### Does it exist today?

No (A,B,C). A named workspace has one state root, one artifact root and one `deploy.yaml` with one repo and Worker (workflow/orchestrator/workspace-activation.md:60-86, dev-cf-workers-deploy/subroutines/prep/resolve-deploy-target.md:21-85). Deploy can reuse a named Worker and its Builds trigger (dev-cf-workers-deploy/scripts/deploy-core.ts:1530-1542, B). That covers redeploying, not adding an offer. Re-entering a blueprint in the same workspace is supported: it refuses unfinished work, clears the old dispatch records and extension selections, and starts fresh with declared bindings (hooks/infrastructure/hook-state-checkpoint.ts:669-748, B, A checked). But `[project]` falls back to the scope or blueprint name when no project is passed (hooks/infrastructure/handoff-resolver.ts:241-248, B). A second offer would write into the first offer's deliverable folders, and its build would land in the same Astro project with no offer isolation (B,C).

### 1 · How does a second offer's walk start?

Research: better-than-training · sources above, admin-select-blueprint/SKILL.md:96-108 (selection writes `selected_extension_ids`, C) · both peers chose sequential per-offer walks in one workspace.

- **1a (recommended, A,B,C)** Offers are walked one after another in the client's landing workspace and repo. The blueprint declares an `offer_slug` binding, and every handoff passes it as the project, so each offer's deliverables stay in their own `[project]` folders (B). Re-entry uses the existing blueprint entry, not manual state edits. Each new walk answers the extension offer again, which is where "new client site" or "add to client site" gets picked (C). Offers run live at the same time, but their walks don't need to run in parallel (B).
- **1b** One workspace per offer sharing one deploy target. Each workspace has its own artifact root, so there's no single Astro project to join (B,C).
- **1c** A mini-blueprint per later offer. It would restate the landing walk's forty phases every time (C).

Pitfall: before re-entry, the finished offer's receipt and evidence paths are saved, because entry clears the old dispatch records (B).

### 2 · How does a static offer join the live site without changing the others?

- **2a (recommended, A; B,C on the parts)** Join is a landing blueprint feature, with or without EmDash.
  - The offer enters as `src/offers/<slug>/` with routes `/<slug>` and `/<slug>/v/<variant>`, reserved before assembly so they can't collide (B,C).
  - One `deploy.yaml`. Prep keeps the push checkpoint, bringup waits for Builds on the existing Worker, and go-live checks the new paths with no domain cutover (B).
  - Forms: one declaration per offer with its own env name. The existing merge keeps other offers' entries (dev-build-astro/subroutines/finalize/forms-declaration.md:51-59, B,C).
  - Analytics: the shared GTM and GA4 base (container, page view, consent) is reused, not recreated. Only the offer's own tags and triggers are added, named with the offer slug and firing only on the offer's paths. Today's apply reuses an exact-name match without checking its definition, so apply gains this path rule (arch-create-analytics-config/subroutines/apply/execute-api-sequence.md:5-37,114-135, B). A before/after read of the container proves nothing was removed. A browser check on one existing offer and the new one proves conversions land on the right offer with no duplicate events (B).
  - Proof that running offers didn't change: build the live commit and the new one the same way. For every existing route, compare the HTML with asset file names normalized, plus the contents of every CSS, JS, font and image file that route loads. Only declared additions like new sitemap URLs may differ, and anything else fails (A, from B's byte check and C's hash point). This is a new gate. The existing checksum script covers fixed files only (dev-build-astro/scripts/verify-astro-checksums.js:20-25, C).
- **2b** Diff every built file. Shared chunk names change when a new offer is added, so it fails for the wrong reason (C).
- **2c** Trust the folder split with no proof. A change to a shared layout or stylesheet goes unnoticed (C).

### 3 · What about landing pages already live as standalone projects?

- **3a (recommended, A,B,C)** Leave them as they are. The client's next offer starts the shared site. An old offer moves in only if the client asks. That's a separate job with domain, redirect and analytics continuity, and a good fit for a one-off mini-blueprint.
- **3b** Move every standalone project into a client site. It rebuilds live pages nobody asked to change.

### 4 · Is static multi-offer its own issue?

- **4a (recommended, A,B,C)** Yes. It's a prerequisite issue for the landing blueprint: the `offer_slug` binding, join-mode deploy, offer folders, analytics naming and the unchanged-output gate. The EmDash "add to client site" extension depends on it and only adds REST schema and entry creation, preview compare and publish (landing-hub 1a).
- **4b** Build both inside the EmDash epic. Static clients would wait on EmDash work they don't use.

Reply `1a 2a 3a 4a`, or a numbered free-text answer.

Challenge check
- 2a's proof merges B's byte check with C's point that shared asset names shift: compare file contents a route loads, not file names.
- Existence: C said a second run overwrites walk state. B showed re-entry is supported and the real gap is offer identity and isolation. A and C checked B's lines, and C withdrew the claim.
- Rebuttals (`landing-multi-offer-rebuttal-{B,C}.md`): B corrected analytics (reuse the shared base, path-limited offer triggers, browser check on old and new offers). C had none.
