# Implementation report: project-status-pages

Serial-solo (every wave holds one unit). Base `5319be650` (origin/main at refresh,
no commits landed during the pass), head `3e2093ef9`.

## Changed files

- `generate-status-pages.mjs` — page data keyed by full route
  (`src/data/pages/<page path>.json`); missing data produced with `STATUS_DATA_SEEDED`
  findings listing placeholder-seeded props; `StatusPanel.astro` produced when absent;
  `INLINE_SECTION` deleted, generated bodies render `<StatusPanel data={data} />` only;
  report gains `written_data` and `components_written`. Self-test extended at
  plan.synthesis (fixtures A/G/H, Check 2 admission assertions).
- `scan-helpers.js` — new `stripNonMarkupText(body)` removes self-closing and bodied
  script/style elements plus HTML comments with line-preserving blanks; consumed by
  `findFirstDisallowedHtmlTag`, `countAllDisallowedTags`, `findSuspiciousTags` and
  `findLiteralTextContent` (replacing its three identical strip steps).
- `page-assembly-finalize.md` — Step 8, `outputs_written`, Step 11 wording and the
  validation checklist now name the route-mirrored data file, the produced
  StatusPanel, `STATUS_DATA_SEEDED` and `written_data`/`components_written`.
- `test/scan-helpers-check2.test.js` — new (criterion 4).
- `test/lead-trigger/.../distinct-ga4/src/data/pages/` — `contact.json`/`devis.json`
  split: authored page data stays at the flat path, status copy moves to
  `merci/contact.json`/`merci/devis.json` under the new route keying.
- `plan.md` — D8/criterion-5 proof command corrected to the holder env path and
  full `--case real-site-first-form-status` name before the run.

## Commands and results

| Command | Commit | Result |
|---|---|---|
| `akrogon run-check --name status-pages-generator -- node generate-status-pages.mjs --self-test` | `3e2093ef9` | exit 0, 41 checks pass — `check-status-pages-generator-1792310493803-1412843.log` |
| `akrogon run-check --name status-tag-scan -- bun test scan-helpers-check2.test.js` | `3e2093ef9` | exit 0, 10/10 — `check-status-tag-scan-1792310495540-1416067.log` |
| `akrogon run-check --name scan-helpers-check5 -- bun test scan-helpers-check5.test.js` | `3e2093ef9` | exit 0, 6/6 — `check-scan-helpers-check5-1792310495665-1416298.log` |
| `akrogon run-check --name lead-trigger -- bun run test:lead-trigger` | `3e2093ef9` | exit 0, all 4 projects green incl. playwright specs — `check-lead-trigger-1792310530899-1454043.log` (~4 min wall) |
| `akrogon run-check --name sb-arch-selftests -- bun run test:sb-arch-selftests` | `3e2093ef9` | exit 0 — `check-sb-arch-selftests-1792310534093-1471039.log` |
| `akrogon run-check --name live-first-form-status -- bun --env-file=<formspark-proof holder>/.env run-formspark-build-wiring-proof.ts --consumer-root <proof-34b> --case real-site-first-form-status` | `3e2093ef9` | exit 1 — `check-live-first-form-status-1792311060442-1522483.log` (~15 min wall) |
| `akrogon verify` | `3e2093ef9` | green — `check-cheap-1792311138698-2120238.log` |

## Criterion evidence

1. **First-form site builds status pages passing Check 2** — live run produced
   `src/pages/thank-you.astro` + `src/pages/form-error.astro` on a site with no
   StatusPanel and no data (report `written`, `written_data`,
   `components_written` in the finalize log); direct `checkInlineHtmlInPages`
   on the planted site returns `ok: true`. `status-pages-emitted` PASS.
2. **Two offers get own page data** — self-test fixture G: `/offers/a/thanks`
   and `/offers/b/thanks` each get `src/data/pages/offers/{a,b}/thanks.json`
   with per-route imports.
3. **Project-authored assets kept** — fixture A authored `form-error.astro`
   byte-identical with `STATUS_PAGE_REPAIR` findings; fixture B authored
   StatusPanel untouched; fixture H authored route-mirrored data untouched.
4. **Script/comment tags not reported, markup tags are** — new
   `scan-helpers-check2.test.js` 10/10.
5. **Real finalize session, revision/date/command recorded** — live run at head
   `3e2093ef9`, `run_at_utc 2026-10-18T08:11:00Z`, command recorded in
   `report.json`; 11/13 assertions pass. Status assets produced, Check 2 admits
   them, architecture-compliance Check 2 contains no status-page finding.

## Live run outcome and pre-existing fixture noise

`post-build-gate-clean` remains red; every remaining failure names a surface
this leaf does not own and predates it (identical failures on the merged
pre-fix runs, `forms-capture-cases` evidence `repair-final/`):

- `architecture-compliance` — Check 16/18: composition `home` does not map to
  `index.astro`; checker derives component names by `comp-*` convention and
  does not apply the planted `_component-map.json` (`PageHero`/`CompSectionForm`
  read as extras).
- `nav-closure` — planted `_navigation-spec.json` has `pages[]`, gate requires
  `desktop.items`.
- `href-gate` — `BaseLayout`/`NavMenu` fixture links `/about`; no about page
  is planted.
- `schema-conformance` — plan keys `/contact/`; fixture `trailingSlash:'never'`
  builds `/contact`.
- CSP pre-check — `CSP_STALE`: no recorded policy (pre-build write-policy step
  absent in the fixture leg).

None mentions status assets; the generated `thank-you`/`form-error` pages,
their data files and `StatusPanel` are admitted by Check 2 (verified directly)
and appear in the built `dist-mpa` output. The runner itself names the same
five owners in its finalize log's blocking-failure list.

## Known limitations

- `post-build-gate-clean` red carries the fixture noise above; the criterion's
  status-relevant scope (assets produced, Check 2 admits, gate rows naming
  status pages: none) is met. Whether the residual noise fails criterion 5's
  wider reading is a check.review judgment.
- Required props outside `meta.title`/`meta.description` are seeded `'TODO'`
  with a `STATUS_DATA_SEEDED:<file>:<props>` finding (placeholder, owner-visible).
- Authored data lacking a required prop keeps the `STATUS_PROP_UNSATISFIED`
  skip — authored data is never mutated.
- Evidence retained under `implementation/evidence/real-site-first-form-status/`
  (report.json, call logs, handoffs, fixtures, dev logs, generated assets,
  built HTML, forms.yaml).

## check.fix pass (B-F2 / criterion 5) — 2026-10-18

Handed to A by B's check.repair: obtain a passing real-session capture of
`run-formspark-build-wiring-proof.ts --case real-site-first-form-status` on the
trusted consumer — the recorded case ran but its full-gate finalize stayed red
on fixture defects, and two framework defects surfaced inside the run.

### Repairs (each its own commit)

- `b31ac467d` blueprint fixture: planted components renamed to the Check 16
  convention (`comp-hero`→`Hero.astro`, `comp-body`→`Body.astro`,
  `comp-nav`→`Nav.astro`, `comp-section-form`→`SectionForm.astro`, planted as
  `src/components/` + `_component-map.json`); home unit `homepage` so Check 18
  maps it to `index.astro`; `_navigation-spec.json` rewritten to a real
  `navigation-spec-v1` (`desktop.items` + `footer.columns` from spec routes);
  planted `BaseLayout`/`Nav` `/about` links pointed at `/contact`; planted
  `astro.config.mjs` set to `build.format: 'directory'` so `fileRoute()` yields
  `/contact/` — the route key compute-batch-assignments and
  schema-conformance share (`format: 'file'` had produced `/contact.html`,
  which satisfies neither); dist assertions and `serveDist` updated.
- `11944fcf0` + `93993eb40` runner: re-accept checker complaints and retry the
  phase dispatch once when the run log never landed (the finalize leg's
  deliverable-verification complaint landed between the pre-dispatch accept
  and the Skill call).
- `1688895fb` finalize doc: `outputs_written` `<path>` placeholder replaced by
  the `[output_path]/src/data/pages/` directory declaration — the verifier
  substitutes `[input]` segments only and demanded the literal file.
- `75deb773d` fixture components: `lead`/`body`/`heading` props widened to
  `string | string[]` (assembler feeds `sectionProse()` arrays; `astro check`
  gate rejects `string`-only).
- `2242b1089` `finalizeGateFailures`: non-table lines containing "fail" no
  longer count as gate failures — only `- <name>: FAIL` result bullets do
  (a final-PASS log narrating a retried `PAGE_MAP_SHAPE_MISMATCH` read as red).
- `370f6e86d` fixture: `write-policy.ts` planted pre-build with the analytics +
  font-delivery inputs that exist at plant time — the CSP freshness pre-check
  needs a recorded `csp-policy.json` and the setup step's run was
  session-variable.

### Proof

- `check fix-bf2-live-rerun9: 0 implementation/check-fix-bf2-live-rerun9-1792318334851-3202219.log` —
  `case real-site-first-form-status: pass`, all 13 assertions green
  (`status-pages-emitted`, `post-build-gate-clean`, `forms-yaml-entry`
  included) at consumer_revision `370f6e86d`, `run_at_utc 2026-10-18T10:12:14Z`,
  GET-only call log (3 calls, 0 mutations).
- Evidence under `implementation/evidence/fix-bf2-green-live/`: report.json,
  prep/finalize/declare + batch logs, generated status assets, forms.yaml,
  provider call logs. Live capture used a copier mirroring the consumer during
  the run because a sibling pool lane sweeps freed roots.
- `bun test ./.claude/workflow/scripts/check-formspark-capture-cases.test.ts`:
  10/10 (`check fix-bf2-unit`).
- `akrogon verify` green on `370f6e86d`:
  `check-cheap-1792318374716-3420351.log`.

### Iteration log (kept logs)

fix-bf2-live-first-form-status (1), fix-bf2-live-retry (1), fix-bf2-live-rerun
(1 — new pool root untrusted, operator gate; reverted to proof-34b),
fix-bf2-live-rerun2 (1 — declare blocked by the `<path>` obligation),
fix-bf2-live-rerun3 (1 — `spec.logRel` typo), fix-bf2-live-rerun4 (1 —
complaint race; then obligation fix), fix-bf2-live-rerun5 (0 — case pass, then
evidence lost to a lane sweep), fix-bf2-live-rerun6 (1 — astro check prop
types), fix-bf2-live-rerun7 (1 — narrative FAIL false-positive),
fix-bf2-live-rerun8 (1 — CSP flake), fix-bf2-live-rerun9 (0 — pass, evidence
captured live).

## check.fix round 2 (F3) — 2026-10-18

B's re-check handed one item: a regression case for the `finalizeGateFailures`
narrative false-positive repaired in `2242b1089` (proof/capture exception,
existing suite only).

- `08338fe16` adds the case to `check-formspark-capture-cases.test.ts`: a
  `result: done` finalize log carrying the recovered `PAGE_MAP_SHAPE_MISMATCH`
  narrative verbatim from `check-fix-bf2-live-rerun7-1792317248323-2565273.log`
  plus all-PASS gate rows must produce no failures.
- Red: `check f3-red: 1 implementation/check-f3-red-1792318709026-3536727.log`
  under the pre-`2242b1089` non-table branch (worktree reverted, not committed).
- Green: `check f3-green-confirm: 0
  implementation/check-f3-green-confirm-1792318712756-3541764.log` — 11/11.
- `akrogon verify` green on `08338fe16`:
  `check-cheap-1792318751911-3550052.log`.
