# Review B: built-link-orphans

Date: 2026-11-18. Phase: check.review, initial blind review.
Base: `def6a2465a33cdb69451fb8209fbc2a269073b07`.
Reviewed head: `6015e5c2cf81d5fbfcbd6a55bd4a9feac273ccc5`.
Verdict: **fix**.

## Fix F1: use the shared served-URL identity for relative links and graph edges

Location: `.claude/skills/dev-build-astro/scripts/verify-nav-closure.js:169`
and the edge acceptance at lines 202–205 (`nodeKey`, lines 117–118).

Criterion: brief done-criterion 2 requires a product reached by a relative
link from a reachable grid page with non-root base to pass the real CLI.
The brief and design also bind the graph to href-gate's shared link resolution.
Plan D1/D3 and the Limitations paragraph explicitly retain exact built-page
resolution and say a `variant-of` target stays an orphan.

Concrete criterion failure: copy the planned `base-relative` fixture to a
scratch directory, preserving its `/docs` base, directory format, `never`
trailing-slash policy and valid navigation spec. Set home to link
`/docs/grid`, grid to link `grid/products/widget-a`, and product to link
`/docs`. At the served grid URL `/docs/grid`, that relative product href
correctly resolves to `/docs/grid/products/widget-a`. The unchanged
href-gate exits 0. Nav-closure instead resolves it against the file-shaped
`/docs/grid/`, looks for `/docs/grid/grid/products/widget-a`, and exits 1
with `NAV_CLOSURE_ORPHAN_PAGE:/grid/products/widget-a`. This is the outcome
criterion 2 names, not a missing test name or speculative edge case.

The committed criterion-2 fixture conceals this failure. Its grid uses
`products/widget-a/`, which resolves from the served `/docs/grid` to the
missing `/docs/products/widget-a/`. Nav-closure exits 0, while href-gate
exits 1 naming that missing target. The fixture therefore does not establish
the product is reachable under the shared resolver.

The same graph divergence is visible without changing any file in the
committed `trailing-slash` fixture: `/Services/Plumbing/` is only a
`variant-of` the built `/Services/Plumbing`. Href-gate rejects it, while
nav-closure accepts it because it discards `walkChain`'s `accepted` flag
and folds the terminal through `nodeKey`. This contradicts the plan's
explicit exact-target limit and must not be used to keep the current
criterion fixture green after fixing its page URL.

Repair: derive each page's resolution URL from `fileUrl(rel, policy)` as
href-gate does, preserve exact built-page membership when accepting edges,
and correct the affected fixture links/policy to represent genuinely
reachable pages. Keep the criterion-2 real CLI proof and demonstrate a
valid relative link passing. Fixture expectation/proof corrections belong
to A under the repair split. No brief or design change is needed.

Evidence, read back with `akrogon log`:

- `check review-b-valid-relative: 0 implementation/check-review-b-valid-relative-1794991426336-2332781.log`.
  Diagnostic assertions confirm href-gate exit 0, nav-closure exit 1 and the
  named product orphan. This diagnostic's exit 0 confirms the defect, not
  criterion success. Scratch cleanup was verified absent in `finally`.
- `check review-b-resolution-2: 0 implementation/check-review-b-resolution-2-1794991356190-2324590.log`.
  Runs both real CLIs on the unchanged committed `base-relative` and
  `trailing-slash` fixtures and prints served-URL relative resolution.

Short excerpt from the valid-link run:

```text
verify-href-gate.js exit 0
href-gate: ok
verify-nav-closure.js exit 1
NAV_CLOSURE_ORPHAN_PAGE:/grid/products/widget-a
```

## Verification and scope

Read brief, design, all of plan including notes, implementation report,
reference index, skills AREA, affected validation/canonical-source and
post-build docs, relevant producer/consumer code and fixtures. No peer
review was read and no peer was contacted. No code edits or commits.
No AREA.md is changed, so no changed-AREA path listing is required.

The 16 extracted functions in `lib/link-resolution.js` match the base's
href-gate functions byte-for-byte. Href-gate's self-test/CLI tail also
matches byte-for-byte. Removed navigation inventory helpers have no
remaining callers. The graph's root-only stale-intent judgment and separate
intent-seeded traversal cover C1/C3/C4/C5/C7 as intended, apart from F1's
shared URL identity defect. Sitemap mapper code and tests implement C8–C10:
Source required, self rows counted, incomplete entries excluded from
findings, and the committed triage bundle remains unedited.

Existing evidence retained, read through `akrogon log`:

- `implementation/check-final-verify-1794991129244-2233155.log`: nav self-test,
  unchanged href self-test, CLI case, 10 membership tests, canonical-data
  sources and fixture structure green. C2's case is insufficient for the
  reason in F1. Other tests run after their latest relevant code/fixture edit.
- `implementation/check-proof-route-fidelity-3-1794990717023-1965291.log`:
  3 pass. `implementation/check-proof-spine-1794991031997-1993664.log`:
  2 pass. `implementation/check-proof-simple-banner-1794991085722-2195188.log`:
  1 pass. `implementation/check-proof-mpa-navigation-1794991103806-2219204.log`:
  final `nav-closure=pass` and suite completes successfully. These establish C6.
- `implementation/check-cheap-1794991176559-2242902.log`: configured cheap
  verification completed. The report records `akrogon verify` green on
  d90743cdee. Only an empty trailer commit follows that tree, so inputs are
  unchanged. No configured check was rerun and no merge_checks were run.
- Planning red logs `check-nav-closure-red-1794988985089-1166538.log`,
  `check-nav-closure-cli-red2-1794989008367-1181092.log` and
  `check-sitemap-membership-red-1794988996448-1177078.log` demonstrate
  fail-before behavior. The CLI red ran after the missing dist-root argument
  was corrected. No later test edit is covered only by an older green run.

Missing kept-green consumer evidence was supplied in this review:
`check review-b-consumers-2: 0 implementation/check-review-b-consumers-2-1794991393551-2326596.log`.
Command: `bun test ./.claude/skills/dev-build-emdash/test/gates/run-gates.test.ts ./.claude/skills/test-audit-technical-seo/test/ingest-recording.test.ts`.
17 pass, 0 fail. These replay local committed recordings, with no model call.
The first attempt without `./` failed Bun's path/filter discovery and ran no
tests (`check-review-b-consumers-1794991381747-2325733.log`). Prefixing those
same two paths runs the intended files without filtering cases. This is a
review invocation correction, not a product or base red. Initial
`check-review-b-resolution-1794991339801-2323907.log` records setup only:
stdin did not reach Node, so it provides no diagnostic proof and was
replaced by the explicit `node -e` run above.

No paid or live operations launched, no grants/count lines apply. All review
runs emitted their final check line. The implementation's abandoned spine
capture has `cleared-fdd423bf-100f-4984-afb6-acc840d5614e.md`; its completed
rerun is the green spine log above. No current operator action or Nit.

## Documentation judgment

The changed validation, canonical-data-sources, gate registry descriptions,
post-build instructions and blueprint fixture comment describe anchor
reachability rather than spec residency. Gate IDs and arguments stay fixed.
These claims require F1 to be true. The audit ingest/triage model-input docs,
triage bundle and recordings are unchanged as design requires. The report
acknowledges the intentionally old ingest rule. No unrelated documentation
or index edit is needed.

## Test-Change trailer judgment

The trailer list below is the complete `def6a2465a33cdb69451fb8209fbc2a269073b07..HEAD` list. Path matching
was checked against installed `src/test-files.ts`.

Membership expectation changes cite brief C8–C10 and retain previous gap,
idempotence, exclusion and member coverage. Nav fixture/origin changes cite
plan D1/D2/D7 and the brief's replacement of residency. Their motivation is
valid, but the base-relative/trailing-slash expectations do not prove the
shared-resolution outcome, as F1 shows. Nine component changes and the 18
committed dist snapshots correspond to the real anchor changes required by
C6. Route-fidelity's actual links/navigation comparison exposed the snapshot
mismatch, and its final run is green after those snapshots changed. No test
case or runner was skipped, disabled or filtered by the implementation.
The trailer-only commits do not change the tree. Extra trailers for the
self-test-bearing script and the new intent fixture add no test changes.

### a4fc574f15

```text
Test-Change: .claude/skills/test-audit-technical-seo/test/sitemap-membership.test.ts — built-link-orphans brief criteria 8-10: orphans now come from complete Hyperlink rows without a different internal Source, members short of crawl Inlinks ride link_export_incomplete (never findings), Source is a required link-export column
```

### 1f9002f596

```text
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/nav-closure/closed-graph/project/.build-published.json — built-link-orphans plan.synthesis: rewritten for anchor-walk reachability (fixtures link via <a href>, origin format directory) and the link-row orphan rule
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/nav-closure/closed-graph/project/dist/.build-origin.json — built-link-orphans plan.synthesis: rewritten for anchor-walk reachability (fixtures link via <a href>, origin format directory) and the link-row orphan rule
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/nav-closure/closed-graph/project/dist/about/index.html — built-link-orphans plan.synthesis: rewritten for anchor-walk reachability (fixtures link via <a href>, origin format directory) and the link-row orphan rule
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/nav-closure/closed-graph/project/dist/index.html — built-link-orphans plan.synthesis: rewritten for anchor-walk reachability (fixtures link via <a href>, origin format directory) and the link-row orphan rule
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/nav-closure/consent-open/project/.build-published.json — built-link-orphans plan.synthesis: rewritten for anchor-walk reachability (fixtures link via <a href>, origin format directory) and the link-row orphan rule
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/nav-closure/consent-open/project/dist/.build-origin.json — built-link-orphans plan.synthesis: rewritten for anchor-walk reachability (fixtures link via <a href>, origin format directory) and the link-row orphan rule
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/nav-closure/consent-open/project/dist/about/index.html — built-link-orphans plan.synthesis: rewritten for anchor-walk reachability (fixtures link via <a href>, origin format directory) and the link-row orphan rule
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/nav-closure/consent-open/project/dist/index.html — built-link-orphans plan.synthesis: rewritten for anchor-walk reachability (fixtures link via <a href>, origin format directory) and the link-row orphan rule
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/nav-closure/dangling-target/project/.build-published.json — built-link-orphans plan.synthesis: rewritten for anchor-walk reachability (fixtures link via <a href>, origin format directory) and the link-row orphan rule
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/nav-closure/dangling-target/project/dist/.build-origin.json — built-link-orphans plan.synthesis: rewritten for anchor-walk reachability (fixtures link via <a href>, origin format directory) and the link-row orphan rule
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/nav-closure/declared-exclusion/project/.build-published.json — built-link-orphans plan.synthesis: rewritten for anchor-walk reachability (fixtures link via <a href>, origin format directory) and the link-row orphan rule
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/nav-closure/declared-exclusion/project/dist/.build-origin.json — built-link-orphans plan.synthesis: rewritten for anchor-walk reachability (fixtures link via <a href>, origin format directory) and the link-row orphan rule
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/nav-closure/desktop-action/project/.build-published.json — built-link-orphans plan.synthesis: rewritten for anchor-walk reachability (fixtures link via <a href>, origin format directory) and the link-row orphan rule
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/nav-closure/desktop-action/project/dist/.build-origin.json — built-link-orphans plan.synthesis: rewritten for anchor-walk reachability (fixtures link via <a href>, origin format directory) and the link-row orphan rule
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/nav-closure/footer-action-blank/project/.build-published.json — built-link-orphans plan.synthesis: rewritten for anchor-walk reachability (fixtures link via <a href>, origin format directory) and the link-row orphan rule
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/nav-closure/footer-action-blank/project/dist/.build-origin.json — built-link-orphans plan.synthesis: rewritten for anchor-walk reachability (fixtures link via <a href>, origin format directory) and the link-row orphan rule
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/nav-closure/footer-action-both/project/.build-published.json — built-link-orphans plan.synthesis: rewritten for anchor-walk reachability (fixtures link via <a href>, origin format directory) and the link-row orphan rule
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/nav-closure/footer-action-both/project/dist/.build-origin.json — built-link-orphans plan.synthesis: rewritten for anchor-walk reachability (fixtures link via <a href>, origin format directory) and the link-row orphan rule
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/nav-closure/footer-action-neither/project/.build-published.json — built-link-orphans plan.synthesis: rewritten for anchor-walk reachability (fixtures link via <a href>, origin format directory) and the link-row orphan rule
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/nav-closure/footer-action-neither/project/dist/.build-origin.json — built-link-orphans plan.synthesis: rewritten for anchor-walk reachability (fixtures link via <a href>, origin format directory) and the link-row orphan rule
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/nav-closure/footer-action-unknown/project/.build-published.json — built-link-orphans plan.synthesis: rewritten for anchor-walk reachability (fixtures link via <a href>, origin format directory) and the link-row orphan rule
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/nav-closure/footer-action-unknown/project/dist/.build-origin.json — built-link-orphans plan.synthesis: rewritten for anchor-walk reachability (fixtures link via <a href>, origin format directory) and the link-row orphan rule
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/nav-closure/malformed-manifest/project/.build-published.json — built-link-orphans plan.synthesis: rewritten for anchor-walk reachability (fixtures link via <a href>, origin format directory) and the link-row orphan rule
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/nav-closure/malformed-manifest/project/dist/.build-origin.json — built-link-orphans plan.synthesis: rewritten for anchor-walk reachability (fixtures link via <a href>, origin format directory) and the link-row orphan rule
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/nav-closure/malformed-spec/project/.build-published.json — built-link-orphans plan.synthesis: rewritten for anchor-walk reachability (fixtures link via <a href>, origin format directory) and the link-row orphan rule
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/nav-closure/malformed-spec/project/dist/.build-origin.json — built-link-orphans plan.synthesis: rewritten for anchor-walk reachability (fixtures link via <a href>, origin format directory) and the link-row orphan rule
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/nav-closure/noindex-auto-exempt/project/.build-published.json — built-link-orphans plan.synthesis: rewritten for anchor-walk reachability (fixtures link via <a href>, origin format directory) and the link-row orphan rule
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/nav-closure/noindex-auto-exempt/project/dist/.build-origin.json — built-link-orphans plan.synthesis: rewritten for anchor-walk reachability (fixtures link via <a href>, origin format directory) and the link-row orphan rule
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/nav-closure/orphan-page/project/.build-published.json — built-link-orphans plan.synthesis: rewritten for anchor-walk reachability (fixtures link via <a href>, origin format directory) and the link-row orphan rule
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/nav-closure/orphan-page/project/dist/.build-origin.json — built-link-orphans plan.synthesis: rewritten for anchor-walk reachability (fixtures link via <a href>, origin format directory) and the link-row orphan rule
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/nav-closure/root-route/project/.build-published.json — built-link-orphans plan.synthesis: rewritten for anchor-walk reachability (fixtures link via <a href>, origin format directory) and the link-row orphan rule
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/nav-closure/root-route/project/dist/.build-origin.json — built-link-orphans plan.synthesis: rewritten for anchor-walk reachability (fixtures link via <a href>, origin format directory) and the link-row orphan rule
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/nav-closure/spec-absent/project/.build-published.json — built-link-orphans plan.synthesis: rewritten for anchor-walk reachability (fixtures link via <a href>, origin format directory) and the link-row orphan rule
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/nav-closure/spec-absent/project/dist/.build-origin.json — built-link-orphans plan.synthesis: rewritten for anchor-walk reachability (fixtures link via <a href>, origin format directory) and the link-row orphan rule
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/nav-closure/stale-exclusion/project/.build-published.json — built-link-orphans plan.synthesis: rewritten for anchor-walk reachability (fixtures link via <a href>, origin format directory) and the link-row orphan rule
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/nav-closure/stale-exclusion/project/dist/.build-origin.json — built-link-orphans plan.synthesis: rewritten for anchor-walk reachability (fixtures link via <a href>, origin format directory) and the link-row orphan rule
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/nav-closure/stale-exclusion/project/dist/index.html — built-link-orphans plan.synthesis: rewritten for anchor-walk reachability (fixtures link via <a href>, origin format directory) and the link-row orphan rule
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/nav-closure/stale-exclusion/project/dist/old/index.html — built-link-orphans plan.synthesis: rewritten for anchor-walk reachability (fixtures link via <a href>, origin format directory) and the link-row orphan rule
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/nav-closure/trailing-slash/project/.build-published.json — built-link-orphans plan.synthesis: rewritten for anchor-walk reachability (fixtures link via <a href>, origin format directory) and the link-row orphan rule
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/nav-closure/trailing-slash/project/dist/.build-origin.json — built-link-orphans plan.synthesis: rewritten for anchor-walk reachability (fixtures link via <a href>, origin format directory) and the link-row orphan rule
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/nav-closure/trailing-slash/project/dist/Services/Plumbing/index.html — built-link-orphans plan.synthesis: rewritten for anchor-walk reachability (fixtures link via <a href>, origin format directory) and the link-row orphan rule
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/nav-closure/trailing-slash/project/dist/index.html — built-link-orphans plan.synthesis: rewritten for anchor-walk reachability (fixtures link via <a href>, origin format directory) and the link-row orphan rule
Test-Change: .claude/skills/test-audit-technical-seo/test/sitemap-membership.test.ts — built-link-orphans plan.synthesis: rewritten for anchor-walk reachability (fixtures link via <a href>, origin format directory) and the link-row orphan rule
```

### 80940a3bc6

No Test-Change trailers.

### dcb2873c8f

No Test-Change trailers.

### ff65cdf762

```text
Test-Change: .claude/skills/dev-build-emdash/test/fixture/src/components/Header.astro built-link-orphans: anchors for nav-closure reachability
Test-Change: .claude/skills/dev-build-emdash/test/fixture/src/components/MobileNav.astro built-link-orphans: anchors for nav-closure reachability
Test-Change: .claude/skills/dev-build-emdash/test/fixture/src/components/Footer.astro built-link-orphans: anchors for nav-closure reachability
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/src/components/Header.astro built-link-orphans: anchors for nav-closure reachability
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/src/components/MobileNav.astro built-link-orphans: anchors for nav-closure reachability
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/src/components/Footer.astro built-link-orphans: anchors for nav-closure reachability
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/src/components/Header.astro built-link-orphans: anchors for nav-closure reachability
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/src/components/MobileNav.astro built-link-orphans: anchors for nav-closure reachability
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/src/components/Footer.astro built-link-orphans: anchors for nav-closure reachability
```

### d90743cdee

```text
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/3d-printing/amherst-ny/index.html recorded original site gains dropdown anchors for nav-closure reachability (built-link-orphans)
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/404.html recorded original site gains dropdown anchors for nav-closure reachability (built-link-orphans)
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/about.html recorded original site gains dropdown anchors for nav-closure reachability (built-link-orphans)
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/about/team/index.html recorded original site gains dropdown anchors for nav-closure reachability (built-link-orphans)
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/ants/index.html recorded original site gains dropdown anchors for nav-closure reachability (built-link-orphans)
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/bed-bugs/amherst-ny/index.html recorded original site gains dropdown anchors for nav-closure reachability (built-link-orphans)
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/bed-bugs/index.html recorded original site gains dropdown anchors for nav-closure reachability (built-link-orphans)
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/contact/index.html recorded original site gains dropdown anchors for nav-closure reachability (built-link-orphans)
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/index.html recorded original site gains dropdown anchors for nav-closure reachability (built-link-orphans)
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/products/skillet/index.html recorded original site gains dropdown anchors for nav-closure reachability (built-link-orphans)
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/services/termites/amherst-ny/index.html recorded original site gains dropdown anchors for nav-closure reachability (built-link-orphans)
Test-Change: .claude/skills/dev-build-emdash/test/fixture/dist/404.html recorded original site gains dropdown anchors for nav-closure reachability (built-link-orphans)
Test-Change: .claude/skills/dev-build-emdash/test/fixture/dist/about.html recorded original site gains dropdown anchors for nav-closure reachability (built-link-orphans)
Test-Change: .claude/skills/dev-build-emdash/test/fixture/dist/categories/widgets.html recorded original site gains dropdown anchors for nav-closure reachability (built-link-orphans)
Test-Change: .claude/skills/dev-build-emdash/test/fixture/dist/index.html recorded original site gains dropdown anchors for nav-closure reachability (built-link-orphans)
Test-Change: .claude/skills/dev-build-emdash/test/fixture/dist/locations/north-town.html recorded original site gains dropdown anchors for nav-closure reachability (built-link-orphans)
Test-Change: .claude/skills/dev-build-emdash/test/fixture/dist/locations/south-ville.html recorded original site gains dropdown anchors for nav-closure reachability (built-link-orphans)
Test-Change: .claude/skills/dev-build-emdash/test/fixture/dist/products/widget-a.html recorded original site gains dropdown anchors for nav-closure reachability (built-link-orphans)
```

### 6015e5c2cf

```text
Test-Change: .claude/skills/dev-build-astro/scripts/verify-nav-closure.js gate rewrite swaps spec residency for anchor-walk reachability (built-link-orphans)
Test-Change: .claude/skills/dev-build-emdash/test/fixture/.navigation-closure-intent.json committed intent manifest for collection detail pages (built-link-orphans)
```


## 2026-11-18 check.repair, slot B

Starting head: `6015e5c2cf81d5fbfcbd6a55bd4a9feac273ccc5`.
Reviewed both initial reviews. A reported no Fix; B's F1 is the only Fix.
A's relative-resolution Nit is covered by F1's criterion-2 reproduction.
No additional Nit or operator action is held by this repair pass.

### F1 product repair

- `534a019a0`: one real-CLI regression test, first shown red on the
  unrepaired script. A valid relative product link already passes href-gate
  but nav-closure rejects it. The same test checks slash, case and `.html`
  variants remain orphans.
- `57ff09b4d`: use `fileUrl` as the page URL and raw served pathnames as
  graph nodes and edges. Remove the folding helper rather than adding a
  second validation branch. Existing exact node membership rejects invalid
  terminal variants. Intent entries use the existing route-to-node map so
  their normalized manifest routes still identify the built node.
- `34940b83c`: the same reproduction test sets each href independently of
  its original spelling so A's pending fixture correction cannot invalidate
  its setup. Assertions and cases are unchanged. Its final version was
  rerun against the pre-fix CLI in an isolated temporary directory, then
  against the repaired CLI. No worktree source was temporarily reverted.

Evidence, read back with `akrogon log`:

- `check repair-b-f1-red: 1 implementation/check-repair-b-f1-red-1794991655395-2469669.log`:
  valid product link rejected as `/grid/products/widget-a` on the pre-fix head.
- `check repair-b-f1-green: 0 implementation/check-repair-b-f1-green-1794991681629-2492461.log`:
  same test passes after the product repair.
- `check repair-b-f1-final-red: 1 implementation/check-repair-b-f1-final-red-1794991830649-2590438.log`:
  final test against the exact `534a019a0` pre-fix script, shared dependencies
  unchanged, 1 failure naming the product. Temporary hierarchy removed.
- `check repair-b-f1-final-green: 0 implementation/check-repair-b-f1-final-green-1794991831174-2590598.log`:
  final test on the repaired script, 1 pass, 8 assertions. This is the only
  regression test B wrote. It supplements rather than replaces planned proofs.
- `check repair-b-href-gate: 0 implementation/check-repair-b-href-gate-1794991711677-2539431.log`:
  unchanged shared resolver's complete self-test passes.

Search of both verifier page loops confirms each now derives `pageUrl`
from `fileUrl`; nav-closure no longer contains `nodeKey` or a file-shaped
relative-resolution base. This is the first repair, not a repeated round.

### Handed to A

- **F1 fixture/proof portion, C2**: correct the planned `base-relative`
  fixture's hrefs or URL policy so its real-CLI pass represents a reachable
  relative product link. Existing `nav-closure-cli.test.ts` and the self-test
  runner already execute this case. Under the current `/docs`, `directory`,
  `never` policy the reviewed valid example is home `/docs/grid`, grid
  `grid/products/widget-a`, and product `/docs`. Correct the `trailing-slash`
  fixture's href/policy likewise so its success case targets the exact built
  pathname. This meets the skill's exception for correction of a test
  expectation, including fixture inputs. B left all existing expectations
  and committed fixture files untouched. Rerun C2 and the self-test after
  correction, retaining the successful relative-link requirement.

Current expected reds supporting that handoff:

- `check repair-b-nav-closure: 1 implementation/check-repair-b-nav-closure-1794991690542-2500632.log`:
  only `base-relative` and `trailing-slash` have unexpected exits. The
  intended orphan, no-spec, island, stale-intent and malformed-spec cases
  still behave as expected. This suite is not reported passing.
- `check repair-b-cli: 1 implementation/check-repair-b-cli-1794991690521-2500634.log`:
  the old base-relative fixture reports `/grid` and its product as orphans.
  This is the reviewed invalid-link setup, not an unrelated/base red, so no
  known-red retry or filing applies.

### Proof disposition

The changed nav verifier is an input to all planned C6 build proofs, so all
four are rerun. C8–C10 mapper proofs retain their prior green evidence:
mapper, membership tests, crawl fixtures, their helpers, lockfile and runner
configuration are unchanged by this repair. C1/C3/C4/C5/C7 retain expected
individual outcomes in the rerun self-test, but its aggregate is red pending
A's F1 fixture corrections. C2 remains open pending A's corrected planned
proof. No full configured verification or merge check is run for check.fix.

No live/paid operation, grant, spend or count line applies. Dependency setup
completed through `check repair-b-setup: 0 implementation/check-repair-b-setup-1794991648483-2465866.log`.
All current run-check invocations have completed check lines except build
proofs still in progress, which will be appended before phase handoff.

### Completed build proofs and phase handoff

All four planned C6 proofs B did not write passed after the resolver repair:

- `check repair-b-route-fidelity: 0 implementation/check-repair-b-route-fidelity-1794991796023-2518113.log`:
  3 pass, 0 fail, 95.04 s.
- `check repair-b-spine: 0 implementation/check-repair-b-spine-1794991945500-2578048.log`:
  2 pass, 0 fail, 149.25 s. Recorded stages replayed locally.
- `check repair-b-simple-banner: 0 implementation/check-repair-b-simple-banner-1794991980441-2638099.log`:
  1 pass, 0 fail, 34.71 s.
- `check repair-b-mpa-navigation: 0 implementation/check-repair-b-mpa-navigation-1794991995252-2518108.log`:
  suite completed `mpa-navigation: ok`, final `nav-closure=pass`. Its
  canonical/analytics diagnostics belong to deliberate negative builds.

Logs were read back with `akrogon log`. Product inputs remained unchanged
through all four runs. The only subsequent test edit was to the new F1
regression's setup, which these build proofs do not use; its final version
has its own current red/green pair above. No abandoned capture or stopped
run remains in this pass. The background orchestration terminal was removed
after observing its exit 0 and all four final check lines.

Final handoff head: `34940b83c1338fc1f918e107abaf8d3ef2e1a2c9`. Worktree clean, diff whitespace check clean.
F1 product behavior is repaired. Its planned C2 fixture/proof correction
remains under Handed to A. Request `check.fix`, not merge. No operator action.

Repair Test-Change trailers:

```text
Test-Change: .claude/skills/dev-build-astro/test/nav-closure-resolution.test.ts review-B F1 and brief criterion 2: a valid relative product link passes href-gate but is rejected by nav-closure; pathname variants must not create graph edges
Test-Change: .claude/skills/dev-build-astro/test/nav-closure-resolution.test.ts review-B F1 fixture correction: set the reproduction links independently of their previous href spelling, keeping the same assertions and before/after failure
```

The first check.fix move was refused because the frozen self-test-bearing
`verify-nav-closure.js` also requires a Test-Change citation, even though its
path does not match the general test-file rule. Added the requested citation
in an empty commit `dde2e92f8a7819e30ed4fd1b327a695a2dcfeb47`. The tree and all proof inputs are unchanged.
Final handoff head is `dde2e92f8a7819e30ed4fd1b327a695a2dcfeb47`.

```text
Test-Change: .claude/skills/dev-build-astro/scripts/verify-nav-closure.js review-B F1 and brief criterion 2: resolve relative links from fileUrl and require exact served pathname nodes while retaining existing self-test expectations for A to correct
```

## 2026-11-18 check.review after check.fix, slot B

Prior reviewed base: `def6a2465a33cdb69451fb8209fbc2a269073b07`.
Prior reviewed head: `6015e5c2cf81d5fbfcbd6a55bd4a9feac273ccc5`.
B repair handoff: `dde2e92f8a7819e30ed4fd1b327a695a2dcfeb47`.
A's pre-refresh head: `4a237860796ea9221997f8b2a3c1148ba766af0d`.
Handed-off base: `aa3f822732b23bce49c2cdbc2954b1ca5d306631`.
Reviewed head: `dc0e98f16498d377f81e9ba74a4b286f5f1b3a97`.

### Scope and branch refresh

Re-read skill/references, brief, design, plan including notes, implementation
report and prior B findings. Computed both range-diffs rather than relying
on the report's no-conflict claim:

- `check rereview-b-range-diff: 0 implementation/check-rereview-b-range-diff-1794992184011-2700228.log`
  runs `git range-diff def6a2465a33cdb69451fb8209fbc2a269073b07..6015e5c2cf81d5fbfcbd6a55bd4a9feac273ccc5 aa3f822732b23bce49c2cdbc2954b1ca5d306631..dc0e98f16498d377f81e9ba74a4b286f5f1b3a97`.
  The seven initially reviewed commits are unchanged. The five added commits
  are B's four repair/citation commits and A's fixture correction.
- `check rereview-b-refresh-mapping: 0 implementation/check-rereview-b-refresh-mapping-1794992184222-2700224.log`
  runs `git range-diff def6a2465a33cdb69451fb8209fbc2a269073b07..4a237860796ea9221997f8b2a3c1148ba766af0d aa3f822732b23bce49c2cdbc2954b1ca5d306631..dc0e98f16498d377f81e9ba74a4b286f5f1b3a97`.
  All twelve commits match unchanged. No conflict-resolution delta.

Both logs were read with `akrogon log`. Reviewed repair as
`2ea31e3b32..dc0e98f164`, the rebased initially reviewed head through the
current head, six changed paths. Main's schema-conformance commits were
not reviewed as leaf repair.

### F1 confirmed repaired

The product repair uses `fileUrl` for each page's URL and exact served
pathnames for adjacency, root and redirect terminals. Exact node membership
rejects pathname variants without another validation branch. The existing
route map still maps normalized intent entries to built node identities.
No self-test case or assertion was removed or weakened.

A's `dc0e98f164` changes only four HTML fixture hrefs. With the unchanged
`/docs`, directory, never-slash policy, home `/docs/grid` reaches the grid,
and relative `grid/products/widget-a` from `/docs/grid` reaches
`/docs/grid/products/widget-a`. Product returns to `/docs`. The
trailing-slash fixture now links the exact `/Services/Plumbing` node.
The product remains reached only by the relative grid link, with a spec
present and no intent entry, so C2 is genuinely exercised. This is the
reviewed correction, with the existing passing expectation retained.

The one regression test remains red-before/green-after as recorded above;
its setup no longer depends on the former invalid href spellings. A's
latest run covers that test after the fixture correction and after rebase.
F1's product and handed-off fixture portions are both resolved. No new Fix
or Nit was found in the repair. No operator action remains.

### Existing current-head verification

Read via `akrogon log`:

- `implementation/check-checkfix-fixture-verify-1794992080575-2673977.log`:
  self-test, CLI tests and href-gate green after A's fixture correction.
- `implementation/check-checkfix-rebased-1794992100014-2676348.log`:
  same checks green on the rebased head, both CLI tests 2/2, membership
  10/10 and fixture structure 9/9. C1–C5/C7 and C8–C10 have current proof.
- `implementation/check-cheap-1794992123491-2676992.log`:
  configured cheap verification completed; A records `akrogon verify`
  green on reviewed head `dc0e98f164`. No known-red disposition applies.

No test, runner or case was skipped, disabled or filtered by repair. This
pass does not correct a proof command or change an expected result. The
four fixture changes are grounded in F1 and criterion 2, as their trailers
state. There is no new AREA or documentation change. The existing
validation and canonical-source documentation still correctly describes
anchor reachability. No additional documentation edit is needed.

### Current-head C6 confirmation

A retained B's C6 greens from before the branch refresh. The new base also
changes `verify-schema-conformance.js` and the Astro gate registry, inputs
the build proofs execute, so this review reruns all four planned C6
commands on the current head to close that evidence gap. These are local
fixture builds and recorded-output replays, not paid/model/live launches.
Setup: `check rereview-b-setup: 0 implementation/check-rereview-b-setup-1794992207854-2705192.log`.
Final C6 results and verdict will be appended before the phase move.

### Repair Test-Change trailers

The seven inherited commits' trailers are unchanged per range-diff and
remain listed in the initial review above. The five repair commits' complete
trailers follow. Each source matches F1/C2 and the actual changed path;
A's four fixture corrections introduce valid anchors without weakening
any assertion. The general path rule and the frozen self-test script
citation are satisfied.

#### 3723354741

```text
Test-Change: .claude/skills/dev-build-astro/test/nav-closure-resolution.test.ts review-B F1 and brief criterion 2: a valid relative product link passes href-gate but is rejected by nav-closure; pathname variants must not create graph edges
```

#### 50ec0d48a9

No test-file trailer. Product-only commit.

#### d7d5636ff9

```text
Test-Change: .claude/skills/dev-build-astro/test/nav-closure-resolution.test.ts review-B F1 fixture correction: set the reproduction links independently of their previous href spelling, keeping the same assertions and before/after failure
```

#### f17c60046e

```text
Test-Change: .claude/skills/dev-build-astro/scripts/verify-nav-closure.js review-B F1 and brief criterion 2: resolve relative links from fileUrl and require exact served pathname nodes while retaining existing self-test expectations for A to correct
```

#### dc0e98f164

```text
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/nav-closure/base-relative/project/dist/grid/index.html review-B F1 handed-off correction: links retargeted to exact served pathnames so the planned cases represent genuinely reachable pages
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/nav-closure/base-relative/project/dist/grid/products/widget-a/index.html review-B F1 handed-off correction: links retargeted to exact served pathnames so the planned cases represent genuinely reachable pages
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/nav-closure/base-relative/project/dist/index.html review-B F1 handed-off correction: links retargeted to exact served pathnames so the planned cases represent genuinely reachable pages
Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/nav-closure/trailing-slash/project/dist/index.html review-B F1 handed-off correction: links retargeted to exact served pathnames so the planned cases represent genuinely reachable pages
```


### Final current-head proof results and verdict

All four C6 commands completed successfully on the unchanged reviewed head,
and their logs were read back with `akrogon log`:

- `check rereview-b-route-fidelity: 0 implementation/check-rereview-b-route-fidelity-1794992309131-2705348.log`:
  3 pass, 0 fail, 101.06 s.
- `check rereview-b-spine: 0 implementation/check-rereview-b-spine-1794992487921-2806402.log`:
  2 pass, 0 fail, 178.51 s.
- `check rereview-b-simple-banner: 0 implementation/check-rereview-b-simple-banner-1794992535971-2937978.log`:
  1 pass, 0 fail, 47.81 s.
- `check rereview-b-mpa-navigation: 0 implementation/check-rereview-b-mpa-navigation-1794992554723-2705344.log`:
  final `nav-closure=pass`, `schema-conformance=pass`, `mpa-navigation: ok`.
  Canonical/analytics diagnostics are the suite's expected negative builds.

All run-check launches emitted final check lines. No abandoned capture,
live/paid/model operation, count line, new recording or cleanup blocker.
The background proof terminal exited 0 and was removed. Worktree and diff
whitespace checks are clean. No commit or product edit in this review.

Verdict: **ready**. F1 is closed in full. No new Fix, held Nit or operator
action. All ten criteria have current or applicable unchanged-input green
proof; configured verification on this head is green as recorded above.
Request phase `merge` with verdict `ready`.

## 2026-11-18 merge, slot B, solo

Attempt: `096e9a25-8522-4a63-863f-2e0fe919daf8`.
Prior reviewed base: `aa3f822732b23bce49c2cdbc2954b1ca5d306631`.
Prior reviewed head: `dc0e98f16498d377f81e9ba74a4b286f5f1b3a97`.
Fetched rebase target: `d5f0d61912e57cb0bae0419b0f3802f0bcc23345` (`origin/main`).
Resolved head: `fb8afbff8924cb08253806c1996dce044347c8a6`.

Worktree started clean. Fetch succeeded. Rebase conflicted only in
`verify-href-gate.js` at the imports/extracted helper block. Resolution keeps
main's `splitFrontmatter` import and parser call, including its fence-string
and fence-EOF self-test cases, and the leaf's `lib/link-resolution` imports.
No test expectation was corrected and no main-side behavior was removed.

- `check merge-b-rebase: 1 implementation/check-merge-b-rebase-1794995818812-433451.log`:
  original conflict recorded.
- `check merge-b-rebase-continue: 0 implementation/check-merge-b-rebase-continue-1794995839747-437305.log`:
  completed all twelve commits.
- `check merge-b-range-diff: 0 implementation/check-merge-b-range-diff-1794995853950-440021.log`:
  `git range-diff aa3f822732b23bce49c2cdbc2954b1ca5d306631..dc0e98f16498d377f81e9ba74a4b286f5f1b3a97 origin/main..HEAD`.
  Eleven patches unchanged; only U2's extraction patch changes to preserve
  the new main-side import. The actual frontmatter implementation and added
  cases match main. Range-diff read back before verification.
- `check merge-b-retired-lessons: 0 implementation/check-merge-b-retired-lessons-1794995854104-440148.log`:
  required installed helper returns `none`; no retirement commit needed.

Next operation is `akrogon verify --attempt 096e9a25-8522-4a63-863f-2e0fe919daf8`
on the resolved head. No paid/live/model proof, grant or count line applies.

### Merge verification repair: test wiring

The first merge verify runs snapshot head
`fb8afbff8924cb08253806c1996dce044347c8a6`, target
`d5f0d61912e57cb0bae0419b0f3802f0bcc23345`, attempt
`096e9a25-8522-4a63-863f-2e0fe919daf8`.
Invoked command: `akrogon verify --attempt 096e9a25-8522-4a63-863f-2e0fe919daf8`.
Before its aggregate finishes, its hooks runner reports this leaf-caused
mechanical defect in the existing verification-closure check:

```text
unwired: .claude/skills/dev-build-astro/test/nav-closure-cli.test.ts
unwired: .claude/skills/dev-build-astro/test/nav-closure-resolution.test.ts
```

The same hook run has an unrelated `(unnamed)` beforeEach/afterEach timeout
in `handoff-schema-write-destination`; no cause in the leaf touches that
hook. Its disposition waits for verification on the repaired head.

Repair commit `fad2665bd522fcb6817a02daeadc83f9c7c3e683` extends the existing
`test:nav-closure` package alias to run the two CLI files with `--isolate`
after the existing self-test. This fixes repository test-chain wiring:
no planned proof command was replaced, no case was filtered or skipped,
and no test expectation was corrected. The existing closure regression
already detects the failure, so no additional test was written.

`check merge-b-wiring-proof: 0 implementation/check-merge-b-wiring-proof-1794996119170-707123.log`
runs `sh -c 'bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts && bun run test:nav-closure'`.
The complete alias-closure file passes, as do the existing self-test and
both CLI tests. Its log was read back with `akrogon log`. Full merge verify
will be rerun on the committed repair after the original run completes.

First merge verification completed red with its own runner verdict, not a
stopped run: `verify verify: 1 implementation/check-verify-1794996552826-442537.log`,
`verify merge fb8afbff8924cb08253806c1996dce044347c8a6: red`.
The full core runner completed in 655.26 s. Failing hook units were only
`handoff-schema-write-destination > (unnamed)` (beforeEach/afterEach timeout)
and `verify-aliases > framework:verify closure preserves fast steps, base
verify files and base verify names` (the two unwired CLI files).
The kept combined log was read with `akrogon log`; the failing excerpts
were inspected in its capture pair while running. Full verify now reruns
on committed wiring repair `fad2665bd522fcb6817a02daeadc83f9c7c3e683`
under the same attempt. The prior head's unrelated timeout is not claimed
cleared until this current-head run completes.

### Repaired-head verify and unrelated timeout retry

`verify verify: 1 implementation/check-verify-1794997218582-857844.log`:
`verify merge fad2665bd522fcb6817a02daeadc83f9c7c3e683: red`.
Exact configured failing command: `bun run framework:verify`, invoked via
`akrogon verify --attempt 096e9a25-8522-4a63-863f-2e0fe919daf8`.
Rebase target remains `d5f0d61912e57cb0bae0419b0f3802f0bcc23345`.
The root core runner completed in 614.70 s with its own verdict.

The wiring check passes; hooks:selftest has zero failures. The earlier
handoff timeout did not repeat. The only failing unit is now:

```text
test:satellite-network | (fail) site-design chain stages > a missing copied package fails at the real save-check stage [5046.05ms]
test:satellite-network | ^ this test timed out after 5000ms.
```

The combined kept log was read with `akrogon log` and the actual failed
unit and runner summary inspected. The leaf does not change satellite
network tests or site-design machinery; its blueprint-fixture change is a
comment only. No plausible functional cause in the leaf diff explains
this unrelated five-second timeout. Retry that same complete configured
command, args and scope via the required `akrogon verify --attempt` on
unchanged head `fad2665bd522fcb6817a02daeadc83f9c7c3e683`.
Do not treat the prior red receipt as green or as an agreed known-red.

### Green unchanged-head retry

`verify verify: 0 implementation/check-verify-1794997927417-1181385.log`:
`verify merge fad2665bd522fcb6817a02daeadc83f9c7c3e683: green`.
The full core runner completed in 633.64 s. The exact command remains
`bun run framework:verify`, under
`akrogon verify --attempt 096e9a25-8522-4a63-863f-2e0fe919daf8`, same head,
args, scope and configuration as the preceding red run. Read back with
`akrogon log`. Worktree clean and tested head unchanged.

Disposition: **inconsistent** for the unrelated five-second satellite test
timeout. Red log `check-verify-1794997218582-857844.log`, green retry log
`check-verify-1794997927417-1181385.log`, both on
`fad2665bd522fcb6817a02daeadc83f9c7c3e683`. The named save-check test passes
in 654.95 ms on retry; the satellite and hook suites have zero failures.
No agreed known-red or base-red filing applies to a green retry.

The earlier leaf-caused test-wiring failure is repaired by `fad2665bd` and
passes in both subsequent full runs. All current configured merge checks
are green. No advisory failure, held Nit or operator action remains.
Completion owner is standalone issue `built-link-orphans`; its ISSUE.md
indexes the sole leaf brief already gathered for this merge. Next run the
attempt-bound merged check, then let the command push and complete it.

### Merge gate passed; attempt superseded during push restack

`akrogon phase built-link-orphans merged --slot B --check --attempt 096e9a25-8522-4a63-863f-2e0fe919daf8`
returned `ok` for green tested head
`fad2665bd522fcb6817a02daeadc83f9c7c3e683`.
Gathered the standalone owner's ISSUE.md and sole leaf brief, then ran
`akrogon phase built-link-orphans merged --slot B --attempt 096e9a25-8522-4a63-863f-2e0fe919daf8`.
It exited 1 during restack with:

```text
Batch attempt superseded during restack; record left for the next pass
```

Observed state after that refusal: phase remains `merge`; replacement
attempt `f48bc15b-3520-42f1-b8ed-52f8fce26312` is command-owned, built on
`d96cde15e4dd56df4be5aad6db93b954631658f8`, applied top
`7923277b287a714a9693f38e83c3058ccd50641d`. Worktree now has that top and is
clean. `git ls-remote origin refs/heads/main` confirms main at `d96cde15`.
Timing records show the replacement's setup succeeded and its verification
started automatically. No `issue complete` line was printed in this pass,
so no completion broadcast was sent. Broadcast dependencies were prepared
successfully, without sending anything.

End this stale-attempt pass under the merge skill's attempt rule. Do not
issue another merged call, rebase, or duplicate verification against the
replacement attempt owned by the lifecycle command. The green receipt
recorded above belongs to the prior tested head, not the replacement tree.

## 2026-11-18 merge wake=red, replacement attempt

Attempt: `f48bc15b-3520-42f1-b8ed-52f8fce26312`, owner now seat.
Applied top / tested head: `7923277b287a714a9693f38e83c3058ccd50641d`.
Rebase target: `d96cde15e4dd56df4be5aad6db93b954631658f8`.
Supplied red run: `9e7f7513-83c1-4c67-b5c4-bc6c4bd49f10`.
No fetch, rebase, product edit or commit in this resumed pass.

Read current skill/references, brief, design, plan, implementation report,
reviews, config and batch state. Read the red run's record and kept log:
`verify verify: 1 implementation/check-verify-1794998667624-1555892.log`.
Exact failing configured command: `bun run framework:verify`, invoked by
`akrogon verify --attempt f48bc15b-3520-42f1-b8ed-52f8fce26312`.
The core runner completed its own verdict in 671.89 s.

Only `test:emdash-routes` fails, with seven named tests in
`served-rest-routes.test.ts`:

- every mapped route answers 200 with its own entry content
- static pages and the offer route answer as before
- a dedicated custom page keeps its original body after conversion
- the storefront rest file serves /products/skillet from its kept static route
- an unknown path answers 404
- sitemap.xml lists the served indexable entry routes plus the retained static routes
- a collection dropped from the record leaves the sitemap while the rest stay

Each fails immediately at the shared `fetch(origin + route)` call with:

```text
TypeError: ECONNRESET: The socket connection was closed unexpectedly.
path: http://127.0.0.1:35417/bed-bugs
code: ECONNRESET
```

The same reset affects ordinary pages, unknown routes and sitemap.xml.
Query and page-map checks preceding HTTP tests pass. The test/harness and
local-dev server were not changed by the leaf. Fixture navigation markup
is changed by the leaf, but this same functional tree already passed full
verification before the command restacked it; the intervening main commit
adds issue/lesson records, with no changes to `.claude`, package.json or
bun.lock. No direct functional cause for the connection reset is found
in the diff. This does not prove a concurrency/load explanation.

Apply the shared red-check rule: retry the exact complete configured
command, arguments and scope through `akrogon verify --attempt` on the
unchanged top. A narrow isolated green would not replace the full check.
No paid/live/model operation, grant or count line applies.

### Replacement attempt unchanged retry green

`verify verify: 0 implementation/check-verify-1794999452653-1954592.log`:
`verify merge 7923277b287a714a9693f38e83c3058ccd50641d: green`.
Read final log with `akrogon log`. All seven HTTP-serving tests that received
ECONNRESET in the supplied run pass, and the complete configured command
passes. Worktree clean; same head, command `bun run framework:verify`, args,
scope, attempt and configuration as the supplied red run.

Disposition: **inconsistent**. Red log
`check-verify-1794998667624-1555892.log`, green unchanged retry log
`check-verify-1794999452653-1954592.log`, head
`7923277b287a714a9693f38e83c3058ccd50641d`, target
`d96cde15e4dd56df4be5aad6db93b954631658f8`, attempt
`f48bc15b-3520-42f1-b8ed-52f8fce26312`. No known-red/base cover or filing
applies. The reset's cause is not claimed established by this green retry.
No code edit or commit, paid call, live proof, grant/count, advisory failure,
held Nit or operator action in this pass. No abandoned check capture.
Completion owner's sole leaf brief is gathered via its ISSUE.md index.
Proceed to the attempt-bound merged check and push.
