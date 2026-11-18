# Design: headers-cache-region

## Binding decisions, verbatim

### Signposts (issues/chart/site-output-signal/forks/signposts.md, Taken)

A's picks under full autopilot, not operator words: `1a 2a 3a 4a 5a 6a 7a`.

- 1a: decided by harm and speed. The first chart's five point defects are independent and quick to chart, and three of them stop live client work today (#631, #634, #649). Rejected 1b: no first-chart leaf depends on test-proof-integrity. Standing dissent: C would take test-proof-integrity and installed-site-recovery first.
- 2a: decided by the systems pass: the check stock only grows, and 19 seeds are checks that fail correct work or pass broken work. Removal over adding. Rejected 2b. No dissent.
- 3a: decided by the lessons-to-checks loop (12 lesson-mined seeds) and the operator's message 4 asking that the essence gets fixed so these do not recur. Rejected 3b. No dissent.
- 4a: decided by the self-pinning finding (C,D,E). Function over form. Rejected 4b. No dissent.
- 5a: decided by the fresh-install loop (all seats). Simplest rule that removes the dead ends without writing consumer project files. Rejected 5b (keeps the lockout) and 5c (writes client files from an update). No dissent.
- 6a: decided by 16 or more seeds read on older installed copies and #647's partial landing at head. Rejected 6b. No dissent.
- 7a: decided by the systems pass and every seat's leaf-size answer. Rejected 7b. No dissent.

Session account: this session prioritizes removing the four root mechanisms over patching each report, and it gives up speed on the low-harm text and feature seeds, which go last.

Hard limits, recorded once: charting proofs and leaves read client repos read-only; no live client writes, deploys, redirect reruns, network-plan reruns or paid calls without an operator grant row; committed fixtures use scrubbed synthetic domains.

Session instructions carried to every chart (operator messages 2 and 3, verbatim in INTAKE.md): after each chart is handed off, A nudges the w-framework tab agent (hc t1xw) so it can start `akrogon next`. The standing grant applies to leaf reviews as recorded under Needs.

### Q3 (issues/chart/site-output-signal/forks/headers-cache-region.md, Taken)

A's pick under full autopilot, not operator words: 3a, with round-1 final-check repairs (slots/final-check-{B,C,D,E}.md).

- `write-policy.ts` writes its rules inside `# tamdoma:headers:begin` / `# tamdoma:headers:end` and keeps every other line byte-exact. The region holds the `/*` security block, the workers.dev noindex rule and `/_assets/*` `Cache-Control: public, max-age=31536000, immutable`. The markers and the region reader are exported once from `write-policy.ts`; `verify-csp-freshness.ts` already imports the writer and uses them (B Q3c, lock 2a).
- Adoption of an unmarked file is by shape, not by value (B,C,D,E). Legacy blocks are recognised by complete signatures with values free to drift: one `/*` rule holding an exact-name `Content-Security-Policy` line plus the three- or four-name baseline of a released writer version (the leaf lists them from the history of `write-policy.ts`), and optionally current `security.headers` names; a CSP-only `/*` block (the writer before b5fc2dc47c emitted only CSP) is refused as ambiguous with the edit named (B leaf review); the workers.dev rule holding only `X-Robots-Tag: noindex`; an `/_assets/*` rule holding only the framework's exact Cache-Control value (B,C,D,E round 3). Those blocks are replaced by the region. Every other path block and comment is kept byte-exact outside the region and is subject to the refusals below (C round 3). A file with no legacy block gets the region inserted at the head of the file and keeps its bytes (B round 3; position E leaf review). A partial signature, a second `/*` or workers.dev rule, a header name inside a legacy block outside its signature, or a header line before any path makes the writer exit before writing either output, naming the line and the move (B,C,D,E).
- Refusals, shared by the writer and `verify-csp-freshness.ts` through one exported check that takes the `public/` directory explicitly (E F5): a foreign rule that sets or detaches Cache-Control on any path not provably disjoint from `/_assets/`; a foreign `/*` rule that sets or detaches any header the region sets (B,D round 2); a file in `public/_assets/` (stable names would get a year of immutable caching; the framework owns that folder through `build.assets`) (B Q3a). Provably disjoint means exact `/`, or a path whose first segment matches `^[A-Za-z0-9._~-]+$`, is not `_assets` compared lower-cased, and is not `.` or `..`, with no `..` segment anywhere and no absolute URL (C, E F6 round 2; C round 3). Each refusal names the line or file and the fix. `Cache-Control` becomes a reserved `security.headers` key for the static `_headers` path, checked in `renderHeaders`, not in `mergeSecurityHeaders`, so EmDash Worker headers are unchanged (D,E; D leaf review). `verify-csp-freshness.ts` never adopts: a built `dist/_headers` with no region or malformed markers fails as stale, and it shares the refusals above (C,D leaf review).
- Collateral named in scope (C, E F7): the csp-spine fixture's `site/sitemap-finalizer.cjs` is refreshed from `dev-build-astro/kit/pattern-sitemap-finalizer.cjs`, because two stage-5 tests fail at head with `SITEMAP_FINALIZER_STALE` since 6fe12d76b2 (A baseline 2026-11-18; with the kit copy, `checkSitemapFinalizer` returns ok); `csp-spine.test.ts:461`, `csp-compiler.test.ts:283-297,317,551,569`, `csp-headers-freshness.test.ts:101-130` rewritten to properties (lock 4a); whole-file wording in `dev-build-astro/subroutines/phases/setup.md:88`, `dev-build-astro/subroutines/phases/post-build-gate.md:131-136,179,335`, `dev-build-astro/libraries/csp-security-guide.md:76,80` and `dev-build-astro/subroutines/phases/build-verify.md:140` (paths B,C,D leaf review).
- Proof: script fixtures — fresh write, adoption of the seed's unmarked shape with drifted CSP inputs, each refusal with one good and one broken case, and region drift caught.
- Scope: static-asset responses only; EmDash Worker responses are out (E8).
- Reason: decided by signpost 5a and 2a: removes the whole-file-writer loop (#254, #329, #681) instead of adding a third constant.
- Rejected: cache rule only, no region (D); framework TTLs on `/images`, `/media`, `/fonts` (C); adoption by line equality (fails after input drift, all four checks); a second copy of the markers (B: the verifier already imports the writer).
- Standing dissent: C (image/font TTLs), D (region now).

Leaf split: four independent standalone issues from this chart, no blocked-by. #682 is parked on N8. Excluded here: the other forks' picks belong to their own leaves.

### Standing design

/home/ivan/.akrogon/current/skills/chart-issues/assets/standing-design.md: interpretation for this leaf. Every criterion is proven by script fixtures at the writer and verifier boundary. The Cloudflare behaviour the design relies on (path rules apply, default revalidation, comma-joined duplicates, detach, comment lines) is documented and was observed read-only on one Workers site at charting. No deploy, live write or paid call. Whole-file literal pins are rewritten to properties (signpost 4a). The marker strings and region reader exist once, exported from the writer (signpost 2a).

## Leaf architecture

Owned: `_shared/libraries/csp/scripts/write-policy.ts` (`renderHeaders`, the write, reserved headers, the exported region reader, markers and collision check); `dev-build-astro/scripts/verify-csp-freshness.ts`; `.claude/hooks/tests/csp-spine.test.ts`, `csp-compiler.test.ts`, `csp-headers-freshness.test.ts`; the csp-spine fixture `site/sitemap-finalizer.cjs`; whole-file wording in `dev-build-astro/subroutines/phases/setup.md`, `post-build-gate.md`, `build-verify.md` and `dev-build-astro/libraries/csp-security-guide.md` (B,C,D).

Consumers of the changed state:
- `dev-cf-workers-deploy/scripts/deploy-core.ts` public-vs-dist compare: unchanged, still byte-compares `public/_headers` and `dist/_headers`.
- `admin-client-handover/scripts/libraries/csp-edit.ts`: edits CSP tokens in `public/_headers`; inside the region those edits are drift the next write replaces, as today.
- `_shared/libraries/csp/effective-policy.ts` header readers: already skip `#` lines.
- `dev-build-emdash/scripts/write-profile.ts` imports `mergeSecurityHeaders`; the Cache-Control reservation sits in `renderHeaders`, so EmDash Worker headers are unchanged; `dev-build-emdash/test/write-profile.test.ts` runs the writer CLI with `--out-headers` and must still exit 0 (D).
- `.claude/hooks/tests/csp-build-materialization.test.ts` covers `csp-security-guide.md` prose (C).
- `dev-build-astro/kit/pattern-astro-config-template.mjs` `build.assets: '_assets'`: the folder the cache rule relies on.

Open for the plan:
- the baseline header names of each released writer version, read from the history of `write-policy.ts`;
- the shape of the exported collision check's input (file text plus `public/` path).

Excluded: `/images`, `/media` and font TTLs, satellite `dist` headers, Worker-generated (EmDash) responses, deploy changes.
