---
version: "1.0.0"
skill: cast-draft-changelog
---

# Client Changelog Quick Reference

Default-loaded context for `cast-draft-changelog`.

## Handoff Shape

```json
{
  "$schema": "handoff-v1",
  "inputs": {
    "workspace_root": ".",
    "mode": "write",
    "change_narrative": "- Updated checkout copy. [area:Checkout] [source:src/pages/checkout.astro] [url:/checkout/]",
    "proof_source": { "type": "git-workspace" }
  },
  "outputs": {
    "log_path": ".spec/broadcasting/logs/client-changelog/run.json"
  }
}
```

## Proof Rules

| Rule | Pass condition | Halt |
|---|---|---|
| Narrative exists | Live-session capture or `change_narrative` provided | `MISSING_NARRATIVE` |
| Claim source | Every claim lists changed source files | `UNSOURCED_CLAIM` |
| Provided files | Files exist and are changed in git workspaces | `CLAIMED_FILE_MISSING`, `CLAIMED_FILE_UNCHANGED` |
| Canonical link | Link host equals derived canonical domain | `NON_CANONICAL_LINK` |
| Humanizer | Shared validator exits `0` | `HUMANIZER_BLOCKED`, `HUMANIZER_CONFIG_HALT` |

## Runtime Observation

Fixture and deterministic CLI paths do not expose a live transcript, so they must provide `change_narrative`. Direct operator invocations may use boundary-captured session narrative; when neither lane supplies narrative text, the skill halts with `MISSING_NARRATIVE`.

## Canonical Domain Order

1. `.spec/workspaces/<workspace>/infrastructure/deploy.yaml` `worker.canonical_host`
2. Public `SITE` value from `.env.production` or `.env`
3. Explicit `canonical_domain`

Non-site work may omit links. Linked site work halts when no canonical domain can be derived.

## Output

Write mode emits:

`/.spec/broadcasting/deliverables/client-changelog/<date>-<slug>.md`

Dry-run mode renders the same document without writing.
