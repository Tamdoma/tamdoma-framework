# cast-satellite-status-report Quickref

## Invocation

Slash command:

```text
/cast-satellite-status-report --network <id>
```

Direct runner with a handoff JSON:

```bash
bun .claude/skills/cast-satellite-status-report/scripts/run-per-network.ts handoff.json
```

Required inputs are `network_id` and `network_root`. The default output is `seo/satellite-network/<network_id>/STATUS.html`.

Open the rendered report from the project root with a `file://` URL:

```text
file:///absolute/path/to/seo/satellite-network/<network_id>/STATUS.html
```

## Refresh

Re-run the skill after ledger, deploy, audit, drip, teardown, or rendered-review changes. The writer compares `_renderer_content_hash`; unchanged report content returns `written: false` and preserves the existing file mtime.

## Dry Run

Dry-run renders the same HTML without writing `STATUS.html`.

```bash
bun .claude/skills/cast-satellite-status-report/scripts/run-dry-run.ts handoff.json
```

Use dry-run when checking a network before a write, testing renderer changes, or collecting fixture evidence.

## Report Blocks

- Network header: network id, current ledger state, geography, package tier, generated time, and partial-render count.
- Site table: one row per site with state, type, domain, hosting account (planned pair, deploy record, pick-halt code, or "no purchase planned"), live URL, audit status, and halt reason.
- Per-site detail: expandable cards for persona, domain, deploy, audit, drip, rendered-review result plus staleness and evidence link, recommended next action with the halt text, and warnings.
- Maintenance: network-level maintenance posture and drip cadence signals.
- Risk register: static framework risks plus render-time entries such as `partial_render_active`.

## Troubleshooting

```text
OUTPUT_DIR_NOT_WRITABLE
  Fix permissions or choose a writable output path, then re-run.

INVALID_LEDGER / INVALID_NETWORK_CONFIG
  Fix the source JSON against the foundation schema. JSON parse errors include the parser message; schema errors include Ajv detail.

Partial-render banner
  Read the listed site ids, open their warning cards, then inspect the named `source_artifact`.
```

## Wall Clock

Expected local timing is under 5 seconds for the 50-site fixture after warm cache. Cold starts may be slower while Bun initializes, but the hard budget remains 30 seconds.

## Test-Only Inputs

- `frozen_time_iso`: freezes generated timestamps for byte-stable assertions.
- `simulate_locked_write`: forces the Windows locked-file retry path in fixtures. This halts outside `NODE_ENV === "test"`.

## Visual Smoke Test

After renderer changes, render the 10-site fixture, open `STATUS.html` in Chrome, Firefox, and Safari, and confirm:

- all five blocks are visible;
- the table fits without horizontal clipping at desktop width;
- detail cards expand and collapse;
- the partial-render banner appears only for partial fixtures;
- no external network requests are made;
- light and dark token colors are legible.

Record browser names, date, and screenshot paths in the issue addendum log.

## Security

The report has no JavaScript and no external resources. Text, URL, comment, and id-attribute contexts use separate escaping helpers; URLs are limited to `http:`, `https:`, and same-document `#fragment`; post-render validation rejects scripts, iframes, inline handlers, JavaScript URLs, and external resources.

## Partial Render

Partial render means the network report completed while one or more site artifacts could not be gathered or rendered. `layer: "gather"` points to source artifact read/validation failure; `layer: "render"` points to recognized renderer malformity. Unrecognized renderer exceptions fail loudly instead of being hidden behind partial output.
