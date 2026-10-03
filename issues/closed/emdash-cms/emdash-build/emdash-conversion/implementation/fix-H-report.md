# fix-H worker return (landed as lane commit 523e52fcd)

Worktree commit: 73e0c462e (cherry-picked clean). 2 files, owned paths only.

## Delivered (F9-remainder)

- `fill-local.ts`: seed-wins entry refresh. Built `seedDataByKey` (collection/slug keyed; seed `entry.id`
  unusable since apply mints fresh IDs). Entry loop still GETs for `_rev`, but PUTs regenerated
  `.emdash/seed.json` data + existing media/SEO patches, then publishes. Falls back to live data only for live
  entries absent from the regenerated seed. Manifest/media/mapping/dual-write/guard/token handling unchanged.
- Test "fill-local rerun publishes edited seed content": B's exact scenario (convert → edit hero heading →
  rerun → live `GET /` 200 with new heading, without old). Fixture untouched (scratch only).

## Evidence (worker-pasted)

- Red vs pre-fix fill-local fails exactly as B found (31.6s). fill-local.test 3 pass (59.6s); full skill dir
  159 pass (8m8s); section 7 green; tsc strict + biome clean on touched files.

## Limitations

- A live entry whose seed entry was removed entirely is republished from live data, not deleted (refresh-only).
