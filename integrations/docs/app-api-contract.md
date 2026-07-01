# App API Contract

The canonical statement of what Tamdoma expects from any app that wants to be consumable through the framework `integrations/` layer. An app team can implement this contract without any knowledge of the framework: the app exposes a small agent-facing HTTP API and stays framework-unaware.

## Baseline Endpoints

Under one agent base path (for example `/agent`):

- `GET <base_path>/schema` — credential-tolerant discovery and health endpoint. It must respond without any credential so integration health checks can probe reachability, and it returns at least an API version.
- `POST <base_path>/session/exchange` — exchanges a long-lived API key for a short-lived agent token.

Apps add their own domain endpoints under the same base path; the framework baseline is discovery plus session exchange.

## Auth Model

1. The caller holds a long-lived API key scoped to one project or account.
2. The caller POSTs that key plus its requested scopes to `session/exchange`. The request payload shape is app-defined, but it must at minimum carry the API key and the requested scopes.
3. The app responds with a short-lived agent token and the scopes it actually granted:

```json
{
  "agentToken": "<opaque-token>",
  "grantedScopes": ["example.read"]
}
```

`agentToken` must be a non-empty string; `grantedScopes` lists the granted subset.

4. The caller sends the agent token as a bearer token on subsequent reads and writes.

## Scopes

- Least privilege: grant only what was requested and allowed.
- Keep read scopes separate from write scopes; write scopes are opt-in.
- Keep agent-token TTLs short.

## Error Contract

Return explicit machine-readable errors with proper HTTP status codes:

```json
{
  "error": {
    "code": "VALIDATION",
    "message": "ttlSec must be positive"
  }
}
```

`code` is a stable machine-matchable identifier; `message` is for humans.

## Write Safety

- Every write endpoint targets one explicit item ID.
- No bulk write behavior by default.
- Writes report already-applied state explicitly instead of failing opaquely.

## Feature Flags

If the agent API is gated behind a feature flag, document the flag. When the flag is off, the endpoints should fail with a machine-readable error rather than disappear silently.

## Framework Unawareness

The app must not know about the framework: no framework paths, config names, or repo layout leak into the app. The integration folder (`integrations/<slug>/`) owns all mapping between the framework and the app API.
