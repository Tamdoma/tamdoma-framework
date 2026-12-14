---
name: phases/rendered-review-prep
parent_skill: test-audit-satellite-network
version: "1.0.0"
description: |
  Rendered-review preparation route. Captures every affected site's built dist
  through the null-transform static server, writes per-site capture manifests,
  the review manifest and batch assignments, and opens the review batches via
  batch-lane.ts create.
inputs:
  required:
    - key: network_id
      type: string
      description: "Satellite network id; resolves the ledger, config, and <repo>/seo/satellite-network/<network_id> artifact root."
  optional:
    - key: handoff_path
      type: path
      description: "Review-prep handoff JSON whose outputs.log_path receives the prep log. The script writes that file itself as a log-facts contract log (skill/result/coverage/inventory frontmatter over a JSON stamp line) on every successful run, including a fully resumed run that dispatches no batch; the worker writes no second log."
outputs:
  - key: capture_manifests
    type: path
    description: "<site_root>/08-review/capture/manifest.json plus <slug>-<width>[-<state>].png/.json per site (default plus menu-open, scrolled, anchor and header states)."
  - key: review_manifest
    type: path
    description: "<network_root>/08-review/review-manifest.yaml and _batch-assignments.yaml."
  - key: handoffs
    type: path
    description: "<network_root>/08-review/handoffs/rendered-review-<network_id>-r<N>-b<M>.json plus <network_root>/08-review/request.json (the resume request record). N follows the highest round among legacy and matching network-scoped handoffs. Each handoff uses .temp/batch-scratch/<handoff_id>/."
---

# Subroutine: phases/rendered-review-prep

## Purpose

Produce rendered evidence and open the review batches for the sites affected this cycle plus the network variety unit. Deterministic work only; judgment belongs to the `test-rendered-satellite-batch` worker.

## Inputs

- `network_id` from the handoff inputs or the handoff objective.

## Process

1. Run from the repository root:

```bash
bun .claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts <network_id> <handoff_path>
```

2. The script reads the ledger and config, resolves `affectedSites` (every site when no update cycle is open), and for each affected site reads `03-ia/sitemap.json` and serves `07-build/dist` through `serveStatic` with a null transform. It captures home plus one page per emitted page kind (the first depth-2 page and `/404` when emitted) at 360px and 1440px, plus home at 390x844 with the menu open (extended menu_open: closes.tap, js_off), the longest page at 1440 scrolled past the first screen, an anchor arrival at 1440 when the longest page carries an h2 id, and header-fit at 360 and 390 (phone shape on the visible chrome: brand_clipped, brand_text, clip_ancestors, overflow_x_px, toggle_visible) plus 1024 and 1440, through the shared `page-measure.mjs` library, one headless browser launch per run. Each site gets `08-review/capture/manifest.json` — bound to the build record hash, the dist tree hash, and `site_package_hash` when the site carries a design package — plus `<slug>-<width>[-<state>].png` and `<slug>-<width>[-<state>].json` per page and state.
3. Units: one `site` unit per affected site in config order (`spec_path` the site's capture manifest, `carry_path` the site's `08-review/photo-carry.json`, `review_only: true` when a site review already exists). On a fresh request prep writes each affected site's `08-review/photo-carry.json` from the prior `site-review.json` before any reviewer runs: every prior photo verdict whose `input_key` still matches the current inputs is carried, the rest are listed to judge, and `no_carry_reason` says why nothing carries (no prior review, an unparseable one, or verdicts without `input_key`). A resumed request keeps the file. The `network-variety` unit's `carry_path` names `08-review/variety-carry.json`. Whenever the network holds two or more sites the manifest gains a last `network-variety` unit (`unit_id` and `unit_type`) whose `path` is `08-review/variety-findings.json` (`review_only` once that file exists) and whose `spec_path` points at `08-review/variety-spec.json`, which prep writes listing every config site as `{ site_id, capture_manifest_path, page_kinds }` — `page_kinds` is the site's sitemap kinds minus `not_found`, so the worker can enumerate the required pairs from the spec alone. Right after the spec prep writes `08-review/variety-carry.json` (and on a resume that lacks one): `carried` holds each prior lattice verdict whose two sites' design keys are unchanged since the findings that judged it, verbatim, and `judge` lists every other lattice position — a pair involving a site without a package, a missing or changed design key, or no stored verdict is always judged, and `homepage_photos` is never carried. A site's design key is the `site_package_hash`, the sha256 of `04-content/chrome.json`, the build record's renderer version, and the photo placement layout (each `06-images/photos.json` entry's page, placement and target, never file bytes or alt), computed at capture time; the carry file records it per packaged site so the round's findings store it for the next round. The first round after the mechanism landed has no stored keys, so every position is judged. Sites outside the affected set are peers: comparison inputs, never site units. On a multi-site network peers get captured too — a peer manifest still bound to the live build record, dist tree and `site_package_hash` is reused, and anything else is recaptured; a peer manifest missing a capture state the variety unit reads (the default captures per judged kind, the home header captures at 1024/1440, the home menu-open capture at 390) is recaptured the same way, so a capture-library change that adds a variety state refreshes stale peer evidence instead of judging on it incomplete.
4. `prepare-rendered-review.ts` owns batch sizing: it runs the `batch-lane.ts fit` check and regroups oversize batches before its `batch-lane.ts create` call. It writes `08-review/review-manifest.yaml` (blueprint `satellite-network-v2`, `units_per_batch: 10`) and `_batch-assignments.yaml` beside it, then `08-review/review-objective.md`, then runs `batch-lane.ts create` with handoff dir `08-review/handoffs`, id-prefix `rendered-review-<network_id>` for both fit and create, the next free round, a parent handoff carrying blueprint `satellite-network-v2` and phase `network-rendered-review`, skill `test-rendered-satellite-batch`. When `08-review/request.json`'s `requirements_fingerprint` matches the inputs on disk the rerun resumes: `captureSite` is skipped and only units still unfinished in `unit-outcomes.json` are dispatched under the new round (the request manifest stays the full unit set; a narrower emit set rides on `_dispatch-manifest.yaml`). The fingerprint covers every config site's `build_record_hash`, `dist_tree_hash`, `sitemap_hash`, `capture_manifest_hash` and `site_package_hash` (null when the site ships no package) plus the measurement-source hash over the two measurement sources (`page-measure.mjs` and `satellite-site-capture.ts`; prep itself is not a measurement source, so prep edits never start a fresh request) and the photo rule identity (sha256 of `PHOTO_RELEVANCE_RULE_TEXT` and `rule_version`), so any input, package, measure-source or photo-rule change starts a fresh request. Worker logs land under `.spec/testing/logs/test-rendered-satellite-batch/` per the batch-lane log rule.
5. On every successful return — including a resume that dispatches nothing — the script writes the handoff's `outputs.log_path` itself as a log-facts contract log (`skill`/`result: DONE`/`coverage: complete` frontmatter over a JSON stamp line), whose `inventory` lists each affected site's capture manifest, the variety spec, the variety carry file, the review manifest, `request.json`, the batch assignments and each created batch handoff as literal repo paths; the worker writes no second log. Called with only `<network_id>` it writes no log. halt-record: every halt thrown after the handoff read writes the same log instead, as `result: FAILED`/`coverage: complete` with the `halt: <CODE>` fact and the halt message as the body; a failed log write never replaces the halt's own code and message, and a halt before the handoff reads (`INVALID_PREP_HANDOFF`) writes nothing.

## Halts

- `BROWSER_UNAVAILABLE` (exit 3): no usable headless browser; nothing is captured and no review counts as passing.
- `HALT: SITEMAP_MISSING: site=<id> path=<p>` or `HALT: SITEMAP_INVALID`: sitemap unreadable or malformed.
- `HALT: INVALID_PREP_HANDOFF: <path>`: a passed `<handoff_path>` is unreadable or carries no `skill`; no log is written and the run reports failure. Every other halt writes the prep log as FAILED carrying the `halt` fact (see step 5).
- `HALT: SITEMAP_PAGE_MISSING: site=<id> url_path=<p>`: a sitemap page has no dist file (also raised for a peer page in a multi-site network).
- `HALT: NETWORK_TEXT_REPEAT`: the network-text comparison found a cross-site repeat or a package `content` value that produces words; the report names each carrier, its repair phase, and every package violation before any capture runs.
- `HALT: NETWORK_TEXT_INPUT`: a source the network-text comparison requires is missing or unreadable on a worked or built site; the report names each site, file and reason.
- `HALT: SATELLITE_CONFIG_SCHEMA_MISMATCH` / ledger read errors propagate unchanged.
