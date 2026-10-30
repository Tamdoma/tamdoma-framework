# Brief: admission-reads

## What

Skill admission no longer reads whole transcripts to find their last line or latest version stamp, finds skill catalog files without walking skill bodies, and logs one structured timing warning when it nears its timeout.

## Why

#479: admission took 10.2 s against the 8 s timeout on a 48 MB transcript and 10.6 MB hook state; besides the denial scan, `sessionTranscriptEnded` read the whole file (1.9 s), `latestVersionStamp` parsed every entry, and `buildSkillRegistry` walked 4,724 directories for 100 SKILL.md files (1.8 s). Nothing measured admission time, so growth was found only when it blocked.

## Done-criteria

1. (C) `sessionTranscriptEnded` and `latestVersionStamp` return the same results as the base on the same transcripts, including a transcript whose last line is longer than the first read window, while reading only from the end back to the needed boundary; one named exception: a transcript containing a line that parses to a non-object JSON value, where the base returned no version stamp, now returns the tail's version stamp (red-first: base reads the whole file).
2. Skill catalog discovery finds the same SKILL.md set as the base (read from the skills tree, not a copied list) without entering skill body directories.
3. (B) An admission returning before host cancellation emits exactly one structured warning when its elapsed duration reaches 75% of the unchanged 8 s admission timeout, including duration_ms and stage_durations_ms; a returning admission below that threshold emits none. No logging guarantee is made after host cancellation.
4. Admission over a scratch session shaped like #479 (large transcript, large hook state, many skills) returns the same verdict as the base.
