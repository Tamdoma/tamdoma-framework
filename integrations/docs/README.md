# External Integrations

`integrations/` is the root-owned bridge layer for external Tamdoma apps.

## Classification Test

- `integration`: a framework-owned bridge to an external app that has its own deployment and auth model.
- `service`: a framework-owned process the framework starts and manages locally.
- `connector`: an internal shared subroutine that skills use to talk to framework-managed services.

If the framework does not run the thing and is instead bridging to its API, it belongs under `integrations/`, not under `.claude/services` or `connectors/`.

## Locked Config Schema

Every integration must provide `integrations/<app>/config.yaml` with these framework-required fields:

```yaml
integration: <slug>
status: active | planned | disabled

profiles:
  local:
    base_url: <url>
    credentials:
      api_key_env: <ENV_VAR>

agent_api:
  base_path: /agent
  required_scopes:
    - annotations.read

app:
  # app-specific fields
```

The `app` section is opaque to the runner. App-specific details belong there, not in shared framework config fields.

## Runner Contract

`integrations/_runner.ts` is plumbing, not platform.

Allowed responsibilities:

- parse CLI args
- load and validate config
- discover integrations from the root `integrations/` directory
- resolve profile and env values
- enforce write confirmation
- perform session exchange
- normalize artifact directories
- dispatch to the discovered integration command

Forbidden responsibilities:

- app-specific endpoint mapping
- pagination logic
- response transformation
- dynamic plugin lifecycle management
- persistent state or caching

## Canonical Docs

- [App API Contract](app-api-contract.md)
- [Add Integration Checklist](add-integration.md)
