# Schema capture Q1, merged notes

## Agreed
- Route: O1, one approved, versioned Screaming Frog audit profile built once in the GUI, plus detailed exports through the existing crawl (A,B,C). A separate collector means a second snapshot, owning the validation rules ourselves, and double load on the site (A,B,C). Flipping the label alone invents evidence (A,B,C).
- The CLI can't turn on extraction or validation. Only a GUI-saved profile can (SF general and configuration guides, checked 2026-10-12/13) (A,B,C).
- Bind identity by bytes, not name: a digest of the approved profile is checked before `enabled` is written. A run without the approved profile stays `not_captured` (A,B,C).
- Build the profile from `js-rendered` so rendering and crawl limits don't shift (A,C). Rendering mode is part of the schema evidence (B,C).
- A summary row count never proves extraction was on. Keep three states: off, on with zero schema, on with schema present (A,B,C).
- Exact export names and headers must come from the installed SF version (`--help export-tabs/bulk-export/save-report`, or the GUI menus), not guessed from the ingest pattern names (B,C).
- Human-only prerequisite: the operator saves the profile in the GUI (RDP on the VPS or another licensed machine with the same version). Owner pending (A,B,C).

## Differences
- Property-level evidence. #218's findings (self-assigned `aggregateRating`, conflicting opening hours, incomplete `LocalBusiness`) need property values. The summary has none (fixture `structured_data_all.csv:1`) (B,C). B: O1 must prove property evidence from the same crawl (a triples export or stored rendered source), or the audit states that semantic review is unavailable. C: state it as not covered now and decide later. A: not addressed.
- Run binding (Fog, now sharp): the newest-folder pick (`shared.ts:296-318`, `:673`) and `--skip-crawl` reusing the latest folder under today's profile name (`:699`) could manufacture capture evidence once `enabled` is earned (B,C). This becomes its own fork.
- Profile delivery: B puts the profile under `integrations/seo-spider/profiles/` and copies it to the VPS over SCP. C only allows scripted delivery after a diff of a GUI-saved file proves the format. A: upload or check the hash.
- Manifest records profile `default` for a run without `--config` (`shared.ts:699`), a false label (C).
