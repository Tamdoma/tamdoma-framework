# Free Text Stripping

## Purpose

Return residual anchor text and strip evidence after removing target-owned URL, domain, and brand signals in a deterministic order.

This library returns residual text and strip evidence; it does not decide buckets, toxicity tiers, or any other downstream classification. Consumers must invoke this library by reference and never re-implement the regex.

Known consumers:

- `subroutines/analysis/anchor-classification`
- `subroutines/analysis/toxicity-tiering`

## Inputs

- `anchor`: Raw anchor text from `AnchorSummaryRow.anchor`.
- `domain_tokens`: Target-owned domain token candidates from `BacklinkPull.manifest.target_site_tokens.domain_tokens`.
- `brand_tokens`: Target-owned brand token candidates from `BacklinkPull.manifest.target_site_tokens.brand_tokens`.

## Rules

Apply the rules in this exact order:

1. Strip URL forms that resolve to target-owned domains, including protocol, protocol-relative, `www.` variants, paths, query strings, fragments, and trailing slash-only forms.
2. Read `&` as `and`: normalize every run of optional whitespace around `&` to a single ` and ` in the remaining anchor text, and apply the same normalization to token patterns before matching. This normalization runs after URL forms are stripped so ampersands inside a foreign URL's query string are never rewritten.
3. Strip bare target-owned domain tokens.
4. Strip target-owned brand tokens.
5. Collapse consecutive whitespace to one ASCII space and trim the result.
6. Lowercase the residual text.

URL stripping must run before bare-domain stripping, and bare-domain stripping must run before brand stripping. Reordering can change evidence for anchors that combine a URL form with target-owned brand text. The `&`-to-`and` normalization means a brand token written `Michael & Son` matches the anchor text `Michael and Son Heating`, and vice versa.

## Outputs

Returns an in-memory value:

```typescript
interface FreeTextStrippingResult {
  free_text_residual: string;
  strip_evidence: Array<{
    kind: "url" | "domain" | "brand";
    token: string;
    matched_text: string;
  }>;
}
```

