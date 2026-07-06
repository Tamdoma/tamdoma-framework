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

## Proof Source Modes

```json
{ "type": "git-workspace" }
```

```json
{ "type": "provided-file-list", "files": ["src/pages/checkout.astro"] }
```

```json
{ "type": "committed-range", "pre_ref": "HEAD~3", "post_ref": "HEAD" }
```

```json
{ "type": "attested-file-list", "files": ["src/pages/checkout.astro"], "lookback_commits": 50 }
```

```json
{ "type": "trusted-claim-set", "files": ["src/pages/checkout.astro"] }
```

`post_ref` defaults to `HEAD`; `lookback_commits` defaults to `50`. `committed-range` and `attested-file-list` require a git workspace. See `subroutines/prep/gather-change-proof.md` for the per-mode contract and evidence-tier ranking.

## Proof Rules

| Rule | Pass condition | Halt |
|---|---|---|
| Narrative exists | Live-session capture or `change_narrative` provided | `MISSING_NARRATIVE` |
| Claim source | Every claim lists changed source files | `UNSOURCED_CLAIM` |
| Provided files | Files exist and are changed in git workspaces | `CLAIMED_FILE_MISSING`, `CLAIMED_FILE_UNCHANGED` |
| Committed range | Both refs resolve to commits; range diff non-empty | `GIT_REF_INVALID`, `COMMITTED_RANGE_EMPTY` |
| Attested files | Files exist and appear in the lookback window | `CLAIMED_FILE_MISSING`, `ATTESTED_FILE_NOT_IN_LOOKBACK` |
| Trusted claim set | Files exist on disk | `CLAIMED_FILE_MISSING` |
| Git-backed modes | Workspace root is a git work tree | `NOT_GIT_WORKSPACE` |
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

## Execution Log

`scripts/run-changelog.ts` runs the full pipeline for either mode and, on success, writes a JSON log to `outputs.log_path` (default `.spec/broadcasting/logs/client-changelog/run.json`, resolved against `workspace_root`) recording `proof_source_type`, `evidence_tier`, `proof_files`, `mode`, and the write result for write runs. Halted runs throw their halt code and write no log.

Caveat: for the working-tree modes (`git-workspace`, `provided-file-list`), the logged proof set is re-observed at log time and can differ from the guarded set if the workspace changed mid-run.
