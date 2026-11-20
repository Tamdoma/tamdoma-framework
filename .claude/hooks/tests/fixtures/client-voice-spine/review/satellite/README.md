# Review recording, satellite lane

One real `write-review-copy` run against the satellite-write lane's output, written by `scripts/capture-review.ts --case record --lanes satellite`. Used by `.claude/hooks/tests/client-voice-spine.test.ts` and `.claude/workspaces/seo/satellite-network/test/rework-content-review.test.ts`.

| Path | Content |
|---|---|
| `meta.json` | capture command, source revision, recorded_at, pins, session ids |
| `01-review/` | the review session capture: handoff, session record, child transcript, hook captures |
| `before/`, `after/` | the unit tree `review-plants.ts` built (`before`) and the reviewer's accepted `after` |
| `before.json` | recorded before-tree page facts |
| `diff.txt` | `git diff --no-index --src-prefix=1/ --dst-prefix=2/ --abbrev=9 before/ after/` |
| `log.md` | the review log |
| `result.json`, `verify-network.json` | the review check result and verify output |

## Post-capture adaptation

Adapted — never re-recorded — by the editorial-direction leaf, which renamed part-label-colliding headings, rebound hash-bearing artifacts, added the brief direction/voice fields, and regenerated `diff.txt` over the adapted trees. `meta.json` `post_capture` declares the layer; `original/` holds the byte snapshot taken at adaptation time, and `.claude/hooks/tests/client-voice-spine-adaptations.test.ts` replays each declared transform to reproduce the committed files byte-for-byte and regenerates `diff.txt` from the live trees. `01-review/` is untouched capture output.

Consumers split on purpose. `expectSatelliteVerifies` places the untouched reviewer output through `reviewCaptured()` first and asserts its current outcome — real assembly accepts the about/home bodies now that the part-label mirror is deleted — then reruns on the adapted copies as an explicitly labeled compatibility example for the positive verify path.
