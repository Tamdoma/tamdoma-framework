# Opening map: satellite-layout-spread, slot A

Evidence tier for every mechanism line below: better-than-training, inspected on framework main 905eb1491, 2026-10-21. S = `.claude/skills/dev-render-satellite`.

## Grouping

- #321 and #326 share one root: a site's `07-build/variant-assignment.json` is created by the photo gate's prepare run, before the build, and then acts as a second renderer pin. `prepareSite` (`S/scripts/photo-gate.ts`) runs the frozen bundle's prepare mode, which reaches `resolveVariantAssignment` (`S/scripts/variant-assignment.ts`, via `runPipeline` in `S/scripts/site-dist.ts`). With no file it writes `seededAssignment` (#321). With a file it halts `VARIANT_ASSIGNMENT_INVALID` when `renderer_version` differs from the running bundle (#326).
- #326 is not really about a renderer_upgrade request. `resolveRendererVersion` (`S/scripts/render-sites.ts`) returns `RENDERER_VERSION` for a site with no `07-build/build-record.json`. A gated-but-unbuilt site written under 1.7.0 resolves 1.8.4 after a framework update, so the gate halts with or without an upgrade request. Only `migrateVariantAssignment`, called in network-build for `upgrade.site_ids`, rewrites the version, and network-build's photo hash check halts first for edited pages.
- #340 is a different mechanism (photo placement mix, producer rule `S/subroutines/phases/photo-gate.md` "Placement agent instructions" vs reviewer rule in `test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` "Photos"). Same goal (sites distinct at the rendered-review gate), same gate, different files. Separate issue in the same chart, parallel leaf, no dependency.
- Nothing on main fixes any of the three (git log of the touched files since 2026-10-15 shows no related commit).

## Material forks

F1 · Who writes a site's first assignment. Options: (a) the photo gate's prepare stops writing; prepare uses an in-memory assignment and the gate runs the same `ensureNetworkAssignments` pre-pass network-build runs, before `prepareSite`, so the spread is the only writer; (b) prepare keeps writing but via the spread (same as a); (c) network-build re-spreads every `source: "seed"` file. (a) removes the second writer. (c) keeps two writers and rewrites assignments operators may have inspected. Later risk for (a): the preview the placement agent looks at must use the same assignment the build will use, so the pre-pass has to run in the gate, not be deferred.
F2 · Existing seeded files in live networks (like the 10-site one in #321). Re-spread `source: "seed"` files that have no build record (never built, nothing published to change), leave built sites alone. Built sites need a repair through review, which is the existing route.
F3 · Pool size versus network size. `satellite-network-config.schema.json` allows 5, 10 or 15 sites; the pool gives 3x2 = 6 pairs per axis (`S/modules.json`), and the reviewer fails any site pair sharing both hero and columns (or both header_nav and footer). So 10 and 15 site networks cannot pass. Options: (a) add modules so each axis has at least 15 pairs (e.g. hero 5 x columns 3, header_nav 5 x footer 3), with a new frozen renderer; (b) cap networks with rendered review at 6 sites (schema change, product loss); (c) let the reviewer treat a site pair as overlapping only when main and chrome pairs both match (36 combos, no new modules, weaker distinctness). (a) is the real product fix but is the largest design work (new visual modules that look different at 360 and 1440). (c) is cheap but changes what "distinct" means and the reviewer prose. Later risk for (a): each new module must survive every existing rendered check (viewport fit, menu-open, pinned offsets).
F4 · hero-plain vs hero-lede. Source differs (plain: centred title only, larger padding; lede: title plus lede paragraph, `S/scripts/render-page.ts`, `S/templates/styles.ts`). Report says they look the same. Needs a capture check, or folded into F3(a) as "each module renders visibly distinct", proven at the reviewer's widths.
F5 · Renderer pin for unbuilt sites (#326). Options: (a) an assignment on a site with no build record is not a pin: prepare/build migrate it to the resolved version when every module exists in the target table, else re-spread; (b) the photo gate reads `--upgrade` like network-build; (c) a hash-refresh mode that skips prepare. (a) removes the conflict at its source; (b) needs the operator to know to file an upgrade for an unbuilt site; (c) adds a mode. Also check migration ordering for built upgrade sites: hash refresh should work in the gate for them too, so the gate needs the same migrate call before prepare.
F6 · Photo mix distinctness (#340). Options: (a) one shared function defines a site's mix signature, the photo gate script refuses placements whose signature equals a peer's (agent retries), and the reviewer cites the same rule; (b) the reviewer drops the set-based rule and judges photo overlap from captures only; (c) change the producer prose only. (c) leaves writer and checker as two copies (LESSONS 2026-09-29 last-leaf-integration). The signature must have enough outcomes at 15 sites for small photo counts (a set of 4 types has 15 non-empty values; one photo per site has 4). Also: photo findings have no repair route (`verify-rendered-review.ts` halts `PHOTO_REPAIR_REQUIRED`), so a checker at the reviewer can only stop the network; moving the check to the producer means the reviewer should never see it.

## Practitioner questions

- Is set-of-placement-types a meaningful footprint signal at all, compared with layout pairs? (Model-knowledge: footprint detection relies on shared templates, hosting and link patterns; no practitioner source found for photo placement mixes. Searches not run yet.)
- Determinism: the spread is seeded by network id and version (`assignNetworkPairs`); a re-run must give the same answer.
- Frozen renderers: adding modules means a new frozen version via `S/scripts/freeze-renderer.ts`; every shipped version must still reproduce its expectations (LESSONS 2026-09-29 frozen mirror sync).

## Pitfalls

- P1 Occupancy scan before migration (LESSONS 2026-09-29 occupancy scan): if the gate gains a migrate step, the spread must count post-migration pairs. Removed by a done-criterion with an upgrade site plus a missing-file site.
- P2 Version-number collision with `satellite-viewport-fit` (open leaf, freezes the next patch above base and 1.8.6). A pool leaf freezing in parallel computes the same number on the same base; the second merger rebases onto a new folder. Removed by the criterion "next patch above the highest on the leaf's base" (already the pattern) and the reviewer at merge; not a dependency.
- P3 Reviewer prose saying "the spread already prevents both-shared pairs" stays true only if the gate runs the spread. Done-criterion: gate on a fresh 10-site network writes no `source: "seed"` file.
- P4 A distinctness rule unsatisfiable at target size (15 sites). Done-criterion at real size with the real pool, plus a too-small pool getting the design's refusal (standing design).

## Split

- Issue `variant-spread` (#321, #326): leaf 1 gate uses the spread and unbuilt-site assignments migrate (F1, F2, F5); leaf 2 module pool covers 15 sites, visibly distinct, new frozen renderer (F3, F4). Leaf 2 is independent of leaf 1 (pool size vs writer), parallel.
- Issue `photo-mix` (#340): one leaf (F6).
- Completion owner: an epic over the two issues, or three standalone issues. #321 spans leaves 1 and 2, so its owner is the `variant-spread` issue.
