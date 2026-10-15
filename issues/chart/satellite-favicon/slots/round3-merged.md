# Merged round-3 notes: satellite-favicon migration and format (A, B, C)

Sources: [round3-B](round3-B.md), [round3-C](round3-C.md). Taken: Q1 1a, Q2 2a, Q5 5a, Q4 4a, Q8 8a.

## Q3 findings
- G1. An existing site keeps its frozen renderer unless an explicit `renderer_upgrade` names it (`render-sites.ts:141-157`). An upgrade is whole-renderer: it also brings every other change between the site's version and the target (`render-sites.ts:317-353`). (B,C)
- G2. Freezing a favicon renderer is a step: bump `RENDERER_VERSION`, run `freeze-renderer.ts` (refuses overwrite, `:74-78`), and add any runtime data to its file list (`:37-50`). (B,C)
- G3. Under Q1 1a a missing record fails. The audit is network-wide (`render-sites.ts:606-627`), so one old peer fails the whole network (B,C). B asserts the check must cover every site held under Q8 and run before the insufficient-sites skip (`audit-core.ts:614-620`) (B). C's version-gated position is in the options below (C rebuttal X1).
- G4. A first inventory can read each site's linked icon and hash it without rebuilding or deploying. It cannot give a site a separate favicon. That needs a rebuild on the new renderer and a redeploy. No read-only mode exists today, so the inventory is a new operation. Unclassifiable icons stay "unknown", never a guessed mark. (B,C)
- G5. `republish.ts:7-13` accepts only live sites. Halted sites re-enter through resume (`site-state.ts:28`, `runbook.md:33`, `:49`). Handed-off sites have no known rebuild route, and tearing-down sites should not be rebuilt. (B; corrected per B rebuttal F2)

## Q3 options merged
Both recommend explicit upgrades of named networks, preceded by the inventory, never a silent framework-wide move (A,B,C). They differ on what the audit does for a network not yet upgraded:
- B: the network's next build or update stays blocked until it is migrated (B).
- C: sites not yet upgraded are listed as "migration pending", and the audit does not fail on them (C). This contradicts Taken Q1 1a (missing record fails, `favicon-identity.md:24`), so choosing it amends Q1 (B rebuttal F1).

## Q6 findings
- H1. SVG favicons: Chrome and Edge 80+, Firefox 41+, Safari and iOS 26+. Safari 18.7 and earlier have none. caniuse link-icon-svg, checked 2026-10-13. (B,C)
- H2. Google Search formats exclude SVG, need a square over 48x48 recommended and a stable URL (favicon-in-search, updated 2026-08-28). (A,B,C)
- H3. `sharp` 0.35.4 is already locked (`package.json:229`, `bun.lock:1281`). It converts SVG to PNG, not ICO. B converted a fixture logo to a 64x64 PNG, same bytes over 4 runs on this host. (B,C)
- H4. Two risks: sharp is native and the renderer runs as a frozen Bun bundle (C), and logo text fonts come from the host (`text-rendering.mjs:3-6`, Liberation Sans here), so PNG bytes can differ between machines (B).
- H5. Content-hashed asset names (`site-dist.ts:460-464`) change the favicon URL whenever bytes change, while Google asks for a stable URL (C).

## Q6 options merged
Both recommend adding a PNG made with sharp (B,C). They differ on the link:
- B: one icon link, to the PNG. SVG kept as the source only. One declared file for the audit to check (B).
- C: link both SVG and PNG (C).

## Implementer details, not operator questions
- PNG size and encoding settings (B, C Q12).
- Pin and record the font inputs and sharp version the PNG is made with (B F7). Carries 3a applies to any fake of sharp.
- Who runs the pre-upgrade inventory and allocation, and where its output lives as the renderer's used-marks input (C Q10, C rebuttal X4).
- Whether `modules.json` gains a favicon slot so upgrades validate assignments like variants (`render-sites.ts:317-353`), and the kind of `RENDERER_VERSION` bump (C Q14, X4).

## Design decisions for the leaf design, not settled here
- Where sharp runs: inside the frozen bundle (B: prove it runs there) or host-side in `render-sites.ts` after the bundle returns (C F8: a native module breaks the freeze model). (C rebuttal X2)
- Favicon URL: a fixed path outside the content-hashed assets (stable for Google, H2) versus the hashed scheme (`site-dist.ts:460-464`). Affects CDN caching and what the linked-file check reads. (C Q13, C rebuttal X3)

## Rebuttal outcomes
- C X1-X4 and B F1-F2 applied above.
