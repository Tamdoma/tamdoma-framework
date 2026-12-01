# PageSpeed Integration

Measures lab and field page speed for every eligible URL of a crawl run.

Reads `<run>/raw/internal_all.csv` (from a `seo-spider pull`), samples the PageSpeed
Insights API for lab data (mobile and desktop) and calls the Chrome UX Report API for
field data (per URL plus once per origin) alongside the lab calls, writing `<run>/pagespeed.json` as it goes
so an interrupted run resumes where it stopped.

## Setup

Create a Google Cloud API key restricted to the PageSpeed Insights API and the
Chrome UX Report API, then add it to `.env`:

```
PAGESPEED_API_KEY=
```

Run `bun run integration pagespeed doctor` to confirm the key resolves.

## Commands

### `bun run integration pagespeed collect --site <site-slug> --run <run-id>`

Collects page speed for all `text/html` rows with status 200 in the run's
`internal_all.csv`. Safe to re-run: only unfinished slots are fetched again.

Each lab slot takes up to 5 PSI samples per URL per strategy, in rounds across all
slots, and closes after 5 attempts plus at most 2 extra calls spent on a duplicate
`fetchTime`. Six URLs run at a time, each URL's mobile and desktop calls in turn. A
429 whose retries are exhausted stops the lab pass once the calls in flight finish;
a retry still waiting when the stop lands is never sent, and a 429 answered by a
successful retry does not stop the pass. Run one collect per run
folder at a time. A re-run resumes open slots. `<run>/pagespeed.json` holds the median-LCP
sample: counted samples sorted by LCP ascending, index floor((n-1)/2), with every
metric and the LCP diagnosis taken from that one sample. Each kept opportunity carries
up to three item `urls` stripped to origin plus path (query and fragment dropped);
an opportunity whose audit lists no item URLs carries no `urls` key. `<run>/pagespeed-samples.json`
is the sidecar holding every attempt plus per-metric low/high, written before
`pagespeed.json` by temp file and rename. A re-run rebuilds the `pagespeed.json` lab
state from it.

Each slot lands on one named status:

| Status | Meaning |
| --- | --- |
| `measured` | API answered with data |
| `page_error` | Lighthouse could not load the page |
| `no_data` | CrUX has no record for the URL or origin |
| `quota_exhausted` | API quota ran out; re-run later to resume |
| `api_error` | Call failed after retries |
| `pending` | Written by an interrupted run; picked up on resume |

The step stops early (non-zero) when the key is missing or invalid, an API is
disabled or denies permission, a 200 fails the expected schema, or every call of
one API fails the same way.
