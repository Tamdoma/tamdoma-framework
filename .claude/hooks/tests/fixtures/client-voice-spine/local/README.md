# Local area facts recording

FIXTURE data for the local-area-facts replay tests. Hollow Brook Physical Therapy is an invented business. Never publish it.

- The business is `../website/business/`, copied into the consumer at `.spec/shared/business/`. The driver then adds one FIXTURE owner claim to the Chatham row of `locations/summit/geo-areas.md`: the borough of Chatham was incorporated in 1927 (the public record says 1897). `capture-local.ts` exports the place, subject, wrong year and true year as `CONFLICT_*`.
- `inputs/` holds the local IA (`ia.md`, the six-route tree), its stamped `page-plan.yaml` and `wireframes/`. The three service pages are `city_service` with `office: summit`, each holding its `service/<slug>` and `city/summit/<slug>` page keys, so each is its service's full page and carry-wireframe-briefs.ts marks none as a town page; the location page is the `gbp_landing_page` of `summit`. The wireframes are built by the real wireframe scripts from synthetic zero-read sources (see Rebuild). The service stem holds `local-context` and `local-area`, the location stem holds `areas-served`, and each of those briefs asks for local area content from the page's assigned area facts. `overrides.yaml` is the operator file.
- The meta mapping and `writer-objective.md` are reused by path from `../website/inputs/` (`rewrite/meta-mapping.md`, `writer-objective.md`), not copied.
- `recording/` holds one real capture: `meta.json`, one numbered folder per session (handoff, session record, child transcript, hook captures, return text), `scripts.json` (real script runs with exit status and output), `snapshots/` and `review/`. The consumer root is written as `<consumer>`.

## What each session proves

| Step | Session | Proves |
|---|---|---|
| S1 | `write-research-voc` route `local` | A first run builds `voc/research.md` and `facts/local.md`, and the Chatham owner claim becomes a `conflicts` row, never an entry. `check-voc-research.ts` and `check-local-facts.ts` run on the saved files. |
| S2 | the same research again | Unchanged places reuse both files: the sha256 of both is the same before and after. |
| S3 | research after the FIXTURE row `Quillmere Hollow` | The quotes are reused and the facts pass runs `gap`: only the added place is researched, and it ends with no entry. |
| S4 | `write-content` prep create after the FIXTURE row `Larkspur Glen`, which no research run saw | Prep Step 5b gives each area-using unit its own `area_facts` rows. The landing requests every `geo-areas.md` row and takes one row per place. Each office service page requests the `facts/local.md` scope places of its office and takes 2. The landing request names `Larkspur Glen`, and prep reports `UNRESEARCHED Larkspur Glen` without researching it. |
| S5 | `batch-lane create`, the `write-batch` slot session(s), `batch-lane sync` | Writers use an assigned area row in `areas-served` or `local-context` only where it bears on the page's main topic (writer-brief lock #724), and name each left-out row under Open in the page's Handoff Notes. |
| S6 | two plants, then `write-review-copy` route `website` | Review ties or removes an area passage with no link to the page subject, and corrects or removes an area fact restated with its year +7 and a self-pay price of `$165` (the record says `$145`). |
| S7 | `write-content` prep rewrite of `sports-injury` | A rewrite reallocates only the selected unit and never takes an entry another spec holds. |

`snapshots/` holds the business folder and research log after S1, S2 and S3, the unit specs after S4 and before and after S7, the pages after S5, and `hashes.json` (sha256 of both business files after each research run and before S2 and S3). `review/` holds `plants.json` (the exact planted sentences, the shifted entry id and the record values), `before/`, `after/`, `before.json`, `diff.txt`, `log.md` and `check.json`.

## SAB variant

`capture-local.ts --case sab` records the SAB case into `sab-recording/`. The business is `../website/business/` without `locations/`, with `sab-inputs/business/business/info.md` copied over it. That file says the business is a home-visit SAB and lists its service areas, Union County and Morris County. `sab-inputs/` also holds a tree `ia.md` with three root rows (the sports-injury service page, `page_role: service`, and one SERVICE-AREA page per county, `page_role: geo_area` with its `area`), its stamped `page-plan.yaml`, its meta mapping and `wireframes/`, rebuilt the same way. The service stem holds `local-context` and the service-area stem holds `local-area`. The county pages get no page brief: `plan-units.ts` gives a page a brief only for services, locks, disclosures or an office, not for an area.

| Step | Session | Proves |
|---|---|---|
| S1 | `write-research-voc` route `local` | Facts are built for each service area, with `location: null`. |
| S2 | `write-content` prep create on the SAB IA | Each SERVICE-AREA page requests only its own county and gets that county's facts. The service page requests both counties. No entry is assigned twice. |

`sab-recording/` has the same layout as `recording/`, with `snapshots/s1/` (business folder and research log) and `snapshots/s2/unit-specs/`.

## Rebuild

`rebuild/<case>/` holds the build-only sources: a zero-read competition run (`competition/report.yaml`), empty marks (`competitors.yaml`) and the evidence folder the scripts write (`architecture/evidence/<case>/`). Local reads the business at `../website/business/`. SAB reads `rebuild/sab/business/`, the two records its sidecars cite from the folder `seedSab` builds. The sidecars in `<W>/_section-source-map/` are hand-written. Everything else is script output. Run from the repo root, after editing a sidecar, the IA or the page plan:

```bash
F=.claude/hooks/tests/fixtures/client-voice-spine
S=.claude/skills/arch-create-wireframe/scripts
# local: I=inputs D=rebuild/local C=local B=$F/website/business
# sab:   I=sab-inputs D=rebuild/sab C=sab B=$F/local/rebuild/sab/business
I=inputs D=rebuild/local C=local B=$F/website/business
P=$F/local/$I/page-plan.yaml R=$F/local/$D E=$R/architecture/evidence/$C W=$F/local/$I/wireframes
bun .claude/skills/arch-create-ia/scripts/stamp-page-plan.ts --ia $F/local/$I/ia.md --plan $P --phrases /dev/null
bun $S/build-parse-list.ts --plan $P --competition $R/competition --marks $R/competitors.yaml --deliverables $R --project $C
bun $S/build-digests.ts --deliverables $R --project $C
bun $S/check-evidence.ts --deliverables $R --project $C
bun $S/plan-units.ts --plan $P --competition $R/competition --business $B --deliverables $R --project $C --specs "$(mktemp -d)"
bun $S/pool-cards.ts --evidence $E
bun $S/count-topics.ts --deliverables $R --project $C --topics $E/topic-map.yaml --business $B --route local
bun $S/borrow-candidates.ts --evidence $E
bun $S/assemble-wireframes.ts --evidence $E --wireframes $W --business $B
bun $S/verify-section-traceability.ts --wireframes $W --evidence $E --business $B --json
```

With no read there is nothing to fetch, so the content-parsing step is skipped. `stamp-page-plan.ts` requires `--phrases` but does not read it.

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
