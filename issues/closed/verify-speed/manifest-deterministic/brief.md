# Brief: manifest-deterministic

## What
Regenerating `.claude/hooks/checksums.json` writes the same bytes for the same hook files, so the timestamp-only rebase conflict between two regenerating leaves goes away. Entries far apart in the file merge cleanly; changes to the same or adjacent entries can still conflict, and that stays (B). Before the change, the leaf reproduces a timestamp-only rebase conflict and lists why recent merges went solo; after it, the leaf records leaves per verify.

## Why
akrogon batches the leaves waiting behind a merge holder and runs one full verify for the stack (`/home/ivan/Work/infra/akrogon/src/batch.ts` `buildStack`). Any rebase conflict drops a member to solo, so it pays its own 31-minute verify. `generate-checksums.ts:55` writes `_generated: new Date().toISOString()` on every run, so every regenerating leaf changes the same line. 6 of 14 merge-phase leaves were `solo: true` on 2026-10-08.

## Done-criteria
1. A synthetic reproduction on throwaway revisions shows that today two regenerations touching hook files whose entries are far apart in the manifest conflict only on the timestamp line, and with the change the same rebase applies cleanly (B).
2. Running the generator twice over unchanged hook files produces byte-identical `checksums.json`.
3. Two regenerations that give the same hook file different contents still conflict on that file's entry (no auto-resolve).
4. The implementation report lists the cause of each solo merge found in `issues/` merge evidence since 2026-10-06 (manifest timestamp, manifest entry, other file), and states the leaves-per-verify measure the merge driver can read after landing.
