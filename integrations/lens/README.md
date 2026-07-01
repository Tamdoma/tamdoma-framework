# Lens Integration

`integrations/lens/` is the framework-owned bridge to the Lens annotation app.

## Commands

- `bun run integration lens doctor`
- `bun run integration lens project`
- `bun run integration lens pull`
- `bun run integration lens resolve --id <annotation-id> --confirmed-by-user true`

## Required Env Vars

- `LENS_PROJECT_API_KEY_LOCAL`
- `LENS_PROJECT_ID_LOCAL`
- `LENS_PROJECT_API_KEY_PROD`
- `LENS_PROJECT_ID_PROD`

## Clean-Environment Behavior

In a clean environment without credentials:

- `bun run integration lens doctor` still checks config loading and `/agent/schema`
- the `env` step reports the missing credential env var
- the `session` step reports that session exchange was skipped because credentials are missing

This is expected behavior, not a framework crash.

## Agent API Surface

- `GET /agent/schema`
- `POST /agent/session/exchange`
- `GET /agent/project`
- `GET /agent/annotations`
- `POST /agent/annotations/:id/resolve`

## Artifacts

`bun run integration lens pull` writes:

- `.temp/integrations/lens/<project-id>/annotations.latest.json`
- `.temp/integrations/lens/<project-id>/annotations.latest.md`

The Markdown artifact is human-readable and groups annotations by page URL. The JSON artifact is the machine-readable snapshot.

## Write Guard

`bun run integration lens resolve` is the only write command in v1. The runner refuses to dispatch it unless `--confirmed-by-user true` is present and the command also requires one explicit `--id`.

## CSP Requirements

Lens review mode currently requires the widget origin in `script-src` and inline styles to be allowed in `style-src`:

```csp
script-src <widget-origin>;
style-src 'unsafe-inline';
```

This requirement applies specifically to Lens review mode.

Strict-CSP compatibility for Lens review mode is not supported yet. Consumer pages that disallow `'unsafe-inline'` in `style-src` cannot currently run the review widget without CSP violations.

Framework remediation is now underway in shared patterns, and the remaining runtime changes needed for strict-CSP compatibility are documented in [CSP-REMEDIATION.md](./CSP-REMEDIATION.md).
