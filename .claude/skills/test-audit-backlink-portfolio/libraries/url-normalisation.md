# URL Normalisation

## Inputs

Accepted target forms:

- `example.com`
- `https://example.com/`
- `https://www.example.com/path?q=1`
- `//example.com`

Reject IP-address inputs. Reject U-label internationalized domains such as `cafe.example`; require A-label/Punycode form instead.

## Rules

1. If the input is protocol-relative, treat it as `https:`.
2. If the input has no protocol, treat it as `https://`.
3. Parse only the host component. Ignore path, query, fragment, credentials, and port for the canonical audit target.
4. Lowercase the host.
5. Strip a leading `www.` from the host for `site_slug`.
6. Strip any trailing dot from the host.
7. Derive `target_url` as `https://<site_slug>/`.
8. Derive `site_slug` as the registrable apex domain using the host segments available in the handoff.
9. Do not vendor or call the Public Suffix List. For multi-segment TLD cases such as `example.co.uk`, the upstream handoff may supply an explicit `site_slug` override.
10. When an explicit `site_slug` override is supplied, prefer it for workspace paths and require `prep/target-resolution` to validate it against the derived value. If they differ without an accepted multi-segment-TLD reason, HALT `TARGET_SITE_SLUG_MISMATCH`.

## Outputs

- `target_url`: canonical HTTPS root URL, always `https://<site_slug>/`.
- `site_slug`: lowercase apex domain used for `seo/<site-slug>/...` paths.
- `domain_tokens`: mechanically derived token candidates from `site_slug`, including the apex and a `www.` variant.

## Competitor Slug Derivation

Use the same host normalisation posture for discovered competitors and CSV-mode competitor folders. Lowercase the host, strip one leading `www.`, strip a trailing dot, and derive the competitor slug from the two-segment registrable-domain heuristic. Replace dots and unsupported filename characters with `-`, collapse repeated hyphens, trim leading and trailing hyphens, and preserve the TLD in the slug.

Default registrable domain rule: use the lowercased host's last two dot-segments. Examples: `www.acme.com` -> `acme.com`; `news.acme.com` -> `acme.com`; both derive slug `acme-com`.

Override path: when upstream handoff or discovery metadata supplies an explicit `registrable_domain` for a competitor, use that value before slug derivation. This override is reserved for multi-segment public suffix cases and must be audit-trailed with the discovered competitor record.

*This is a PSL-free approximation. It treats the last two dot-segments as the registrable domain, which is correct for single-segment TLDs (`acme.com`, `acme.io`) but incorrect for multi-segment public suffixes (`acme.co.uk` collapses to `co.uk` under this heuristic). Use the per-competitor `registrable_domain` override input for multi-segment-TLD competitors.*
