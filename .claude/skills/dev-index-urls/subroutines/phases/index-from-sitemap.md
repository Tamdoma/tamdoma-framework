# Index From Sitemap

## Purpose
Fetch the canonical sitemap, validate every URL belongs to the canonical host, submit the validated list to Monkey Indexer, and halt on any runner-level rejection.

## Inputs
- `canonical_domain`: required host such as `example.com`.
- `sitemap_url`: optional absolute sitemap URL. Defaults to `https://<canonical_domain>/sitemap.xml`.
- `handoff.outputs.log_path`: required execution log path.

## Procedure
1. Read the handoff JSON before doing any network work.
2. Resolve the canonical host from `canonical_domain`.
3. Fetch `sitemap_url` through the honest HTTP lane (for example, plain `curl` without a browser User-Agent).
4. Extract `<loc>...</loc>` entries from the sitemap body.
5. HALT when the sitemap is missing, unreachable, has no entries, includes a relative URL, or includes a URL whose host differs from the canonical host.
6. Write a request JSON file with `mode: "sitemap"` and `urls` populated with every validated `<loc>` entry from step 4, in sitemap order. The placeholders below stand for those validated entries; never submit a placeholder or an empty array:

```json
{
  "mode": "sitemap",
  "urls": ["<validated-loc-1>", "<validated-loc-2>"]
}
```

7. Run:

```bash
bun .claude/skills/dev-index-urls/scripts/run-index-urls.ts --request <request-json>
```

8. Parse the runner's single stdout line as JSON.
9. Write a log summary with accepted, rejected, invalid URL, tracking ID, rate-limit, and `secret_refs` fields.
10. HALT when `status` is `halted`. HALT when the length of `submitted` differs from the count of validated `<loc>` entries from step 4. Otherwise return `DONE`.

## Host Guard
The host guard lives here, not in the runner. The runner accepts already-authorized URL lists and does no sitemap host validation.

## Validation Checklist
- [ ] Sitemap URL was absolute.
- [ ] Every `<loc>` entry was absolute.
- [ ] Every URL host matched `canonical_domain`.
- [ ] Request JSON used `mode: "sitemap"`.
- [ ] Request `urls` carried every validated `<loc>` entry.
- [ ] Runner stdout parsed as exactly one JSON object.
- [ ] Submitted count equaled extracted count.
- [ ] HALT propagated when the runner returned `status: "halted"`.
