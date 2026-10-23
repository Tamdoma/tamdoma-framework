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
    description: "<network_root>/08-review/handoffs/rendered-review-r<N>-b*.json plus request.json (the resume request record); N is the next free round so reruns never reuse round-1 ids"
---

# Subroutine: phases/rendered-review-prep

## Purpose

Produce rendered evidence and open the review batches for the sites affected this cycle. Deterministic work only; judgment belongs to the `test-rendered-satellite-batch` worker.

## Inputs

- `network_id` from the handoff inputs or the handoff objective.

## Process

1. Run from the repository root:

```bash
bun .claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts <network_id> <handoff_path>
```

2. The script reads the ledger and config, resolves `affectedSites` (every site when no update cycle is open), and for each affected site reads `03-ia/sitemap.json` and serves `07-build/dist` through `serveStatic` with a null transform. It captures home plus one page per emitted page kind (the first depth-2 page and `/404` when emitted) at 360px and 1440px, plus home at 390x844 with the menu open (extended menu_open: closes.tap, js_off), the longest page at 1440 scrolled past the first screen, an anchor arrival at 1440 when the longest page carries an h2 id, and header-fit at 360 and 390 (phone shape on the visible chrome: brand_clipped, brand_text, clip_ancestors, overflow_x_px, toggle_visible) plus 1024 and 1440, through the shared `page-measure.mjs` library, one headless browser launch per run. Each site gets `08-review/capture/manifest.json` plus `<slug>-<width>[-<state>].png` and `<slug>-<width>[-<state>].json` per page and state.
3. `prepare-rendered-review.ts` owns batch sizing: it runs the `batch-lane.ts fit` check and regroups oversize batches before its `batch-lane.ts create` call. It writes `08-review/review-manifest.yaml` (blueprint `satellite-network-v2`, `units_per_batch: 10`, one `site` unit per affected site in config order, `review_only: true` when the site review already exists) and `_batch-assignments.yaml` beside it, then `08-review/review-objective.md`, then runs `batch-lane.ts create` with handoff dir `08-review/handoffs`, id-prefix `rendered-review`, the next free round, phase `network-rendered-review`, skill `test-rendered-satellite-batch`. When `08-review/request.json`'s `requirements_fingerprint` matches the inputs on disk the rerun resumes: `captureSite` is skipped and only units still unfinished in `unit-outcomes.json` are dispatched under the new round (the request manifest stays the full unit set). Worker logs land under `.spec/testing/logs/test-rendered-satellite-batch/` per the batch-lane log rule.
   - When any configured site carries `05-design-system/homepage-design/manifest.json`, the fingerprint (capture contract 5) covers every config site's state and live `capture_manifest_hash`, peers (`awaiting-repair`/`awaiting-review`/`rendered-review`/`open` sites not dispatched this round) get a `/` capture — a missing or stale-hash peer manifest is recaptured — and the manifest gains one last `homepage-variety` unit pointing at `08-review/variety-spec.json`, which lists every compared site's `site_id` and network-relative `capture_manifest_path`. Peers are comparison inputs, never site units. An undesigned network keeps the open-sites-only fingerprint so an old handoff resumes.
4. On every successful return — including a resume that dispatches nothing — the script writes the handoff's `outputs.log_path` itself as a log-facts contract log (`skill`/`result: DONE`/`coverage: complete` frontmatter over a JSON stamp line), whose `inventory` lists each affected site's capture manifest, the review manifest, `request.json`, the batch assignments and each created batch handoff as literal repo paths; the worker writes no second log. Called with only `<network_id>` it writes no log.

## Halts

- `BROWSER_UNAVAILABLE` (exit 3): no usable headless browser; nothing is captured and no review counts as passing.
- `HALT: SITEMAP_MISSING: site=<id> path=<p>` or `HALT: SITEMAP_INVALID`: sitemap unreadable or malformed.
- `HALT: INVALID_PREP_HANDOFF: <path>`: a passed `<handoff_path>` is unreadable or carries no `skill`; no `outputs.log_path` entry is written and the run reports failure.
- `HALT: SITEMAP_PAGE_MISSING: site=<id> url_path=<p>`: a sitemap page has no dist file (also raised for a peer homepage in a designed network).
- `HALT: SATELLITE_CONFIG_SCHEMA_MISMATCH` / ledger read errors propagate unchanged.
