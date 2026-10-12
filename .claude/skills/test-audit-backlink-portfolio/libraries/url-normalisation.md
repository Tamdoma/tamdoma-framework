# URL Normalisation

## Inputs

Accepted target forms:

- `example.com`
- `https://example.com/`
- `https://www.example.com/path?q=1`
- `//example.com`

Reject IP-address inputs. Reject U-label internationalized domains such as `cafe.example`; require A-label/Punycode form instead.

## Rules

Target-URL normalisation and `site_slug`/`target_url` derivation are owned by `scripts/resolve-run-identity.ts`; it is the single rule shared by writers and checkers. The Inputs and Outputs sections below document what the resolver accepts and returns, including the `site_slug` override path for multi-segment TLDs, which the resolver enforces with `SITE_SLUG_OVERRIDE_REJECTED`.

## Outputs

- `target_url`: canonical HTTPS root URL, always `https://[site_slug]/`.
- `site_slug`: lowercase apex domain used for `seo/[site_slug]/...` paths.
- `domain_tokens`: mechanically derived token candidates from `site_slug`, including the apex and a `www.` variant.

## Competitor Slug Derivation

Use the same host normalisation posture for discovered competitors and CSV-mode competitor folders. Lowercase the host, strip one leading `www.`, strip a trailing dot, and derive the competitor slug from the two-segment registrable-domain heuristic. Replace dots and unsupported filename characters with `-`, collapse repeated hyphens, trim leading and trailing hyphens, and preserve the TLD in the slug.

Default registrable domain rule: use the lowercased host's last two dot-segments. Examples: `www.acme.com` -> `acme.com`; `news.acme.com` -> `acme.com`; both derive slug `acme-com`.

Override path: when upstream handoff or discovery metadata supplies an explicit `registrable_domain` for a competitor, use that value before slug derivation. This override is reserved for multi-segment public suffix cases and must be audit-trailed with the discovered competitor record.

*This is a PSL-free approximation. It treats the last two dot-segments as the registrable domain, which is correct for single-segment TLDs (`acme.com`, `acme.io`) but incorrect for multi-segment public suffixes (`acme.co.uk` collapses to `co.uk` under this heuristic). Use the per-competitor `registrable_domain` override input for multi-segment-TLD competitors.*
