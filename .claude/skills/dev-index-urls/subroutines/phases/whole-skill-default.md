# Whole Skill Default

## Purpose
Submit operator-provided URLs from any source through the Monkey Indexer runner in Direct Mode.

## Inputs
- `urls`: required string array supplied by the handoff.
- `handoff.outputs.log_path`: required execution log path.

## Procedure
1. Read the handoff JSON before doing any work.
2. Validate that `urls` is present and non-empty.
3. Write a request JSON file with `mode: "direct"` and `urls` populated with every URL from the supplied `urls` input. The placeholders below stand for those supplied entries; never submit a placeholder or an empty array:

```json
{
  "mode": "direct",
  "urls": ["<url-1>", "<url-2>"]
}
```

4. Run:

```bash
bun .claude/skills/dev-index-urls/scripts/run-index-urls.ts --request <request-json>
```

5. Parse the runner's single stdout line as JSON.
6. Write a log summary with accepted, rejected, invalid URL, tracking ID, rate-limit, and `secret_refs` fields.
7. HALT when `status` is `halted`; otherwise return `DONE`.

## Validation Checklist
- [ ] Request JSON bundled `mode` and `urls`.
- [ ] Request `urls` carried the full supplied URL list.
- [ ] URL lists were not passed through argv.
- [ ] Runner stdout parsed as exactly one JSON object.
- [ ] HALT propagated when the runner returned `status: "halted"`.
