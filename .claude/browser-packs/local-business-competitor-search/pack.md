# Local Business Competitor Search

## Purpose

`local-business-competitor-search` is the first proving browser pack for
the framework. It searches a general search engine for a local-business
query while overriding Chrome's reported geolocation to the client's
coordinates, then returns a snapshot plus the search-results container
HTML for downstream parsing.

## Status

- `candidate`
- Authored: 2026-04-19
- DOM observed: 2026-04-19

Candidate means the pack is real, runnable, and worth reusing, but it
has not yet cleared the non-author signoff, smoke-proof, and soak bars
required for `verified`.

## Inputs

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `search_query` | `string` | yes | Combined keyword plus optional locale hint such as `"pizza restaurant near me"`. |
| `client_latitude` | `string` | yes | Decimal latitude string passed to `set_geolocation`. |
| `client_longitude` | `string` | yes | Decimal longitude string passed to `set_geolocation`. |
| `max_competitors` | `integer` | no | Advisory caller-side parsing cap. Defaults to `"3"`. |

## Outputs

| Name | Format | Description |
|------|--------|-------------|
| `results_snapshot` | `json` | Accessibility-tree capture of the SERP state. |
| `results_html` | `string` | Outer HTML of the `#search` results container. |

## Example Invocation

```yaml
phases:
  - name: local-competitor-search
    skill: <owning-skill>
    checkpoint: false
    subroutines:
      - invoke/browser-pack
    inputs:
      pack_id: local-business-competitor-search
      inputs:
        search_query: "pizza restaurant near me"
        client_latitude: "30.2672"
        client_longitude: "-97.7431"
        max_competitors: 3
```

`<owning-skill>` is a placeholder; replace it with the registered framework skill that owns this phase and supports the displayed invocation shape before using this snippet in a live blueprint.

## Non-Goals

- No login or authenticated state.
- No click-through into competitor sites.
- No captcha handling or bot-evasion logic.
- No persistent session management.
- No paid-search result capture discipline.
- No cross-tab geolocation inheritance guarantees.

## Signoffs

None recorded. Promotion to `verified` requires a non-author signoff, a
smoke proof, and a soak record.
