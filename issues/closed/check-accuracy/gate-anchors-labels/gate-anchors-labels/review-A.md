# Review A: gate-anchors-labels

Base `bfa6c4fbb` (refreshed `origin/main`), reviewed head `08cabd87a`.
Diff: `bfa6c4fbb...08cabd87a` = test commit `6439017a8` (fixtures, frozen at
phase move) + implementation commit `08cabd87a` (5 code/doc files + 4
case.json expectation corrections).

## Verification evidence

- `check criterion-1: 0` — 26/26 action-check cases on head (log
  `implementation/check-criterion-1-1792270961461-825130.log`): bound
  landing composition with `#month-end-review-form` CTA exits 0;
  missing-anchor, dropped-heading, dropped-note, dropped-bridge cases each
  emit exactly the expected `unresolved-ref`.
- `check criterion-6: 0` — extracted-entries fixtures all green including
  `landing-labels`.
- `check criterion-5: 0` — composition-spine 71 pass, 0 fail; recorded
  composition unregressed.
- `check cheap: 0` and `verify leaf 08cabd87af33…: green` on committed head.

## Judgment against plan/design/brief

- D1 implemented as written: `--mockup` halts `INVALID_INPUT` on template
  compositions and missing files; quoted `id="…"` merge into `fragments` for
  the composition route and resolved writer route; absent flag keeps
  fragment map unchanged. Verified by C1/C2 red→green.
- D2 implemented as written: contract H1 detection + label levels read from
  `landing-page-copy.template.md` (`{1,2,3}`, recorded correctly in
  report.md); `role: 'label'` exempts `unbound-unit` in `checkBinding` and
  `auditCoverage`; non-landing sources unchanged (spine green).
- D3/D4 docs match implementation (`--mockup` bound from
  `units[].mockup_path`; contracts.md fragment rule).
- Criterion-3/4 expectations corrected by A per the test rules — the CLI
  derives the page token `home` from `page: "/"`, not the writer slug;
  verified against live output on head; `Test-Change:` trailers present.

## Probed concerns — resolved, not findings

- Partial binding coverage: dropping `hero#paragraph-2` from the bound ref
  list on a copied `landing-anchors-labels` case exits 0 — an unbound body
  under an unclaimed `###` heading is skipped by the pre-existing
  container-collapse rule (`unit.container` unclaimed → skip), which
  predates this diff and behaves identically on non-landing files (the
  `###` headings were always containers; only their exemption is new).
  The diff does not weaken enforcement: pre-diff the same binding pattern
  emitted label noise only for `##` units (containerless); children of
  unclaimed `###` were already skipped. Landing copy was never fully
  auditable under the old shape — the seed symptom was the label noise,
  which this diff removes.
- `hero-check.js` (`hero-render-scan.js`, `verify-section-content-purity-fixtures.js`)
  calls `buildInventory` without `landingCopy` — identical behavior; its
  `##`-first-heading selection on landing files is pre-existing and out of
  scope.

## Nits

- N1: `##` label slugs stay in `fragments` (heading slugs merge includes
  them), so `href="#hero-section"` resolves. Harmless: consistent with the
  locked "in addition to" merge; would only mask a writer slug that happens
  to collide with a label. No realistic failing source today.
- N2: `isLandingCopyMarkdown` scans raw file text including frontmatter —
  a `# Landing Page Copy:` line inside YAML frontmatter (a YAML comment)
  would flag the file as landing copy. No real producer emits that; a
  Fix would need a realistic source emitting it.

## Verdict

`ready`. All six done-criteria have green proof on the reviewed head; the
implementation matches every plan decision; the doc surface updates cover
the behavior change; no Fixes, two Nits.
