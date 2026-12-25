---
name: finished-site-review
parent_skill: test-verify
inputs:
  required:
  - key: phase_handoff_path
    type: path
    description: Handoff JSON for the phase being verified
  - key: previous_phase_handoff_path
    type: path
    description: Previous phase handoff; required because assembly and composition unit binding read the manifests and batch assignments it names.
  - key: dist_root
    type: path
    description: Published built-output directory carrying .build-origin.json; the review covers exactly its route inventory.
  optional:
  - key: component_library_path
    type: path
    description: Design component library HTML and component map JSON.
  - key: composition_maps_path
    type: path
    description: Per-page composition JSON files.
  - key: design_system_path
    type: path
    description: Design-system deliverable directory holding tokens.yaml (brand colors, typography, accessibility) and design-system.md.
  - key: page_mockups_path
    type: path
    description: Approved per-page mockup HTML directory; the page-level design authority when the phase carries one.
  - key: project_path
    type: path
    description: Project root for source and config reads; built output is read only from dist_root.
  - key: writer_content_path
    type: path
    description: Writer deliverable directory holding manifest.yaml and the per-page markdown directories; required to bind write-batch repair units.
outputs:
  - key: repairs
    type: path
    description: "Repairs envelope at dirname(outputs.log_path)/repairs.json. Emit procedure and findings schema: the test-verify SKILL.md Step 4 Repairs epilogue (every route)."
  - key: site_review
    type: path
    description: "Review record and browser captures at dirname(outputs.log_path)/site-review/ (capture/ plus site-review.json)."
---

# Finished Site Review

Rendered-review form judgments over the published build: real-browser captures of every route judged against the approved design. This subroutine owns form judgments only; scripted function checks stay with their owning subroutines.

Read:
- `phase_handoff_path`
- `previous_phase_handoff_path` (manifest/batch-assignments resolution for assembly and composition unit binding)
- `inputs.dist_root` — the only built-output read; no project-root, deliverable-dir, or previous-phase fallback and no rebuild
- `component_library_path` — component internals (`_component-library.html`, `_component-map.json`)
- `page_mockups_path` when declared — per-page mockup HTML is the page-level design authority
- `composition_maps_path` — the approved composition for the route (`custom/<slug>.json`, else `templates/<family>.json`) when no page mockup exists; on routes that carry no mockup input at all (for example landing) the composition is the page-level authority
- `design_system_path` — declared backgrounds and their text pairs (`tokens.yaml`, `design-system.md` inside the directory)
- `writer_content_path` when declared — the writer manifest (`manifest.yaml` inside the directory) that binds `write-batch` repair units and the writer markdown judged by `shape-fit`

Let `<log_dir>` be the directory containing `outputs.log_path`. Review artifacts write to `<log_dir>/site-review/`.

## Step 1: Capture

Before running capture, read all `findings[].cause` IDs in the previous bound `site-review.json` for Step 3. Use the `findPriorRun` lookup in `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts` with the output path below. It selects the newest manifest paired with a review that shares its `capture_id`. With no bound review, start with no prior IDs.

Run:

```bash
bun .claude/skills/test-verify/scripts/run-site-capture.ts --handoff <test-verify-handoff-path> --out <log_dir>/site-review/capture
```

Exit 0 writes `capture-manifest.json` shaped `{capture_id, total_routes, routes:[{url_path, selection, render_key, reused, prior_review?, prior_findings?, captures:[{width, png, measured_json, png_sha256, tiles:[{png, png_sha256, scroll_y}]}]}]}` plus per-route `<slug>-<w>-tile-NN.png` scrolled tiles and `<slug>-<w>.json` at widths 360 and 1440 for the looked-at routes only. `total_routes` is the published census; `routes[]` holds the looked-at pages the script picked: per page file with 2+ routes and per (page file, composition template) pair the smallest member set showing every (section name, declared state) pair in `structure_signature`, every custom and status page, and every member with an unclipped `first_screen.actions` entry whose bounds leave the 360 px viewport (`clipped_away: true` entries do not count) — each entry's `selection` records the rules that picked it (`family-coverage`, `custom-page`, `status-page`, `action-bounds`). Unselected routes were light-measured only: no screenshots, focus walk, JS-off reload or card probe. Each measured JSON carries `section_surfaces` (per-section id, role, bounding boxes, computed background and text color pair), `action_inventory` (rendered link/button labels with `href`, origin-relative) and `tiles` (the scrolled tile files with their scroll offsets). Product routes may also carry storefront evidence: `first_screen` (scroll-0 action and price-candidate bounds), `consent` (covering-overlay and visible marked-accept state before and after the click, plus the first-screen read after the click), `images` plus `image_flags`, `cards` (per-variant hit-test ownership), and `timings`. Looping animations are held at a fixed time before each screenshot and same-origin URLs record origin-relative, so a rebuilt capture of an unchanged page matches the previous run's bytes. The first tile at each width is the first visit; later tiles come after the consent click when one happened. Whether the banner went away is read from the recorded visibility (`consent.measurements.first_visit.accept_visible` vs `dismissed.accept_visible`), not from tile order.

A looked-at route is `reused: true` when its `render_key` — the tile hashes plus the `REVIEW_EVIDENCE_FIELDS` pick of both measured JSONs (`site-capture.ts` exports the list) plus the judging inputs (capture code, the handoff's design inputs, this checklist, capture settings) — matches the previous bound manifest/review's key for the route. Its `prior_review` carries that route entry verbatim (whatever its result) and `prior_findings` every prior finding naming it. Every other looked-at route is captured fresh with `reused: false`.

Use each carried route's `prior_review` in the new review's `routes`. Take its `prior_findings` into Step 3, including findings from routes that failed.

A non-zero exit printing a `DIST_ROOT_*` code or `BROWSER_UNAVAILABLE` on stderr is a `HALT:` propagating that code verbatim. These are the only HALT paths; no review finding ever halts.

## Step 2: Judge

For every looked-at route with `reused: false` in `capture-manifest.json`, read all tiles in `captures[].tiles` in order and judge beside the approved design inputs. Evidence comes from the tiles plus the measured-JSON fields `REVIEW_EVIDENCE_FIELDS` exports (the field list lives in `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts`); the names cited in the table below name exactly that pick. A `reused: true` route is not judged again: its `prior_review` entry goes into the new review document as is. One finding per cause — a cause groups every defect on the looked-at pages the judgment traces to it (Step 3).

Runtime judgment names are closed to the table below, exported as `REVIEW_JUDGMENTS` from `.claude/skills/_shared/libraries/finished-site-review/review-judgments.ts`; that module and this table together are the list. Framework leaves still extend the list through their own branches: a leaf's branch appends judgment names to that module and this table and records each under its added name.

| judgment | question | evidence inputs | valid variations |
|---|---|---|---|
| `colors` | are the design system's declared surface/foreground pairs delivered on the rendered sections the design assigns them to? | rendered PNGs plus measured `section_surfaces` color pairs vs `design_system_path` declared pairs and `component_library_path` component internals | — |
| `rhythm` | do section order and spacing hold on the rendered page after conditional sections drop out? | rendered PNGs plus `section_surfaces` order and bounds vs the page mockup or the approved composition | — |
| `missing-action` | is an action needed for this page's purpose absent everywhere on the rendered route, including when the approved composition omitted it? | measured `action_inventory`, page purpose from the approved page spec and written content, and the mockup or composition's declared actions | — |
| `shape-fit` | was written structure flattened into prose or forced into the wrong block (tables, price lists, galleries, feature rows)? | rendered PNGs and section structure vs the route's written data and the component library's blocks | — |
| `status-page` | do generated thank-you, error, and 404 pages fit the project's layout and locale in look and wording? | rendered PNGs and copy vs the project layout, `design_system_path` tokens, and the page's locale | — |
| `first-screen` | does this page's main action (reporter text) and, on product routes, its price show inside the first 800 CSS px of the 360x800 capture, on every looked-at page with a main action? | `first_screen.actions` (bounds, positioning, clipped_away), `first_screen.price_candidates` (`visible_first_screen`), the rendered 360 PNG, `consent.measurements` (`first_visit` vs `dismissed` accept visibility, `after_click_first_screen`) | a sticky buy bar visible at load; price shown only in that bar; a "Choose options" step when the product needs a choice before Add to Cart; pre-order or sold-out states shown clearly; a taller gallery when title and price still fit |
| `image-delivery` | is each image delivered near its rendered size the way the kit image pattern (OptimizedImage: width-sized `srcset`, accurate `sizes`, `width`/`height`, lazy below fold, priority for the likely LCP image) requires? | `images.items` (`natural_width`, `rendered_width`, `oversized_pointer`, `pointer_dimensions`, `srcset`, `sizes`, `loading`, `fetchpriority`, `dpr`, `state`, `bytes`), `image_flags` (unbounded remote URLs), the rendered PNGs | a high-density rendition; a zoom or lightbox original loaded on interaction; a full-width hero with a large desktop candidate; an `object-fit: cover` crop that needs extra width |
| `card-navigation` | from `cards.items` hit evidence plus the component and composition, do the elements that stand for the card's destination navigate? | `photo_point`/`title_point` `owning_anchor` and `hit`, `other_controls` with their `owning_anchor`, `anchors_with_interactive_descendants`, `states_not_exercised`, obstruction records, the component library and composition | a whole-card anchor when nothing interactive sits inside and the link name stays concise; for a card with a second control (Add to Cart, wishlist, swatch), a photo-and-title anchor region with the control as a sibling, or the stretched link with the control raised above it, either passing when both actions stay independent; selectable description text outside the navigation surface |

Rules beside those judgments:

- `first-screen`: a dismissible consent banner covering the page's main action is judged in its dismissed state, with the main action's position read from `consent.measurements.after_click_first_screen` when a click happened; first-visit coverage is its own named finding; whether the banner went away is read from the recorded `dismissed.accept_visible`, not from tile order; an undismissable overlay, or a main action still covered after dismissal, is a defect. A `status: incomplete` group is incomplete evidence, never a pass and never a layout failure.
- `image-delivery`: `natural_width` is density-corrected; over 2x rendered width is a pointer, never a verdict. `bytes` unavailable or zero never establishes cost; a lazy image that never loaded is `unobserved`, not a failure; a missing measurement is unknown, never a pass and never a failure; an `incomplete` group is incomplete evidence.
- `card-navigation`: a dead photo or title tap, or a secondary control taken over by the overlay, is a finding. Cards with a second destination are not redesigned, but photo and title are reviewed where they clearly stand for the primary destination; informational cards and cart line items are out by purpose.

Judge needed actions from the page's purpose independently of declared-action preservation. A needed action omitted by the composition is a composition finding; an approved action lost during assembly is an assembly finding. Cite the approved purpose/content that makes the action necessary. Respect conditional and optional actions. Do not invent a universal closing CTA, action count, or sales action for policy/status pages.

## Step 3: Findings and site-review.json

Before judging, combine the cause IDs from the full prior review in Step 1 with every sanctioned cause ID for `verify/finished-site-review` in the active workspace `sanctions.yaml`. Each matching entry's `scope` names a cause, and `*` covers all causes. Reuse a listed cause when it already names the defect's cause. Mint a new readable slug otherwise. A cause already in the register is reported `WARN`, not re-litigated.

Write one finding per cause as `{cause, judgment, producer, summary, routes[], evidence}`. Use a one-line summary and cite the PNG paths, measured-JSON fields, and design artifacts the judgment read. Build `routes[]` from the union of routes with a fresh finding for this cause and carried routes whose `prior_findings` name this cause. Each carried route contributes its own `url_path` and the prior finding details for that route. A previous route that was judged fresh contributes only its current findings. An unlooked route contributes none.

Producer dispatch:

| finding | producer |
|---|---|
| rendered page surface or assembly defect (`colors` on rendered classes, `rhythm` after conditional drop-out, `status-page` markup) | `dev-assemble-batch` |
| `first-screen` or `image-delivery` defect on the assembled page | `dev-assemble-batch` |
| `card-navigation` defect on the assembled page | `dev-assemble-batch` |
| `card-navigation` where the card's dead destination is a link the composition never declared | `design-compose-batch` |
| approved action missing from the assembled page, or written structure preserved upstream but flattened during assembly | `dev-assemble-batch` |
| `missing-action` where the page needs a section or action the composition never declares | `design-compose-batch` |
| `shape-fit` where the writer flattened its own structure | `write-batch` |
| a cosmetic defect the reviewer judges not worth a repair round | `operator` — record the reason in the finding |
| anything not bindable to a producer artifact (a real component-library gap, operator judgment needed) | `operator` |

Build the review document:

```json
{
  "schema_version": "1.0.0",
  "capture_id": "<capture_id copied from capture-manifest.json>",
  "dist_tree_hash": "<sha256 of the dist tree>",
  "build_record_hash": "<sha256 of <dist_root>/.build-origin.json>",
  "routes": [{ "route": "<url_path>", "result": "pass|fail", "judgments": ["<judgment names applied>"] }],
  "findings": [{ "cause": "...", "judgment": "...", "producer": "...", "summary": "...", "routes": ["..."], "evidence": ["..."] }],
  "unproven": ["<what this review leaves unproven>"],
  "result": "pass|fail"
}
```

`routes` lists every manifest route, judged or carried. `capture_id` binds this review to these captures. A later capture reuses any looked-at route whose render key still matches, whatever its result here. Carried pages keep their findings through the cause and route merge above.

`unproven` is required and must be filled — a model-judged review never proves exhaustive coverage of form defects. It names the accepted misses: a defect inside one section on an unlooked member stays unproven, and `rhythm` seams on unlooked members stay unproven.

## Step 4: Sanctions, verdict, and emit

The Step 3 per-finding sanctions resolver does not apply to this review. Emit consumes the register by cause: `emit` reads the active workspace `sanctions.yaml` and matches each finding's `cause` against entries with `rule_id: verify/finished-site-review` and `scope: <cause>` (a `scope` of `*` matches every cause). A sanctioned cause's entries leave both `repairs[]` and `operator_dispositions`, printing one `WARN:verify/finished-site-review:<cause>` line. An unsanctioned operator cause keeps its `operator_dispositions` entries verbatim and prints `OPERATOR_DECISION:<cause>:<n> pages` once — n is the union of `routes[]` across that cause's entries — followed by one commented paste-ready register entry pre-filling `rule_id: verify/finished-site-review` and `scope: <cause>` with non-empty `authority`, `justification`, and `date` placeholder values so the register still loads pasted unfilled. A register entry under this rule_id no finding refers to prints `UNUSED_SANCTION:verify/finished-site-review:<scope>`; entries under other rule_ids are ignored. Then run the Step 4 Repairs epilogue, and copy `emit`'s stdout verbatim into this gate log under `## Operator decisions` before the Final Verdict.

Verdict rules differ from the script-check subroutines only here:

- `fail` when an unsanctioned cause carries a `dev-assemble-batch` entry.
- `pass` otherwise. Emit keeps unsanctioned operator entries under `operator_dispositions` even on pass. Operator dispositions do not block phase close.

On both `pass` and `fail`, write all current rendered-review entries with their items to `findings.json`, including sanctioned batch and operator entries. Emit needs the full set to report matched causes and applies the sanctions when writing `repairs.json`.

Repairs mapping (route `development-render-verify`):

| finding | kind | items content |
|---|---|---|
| each emitted entry — one per cause bound to a producer unit | `rendered_review` | each item string names the cause and its bound routes (for example `dead-cta: missing-action on /`) |

Every `findings.json` entry carries `kind: rendered_review` plus the passthrough keys `cause`, `judgment`, `routes` (the cause's routes bound to that unit), `unit_id`, `path`, `spec_path`, `producer`, `producer_output_dir`, and `items`. Cause-route binding resolves each route the cause names to a unit of the producer's own manifest, per producer:

- `dev-assemble-batch`: the page-unit derivation in `verify/render-coverage.md` — the cause's route looked up in `.page-map.json`, the entry's one `src/pages/` source matching the assembly manifest unit's `path`; `spec_path` resolution as written there (the page's composition map first, then `inputs.component_map`, first existing winning). `producer_output_dir` = the assembly manifest's `output_dir`.
- `design-compose-batch`: the composition phase's manifest — `manifest.yaml` under `composition_maps_path`, else the compose manifest named by `previous_phase_handoff_path` (its `inputs.manifest_path`, or `inputs.output_path`/`manifest.yaml`). A `unit_type: custom` unit matches the route's slug on `unit_id` or on `custom/<slug>.json` in its `path`; when the route's composition file is `templates/<family>.json`, match the `unit_type: template` unit whose `unit_id` is `<family>` or whose `path` is `templates/<family>.json`. The entry carries the unit's `unit_id` and `path`, `spec_path` = the composition file at the unit's `path`, and the compose `reads.repair` fields `content_files`, `component_map_path`, `tokens_path` and `wireframe_path` copied from that manifest unit. `producer_output_dir` = the compose manifest's `output_dir` (the directory holding `manifest.yaml`, `custom/` and `templates/`).
- `write-batch`: the writer manifest at `<writer_content_path>/manifest.yaml`; when `writer_content_path` is undeclared or names no manifest the route is unbindable and goes to `producer: operator` per the rule below. Writer units carry `unit_id`, `path` (for example `core-pages/<slug>.md`), `spec_path` and `route`. Match the cause's route on the unit's `route` first, then the slug on `unit_id`. The entry carries the unit's `unit_id`, `path` and `spec_path` (write-batch `reads.repair`). `producer_output_dir` = `writer_content_path`.

A `write-batch` or `design-compose-batch` cause whose routes resolved units above is never emitted as a batch repair: `development-render-verify` admits only `dev-assemble-batch` (`repairs_with`), so a `write-batch` or `design-compose-batch` repair unit can never be dispatched from this gate. After its unit binding resolves the cause gets `producer: operator`; change the cause's producer in the Step 3 document before computing the final verdict, so after this redirect only `dev-assemble-batch` causes still reach the verdict bullet above as batch producers. Each emitted entry keeps `kind: rendered_review`, its resolved `unit_id`, `path` and `spec_path`, `producer_output_dir`, and populated `items` (emit refuses a disposition with empty `items`); a `design-compose-batch` entry also keeps the compose `reads.repair` copies (`content_files`, `component_map_path`, `tokens_path`, `wireframe_path`) from its bound unit. Its evidence names the original producer, the resolved `unit_id` and `path`, the blueprint phase that admits the original producer (`write-batch` → `content-writing`; `design-compose-batch` → `composition-maps`), and the lane the operator runs to repair it:

- `write-batch`: the operator reruns the page through Selected-page rewrite (`.claude/workflow/orchestrator/parallel.md` steps 1–5: writer re-spec/rewrite/review, then the build entry), then this gate reruns.
- `design-compose-batch`: dispatch `design-create-compositions` with `mode: direct`, `route: apply-change` and `phase: composition-maps`. Set `inputs.composition_maps_path` and `outputs.deliverable_dir` to the composition maps directory (`producer_output_dir`). Name the cause's composition file (`spec_path`) and the specific edit in `objective`. Rerun `composition-maps-finalize` and `composition-maps-impeccable-audit`, then run the build entry (Selected-page rewrite step 5) and rerun this gate. The lane carries no page-assembly step: a page still missing the section returns as an ordinary `dev-assemble-batch` repair.

The operator may instead sanction the cause.

Each emitted batch-producer entry gains `producer_output_dir` as an envelope passthrough key so per-producer dispatch can rebind `output_dir` to that producer's output root. A cause route that resolves no owning batch unit goes to `producer: operator`, keeping `kind: rendered_review`; record the owning phase/artifact and missing unit binding in its evidence; when the composition unit does not bind, or the route carries no composition at all, the disposition cites the file that renders the route — a finalize-generated status page or a project override file — in place of a lane unit. When every route of a cause is unbound, change the cause's producer in the Step 3 document before computing the final verdict. An unbound operator entry carries `unit_id: 'site-review:<cause>'`, `path` = the first unbound route, `routes` = all unbound routes of the cause, the resolved design artifact in `spec_path` when one resolves, and `producer: operator`. `batch-lane repair` prints operator dispositions as `OPERATOR_DISPOSITION:<unit_id>:<judgment>` lines and never stages them.

A route the manifest does not carry has no batch repair unit. The default 404 and generated thank-you/form-error pages are owned by `dev-build-astro/finalize/page-assembly-finalize`, which runs after the page batches. Findings on these routes go to the operator with that finalize ownership cited for repair through the owning phase. Never invent assembly manifest rows for them, and never turn their form findings into `kind: unmappable` or block emission of other repairs.

Save the review once, on `pass` and on `fail`, after the producer redirects above and the final verdict have settled every finding, and before the Repairs epilogue. Pipe the Step 3 document JSON to:

```bash
bun .claude/skills/_shared/scripts/gate-repairs.ts write-review <test-verify-handoff-path>
```

It writes `<log_dir>/site-review/site-review.json` and refuses when the document's `capture_id` differs from `capture/capture-manifest.json` beside it, or that manifest is missing. On a mismatch, fix the document and run the command again. On a missing manifest, rerun Step 1 capture so the manifest exists, then run the command again. Do not write the file directly.

coverage_basis: scope=census; surface=every route in <dist_root>/.build-origin.json light-measured at 360, with judgment covering the looked-at routes fully captured; renditions=scrolled tiles at 360 and 1440 plus measured section_surfaces and action_inventory against the approved design inputs for the looked-at routes, reused=<n> routes carried from the review bound by capture_id
