# Slot B leaf review

## handoff-path-lines

- **F1: criterion 2 includes historical handoffs.** It requires returning/printing “every handoff path written under `08-review/handoffs/`.” Existing resume behavior leaves r1 files there while returning only newly emitted r2 files. Evidence: `run-fixtures.ts`, case “rendered-review prep resumes on a matching fingerprint,” expects one returned handoff while the directory contains both r1 and r2. **Exact fix:** replace that phrase with “every handoff path emitted by that invocation, each complete, without returning handoffs from earlier invocations.”
- **F2: criterion 1 must distinguish handoff lines from disposition lines.** `batch-lane.ts` repair prints `OPERATOR_DISPOSITION:` rows before emitting handoffs. The design explicitly preserves these, but “exactly one stdout line per emitted handoff, and each such line equals the absolute path” can reject valid additional stdout. **Exact fix:** “For create, rewrite and repair in a spaced scratch root, stdout lines ending `.json` correspond one-to-one to the handoffs emitted by that invocation and equal their existing absolute paths. Repair preserves its existing `OPERATOR_DISPOSITION:` lines.” Keep the own-test proof clause.

## ignored-path-reader

- **F3: criterion 3 leaves the consequential rename case unspecified.** A normal source filename is not interpreted as an ignored row even if the new parser forgets to consume it. Evidence: `snapshotIgnoredEntries` selects `!!` rows, while `readPorcelain` consumes the additional rename/copy source field. **Exact fix:** specify “With a staged rename whose source filename begins `!! `, both guards pass an unchanged child and do not interpret the source field as an ignored entry.” This makes the criterion catch lost source-field consumption through the existing CLI boundary without adding another test surface.

No other disagreement.
