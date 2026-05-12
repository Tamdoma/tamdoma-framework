# HTTP Runner Integrations

HTTP-runner integrations are external apps that expose an agent API Tamdoma can call through `integrations/_runner.ts`.

## Config

`integrations/_internal/config.ts` validates this shape when `kind: http-runner`:

```yaml
integration: <slug>
kind: http-runner
status: active

profiles:
  local:
    base_url: https://example.test
    credentials:
      api_key_env: EXAMPLE_API_KEY

agent_api:
  base_path: /agent
  required_scopes:
    - example.read

app: {}
```

`profiles`, `agent_api.base_path`, and `agent_api.required_scopes` are required only for this shape.

## Runtime

`integrations/_internal/registry.ts` imports `integrations/<slug>/index.ts` only after config validation confirms `kind: http-runner`.

The module must export:

- `integration`
- `commands`
- `writeCommands`
- `buildExchangePayload`

The verifier requires `commands/{doctor,project,pull,resolve}.ts`, `README.md`, and `index.ts`.

## App API

Runner-managed session exchange calls `${base_url}${agent_api.base_path}/session/exchange`. Apps should expose least-privilege scopes, short-lived agent tokens, explicit machine-readable errors, and write endpoints that target one item at a time.

The app-side HTTP contract remains in [App API Contract](app-api-contract.md). Keep that file when an integration exposes `kind: http-runner`; it documents required endpoints, auth flow, scope conventions, machine-readable errors, write safety, and feature-flag expectations for the app that Tamdoma calls.
