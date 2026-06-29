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

The framework stores only the env var name. The resolved key is read inside `createMonkeyIndexerRestClient()` through the shared `secret-env` helper.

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

## Rate Limit Headers

The REST client reads these headers from every response:

- `X-RateLimit-Remaining-Minute`
- `X-RateLimit-Remaining-Hour`
- `X-RateLimit-Remaining-Day`
- `X-RateLimit-Reset-Minute`
- `X-RateLimit-Reset-Hour`
- `X-RateLimit-Reset-Day`

The runner sleeps only when the minute window is below the next batch size. Hour or day windows below the next batch size halt with `RATE_LIMITED`.

## Endpoints

### `GET /`

Health preflight. No auth required.

Success `data` may be any object.

### `GET /me`

Credential and credit preflight.

```json
{
  "credits": {
    "balance": 100,
    "reserved": 0,
    "available": 100
  },
  "token": {
    "expires_at": "2027-01-01T00:00:00.000Z"
  }
}
```

The runner compares `credits.available` to the URL count.

### `POST /submit`

Submit one URL with `{ "url": "https://example.com/" }` or a batch of up to 50 URLs with `{ "urls": [...] }`.

```json
{
  "submitted": 1,
  "rejected": 0,
  "invalid_urls": [],
  "tracking_ids": ["01J00000000000000000000000"],
  "credits_remaining": 99,
  "errors": []
}
```

`submitted` and `rejected` are counts. `invalid_urls` and `tracking_ids` are URL and tracking-ID arrays. `errors` is an array whose element shape is not modeled until a non-empty response is captured.

A run succeeds only when all batches have `rejected: 0` and empty `invalid_urls`.

### `GET /submissions`

Reference-only query endpoint. The client exposes it for future inspection, but this skill does not poll it in any lifecycle.

## Status Mapping

| Status | Halt code |
|---|---|
| 401 | `INVALID_API_KEY` |
| 402 | `INSUFFICIENT_CREDITS` |
| 405 | `METHOD_NOT_ALLOWED` |
| 422 | `INVALID_INPUT` |
| 429 | `RATE_LIMITED` |
| 500 | `SERVER_ERROR` |
| 503 with `data.error_code == "indexing_paused"` | `INDEXING_PAUSED` |
| other 503 | `SERVER_ERROR` |

Retries are scoped to `429`, `500`, and `503`.
