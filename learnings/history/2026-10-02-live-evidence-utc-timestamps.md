# Keep live evidence timestamps in one time zone

## Case

The emdash-health-run runner proof labelled local UTC+2 times as UTC while its stored heartbeat and sent record used UTC. Review could not rely on the narrative chronology alone.

## Evidence

The saved proof labelled its run `21:16–22:10 UTC` and heartbeat write `21:18`, but its successful sent record was `2026-10-02T19:40:52.707Z` for a heartbeat finished at `16:18:49.346Z`. An authenticated read at `21:04:57.646Z` confirmed the original sent timestamp and messageId were unchanged after the later cron window.

## Learning

Record live command, mutation, and read-back times as UTC ISO timestamps. If a transcript uses local time, label its offset instead of copying the clock time into a UTC narrative. Preserve timestamps from stored records so reviewers can establish chronology without guessing the time zone.
