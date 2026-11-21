# Brief: status-panel-from-design

## What

Port lock #775 D1 to D3 from Buffalo Exterminators (`/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators`, read only, `git show <commit> -- <path>`) commit f772a0b07, per mechanism (its generator hunk does not apply alone on main: the #752 generator hunk from 61909e327 precedes it in Buffalo; port only the #775 mechanism here, slots/contracts-rebuttal-B.md F2), under `.claude/skills/dev-build-astro/`:

- `scripts/generate-status-pages.mjs`: `STATUS_PANEL_SOURCE`, its write and `components_written` removed; at its start the generator halts `STATUS_PANEL_MISSING: <path> does not exist; author it from the design's opening hero component before generating status pages` when `src/components/StatusPanel.astro` is absent.
- `subroutines/finalize/page-assembly-finalize.md` Step 8 authors the panel before running the generator when the project ships none, on the opening hero component of the site's plainest pages (privacy or terms), one `data` prop rendering `hero`, `block` and `data.home`, defined tokens and existing components only.
- Tests per D3: generator self-test fixtures carry a panel, new fixture P halts and writes nothing; the `verify-astro-architecture.js` not-found self-test writes a minimal panel first; lead-trigger fixtures `owned-none` and `shared-gtm` gain a minimal panel.
- The `StatusPanel.astro` description in finalize `outputs_written` names Step 8 as its producer, as Buffalo changed it (slots/leaf-review-B.md F3, slots/leaf-review-D.md LR5); the entry itself stays.
- Korvat-shape cases (contracts pick 1): no forms, a project 404, no panel.

Observable outcome: no status page ships on a panel the design did not provide.

## Why

#775: the generator wrote its own generic light panel when a project had none, and status pages shipped on a design the site never had (Buffalo's status page header defect).

## Done-criteria

1. #775 Done when, clause 2 ("a project with no panel stops in finalize with `STATUS_PANEL_MISSING` instead of getting a generic one"): with no panel, the generator exits non-zero with that message and writes nothing, both in fixture P and in the Korvat shape. Proof: `node .claude/skills/dev-build-astro/scripts/generate-status-pages.mjs --self-test`.
2. #775 Done when, clause 1 ("no status page can ship on a panel the design did not provide"): the generator holds no panel source and its report has no `components_written`; Step 8 says what lock D2 says. Proof: the self-test above for the report; the reviewing seat reads Step 8.
3. Korvat shape after Step 8: with an authored panel, no forms and a project 404, the generator exits 0, the 404 is byte-identical and `StatusPanel.astro` exists, so its finalize obligation is met (the full formless check-4 pass is `status-page-obligations`). Proof: the self-test above.
4. The not-found architecture self-test and the lead-trigger fixtures pass with minimal panels (D3). Proof: `npm run -s test:sb-arch-source-checks`, `npm run -s test:lead-trigger`.
