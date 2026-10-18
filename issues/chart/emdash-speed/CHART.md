# Chart: emdash-speed

## Destination
A launched EmDash site serves most visits from the edge cache and serves CMS images resized through the Images binding, and every admin edit still reaches the live site.

Route: lifecycle. Two leaves:
- image-delivery (#264): adapter `/_image` delivery, wrapper normalization and the original-identity image check. Local, transferred.
- cache-proof (#263): deployed purge, SWR and cache-status proof that sets lifetime per route. Held for a live grant.

## Forks taken
- [Cache lifetime](forks/cache-lifetime.md): keep maxAge 300 and swr until the deployed proof. Redirect and menu purge gaps live in emdash core (upstream offers). A's pick in autopilot.
- [Image delivery](forks/image-delivery.md): adapter emits a capped WebP `/_image` src, compare checks the original behind each slot. Media lock kept, srcset and priority for converted components recorded as a gap. A's pick in autopilot, B dissent recorded.

## Open forks
None.

## Fog
None.

## Off route
None.

## Pending steps
- cache-proof drafted 2026-10-18 ([cache-proof-draft](slots/cache-proof-draft/), B final "agree" in [live-leaves-final-B](../emdash-launch/slots/live-leaves-final-B.md)), blocked-by fresh-bringup. Held: redirect change, offer variant write and entry slug change have no recorded real call ([cache-proof-proof-gaps](slots/cache-proof-proof-gaps.md) PG1-PG3). They need a real EmDash site, which exists after fresh-bringup merges. Then run PG1-PG3 on a throwaway site under G1 and G1c, record them, and transfer. G1c proof (workers.dev cache and purge) is in [cache-lifetime](forks/cache-lifetime.md) Proof records.
- G1c granted 2026-10-18 (Q5): each cache-proof run may create one private throwaway GitHub repo `Tamdoma/probe-<YYYYMMDD>-cache-proof-<n>` with `TAMDOMA_GITHUB_REPO_TOKEN`, deleted and read back 404 every run. Q6: edge caching is tested on workers.dev first, and a throwaway custom domain needs a new approval only if that fails. Operator 2026-10-18, verbatim: "5 yes | 6 yes | 7 ok".
- G1 widened 2026-10-18 (Q2): the cache-proof leaf may run its live work inside the leaf, throwaway resources only, deleted and absence-checked every run. Operator 2026-10-18, verbatim: "1 - yes | 2 - yes | 3 yes | 4a - yes, 4b - yes one ledger, token name - I don't have it yet, tell me what exactly to create, and exact permissions, then you can create a throwaway database |".
- G1 granted 2026-10-18: cache-proof on one disposable EmDash Worker (P1, P2, P4). Operator 2026-10-18T06:10Z, verbatim: "Q1 one, Q2 yes, Q3 1a, G1 yes, G2 yes, G3 yes, G4 yes, G5 later, G6 yes, G7a yes, G7b later. Just make sure to delete the throwayas carefully when youre done. I want to keep my cloudlfare account fully clean." Cleanup is mandatory on success and failure, with an authenticated absence read-back for every created resource. No retention. Next: A runs the charting proof, then drafts cache-proof.

## Mode record
- mode 2026-10-17T17:04:09Z wA:pMT 773ba851-3d2f-4491-861b-1432f9e5c45a: on, handed list seeds #269 to #295, #297 and #298 plus the 17 open charts, consultant B (wA:pMS, codex), C not used

## Autopilot
- switch-on: [INTAKE.md](INTAKE.md) `## Source: operator 2026-10-17 autopilot`
- consultant: B (wA:pMS, codex), sessions 01a13578-96c9-7ec3-b4f7-6adfe5193e3c (systems map) and 01a14ad0-9af1-7b03-828a-abef37155db7 (rebuttal). C (wA:pTE) is not a consultant in this mode.
- route: lifecycle, debate set at the handoff review

## Handoff
- Transferred 2026-10-18 at origin/main 481c0bf0f: `issues/open/emdash-speed/` (EPIC.md) with image-delivery, sources Tamdoma/tamdoma-framework#264. Leaf review by B ([leaf-review-B](slots/leaf-review-B.md) F1-F3 applied, [leaf-final-B](slots/leaf-final-B.md) agree).
- Held: cache-proof (#263, P1 purge per edit type, P2 SWR and refill, P4 cache-status mix) on a disposable EmDash Worker, waiting on an operator grant.
- Usage unmeasured: chart-usage fails on seats.yaml seat C with a null session.
