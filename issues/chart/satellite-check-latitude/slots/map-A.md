# Map A (written before reading B or C)

## Inventory verdicts (main, 2026-10-24)

- C1 margin, C2 audit pair table, C3 unresolved halt, C7 font stack: brittle; already removed on leaf branch `homepage-chain-recording` (90c106296, a36b9b21e). They reach main only when that leaf merges. #387 (C3) and #388 (C1/C2) are delivered by that merge, though the leaf's `sources` hold only #366. better-than-training: git show of both commits.
- C2 generator self-check (`design-create-design-system/scripts/generate-satellite-tokens.ts` REQUIRED_TEXT/NON_TEXT, sweep check): deterministic generator, not LLM output. Keep; it never halts a session palette.
- C4 `audit-core.ts` `assertStaticContrastCarrier` -> `validateStaticSemanticCarrier`: halts on class vocabulary, not on measured contrast. Brittle; the rendered audit measures real contrast. Remove.
- C5 `dev-render-satellite/scripts/tokens-css.ts` `assertSemanticCarrierPair`, called from `templates/styles.ts` for every scheme/surface/role: halts on unused pairs. Brittle. It lives in the frozen renderer bundles (`renderers/<v>/render.js`), so removal needs a new renderer release; pinned sites keep the old behavior until upgraded. Could stop G8 today (session palette goes through 1.11.0).
- C6 hex-only: duplicates `satellite-tokens.schema.json` `$defs/hexColor` pattern. Schema validity is real breakage by #389's own expected list. Keep.
- C8 `site-dist.ts` BODY_H1_PRESENT: a second refusal; `assemble-page.ts` already refuses a body h1 in-session with repair. Multiple h1 is not visitor breakage (practitioner: Google's John Mueller, 2019 office hours, multiple h1 fine; low confidence on exact date). Remove the renderer halt (renderer release again) or keep, a fork.
- C9 display lines > 3, C12 nav label > 22: possible layout overflow, so possibly real. Low confidence; needs rendered-overflow evidence before removal.
- C10 meta description > 180, C11 disclaimer exact includes: findings feeding the in-session repair loop, not build halts. Brittle-ish; cost is extra repair turns.
- C13 one body-link sentinel: link-plan invariant (one client link per page), a real pipeline contract. Keep.
- C14 design_system_uniqueness 0: the network-variety product rule (no shared design between sites). Keep.
- C15 prose "exactly/verbatim" in instructions: enforcement unverified; out of scope unless code enforces it.

## Forks

F1 Scope: chart only what still halts after the leaf merges (C4, C5, C8, C10, C11) or the whole inventory. Pick: only what halts LLM output today and is shown brittle (C4, C5, C8); record C9-C15 as kept or off route with reasons. Removing over adding, speed.
F2 What replaces a removed check: nothing (rendered audit is the one judge) vs warning lists. Pick nothing, except the existing `unmeasured` list on the leaf branch. Warnings nobody reads invite noise.
F3 C5 delivery: new renderer patch release dropping the unused-pair halt vs keep. Pick release; sites pick it up through the existing upgrade pin. Risk: renderer release machinery (expectation sweep, runtimes.json) costs time.
F4 R1 hover/focus no longer checked: accept (not visitor-blocking at rest) vs add rendered hover measurement. Pick accept, record as known gap. Adding a hover-state rendered check is new machinery.
F5 #387/#388 ownership: close after homepage-chain-recording lands (pending step on main) vs new leaf re-doing them on main. Pick pending step; no duplicate work.
F6 Tests pinning exact output: each leaf updates the tests of the checks it removes; no general test sweep.

## Pitfalls

- Removing a check that also feeds an artifact field (e.g. findings shape consumed by review spine). Removed by tracing consumers per leaf design.
- Renderer frozen bundles: changing `scripts/tokens-css.ts` alone does nothing for pinned sites. Removed by owning a renderer release in the leaf.
- Conflict with the active leaf branch, which also edits `audit-core.ts` and `run-fixtures.ts`. Not an ordering dependency; rebase handles it. But a C4 leaf on main could land before the leaf, so its tests must not assume C1-C3 removal.

## Split

- L1 `static-carrier-halt` (C4, audit): closes nothing alone.
- L2 renderer patch release dropping C5 (and C8 if taken).
- #389 completion owner: one epic or issue over L1, L2; close #389 when they land; #387/#388 closed after homepage-chain-recording lands.

## External operations

None. No paid runs; proofs are local tests.
