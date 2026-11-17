# Subroutine: mapping/title-suggestions

## Purpose

Suggest a head term for each due service from the titles real competitors rank with, so the operator can accept a better term at the information-architecture checkpoint.

## When to Use

After `detection/competitors` on the `default`, `national-brand` and `ecommerce` routes.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `phrases_path` | path | Yes | `phrases.yaml` |
| `competition_report_path` | path | Yes | `report.yaml` and its competition dir |
| `competitors.yaml` | path | Yes | Marks from `detection/competitors` |
| `business_data_path` | path | Yes | Business records folder |

## Process

1. Run `plan-pages.ts` without `--suggestions` (command in SKILL.md Page Plan Check). Its `suggestions_due` lists the due services: `unsure` non-empty in `phrases.yaml`, or a thin read (fewer real competitors than the settings threshold).
2. For each due `{office, service, read}`, take the source titles from the read's page-1 results marked `competitor`, in position order:
   - 3 or more real competitors: the titles of the first 3.
   - 1 or 2 real competitors (thin): the title of the first one.
   - No title saved, or no real competitor: list it under `none` with reason `no_titles`.
3. Strip each source title of:
   - brand words: words of the result's own host name and business name,
   - place names used anywhere in the plan (office cities, areas, regions),
   - other offerings of this business.
4. Suggest a term when at least 2 of the first 3 stripped titles agree on it. For a thin read, take the first real competitor's stripped title. No agreement: `none` with reason `no_agreement`. A term that is only the bare business type (for example "pest control" for a pest control company) is never suggested: `none` with reason `business_type_only`.
5. `volume` is the term's volume in that office service's `phrases.yaml` `terms`, else `null`.
6. Write `suggestions.yaml` in the deliverable dir:

```yaml
suggestions:
  - office: <office>
    service: <service>
    read: <read id>
    term: <suggested term>
    titles: [<source titles, unstripped, in position order>]
    volume: <number or null>
none:
  - office: <office>
    service: <service>
    read: <read id>
    reason: no_titles | no_agreement | business_type_only
```

Every due service appears exactly once, under `suggestions` or `none`. No service that is not due appears.

7. Validate: run `plan-pages.ts` again with `--suggestions <suggestions.yaml>`. Exit 1 prints `SUGGESTIONS_INVALID: <detail>`. Fix the file and rerun until it exits 0.

Every suggestion goes under Handoff Notes **Open** with its source titles and volume. The page plan keeps the current head terms. An accepted suggestion runs through the `targeted` route (`targeted/apply-change`).

## Output

Returns:
- `suggestions.yaml` (written, not declared in `produces`)

## Validation

- [ ] Every due service listed once
- [ ] Source titles follow the 3-or-thin rule
- [ ] No suggested term holds a brand word, a plan place name or another offering
- [ ] No bare business-type term suggested
- [ ] `plan-pages.ts --suggestions` exits 0
