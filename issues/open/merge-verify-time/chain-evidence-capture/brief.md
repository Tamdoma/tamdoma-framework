# Brief: chain-evidence-capture

## What

A capture package script, outside every `framework:verify*` list, runs the satellite chain's audited render once with live lighthouse and blepsis and writes a committed recording set: for each chain package state (site-1, site-2, site-2 after the repair package) the per-site `lighthouse.json`, `contrast.json` and `exiftool.json` in the shape the audit replays, plus one manifest. The audit's live collection is reused, not copied (A,C). One shared function computes the evidence key: a hash per input the audited render reads, plus the renderer version and the installed lighthouse version, and one key over those entries; the capture writes the entries and the key into the manifest, and chain-recorded-audit compares them entry by entry so a refusal can name the changed input (A,B,C). The capture refuses when a captured page's package font does not load and apply (A,B,C). This leaf runs the capture and commits the set.

## Why

Tamdoma/tamdoma-framework#456: the chain's audited render runs live lighthouse and blepsis 7 times per merge verify, about 15 of the verify's 21 min (issues/chart/merge-verify-time/forks/build-count.md). Replay needs real recordings, and today a live audit writes none: audit-core computes the recorded shapes in memory and keeps them (C, inspected 2026-10-28). Cutover review-B F2 found a stub font that failed a real browser; the recording must only be possible from fonts that load.

## Done-criteria

1. The capture script writes, for each chain package state, recordings the audit accepts as `lighthouse_recorded_output`, `contrast_recorded_output` and `exiftool_recorded_output` (an empty `exiftool.json` when the site has no photo evidence), and a manifest with the capture command, date, renderer version, installed lighthouse version, blepsis version, the per-input hashes and the evidence key; the set this leaf captured is committed.
2. The satellite audit gives the same results as at base for the same inputs on both its live and recorded paths.
3. The evidence key differs after any one input the audited render reads changes (for example one byte of a site's `04-content/chrome.json`, or a seeded chain network config value that feeds `site_url`), and is identical on a rerun over the same tree (A,C).
4. A capture over a fixture package whose font file is invalid, with the package manifest's font sha updated so the site-design check accepts it, refuses and writes no recording (C); the same holds for a valid font file whose face the page's text does not use (B).
