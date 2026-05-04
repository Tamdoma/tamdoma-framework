# Disavow Tail Build Fixtures

These fixtures define the required regression cases for `analysis/disavow-tail-build`. They are contract fixtures for the markdown subroutine implementation; each case names the input shape, expected output behavior, and failure mode when applicable.

| case | fixture | coverage |
|---|---|---|
| `01-per-domain` | `01-per-domain/fixture.json` | Two-detector consensus gate, [15] high+critical pooling, sponsored/UGC stricter corroboration, competitor-scope exclusion, and single-detector withholding. |
| `02-tld-aggressive` | `02-tld-aggressive/fixture.json` | TLD collapse threshold, reviewer-only file isolation, pinned `domain:abc` token, reviewer-only fallback banner. |
| `03-cumulative-dedup` | `03-cumulative-dedup/fixture.json` | First-run baseline, prior raw-run discovery, dedup key vs rendered-line preservation. |
| `04-prior-override` | `04-prior-override/fixture.json` | Explicit `prior_disavow` validation and manifest audit trail. |
| `05-failure-modes` | `05-failure-modes/fixture.json` | Blocking failures: missing rules, malformed YAML, malformed prior, missing prior override with no baseline, ambiguous prior run, URL length overflow. |
| `06-banner-limits` | `06-banner-limits/fixture.json` | Justification banner on all three files and line/byte limit blocking with no banner removal. |
| `07-empty-tail` | `07-empty-tail/fixture.json` | Empty candidate tail renders all three outputs header-only and stays non-blocking. |
