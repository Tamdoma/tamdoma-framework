# Brief: audit-evidence

## What

An evidence script `.claude/skills/test-audit-live-site/scripts/build-evidence.ts --run <run>` that reads a live-site audit run folder (saved answers through their manifests, saved pages, the plan, and the business records the plan names) and writes `<run>/evidence.json`: one row per fact with a unique id, which the analysis model cites when it writes the fix list. It decides only one-right-answer facts and makes no outside call.

## Why

#782: the improvised analysis was session scripts deleted afterwards, so it did not repeat, and its first pass read the SERP `domain` field and reported "not ranking" for every phrase. A committed evidence script repeats, matches the client in the map pack by `cid`, keeps "not returned" apart from "missing", and gives every later fix item a row to cite.

## Done-criteria

1. Replaying the committed `integrations/tests/fixtures/dataforseo/serp-live.json` and the three `business-info-buffalo-exterminators-*.json` recordings under their own task inputs, the pack row for "exterminator buffalo ny" names the Buffalo office at `rank_group` 1 and the Sanborn office at 2, each matched by `cid` against every office, and lists Fox Pest Control as the only competitor; no office of the client is listed as a competitor. When any office has no answered `business-info` row, unmatched pack items are "not matched, office identity incomplete: <office>", never competitors. (A,B)
2. Pack rows keep four states apart, each with phrase, office, `location_code`, device and depth: office in the pack (with rank), pack without the office, no pack returned, and task failed, skipped or not answered (from the manifest row state); the answer datetime is on answered rows only, and a manifest attempt time, when present, is labelled as such (A,B); `is_paid` items are labelled paid.
3. A listing field the `business-info` answer returns as null or omits is a row saying "not returned", never "missing on Google" and never zero.
4. Every fetched page has one row carrying its saved file path, status, final URL and visible body text length (A,D); a page with status 200 and HTML also has rows for title, meta description, H1, H2s, JSON-LD state (present, absent or unparseable) and, when present, its `telephone`, `address`, `openingHours` and `paymentAccepted`; each planned route's literal `keyword` is a row stating whether it was found word for word (case-insensitive) in title, H1, H2 or body, and where, or "not read" with the page status when the route is planned-not-live or its page is not status 200 HTML. (A,B)
5. Every business-record value the script compares with the listing or the site (phone, address and postcode, hours, website, categories, payment) is a row carrying its record path, and a field no record holds is a row saying "no record" (A,D); the route rows and office-service volume rows from `plan.json` are rows too, and a route with exactly one office carries the ids of the office-service rows for each of its `services` (A,B).
6. A charges row per command states the known dollars, the skipped-task count, the unanswered-attempt count and the `cost_state` (exact or lower bound), read from the run's manifests and equal to their own totals; no dollar figure is given for an unanswered attempt. (A,B)
