# New seeds #119, #120: merged map A and B

## F1 · #119 launch drops removed files (A,B)
- Cause: launch-core.ts:587-599 reads only `written_paths` and passes them to `commitExactFiles` (repo-provision.ts:183-201). The receipt's `removed_paths` (export.ts:248) is never read. write-profile deletes src/pages/about.astro (write-profile.ts:520-535,633-635, B).
- Owner: merged `emdash-launch`. Its brief criterion 4 names a written-path-only commit (brief.md:33-34), so the original contract was too narrow (B). New fix leaf, no reopen.
- Fix: commit the tracked removals together with the writes in the same scoped commit.
- Pitfall (B): `removed_paths` also lists untracked dist files. Select by Git membership (tracked in HEAD), never by filesystem existence and never with `git add -A`.
- No operator fork. Proof is a real temporary Git repo test inside the leaf. The live hub rerun belongs to emdash-offer-join (B).

## F2 · #120 join bring-up demands 200 on draft routes (A,B)
- Cause: deploy-core.ts:1442-1456 puts the joining offer's routes in the required-200 set, and runJoinBringUp (:1739-1765) checks before publish. The kit pattern returns 404 for an entry that is not public (pattern-emdash-offer-route.astro:35-56). The locked order is draft, deploy, signed preview compare, publish (offer-join design.md:232-244).
- Owner: merged `offer-join-deploy` (issues/closed/landing-multi-offer). New fix leaf.
- Fork Q1, what passes bring-up for the joining draft routes:
  - 1a (A,B): a declared draft stage. The joining routes must answer anonymously as private (not 200), existing offers and setup stay 200, and the next phase (signed preview compare) proves rendering. After publish the existing 200 checks apply.
  - A adds: require exactly 404 with `redirect: "manual"`. A missing EmDash route fell through to a 302 to /404 (offer-join design.md:157), so 404 vs 302 may separate "deployed draft" from "not deployed". Needs a live probe. B: a missing route may also 404 through the `[slug]` catch-all, so bring-up alone may not prove the route is deployed.
  - 1b (B): bring-up also fetches each joining route through a signed preview URL. This proves rendering earlier, but brings preview tokens into deploy-core.
  - Rejected (A,B): marking the routes optional. deploy-core.ts:1458-1466 promotes emitted optional routes back to required (B), and it hides the check (report.md:154).
- Probe before handoff: on a live hub, an anonymous GET of a draft offer route and of a never-deployed route with redirect manual, then the preview URL. A's attempt was denied by the permission prompt (it reads .env and calls the hub). The old hubs are deleted (report.md:163-165), so a fresh hub or draft is needed.

## F3 · Join prep compares nothing on EmDash (B, A verified)
- unchanged-output.json shows `pass: true, routesCompared: 0`, with setup and spring-sale in `notBuilt` (report.md:158). EmDash renders at request time, so the static dist has no HTML (unchanged-output.ts:139-152, compareSites:709-710).
- Not in any seed. (A) It does not mechanically block offer-join's criteria. Criterion 4 compares on the local fixture, and criterion 12 compares live captures after the run.
- Placement disagreement: B puts it in the #120 chart and resumes offer-join after it lands. A gives it its own chart that does not block the resume, because it needs a runtime choice (local EmDash vs isolated Cloudflare preview, B Q2) plus probes.

## F4 · Fleet backup is blocked by #113 (A,B)
- deploy-core test file: 238 pass, 1 fail on both the leaf and base ab700d4cc, with different fixtures (07 vs 13) and the same setViewportSize tail (fleet report.md:194-210, B). The existing capture-hang chart covers it, with 2 untaken forks.
- (A) Under verify-gate 2c every merge runs test:cf-workers-deploy, so this flake can block every merge, including the #119 and #120 fixes. capture-hang comes first. (B) agrees: "Prioritize #113's trace".
- (B) capture-hang's destination says "within budget" and capture-bounds asks for bounded waits, which conflicts with the no-clock lock. Fix this wording when that chart is taken.

## Split (A,B except where noted)
- New chart launch-removed-paths (#119): direct, 1 leaf, no fork.
- New chart join-draft-routes (#120): fork Q1, 1 leaf.
- F3: own chart (A) or inside #120 (B).
- Existing capture-hang (#113): take first.
- Resume: after the #119 and #120 fixes merge, the operator runs `akrogon phase emdash-offer-join check.fix` and the rerun uses a fresh hub with the original about-page fixture (B). Fleet-backup resumes at check.fix after the capture-hang fix merges.
