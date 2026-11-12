---
name: phases/rendered-review-verify
parent_skill: test-audit-satellite-network
version: "1.0.0"
description: |
  Rendered-review gate route. Reruns the network comparison over current
  dists, verifies every site review against current build, dist and capture
  hashes, consumes the network-variety findings, writes the repairs envelope
  carrying review_results and the synthesized p2_coverage, renders the
  pre-gate STATUS.html, and stamps the gate handoff log.
inputs:
  required:
    - key: gate_handoff_path
      type: path
      description: "Gate handoff JSON whose inputs.network_id names the network, whose id the envelope binds to and whose outputs.log_path receives the gate log. The script writes that file itself as a log-facts contract log (skill/result/coverage frontmatter over the JSON stamp line); the worker writes no second log."
outputs:
  - key: repairs_envelope
    type: path
    description: "<network_root>/08-review/repairs.json (absent on a HALT before the envelope write; a failure after the write leaves this run's envelope, re-verified on the next run)."
  - key: status_report
    type: path
    description: "<network_root>/09-network/STATUS.html plus .status-report.json."
---

# Subroutine: phases/rendered-review-verify

## Purpose

Gate the rendered review: compare, parse, freshness, findings, merge. Deterministic work only.

## Process

1. Run from the repository root:

```bash
bun .claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts <gate_handoff_path>
```

2. The script reruns the network comparison in-process over every existing `08-audit/per-site-comparison-payload.json`; it accepts `overall_status: pass` or `skipped` (a below-`network_comparison_min_sites` comparison has nothing pairwise to judge) and halts otherwise before a review is read.
3. It parses every site review — P1 entries only, no P2 (`width` 360, 390, 1024 or 1440; `state` `default`, `menu-open`, `scrolled`, `anchor`, `header` or `nav-groups`, a missing `state` parsing as `default`) — and checks freshness by hash comparison only: a review is `fresh` when its recorded build record, dist tree and capture manifest hashes match the bytes on disk and, on a packaged site, the capture manifest's `site_package_hash` equals the live package hash; anything else is `missing` or `stale`. Affected sites halt `SITE_REVIEW_MISSING`/`SITE_REVIEW_STALE`, while out-of-cycle peers halt `PEER_REVIEW_STALE` — first when freshness is not `fresh`, and again when a `fresh` peer review's result is `fail` (detail `peer review failed`). Every fresh affected review must then hold at least one `menu-open` P1 entry, else the gate halts `REVIEW_MENU_EVIDENCE_MISSING` naming the site; on an affected site every menu-open, phone `header` and `nav-groups` capture must also carry the current measured fields and have any measured failure judged — the gate halts `REVIEW_CAPTURE_RECAPTURE` naming the site and file when a capture or field is missing and `REVIEW_MEASURED_UNJUDGED` naming the (url_path, width, state) tuple when a measured failure has no P1 fail there; peers are exempt. A `menu-open` fail entry still requires evidence. Fresh affected reviews continue to the checks below regardless of result; every parsed site — affected or peer — lands one `review_results` entry.
4. Before findings merge, each fresh affected review's `photos` verdicts bind to the site's current `06-images/photos.json`. The site's `08-review/photo-carry.json` must parse (a missing or invalid file halts naming site and path, with the route: re-run review-prep and the rendered review for the network) and every index it names must be a current entry. Then every entry gets exactly one verdict, the verdict's `url_path` is the entry's sitemap url, its `asset_href` names a `/assets/<slug>.<sha256-of-source[0:16]>.<ext>` file the built page at that `url_path` references whose bytes equal `06-images/pages/<slug>/<file>`, and its `rule_version` is the current rule version — any gap or mismatch halts `PHOTO_VERDICTS_INVALID` naming site, entry and reason. Consistency is refused the same way before the findings merge: a `fail` verdict needs a `fail` review and a `failure`; every verdict needs an `input_key` equal to the key recomputed from its current inputs (asset, page, placement, page source, home display, rule text and version); each carried verdict must equal the final verdict for its entry on `result`, `shows`, `input_key` and `failure`. Peers are exempt; an affected site whose `photos.json` holds no entries needs no verdicts. It then merges findings per failed review: `page_content` halts `PAGE_CONTENT_REPAIR_REQUIRED`; a fail verdict or a `photo` finding halts `PHOTO_REPAIR_REQUIRED` listing every fail verdict (`site=<id> photos=<path> entry=<n> asset_href=<href> relevance: <failure>`) and every `photo` finding (`... broken: <failure>`, `asset_href` `none` when no verdict names the entry) of every failed review, then the re-place route — rerun the photo gate `--reply done --placements` with corrected entries, then rebuild and re-run the rendered review (photo findings never produce repair entries); `chrome` gives one undispatched operator disposition per site — `unit_id` `<site>/chrome`, `producer: "operator"`, `judgment: "chrome-repair"`, `path` naming `<site>/04-content/chrome.json` (the design lane writes that file, so no review worker is dispatched; `batch-lane repair` prints `OPERATOR_DISPOSITION:<site>/chrome:chrome-repair` and emits no handoff) — and `spec_path` naming the site review; `design` findings feed the design-request merge below; a failed review with no findings halts `REVIEW_FINDINGS_MISSING`.
5. It consumes `08-review/variety-findings.json` — required whenever the network holds two or more sites — synthesizes the envelope's `p2_coverage` from the judged pairs, and runs the design-request merge at any site count per `## Network variety`; every halt there leaves no envelope.
6. On success it writes the envelope atomically at `08-review/repairs.json` (C3 fields plus `review_results` and `p2_coverage`). It renders the pre-gate STATUS through the status skill's per-network runner, and writes the gate handoff's `outputs.log_path` as a log-facts contract log: `skill`/`result: DONE`/`coverage: complete` frontmatter over the JSON stamp line, so the worker writes no second log.

## Network variety

The `network-variety` batch unit writes `<network_root>/08-review/variety-findings.json` against the `variety-findings` schema in `_shared/libraries/variety-findings.schema.json` (`_schema_version`, `review_session_id`, `sites`, `capture_manifest_hashes` per site, and `pairs`; the unit spec lives at `08-review/variety-spec.json`). The pair lattice is kind/state: for every unordered site pair, one `state: "default"` entry per sitemap page kind the pair shares (`not_found` is renderer-owned, never judged) plus one `state: "desktop-chrome"` and one `state: "phone-menu-open"` entry (no `page_kind`); each pair carries `same_design` and one reason per aspect `composition`/`type`/`colour`/`imagery`.

Checks run in this order, after the findings merge and before the envelope write (a halt here writes no envelope):

1. File gate — `HALT: VARIETY_FINDINGS_MISSING` when the file is absent on a two-or-more-site network, `HALT: VARIETY_FINDINGS_INVALID` naming the path and the parse message when it does not parse (the parser also rejects a pair naming a site outside `sites`).
2. Coverage — `HALT: VARIETY_COVERAGE_MISSING` when the lattice is incomplete: a config site absent from `sites`, a shared kind or state entry missing per pair, or an extra or duplicate entry.
3. Staleness — `HALT: VARIETY_FINDINGS_STALE` naming site and path when a `capture_manifest_hashes` value differs from that site's current capture-manifest sha256, or when a packaged site's manifest `site_package_hash` differs from the live package hash (a declared-package edit with no rebuild invalidates the captures and every pair).
4. Merge — runs at any site count (`variety-findings.json` itself is consumed only at two or more): every `same_design` pair and every failed review's `design` finding routes to the design-request merge. A request lands at `<site>/05-design-system/design-review-request.json` holding `{ reasons, pairs, source: "network-variety" }`, written for the first pair member (in `sites` order) that holds the allowance; a site in several pairs folds their reasons and pairs onto its one request, first pick wins, and `design` finding reasons feed the same request. Only a site with a design package can hold the allowance (`repairs_used < DESIGN_REPAIR_ALLOWANCE` in its package manifest) — a pooled site produces blocked rows, never a request. A pair involving a site that already spent its repair blocks that repaired site instead of moving the repair to its peer. When no member holds allowance both sites append `{ site, revision, reasons, at }` to `00-network/homepage-design-blocked.json` via the keyed merge — an existing row keeps its `at` and gains new reasons, never a second row; no request is written for a blocked pair.
5. Gate hold — every written request lands one envelope `repairs` entry `{ unit_id: <site>, path: "<site>/05-design-system/design-review-request.json", kind: "design", items: [{ reasons, pairs }], producer: "operator", judgment: "design-repair" }`; every blocked row lands one `{ unit_id: <site>, path: "00-network/homepage-design-blocked.json", kind: "design", items: [{ reasons }], producer: "operator", judgment: "design-blocked" }`. `spec_path` is `08-review/variety-findings.json` for pair-driven rows and `<site>/08-review/site-review.json` for finding-driven rows. `producer: "operator"` keeps the entry out of batch-lane dispatch (the lane prints `OPERATOR_DISPOSITION:<unit_id>:<judgment>` instead) while the non-empty `repairs` list holds the gate — advance-phase refuses it and the satellite gate resolve throws `SATELLITE_APPROVAL_REPAIRS_PENDING`. A same-design outcome needs the design phase or the operator, never a rendered-review worker.

The envelope's `p2_coverage` field keeps its name but is synthesized here, not judged: site reviews carry no P2 results, so verify derives the entries the approval lattice reads from the judged variety pairs — per unordered site pair per shared kind, one `region: "main"` entry from the `default`-state coverage and one `region: "chrome"` entry from the `desktop-chrome` coverage, with `covered_by` naming the pair's first site.

On a passing verify (after the envelope write) every designed site no `same_design` pair and no `design` finding named gets `acceptance: { design_hash, build_record_hash, review_record: "08-review/repairs.json" }` written into its design manifest; a later render-input change moves the live design hash off the recorded one, marking the acceptance stale. Paired sites and sites carrying `design` findings keep `acceptance: null`.

## Halts

- `HALT: INVALID_GATE_HANDOFF`: handoff unreadable, missing id, or inputs.network_id not a non-empty string.
- `HALT: SITE_REVIEW_MISSING` / `SITE_REVIEW_STALE` / `SITE_REVIEW_INVALID` / `PEER_REVIEW_STALE`.
- `HALT: REVIEW_MENU_EVIDENCE_MISSING: site=<id>: no menu-open P1 entry`.
- `HALT: REVIEW_CAPTURE_RECAPTURE: site=<id>` (missing capture, measured file or required field; recapture the named site).
- `HALT: REVIEW_MEASURED_UNJUDGED: site=<id> tuple=<path>|<width>|<state>` (measured failure unjudged).
- `HALT: PHOTO_VERDICTS_INVALID`: verdict coverage, binding or consistency failure — a missing, extra or phantom verdict, a wrong `url_path`, an `asset_href` the built page does not reference or whose bytes differ from `06-images/pages/<slug>/<file>`, a wrong `rule_version`, a `fail` verdict in a passing review or without `failure`, a missing or recomputed-differing `input_key`, a carried verdict changed from the carry file, or a missing, invalid or out-of-range `photo-carry.json`; the halt names site, entry or carry path, and reason.
- `HALT: PAGE_CONTENT_REPAIR_REQUIRED` / `PHOTO_REPAIR_REQUIRED` / `REVIEW_FINDINGS_MISSING`.
- `HALT: VARIETY_FINDINGS_MISSING` / `VARIETY_FINDINGS_INVALID` / `VARIETY_COVERAGE_MISSING` / `VARIETY_FINDINGS_STALE` (see `## Network variety`; networks with two or more sites).
- `HALT: MISSING_INPUTS` / `NETWORK_COMPARISON_FAILED` from the comparison rerun (a `skipped` rerun is accepted); `HALT: LEDGER_SCHEMA_INVALID` from the STATUS render's phase-log append.
