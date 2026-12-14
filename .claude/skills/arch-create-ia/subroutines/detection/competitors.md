# Subroutine: detection/competitors

## Purpose

Mark every saved Google result of every current competition read with one class, so the page plan scripts can count real competitors.

## When to Use

First on the `default`, `national-brand` and `ecommerce` routes. Runs on this skill's own model. Marking is judgment, and a forked skill dispatches no other skill or agent.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `competition_report_path` | path | Yes | `report.yaml`. Its folder is the competition dir |

## Process

1. Read `report.yaml`. The current reads are its `reads[]` entries. Never list `reads/` to find reads: a file left there by a superseded read is not current.
2. For each current read, open its `file` (relative to the competition dir) and read every `results[]` entry, pages 1 and 2. `titles[i]` belongs to `results[i]` when titles are saved.
3. Give each result one `class` from its host, path and title:

| class | Result |
|-------|--------|
| `competitor` | A business offering the same service to the same searcher, on its own site |
| `landing` | Such a business whose ranking page is its home, town or location page, on a local city service read only |
| `directory` | A listing or review site of many businesses (Yelp, BBB, Angi, Thumbtack, Yellow Pages) |
| `marketplace` | A site that sells or books many sellers' offers (Amazon, Etsy, booking platforms) |
| `article` | An informational page: news, guide, encyclopedia, forum, video |
| `local` | A local business on the `national-brand` or `ecommerce` route |
| `other` | Anything else, including the client's own site |

On `national-brand` and `ecommerce` a local business is always `local`, never `competitor`.

The office home read keeps `competitor`: a rival's home page there is marked `competitor`, never `landing`. The page plan scripts refuse a `landing` mark outside a local city service read with `MARKS_INVALID`. `landing` marks never count toward merges: the merge bands count `competitor` marks only, so a shared rival home page no longer counts toward merges. It counts as landing signal instead (see `landing_services` in `mapping/local-pages`).

4. Write `competitors.yaml` in the deliverable dir:

```yaml
marks:
  - read: <read id from report.yaml reads[]>
    position: <result position>
    class: competitor
```

Exactly one entry per `{read, position}` of every current read. No other key. No entry for a read outside `report.yaml` `reads[]`.

The page plan scripts refuse a missing, duplicate, extra-key or non-current entry with `MARKS_INVALID`. Fix the file and rerun the script.

## Output

Returns:
- `competitors.yaml` (`competitor_marks_path`)

## Validation

- [ ] Every result position of every current read has one mark
- [ ] No mark names a superseded read
- [ ] No local business marked `competitor` on `national-brand` or `ecommerce`
