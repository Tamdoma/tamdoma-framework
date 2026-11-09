# Review A — network-design-draw (check.review)

Base: `cbc1a8d3ba61ae7c2d192c956dbf83361eff210c` (origin/main)
Reviewed head: `3c564c0c7400caec61d1ea042b9329b2f62954fc`

Verdict: **ready**

## What the review found and fixed in-pass

Two defects surfaced while re-reading the diff against the plan and brief;
both were repaired inside the review pass (smallest diff on the spot, since
the pass cannot end dirty) and committed:

- F1 (self-Fix, repaired `2c79ec6fda`): the single-site path silently fell
  back to the site directory name when the sitemap carried no `site_id`.
  Plan D5 names `sitemap.site_id` the authoritative identity and gives a
  loud refusal only for `network.json`; a missing `site_id` drew a
  constraint under the folder name and could pass a package bound to the
  wrong identity. Now `SITE_PACKAGE_CONSTRAINT_IDENTITY` names the sitemap.
  Evidence: `check save-constraint: 0` (49 tests incl. the identity-refusal
  case) and `check save-side: 0` after the fix.
- F2 (self-Fix, repaired `3c564c0c74`): criterion 3 requires
  `check-design-instructions.ts --spec` to refuse a network-plan spec
  missing `constraints`; the implement pass refused only site specs missing
  `constraint` and, worse, had replaced the plan-side assertion with a
  pass-expectation comment contradicting the criterion. Gate now refuses
  both; test restored to assert refusal. Evidence:
  `check spec-subroutine: 0` (21 tests).

## Criterion review

- C1 (determinism, both ids, site-set independence): draw signs
  `'1:'+networkId+':'+siteId+':'+domain+':'+i` over the full sha256 digest;
  no site-set input exists. Tests assert pairwise difference and repeat
  calls. Covered.
- C2 (catalog membership, 4/role, too-small refusal): committed catalog
  803 families; pools 724/628; `SiteDesignCatalogError` on pools < 4;
  injected tiny catalog refuses. Covered.
- C3 (every emitted spec carries the constraint): site spec `constraint`
  resolved via `sitemap.site_id ?? dir name` (spec-side fallback mirrors
  prep's own reading and predates the save check's strict refusal — the
  save check is the enforcement point); network-plan `constraints` keyed by
  config `site_id` but drawn under each `sitemap.site_id`. Spec gate
  requires both. Covered.
- C4 (save check enforces): role shape first (empty fonts, missing role,
  unsupported role, face-less role), then membership by display name
  through the catalog, then hue interval (wrap-aware circular distance)
  plus 35% saturation floor; every detail names site/expected/actual/
  `rerun site-design`; spec-copy recompute test proves the copy is never
  trusted. Covered.
- C5 (verbatim writer rules): `SITE_DESIGN_CONSTRAINT_RULE` /
  `_OVERRIDE` authored once in the module; `checkSubroutines` requires both
  in all three subroutines; drift tests mutate committed text. Covered.
- C6 (unaffected site gets no handoff): disk-only built site outside
  `network.json` config emits nothing; test passed pre-existing and stays
  green. Covered.

## Verification evidence

- `check draw-module: 0` — 11 tests.
- `check save-constraint: 0` — 49 tests (post-F1 head).
- `check save-side: 0` — content/reachability/signatures suites.
- `check network-suite: 0` — `--network` pass untouched.
- `check spec-subroutine: 0` — post-F2 head.
- `check prep-constraint: 0` — 53 tests.
- `akrogon verify` on head `3c564c0c7`: **green** (all cheap checks incl.
  `test:satellite-fixture-network` against the re-keyed evidence manifest).

## Nits (non-blocking)

- N1: `checkSubroutines` verbatim checks are `includes`, so a subroutine
  appending " (amended)" to the rule text still passes — same limitation
  the existing `DIRECTION_SPREAD_RULE` mechanism carries; matching
  precedent, no new hazard. Promotion evidence: a real drift of that kind
  needing refusal.
- N2: re-keyed `audit-evidence` payloads were captured under the previous
  package bytes (plan D8's stated honesty note); replay machinery is
  exercised identically. A real re-capture only matters when evidence
  content is itself asserted against new inputs.
- N3: inner `resolved` in `check-site-design.ts` shadows the pin-scope
  `resolved`; legal and narrow but slightly dense naming.
- N4: a sitemap without `site_id` causes prep to emit a spec drawn under
  the directory name while the save check refuses the package — prep emits
  for a site that can never save. Consistent with prep's lenient
  `readJsonIf` posture; a strict prep refusal would need a new halt and is
  outside the brief.

## Docs

The three subroutine markdown files are the behavior-facing docs and were
edited. No SKILL.md, AREA.md, or index names the spec keys or rule text —
verified by grep; no documented behavior left stale.

## Count lines

No covered operations launched in this pass.
