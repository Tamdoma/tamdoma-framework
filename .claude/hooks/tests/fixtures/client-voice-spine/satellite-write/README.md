# Client-voice spine, stage 4 satellite lane

FIXTURE: everything here is invented for framework tests and is never published. The network "Summit Movement Notes", the client "Hollow Brook Physical Therapy", the author "Mara Ellison" and every URL on `.example` are made up. The dilutor URLs point at real public pages and are never fetched.

Used by `.claude/hooks/tests/client-voice-spine.test.ts` (stage 4, satellite lane).

## Layout

| Path | What it is |
|---|---|
| `seed/control/` | Config (0.6.0) and ledger. Placed at `.spec/workspaces/seo/satellite-network/summit-notes-2026-q4/`. |
| `seed/artifact/` | Persona, sitemap, link plan, dilutors, pools, `providers.json`. Placed at `seo/satellite-network/summit-notes-2026-q4/`. |
| `seed/business/` | Copy of the chart website fixture. Placed at `.spec/shared/business/` so the run shows the writer ignores it. |
| `seed/editorial-identity-ed-07.json` | Verbatim copy of the chart fixture ed-07. Never placed. The persona carries the same fields without `_fixture`, and the test compares briefs to this file. |
| `recording/` | One real `write-satellite-batch` run, written by the recorder. |

`placeSeed` in `record-satellite-write-stage.ts` is the single place that maps these folders into a repo.

## FIXTURE marking

`_fixture` is set only where the file's schema allows extra keys: `editorial-identity-ed-07.json`, `02-schema/schema.json` and the pool files. The other schemas forbid it, so those files are marked FIXTURE by this README only: config, ledger, persona, sitemap, link plan, dilutors, `providers.json`, and the brief files the run produces.

## Recapture

Needs a clean committed tree, the operator's Claude Code login, and `claude-sonnet-5-5` access (grant named in `recording/meta.json`, once per final commit).

```sh
bun .claude/workflow/scripts/record-satellite-write-stage.ts
```

The recorder builds a scratch consumer at `<scratch>/write-sonnet-high` from `HEAD`, where `<scratch>` is a fresh mkdtemp under `os.tmpdir()` printed at run start, writes `availableModels: ["claude-sonnet-5-5"]` into its settings, removes `CLAUDE_CODE_SUBAGENT_MODEL`, `CLAUDE_CODE_SUBAGENT_MODEL_FORCE` and `CLAUDE_CODE_EFFORT_LEVEL` from the env, places the seed, advances the workspace to `content-writing`, runs the real `prepare-briefs.ts`, writes `chrome.json` itself, dispatches the batch handoff through `meta-batch-slot-6` (claude-sonnet-5-5/high), runs the real `finalize-network.ts` and `verify-network.ts` (must accept), and requires `checkChildTier` to pass. It writes `recording/` last, deletes the scratch folder and the matching `~/.claude.json` project keys, then prints the cleanup check:

```sh
test ! -e <scratch>
jq -r '.projects | keys[]' ~/.claude.json | grep -c '<scratch>'   # 0
```

A failed attempt exits 1 with its error after removing its scratch folder and trust keys. If cleanup also fails, both errors are reported. A scratch folder present before invocation is refused and preserved.

Re-record after any change to the writer prompt surface (batch SKILL, write-satellite-content docs, quickref, prep script) or to the seed.

The satellite lane's `recording/` is a spine recording made under the readiness grant named in `meta.json`'s `grant`; `source_revision` pins the recorder's repo revision and `total_cost_usd`/`session_ids` summarize the paid runs. Regenerating it uses the same two commands granted in `readiness.yaml` (`bun .claude/workflow/scripts/record-satellite-write-stage.ts` and `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts --case record --lanes satellite`) and reuses the committed `seed/` unchanged.

## Recording

| Path | Content |
|---|---|
| `meta.json` | capture command, claude version, source revision, time, launch, child tier, tier checks, grant, session ids |
| `briefs/`, `handoffs/round-1/`, `manifest/` | what the real prep emitted |
| `chrome.json` | recorder-written chrome copy |
| `bodies/`, `evidence/`, `pages/` | what the writer produced. `evidence/` is the final evidence that `assemble-page.ts` wrote, a superset of the writer's draft. |
| `verify/` | the gate handoff and the accepted `repairs.json` |
| `dispatch-1/` | `session.json`, child `transcript.jsonl`, and the pretool, posttool and subagentstop hook captures |

Path rewrite: in `briefs/`, `handoffs/`, `manifest/`, `chrome.json`, `bodies/`, `evidence/`, `pages/` and `verify/`, the scratch consumer root is replaced by `{{CONSUMER_ROOT}}`. The tests substitute their own temp root. `dispatch-1/` files are stored raw.

## Post-capture adaptation

The recordings were adapted after capture — never re-recorded — when the editorial-direction leaf renamed part-label-colliding headings, rebound hash-bearing artifacts, and added the brief direction/voice fields. Each root's `meta.json` `post_capture` block declares the layer: `recording/original/` and `review/satellite/original/` hold the byte snapshots taken at adaptation time, and `.claude/hooks/tests/client-voice-spine-adaptations.test.ts` replays each declared transform over the snapshot to reproduce the committed file byte-for-byte, plus regenerating `review/satellite/diff.txt` from the live `before/`/`after/` trees. `dispatch-1/`, `manifest/`, `chrome.json`, `handoffs/`, `verify/` and the review session capture under `review/satellite/01-review/` were not touched.

Consumers split on purpose. Assertions about what the captured model produced read the untouched bytes through `captured()`/`reviewCaptured()` (original/ where present, otherwise the committed file): the writer's own home/about bodies now refuse at real assembly with `part_label_heading`, and the spine test asserts that refusal as the capture's current outcome. The positive pipeline assertions use the adapted copies as an explicitly labeled compatibility example whose difference from the capture is exactly the declared transforms.
