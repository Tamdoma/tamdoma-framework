# Merged notes, truthful-gates, 2026-11-22

Sources: map-A.md, map-B.md, map-C.md in this folder, written blind against the same questions; used as each fork's blind notes. Tags name the seats that wrote the line. A's checks after reading: only `executeVerificationGates` calls `recordGateRun` (`hooks/infrastructure/verification-gates.ts`), so gates the agent runs by hand from `post-build-gate.md` "Gate list" leave no record and the runner runs them again (B G1 holds); `dev-build-emdash/scripts/write-profile.ts` copies `<project>/csp-policy.json` to `src/emdash/csp-policy.json`; Buffalo `website/font-delivery.json` records `"source": "google"` while `app.css` imports `@fontsource/lato`.

## Seed status (A, B, C)

All eight unchanged on main 9c9a9f63d7. Walk diff: #809 files identical between base and main except `post-build-gate.md` (B; C counts 98 drift lines there); #810 files drifted heavily (`headers-cache-region`), so the embed fix is re-written on main with the diff as reference (A, B, C). #811 site fix: `@utility text-role-*` in `app.css` plus `not-prose` on carried headings in `SectionAboutStory.astro`, `SectionPreventionPlans.astro` (B, C). Tailwind 4.3.3 compile: a class in `@layer utilities` gets no `hover:`/`md:` forms, under `@utility` it does (B, measured). Text is decoded before leak matching (`scanTextSegments` → `decodeEntities`) (A, B, C).

## Gate path

- Registry: 19 gates; 10 of 13 dev-build-astro routes bind none (B).
- Out of registry, run from prose and recorded by nobody: variant parity, CSP freshness, metadata-boundary, content specimen (A, B, C); mockup-fidelity at Gate 1, leave (B, C).
- Double run: the prose "Gate list" hand-runs every gate, then the runner runs them all again, including first-paint and lighthouse-floor with 600 s budgets (B; A confirmed the record path).
- Silent skips: Check 16 returns ok "skipped" when the given maps path does not exist (B G7); build-verify's pre-build CSP compile runs only when `csp-policy.json` exists and `forms_path` is carried (B G9).
- Manual grep block and "Hook-Enforced Gates" prose duplicate or misstate script checks (B, C).

## Forks

F1 #812, no gate binds the route
- a: distinct line naming the route and "nothing verified", exit 0 (A, B). Nothing parses the old line (B).
- b: exit non-zero unless the route is declared gateless (C; B O2 as a registry `ungated_routes` list across 5 registries).
- c: bind gates to apply-change: no build step, dist gates would judge an old build (A, B, C reject).

F2 one gate path (P5, B G1)
- a: delete the hand-run "Gate list" steps, manual greps and stale "Hook-Enforced Gates" prose; the runner is the only path; checks that must block move into the registry (metadata-boundary now, CSP freshness and parity in their own leaves); content specimen deleted (B, C for the moves; A for the moves, did not see the double run).
- Keep metadata-boundary out until page-data-by-script removes agent extraction (C).

F3 #824
- a: delete `verify-content-specimen.js`, its three prose calls, the replay-test allowlist entry, the proof-script fixture lines (A, B, C). Never passed on a framework-made library; 1 of 9 repo libraries passes, the hand-built fixture (B).
- b: producer writes the wrapper (rejected: model-facing change for a rule nothing needs).

F4 #813
- a: TypeScript parser on the frontmatter via `splitFrontmatter` (A, B, C). `typescript` is a devDependency installed in consumers (B, low confidence on install mode); avoid Bun-only APIs (C).
- b: wider regex (rejected).
- Plus: a given maps path that does not exist fails instead of "skipped" (B).

F5 #814
- a: dist rule in `LEAK_PATTERNS`, `>` plus space plus opening quote mark, line-start `> `, negatives for breadcrumbs, `->`, `=>`, `> 50%`, attributes (A, C).
- b: `mdInline()` becomes a kit file that throws on block tokens (`marked.lexer` gives `blockquote` for `> "quote"`, `paragraph` for "Home > Services"); no dist regex (B). Misses a field rendered as plain `{text}`.
- c: b plus a narrow dist net (B O3).
- B: mid-line `>` has no one right answer in dist; Astro collapses whitespace so the marker is mid-line.

F6 #810 font, #825 outputs
- Fonts found as `<project>/font-delivery.json` (plus `src/offers/*/font-delivery.json`, C), flag removed (A, B, C). Never glob the design-stage `_font-delivery.json` (B, C).
- Outputs fixed at `<project>/public/_headers` and `<project>/csp-policy.json`, out flags removed (A, B); C: defaults plus cwd resolution for explicit paths. EmDash copy already made by `write-profile.ts` (A checked; B low confidence it covers every run). Callers: `deploy-core.ts` remedy, `formspark/upload.spec.ts`, `csp-build-materialization.test.ts` (B, C).
- Refuse to narrow: a compile dropping a pair the existing `csp-policy.json` holds exits 1 and writes nothing; reset by deleting the record; replaces build-verify's restore prose (B O3; C deletes the restore prose too). Covers analytics and forms omitted by any caller (B).
- Delete the `source: google` branch: font-setup self-hosts google families, Buffalo dist requests no google font origin (B O4, medium confidence; guide still allows a `<link>` path).
- CSP freshness into the registry after discovery (A, B, C); before discovery it fails `GATE_INPUT_UNBOUND` (C).

F7 #809
- Items 1 to 7: port as-is; run `bun run test:variant-parity` first, the walk never ran it (B); semantic port, never `git apply` (C).
- Item 8: owner-naming failure (B O1, C c); parity "superseded" after an applied review round (B O2, recommended); drop `code-selectors` (C a, B O3; A leaned to the diff's mockup-matched filter).
- Parity into the registry, bound to building routes, clean no-op without `_variant-code/` (B, C).

F8 #811
- `@utility` role classes as one kit CSS file the guide points to (B); in both guide files (C).
- Prose clash: guide rule `not-prose` on a carried heading inside `.prose`, the site's fix (B O1, C a); collision check where `_variant-code/` is written (B O2, recommended); rename carried `.prose` / conditional plugin (C b); layer move breaks Check 23 (B, C reject).
- Compile proof needs `tailwindcss` 4.3.3 as a framework devDependency (B).

## Proof (A, B, C)

Script-only for #812, #813, #814, #824, #810, #825 with committed Buffalo copies. Browser: #809 existing self-test. #811 compile test. No paid re-record (no done-criterion depends on model behavior; recordings carry their own pins, B).

## Leaf split proposals

- A: 7 leaves, one per seed group; CSP one leaf.
- B: 9 leaves; runner, gates-run-once, specimen, check16, inline-markdown, csp (split fonts/outputs from the N3 embed part if wanted), parity scope, parity after review, tailwind.
- C: 5 leaves, pairs (#812+#824, #813+#814), CSP, parity, tailwind.
- N3 holds the #809, #811 and #810-embed work (A, B, C).

## Where slots differ

1. F1 exit 0 with a true line (A, B) vs non-zero unless declared (C).
2. F2 metadata-boundary into the registry now (B) vs after page-data-by-script (C).
3. F5 dist rule (A, C) vs inline helper refusing blocks (B).
4. F6 refuse-to-narrow (B) and google branch deletion (B) vs neither (A, C).
5. F7 item 8: owner message vs superseded after review vs drop the check.
6. F8 not-prose rule (C, site fix) vs collision check (B).
7. Leaf count.
