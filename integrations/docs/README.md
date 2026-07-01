# External Integrations

`integrations/` is the root-owned bridge layer for external Tamdoma apps and tools.

## Shape

Every integration keeps a flat root at `integrations/<slug>/` and declares one shape through `config.yaml`: the universal `integration` and `status` fields plus only the optional capability blocks it actually has (`profiles`, `auth`, `commands`, `cli`, `settings`). There is no kind taxonomy; validation branches on block presence and rejects unknown root fields.

Command-bearing integrations run through the one canonical entrypoint:

```
bun run integration <slug> <command> --flags
```

## Canonical Docs

- [Integration Contract](integration-contract.md)
- [Add Integration Checklist](add-integration.md)
- [App API Contract](app-api-contract.md)
