# Intel Principles

Principles for `intel-*` skills (R0 intake & intelligence, and intel feeding later R's).

## 1. Capability registry first
At startup, probe what is available: `AHREFS_API_KEY` in env? A GSC export CSV path? Network access for native web search? Record the capability set before gathering. Never assume a source is present.

## 2. Graceful degradation
A missing source never halts intelligence. Fall back to native web search/fetch and clearly mark the affected indicator as an **estimate**. Only halt when a phase has a genuine hard prerequisite (e.g. no brief at all).

## 3. Provenance + timestamp on every indicator
Each indicator in a snapshot carries its `source` (e.g. Ahrefs, GSC, web-estimate) and the `date` it was gathered. This makes the snapshot auditable and lets deliverable-verification gate on freshness.

## 4. Direct vs indirect indicators
- **Direct:** GSC (impressions/clicks/CTR/positions), Ahrefs (organic keywords, referring domains, DR, traffic value).
- **Indirect (inferred):** SERP landscape, content gap, competitor backlinks, reviews/forums (VOC), brand search, NAP/citations.
Label which kind each indicator is.

## 5. Secrets at dispatch only
API keys (Ahrefs, etc.) are read from `process.env` at the moment of use via the `{ secret_env: "NAME" }` binding. Never cache, persist, or write a resolved secret value into any artifact or log. Logs show the binding shape, never the value.

## 6. Hypothesis-with-label
When input is thin or a source is unavailable, state a clearly-labeled hypothesis and continue, rather than inventing precise-looking data. A labeled estimate is honest; a fabricated metric is not.

## 7. Reason from parsed-brief
Downstream phases reason from the structured `parsed-brief` and `marketing-health-snapshot`, not from raw client documents. Intel's job is to turn messy inputs into clean, provenance-bearing structure.
