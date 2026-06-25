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
3. Fetch `sitemap_url` with WebFetch.
4. Extract `<loc>...</loc>` entries from the sitemap body.
5. HALT when the sitemap is missing, unreachable, has no entries, includes a relative URL, or includes a URL whose host differs from the canonical host.
6. Write a request JSON file with:

```json
{
  "mode": "sitemap",
  "urls": []
}
```

7. Run:

```bash
bun .claude/skills/dev-index-urls/scripts/run-index-urls.ts --request <request-json>
```

8. Parse the runner's single stdout line as JSON.
9. Write a log summary with accepted, rejected, invalid URL, tracking ID, rate-limit, and `secret_refs` fields.
10. HALT when `status` is `halted`; otherwise return `DONE`.

## Host Guard
The host guard lives here, not in the runner. The runner accepts already-authorized URL lists and does no sitemap host validation.

## Validation Checklist
- [ ] Sitemap URL was absolute.
- [ ] Every `<loc>` entry was absolute.
- [ ] Every URL host matched `canonical_domain`.
- [ ] Request JSON used `mode: "sitemap"`.
- [ ] Runner stdout parsed as exactly one JSON object.
- [ ] HALT propagated when the runner returned `status: "halted"`.
