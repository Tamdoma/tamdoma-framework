# App API Contract

Use this guide when building a Tamdoma app that should be consumable through the framework `integrations/` layer.

## Required Endpoints

- `GET /agent/schema`
- `POST /agent/session/exchange`

Lens also exposes:

- `GET /agent/project`
- `GET /agent/annotations`
- `POST /agent/annotations/:id/resolve`

Future apps can add app-specific endpoints, but the framework baseline starts with schema discovery and session exchange.

## Auth Model

The expected flow is:

1. The framework starts with a project-scoped API key.
2. The framework exchanges that key for a short-lived agent token.
3. The framework uses the agent token as a bearer token for read or write actions.

The framework expects least-privilege scopes and short-lived tokens.

## Scope Convention

- keep read scopes separate from write scopes
- include only the scopes required by the requested action
- make write scopes opt-in

Lens uses:

- `annotations.read`
- `annotations.resolve`

## Error Contract

Apps should return explicit machine-readable errors. The current Lens shape is:

```json
{
  "error": {
    "code": "VALIDATION",
    "message": "ttlSec must be positive"
  }
}
```

## Write Safety

Write commands must:

- target one explicit item ID
- require explicit human confirmation in the framework CLI
- refuse bulk write behavior by default

## Feature Flag

If the app gates `/agent/*` behind a feature flag, document the expected flag clearly. Lens currently expects `AGENT_API_ENABLED=1`.
