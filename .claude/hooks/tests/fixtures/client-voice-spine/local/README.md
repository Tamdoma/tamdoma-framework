# Local area facts recording

FIXTURE data for the local-area-facts replay tests. Hollow Brook Physical Therapy is an invented business. Never publish it.

- The business is `../website/business/`, copied into the consumer at `.spec/shared/business/`. The driver then adds one FIXTURE owner claim to the Chatham row of `locations/summit/geo-areas.md`: the borough of Chatham was incorporated in 1927 (the public record says 1897). `capture-local.ts` exports the place, subject, wrong year and true year as `CONFLICT_*`.
- `inputs/wireframes/` is a copy of `../website/inputs/rewrite/wireframes/`: stems, stem and page briefs, section-source maps and `overrides.yaml` for the six routes. The service stem, its stem brief, all three service page briefs and the service source map add a `local-context` section after `what-to-expect`, sourced from `facts/local.md`, that ties the service to a nearby town from the page's assigned area facts. The location brief's `areas-served` section names the nearby towns using the page's assigned area facts.
- The six-page IA, its stamped page plan, the meta mapping and `writer-objective.md` are reused by path from `../website/inputs/` (`rewrite/ia/ia.md`, `rewrite/page-plan.yaml`, `rewrite/meta-mapping.md`, `writer-objective.md`), not copied.
- `recording/` holds one real capture: `meta.json`, one numbered folder per session (handoff, session record, child transcript, hook captures, return text), `scripts.json` (real script runs with exit status and output), `snapshots/` and `review/`. The consumer root is written as `<consumer>`.

## What each session proves

| Step | Session | Proves |
|---|---|---|
| S1 | `write-research-voc` route `local` | A first run builds `voc/research.md` and `facts/local.md`, and the Chatham owner claim becomes a `conflicts` row, never an entry. `check-voc-research.ts` and `check-local-facts.ts` run on the saved files. |
| S2 | the same research again | Unchanged places reuse both files: the sha256 of both is the same before and after. |
| S3 | research after the FIXTURE row `Quillmere Hollow` | The quotes are reused and the facts pass runs `gap`: only the added place is researched, and it ends with no entry. |
| S4 | `write-content` prep create after the FIXTURE row `Larkspur Glen`, which no research run saw | Prep Step 5b gives each area-using unit (the location page and the service pages) its own `area_facts` rows, requests the places from the current folder, and reports `UNRESEARCHED Larkspur Glen` without researching it. |
| S5 | `batch-lane create`, the `write-batch` slot session(s), `batch-lane sync` | Writers use an assigned area row in `areas-served` or `local-context` only where it bears on the page's main topic (writer-brief lock #724), and name each left-out row under Open in the page's Handoff Notes. |
| S6 | two plants, then `write-review-copy` route `website` | Review ties or removes an area passage with no link to the page subject, and corrects or removes an area fact restated with its year +7 and a self-pay price of `$165` (the record says `$145`). |
| S7 | `write-content` prep rewrite of `sports-injury` | A rewrite reallocates only the selected unit and never takes an entry another spec holds. |

`snapshots/` holds the business folder and research log after S1, S2 and S3, the unit specs after S4 and before and after S7, the pages after S5, and `hashes.json` (sha256 of both business files after each research run and before S2 and S3). `review/` holds `plants.json` (the exact planted sentences, the shifted entry id and the record values), `before/`, `after/`, `before.json`, `diff.txt`, `log.md` and `check.json`.

## SAB variant

`capture-local.ts --case sab` records the SAB case into `sab-recording/`. The business is `../website/business/` without `locations/`, with `sab-inputs/business/business/info.md` copied over it. That file says the business is a home-visit SAB and lists its service areas, Union County and Morris County. `sab-inputs/` also holds a three-page SAB IA (the sports-injury service page and one SERVICE-AREA page per county), its meta mapping and the SERVICE and SERVICE-AREA wireframes. Both pages have an area section.

| Step | Session | Proves |
|---|---|---|
| S1 | `write-research-voc` route `local` | Facts are built for each service area, with `location: null`. |
| S2 | `write-content` prep create on the SAB IA | Each SERVICE-AREA page requests only its own county and gets that county's facts. The service page requests both counties. No entry is assigned twice. |

`sab-recording/` has the same layout as `recording/`, with `snapshots/s1/` (business folder and research log) and `snapshots/s2/unit-specs/`.

## Recapture

A recapture needs an operator grant. It runs on a clean, committed tree and builds its scratch consumer under `<evidence-root>/<case>-<pin>`, where `<evidence-root>` is a fresh mkdtemp under `os.tmpdir()` printed at run start and `<pin>` is the `write-research-voc` pin label (for example `opus55-medium`).

```bash
bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-local.ts --case local
bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-local.ts --case sab
```

Sessions run one at a time and are never retried. A failed session fails the run, and the completed sessions are kept under `<evidence-root>/failure-<case>-<stamp>` printed in the failure log line. Cleanup deletes the case dir and the `~/.claude.json` trust entries on success and on failure, then runs the absence check; the evidence root is removed once nothing is kept under it. After a run, check `blepsis list_tabs` for browser tabs the research child left open.

## Restart boundaries

`--from S<n>` (n from 1 to 7, or 1 to 2 for `sab`) resumes at step n on the intact consumer and its `run-state.json`, both under `<evidence-root>/<case>-<pin>/`. Sessions, scripts and hashes from step n onward are dropped and run again. The run state is saved after each completed step, so a step that stopped partway reruns whole. Cleanup deletes the consumer when a run ends, so `--from` works only after a run that was interrupted before cleanup ran.

Steps write `snapshots/` and `review/` into `<case>-<pin>/stage/`. After the last step, the driver builds a complete replacement beside the recording and publishes it with a single filesystem operation. Replacing an existing recording uses Linux directory exchange. A resumed run keeps the stage of the steps before n, and a step failure's evidence folder holds the stage beside its sessions.

Resume requires the stage directory. If it is missing, the driver exits before starting a session and keeps the checkpoint for recovery.

```bash
bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-local.ts --case local --from S4
```
