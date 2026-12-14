# Monkey Indexer API v1

## Base URL

`https://monkeyindexer.com/api/v1`

## Authentication

Authenticated endpoints use:

```text
Authorization: Bearer <MONKEY_INDEXER_API_KEY>
Accept: application/json
Content-Type: application/json
```

The framework stores only the env var name. The resolved key is read inside `createMonkeyIndexerRestClient()` through the shared `secret-env` helper. There is no health call.

## Envelope

Every JSON response must use this envelope:

```json
{
  "success": true,
  "message": "ok",
  "data": {}
}
```

Missing `success`, `message`, or `data` is a strict parse failure and maps to `SERVER_ERROR`.

## Rate Limits

Pacing reads the `/me` body's `data.rate_limit` (recorded live):

```json
{
  "rate_limit": { "remaining_minute": 59, "remaining_day": 9999 }
}
```

A fresh `/me` read before a batch is marked `sent` supplies the balance and these limits. When either field is missing, or either remaining count is below the batch size, the run halts with `RATE_LIMITED` before marking `sent`, with no POST. Response headers are not used for pacing.

## Endpoints

### `GET /me`

Credential, credit and rate-limit read.

```json
{
  "credits": {
    "balance": 100,
    "reserved": 0,
    "available": 100
  },
  "rate_limit": { "remaining_minute": 59, "remaining_day": 9999 },
  "token": {
    "expires_at": "2027-01-01T00:00:00.000Z"
  }
}
```

The quote compares `credits.available` to the page count (the cost). GETs retry on 429 and any 5xx.

### `POST /submit`

Submit a batch of up to 50 URLs, always as `{ "urls": [...] }`; a one-page batch is `{ "urls": [<url>] }` (the form recorded live). There is no single-URL `{ "url": ... }` form, and a POST is never retried.

Recorded success reply (note: no `errors` field):

```json
{
  "submitted": 1,
  "rejected": 0,
  "invalid_urls": [],
  "tracking_ids": ["01J00000000000000000000000"],
  "credits_remaining": 99
}
```

`submitted` and `rejected` are counts. `invalid_urls` and `tracking_ids` are URL and tracking-ID arrays.

A batch is confirmed when `rejected` is 0, `invalid_urls` is empty, and `submitted` and `tracking_ids` both equal the batch size. A mixed reply confirms a subset only when `invalid_urls` lists exactly the rejected pages and `submitted` and `tracking_ids` both equal the batch size minus `rejected`; the rejected pages stay `sent` until the operator resolves them. Otherwise the whole batch stays `sent` for the resolution command.

## Status Mapping

| Status | Halt code |
|---|---|
| 401 | `INVALID_API_KEY` |
| 402 | `INSUFFICIENT_CREDITS` |
| 405 | `METHOD_NOT_ALLOWED` |
| 422 | `INVALID_INPUT` |
| 429 | `RATE_LIMITED` |
| 503 with `data.error_code == "indexing_paused"` | `INDEXING_PAUSED` |
| other 503 | `SERVER_ERROR` |
| other 5xx | `SERVER_ERROR` (GETs retry first; a POST is sent once) |
| thrown fetch or body read | `NETWORK_ERROR` naming method, path and redacted cause |

Retries are GET-only: 429 and any 5xx, with the existing `Retry-After`/attempt backoff.

## Approval and resolution

Choose Monkey before dispatch. Quote against the site or network record, then stop for operator approval. Blueprint submit reads the approved checkpoint ID. Direct Mode submits the ID the operator approved in chat. Both send only the current quote's unpaid batches.

If a batch remains `sent`, show its URLs and both balances. Use the runner's `resolve` action with its batch ID and the operator's answer. A charged batch is confirmed with known tracking IDs or an operator confirmation. A not-charged batch returns to the same quote. A confirmed subset returns only its complement to the quote. Without an answer, stop.
