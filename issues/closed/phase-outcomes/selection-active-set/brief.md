# Brief: selection-active-set

## What
The mockup design count becomes free: default 3, any N >= 1, no upper limit, and no gate holds a fixed count or hidden ceiling (pairing.ts:20 two-digit names included). Every mockup consumer (review, content pairing, finalization, repairs, publication, refine input) reads one active artifact set through one shared reader: the full declared plan without a selection, the selected artifact only with one. The operator states a pick in plain words and the orchestrator records it through one selection script, the only writer of the selection fields. Operator-made designs from any source are admitted through an explicit operator-artifact branch, imported as an isolated snapshot with their full local dependency set when they come from outside the project's mockups directory. Selection evidence freshness reuses the existing evidence set and the selection clears on blueprint re-entry.

This leaf produces the active-set reader and the selection record that lens-review-hub-publish, variant-count-and-briefs, motion-coverage-probes, phase-close-obligations and excluded-worker-stop consume.

## Why
GitHub Tamdoma/tamdoma-framework#128 (no state for choosing one design early) and #145 (pairing rejects final.html): the operator builds designs outside the framework, in direct mode or with one variant, but the framework requires three, infers the set from a directory census, and lets workers write `chosen` into summary.json. Later gates then judge designs the operator already rejected.

## Done-criteria
1. A blueprint mockup walk planned with N = 1 and one with N = 12 both plan, build, pair and finalize without a count error. Content pairing resolves `variant-100` against a declared active-set fixture: this case fails at HEAD, where `pairing.ts:20` requires exactly two digits, and passes after the change (A,B).
2. With no selection, the shared active-set reader returns every planned variant including missing outputs, and review, pairing, finalization, repair and publication inputs list exactly that set. With a selection, each returns only the selected artifact. Shown on one project fixture with three variants, one missing output, and a stray extra HTML file in the mockups directory that never appears in any set.
3. A single-candidate set records distinctness as not applicable, never `distinct`.
4. The selection script records selected path and hash plus a selection log entry with the operator's words verbatim and the date. A Write or Edit touching the selection fields is refused for every caller, and the script refuses a forked caller (agent_id present). Proven by `bun run hooks:selftest`.
5. Selecting an operator-made design under the mockups directory admits it with path, hash and operator provenance, discharges generation inventory without a dispatch record, and feeds the real content requirements into a single-artifact review. With no plan requirements the review fails, never passes vacuously.
6. Selecting a design given by an outside path copies its HTML, relative and root-absolute references (query strings and fragments kept), and files referenced from copied CSS and modules into an isolated destination, hashes the snapshot, then points the selection at it. A missing required local file fails admission and leaves the previous selection and assets byte-identical.
7. Changing the selected artifact or one of its local assets before refine voids its review evidence and the next admission requires a fresh review. The refined final.html becomes the active artifact as today and the refine-round review exemption still applies.
8. Blueprint re-entry clears the selection fields the same way the extension fields clear.
