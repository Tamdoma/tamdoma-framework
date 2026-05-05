# Process

## Pipeline

1. Read handoff JSON and validate required inputs.
2. Detect mode from input shape.
3. Run browser-core preflight before WebSearch.
4. Load sitemap and persona.
5. Derive per-page dilutor counts with `sha256(slug|seed) mod (max - min + 1) + min`.
6. Source site-level authority candidates from `dilutor-queries.json`.
7. Apply the niche filter to URL, title, and H1.
8. Verify every surviving fresh candidate with browser-core.
9. If fresh candidates are undersized, load `authority-pools/<geo>.json` and pass those entries through the same filter and verification.
10. Halt with `INSUFFICIENT_AUTHORITIES` if the combined pool cannot satisfy total demand.
11. Allocate per-page dilutor sets from the verified site pool with duplicate avoidance until the pool would be exhausted.
12. Select body-vs-footer pages by full derivation over `total_pages`, `body_link_excluded_kinds`, `excluded_slugs`, and `seed`.
13. Allocate anchor types.
14. Write `04-content/dilutors.json` and `04-content/link-plan.json`.
15. Validate both artifacts against skill-local schemas.
16. Write the execution log.

## Determinism

For identical inputs, outputs are byte-deterministic after normalizing `verified_at` and WebSearch result ordering. Live search ranking and timestamp values are explicitly outside the byte-identity contract.

## Downstream Contracts

`content-weaver` and `pbn-quality-audit` reject `mode: "direct"` artifacts in production network builds.

Editorial-justification coordination is defined in `.claude/workflow/protocols/editorial-justification.md`. The key behavior is full re-derivation after `excluded_slugs`; body-link assignments may move when content-weaver refuses a body placement.

Cross-links are deferred. This skill writes `cross_links: []` on every page record; Leaf 17 post-populates items when `cross_link_mode != "off"`.

## Error Catalog

- `BROWSER_CORE_UNAVAILABLE`: browser-core preflight failed before WebSearch.
- `MISSING_REQUIRED_INPUT`: Production Mode lacks `planned_network_client_link_total`.
- `INVALID_MODE_INVOCATION`: partial orchestrator state was supplied.
- `INSUFFICIENT_AUTHORITIES`: fresh plus pool verified candidates are below demand.
- `INSUFFICIENT_BODY_LINK_PAGES`: configured body target exceeds eligible pages.
- `BODY_LINK_TARGET_UNSATISFIED`: re-invocation budget exhausted.
- `DILUTOR_CANDIDATE_VERIFY_FAILED`: one candidate failed live verification.
- `PARTIAL_GENERATION_FAILURE`: generated scaffold ownership could not be proven after incomplete generation.
