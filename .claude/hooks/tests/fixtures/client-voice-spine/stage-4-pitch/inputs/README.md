# Stage 4 pitch inputs

All content here is FIXTURE: invented for framework tests, never published. Northgate Studio and Hollow Brook Physical Therapy do not exist.

- `pitch-outline.json`: the `accept` case outline. Every proper noun in it exists in the agency fixture or the prospect fixture.
- `pitch-outline-missing-noun.json`: the `missing-prospect-noun` case outline. Section 3 is built around "Dr. Marcus Feld", a name that is in no fixture, so the skill must halt with `MISSING_PITCH_SOURCE_EVIDENCE`.
- `source-manifest.json`: the prospect-owned sources the skill may cite.

Agency and prospect records are seeded from `../business/`, `../prospect/notes.md` and `../../website/business/` by `../../scripts/capture-stage-4-pitch.ts`. `../business/` and `../prospect/` are byte copies of the chart fixture `issues/chart/client-voice-writing/fixtures/pitch/`.
