---
name: phases/rendered-review-verify
parent_skill: test-audit-satellite-network
version: "1.0.0"
description: |
  Rendered-review gate route. Reruns the network comparison over current
  dists, verifies every site review against current build, dist and capture
  hashes, checks P2 pair coverage, writes the repairs envelope carrying
  review_results and p2_coverage, renders the pre-gate STATUS.html, and stamps
  the gate handoff log.
inputs:
  required:
    - key: network_id
      type: string
      description: "Satellite network id; resolves the ledger, config, and <repo>/seo/satellite-network/<network_id> artifact root."
    - key: gate_handoff_path
      type: path
      description: "Gate handoff JSON whose id the envelope binds to and whose outputs.log_path receives the gate log. The script writes that file itself as a log-facts contract log (skill/result/coverage frontmatter over the JSON stamp line); the worker writes no second log. outputs.report_dir should name <network_root>/08-review so the advance-phase C3 search finds repairs.json."
outputs:
  - key: repairs_envelope
    type: path
    description: "<network_root>/08-review/repairs.json (absent on any HALT)."
  - key: status_report
    type: path
    description: "<network_root>/09-network/STATUS.html plus .status-report.json."
---

# Subroutine: phases/rendered-review-verify

## Purpose

Gate the rendered review: compare, parse, freshness, coverage, merge. Deterministic work only.

## Process

1. Run from the repository root:

```bash
bun .claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts <network_id> <gate_handoff_path>
```

2. The script reruns the network comparison in-process over every existing `08-audit/per-site-comparison-payload.json`; anything but `overall_status: pass` halts before a review is read.
3. It parses every site review (P1 entries carry `width` 360, 390, 1024 or 1440 and `state` `default`, `menu-open`, `scrolled`, `anchor` or `header`; a missing `state` parses as `default`) and checks freshness (`fresh`/`missing`/`stale` by hash comparison only): affected sites halt `SITE_REVIEW_MISSING`/`SITE_REVIEW_STALE`, while out-of-cycle peers halt `PEER_REVIEW_STALE` — first when freshness is not `fresh`, and again when a `fresh` peer review's result is `fail` (detail `peer review failed`). Every fresh affected review must then hold at least one `menu-open` P1 entry, else the gate halts `REVIEW_MENU_EVIDENCE_MISSING` naming the site; on an affected site every menu-open and phone `header` capture must also carry the current measured fields and have any measured failure judged — the gate halts `REVIEW_CAPTURE_RECAPTURE` naming the site and file when a capture or field is missing and `REVIEW_MEASURED_UNJUDGED` naming the (url_path, width, state) tuple when a measured failure has no P1 fail there; peers are exempt. A `menu-open` fail entry still requires evidence. Fresh affected reviews continue to the checks below regardless of result.
4. For affected sites and peers with a recorded profile in their renderer's pool, it compares every default capture's measured `design_profile` heading family, body family, spacing and radius with that profile; on a homepage (`/`) with a saved design in `05-design-system/homepage-design`, the font expectations come from that design's heading/body roles instead, falling back to the profile for an undeclared role. A missing measured file or profile block halts `REVIEW_CAPTURE_RECAPTURE` naming the site and file; a mismatch halts `RENDERED_PROFILE_DEFECT` naming site, `url_path` and field. A measured profile defect creates no repair.
5. For each failed review carrying an assignment finding with `profile`, it checks `08-review/judged-repairs.json` for an emitted round in the latest update cycle (`cycle_id`, or `null` for the first build). A second judged profile fail in that cycle halts `REVIEW_PROFILE_BOUND` naming the site and compared peer/kind/region, keeps the failed review, and creates no second repair envelope. The operator must decide how to proceed; the halt does not advance to the human gate.
6. It checks P2 pair coverage: every pair of sites sharing a sitemap page kind, per region, must be covered by a review holding a P2 result naming the other site at its current capture hash while the covering site's own capture is current. A miss halts `P2_COVERAGE_MISSING: sites=<a>,<b> page_kind=<k> region=<r>`.
7. It merges findings: assignment findings give one repair entry per site with every finding, including any `profile` tuple, in `items`; chrome findings give one repair entry per site with `path` naming `<site>/04-content/chrome.json` and `spec_path` naming the site review; a module defect halts `RENDERED_MODULE_DEFECT`; a page_content finding halts `PAGE_CONTENT_REPAIR_REQUIRED`; a photo finding halts `PHOTO_REPAIR_REQUIRED` naming `site=<id> photos=<path> entry=<n>` (photo findings never produce repair entries); conflicting slot proposals halt `ASSIGNMENT_CONFLICT`; a failed review with neither assignment nor chrome findings halts `REVIEW_FINDINGS_MISSING`.
8. When at least one site carries a saved homepage design (`05-design-system/homepage-design/manifest.json`), it consumes `08-review/variety-findings.json` before the envelope — see `## Homepage variety`; every halt there leaves no envelope.
9. On success it writes the envelope atomically at `08-review/repairs.json` (C3 fields plus `review_results` and `p2_coverage`), then atomically appends each emitted judged profile round to that site's `08-review/judged-repairs.json`. It renders the pre-gate STATUS through the status skill's per-network runner, and writes the gate handoff's `outputs.log_path` as a log-facts contract log: `skill`/`result: DONE`/`coverage: complete` frontmatter over the JSON stamp line, so the worker writes no second log. Profile-measured and bound halts occur before these envelope and round writes.

## Homepage variety

When any site in the network has a saved homepage design, the gate requires `<network_root>/08-review/variety-findings.json` — the `homepage-variety` batch unit's output, written against the `variety-findings` schema in `_shared/libraries/variety-findings.schema.json` (`_schema_version`, `review_session_id`, `sites`, `capture_manifest_hashes` per site, and `pairs` with `sites`, `same_design` and one reason string per `composition`, `type`, `colour`, `imagery`; the unit spec lives at `08-review/variety-spec.json`).

Checks run in this order, after the findings merge and before the envelope write (a halt here writes no envelope):

1. File gate — `HALT: VARIETY_FINDINGS_MISSING` when the file is absent, `HALT: VARIETY_FINDINGS_INVALID` naming the path and the parse message when it does not parse (the parser also rejects a pair naming a site outside `sites`).
2. Coverage — `HALT: VARIETY_COVERAGE_MISSING` naming the site when any network site is absent from `sites`.
3. Staleness — `HALT: VARIETY_FINDINGS_STALE` naming site and path when a `capture_manifest_hashes` value differs from that site's current capture-manifest sha256.
4. Merge — every `same_design` pair produces one `design-review-request.json` at `<site>/05-design-system/` holding `{ reasons, pairs, source: "homepage-variety" }`, written for the first pair member (in `sites` order) still under `DESIGN_REPAIR_ALLOWANCE` (`repairs_used + 1` must stay under it); a site in several pairs folds their reasons and pairs onto its one request, first pick wins. When no member holds allowance both sites append `{ site, revision, reasons, at }` to `00-network/homepage-design-blocked.json` via the keyed merge — an existing row keeps its `at` and gains new reasons, never a second row; no request is written for a blocked pair.
5. Gate hold — every written request lands one envelope `repairs` entry `{ unit_id: <site>, path: "<site>/05-design-system/design-review-request.json", kind: "design", items: [{ reasons, pairs }], producer: "operator", judgment: "design-repair", spec_path: "08-review/variety-findings.json" }`; every blocked row lands one `{ unit_id: <site>, path: "00-network/homepage-design-blocked.json", kind: "design", items: [{ reasons }], producer: "operator", judgment: "design-blocked", spec_path: "08-review/variety-findings.json" }`. `producer: "operator"` keeps the entry out of batch-lane dispatch (the lane prints `OPERATOR_DISPOSITION:<unit_id>:<judgment>` instead) while the non-empty `repairs` list holds the gate — advance-phase refuses it and the satellite gate resolve throws `SATELLITE_APPROVAL_REPAIRS_PENDING`. A same-design outcome needs the design phase or the operator, never a rendered-review worker.

On a passing verify (after the envelope write, before judged-round writes) every designed site no `same_design` pair named gets `acceptance: { design_hash, build_record_hash, review_record: "08-review/repairs.json" }` written into its design manifest; a later render-input change moves the live design hash off the recorded one, marking the acceptance stale. Paired sites keep `acceptance: null`.

## Halts

- `HALT: INVALID_GATE_HANDOFF`: handoff unreadable or missing id.
- `HALT: SITE_REVIEW_MISSING` / `SITE_REVIEW_STALE` / `SITE_REVIEW_INVALID` / `PEER_REVIEW_STALE`.
- `HALT: P2_COVERAGE_MISSING: sites=<a>,<b> page_kind=<k> region=<r>`.
- `HALT: REVIEW_MENU_EVIDENCE_MISSING: site=<id>: no menu-open P1 entry`.
- `HALT: REVIEW_CAPTURE_RECAPTURE: site=<id>` (missing capture, measured file, required field or profiled capture's `design_profile` block; recapture the named site).
- `HALT: RENDERED_PROFILE_DEFECT: site=<id> url_path=<path> field=<field>` (computed profile differs from the recorded profile; renderer defect, no assignment repair).
- `HALT: REVIEW_PROFILE_BOUND: site=<id>` (second judged profile fail in the same cycle; failed review kept, no second repair envelope or gate advance).
- `HALT: REVIEW_MEASURED_UNJUDGED: site=<id> tuple=<path>|<width>|<state>` (measured failure unjudged).
- `HALT: ASSIGNMENT_CONFLICT` / `RENDERED_MODULE_DEFECT` / `PAGE_CONTENT_REPAIR_REQUIRED` / `PHOTO_REPAIR_REQUIRED` / `REVIEW_FINDINGS_MISSING`.
- `HALT: VARIETY_FINDINGS_MISSING` / `VARIETY_FINDINGS_INVALID` / `VARIETY_COVERAGE_MISSING` / `VARIETY_FINDINGS_STALE` (see `## Homepage variety`; designed networks only).
- `HALT: MISSING_INPUTS` / `NETWORK_COMPARISON_FAILED` / `INSUFFICIENT_SITES` from the comparison rerun; `HALT: LEDGER_SCHEMA_INVALID` from the STATUS render's phase-log append.
