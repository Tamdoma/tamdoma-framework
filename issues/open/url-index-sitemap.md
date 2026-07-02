# Seeded Issue

## User Intent Snapshot

The operator runs the `local-business-website` blueprint to its terminal `url-indexing` phase to actually **submit the live site's sitemap URLs to Monkey Indexer** for indexing. "Phase complete" must mean the URLs were really dispatched to the indexer — not merely that the runner returned without error. A terminal SEO phase that reports success while sending nothing is worse than an obvious failure, because it silently leaves the launched site unqueued for indexing.

## Observed Symptom

`dev-index-urls` ran the `phases/index-from-sitemap` subroutine against `https://longisland-officecleaning.com/sitemap.xml`. It correctly fetched the sitemap (HTTP 200), extracted **164 `<loc>` entries**, and passed the host-guard (all 164 absolute + on the canonical host). It then wrote the request file exactly as the subroutine's step 6 template dictates:

```json
{ "mode": "sitemap", "urls": [] }
```

and invoked the runner. The runner returned `status: "accepted"`, exit 0, no halt — but with `input.url_count: 0`, `submitted: []`, `tracking_ids: []`. **Zero URLs reached Monkey Indexer**, despite 164 valid sitemap URLs and ~8408 credits available. The phase returned `DONE` (subroutine step 10 only halts on `status: "halted"`), so it presented as a completed terminal phase while accomplishing nothing.

Re-running with the 164 URLs written into `urls` produced the intended result: `submitted: 164`, `tracking_ids: 164`, `rejected: 0`, `invalid_urls: 0`, credits `8408 -> 8244`.

## Expected Behavior

The `phases/index-from-sitemap` subroutine should submit every extracted, host-validated `<loc>` URL to Monkey Indexer. A run over a healthy 164-URL sitemap should result in 164 submitted URLs (subject to credits/rate limits), and the phase should treat a zero-URL submission over a non-empty sitemap as a failure, not a success.

## Violated Intent

The subroutine's stated Purpose is: "Fetch the canonical sitemap, validate every URL belongs to the canonical host, **submit the validated list** to Monkey Indexer." Steps 3–5 fetch, extract, and validate the `<loc>` list — then step 6 discards it by writing a hardcoded `"urls": []`. The runner (`scripts/run-index-urls.ts`) batches `request.urls` verbatim (`batchesFor(request.urls)`) and does **no** sitemap resolution; `mode` is echoed but never used to resolve URLs. So the validated list is computed and thrown away, and the "submit the validated list" step submits an empty list by construction. It is a guaranteed no-op on every run.

## Why This Is Systemic

The defect lives entirely in shared framework surfaces, not in this project:

- `phases/index-from-sitemap.md` step 6 is the reusable terminal-indexing procedure for every blueprint that indexes from a sitemap (`local-business-website` and any future site blueprint). Every such blueprint inherits the same empty-`urls` template and the same silent no-op.
- The runner `scripts/run-index-urls.ts` treats `mode: "sitemap"` and `mode: "direct"` identically (both just batch `request.urls`), so the `sitemap` mode carries no behavior — the field name implies a resolution capability the runner does not have.
- The subroutine's exit contract (step 10: HALT only on `status: "halted"`) means a `status: "accepted"` with `submitted: []` always passes, so the no-op can never be caught by the phase itself.

## Broken Systemic Contract

The terminal indexing phase is contracted to **dispatch the site's URLs to the indexer**, but the shared surfaces only guarantee that a request was *shaped*, not that URLs were *sent*:

- **Not list-carrying.** Step 6 hardcodes `urls: []` instead of the validated `<loc>` list from step 4, so the computed list never reaches the runner.
- **Not mode-honoring.** The runner's `sitemap` mode does not resolve or expand a sitemap; it batches `request.urls` exactly as `direct` does, so choosing `mode: "sitemap"` changes nothing.
- **Not success-verified.** Neither the subroutine nor the runner asserts `submitted_count == extracted_url_count` (or `> 0`), so an empty submission over a non-empty sitemap is reported as `accepted` / `DONE`.

## Scope Of The Problem

In scope (systemic) — pick ONE of two coherent fixes and align the other surface to it:

- **Fix A — subroutine populates `urls` (behavior lives in the phase):** step 6 writes every validated `<loc>` entry into `urls`; the runner stays a dumb submitter that batches `request.urls`. (This is the shape the successful re-run used.)
- **Fix B — runner resolves the sitemap (behavior lives in the runner):** when `mode: "sitemap"`, the runner fetches/expands the sitemap itself from a `sitemap_url` field and the subroutine's `urls: []` becomes legitimate. This gives `mode` real meaning but moves host-guard/fetch concerns into the runner (today the subroutine's Host Guard note explicitly says the runner does no sitemap validation).

Additionally (independent of A vs B): add a **success gate** so a zero-URL submission over a non-empty sitemap fails the phase — assert `submitted_count == extracted_url_count` (or at least `> 0`) before returning `DONE`.

## Notes For The Fixer (current repo state)

- While unblocking this project's terminal phase, the agent edited `phases/index-from-sitemap.md` **step 6** to populate `urls` with the validated `<loc>` entries (Fix A shape) — this edit is **currently present on disk**.
- The agent attempted to revert that edit (to leave the framework fix entirely to the operator) but the auto-mode classifier **denied the revert** as a skill self-modification. A separate revert of an added Validation-Checklist line **did** go through.
- Net current state of `phases/index-from-sitemap.md`: **step 6 carries the Fix-A change; the Validation Checklist is back to the original (no "urls non-empty" assertion)** — i.e. slightly inconsistent. The operator should reconcile: either keep Fix A and re-add the checklist assertion, or replace with Fix B and restore step 6's original `urls: []` template.
- Files involved: `.claude/skills/dev-index-urls/subroutines/phases/index-from-sitemap.md` (step 6), `.claude/skills/dev-index-urls/scripts/run-index-urls.ts` (`runIndexUrls` / `batchesFor`, `IndexMode`).
