# Review A: schema-host-placeholder-flags

Base: `15ff5c808d1f9a94c70761a7dccebdf3c403e31f`. Reviewed head: `f5ce45ce5afa2e7d4897d28d3cedc4e00c19a1ef` (3 leaf commits). Blind review; no contact with B.

## Verification evidence

- `akrogon verify` green receipt on the reviewed head (implementation report + `implementation/check-cheap-1796138739643-2071235.log`).
- Criterion proofs rerun green on the rebased head: `check-schema-values-rebased` (23 pass), `check-ingest-tests-rebased` (13 pass incl. chain), `check-schema-required-rebased` (38/38).
- Deliberate-break evidence from planning read in the kept flip logs (`check-flip-v1`…`v6`): each violation red, edits discarded before the test commit.
- Independent probe (`/tmp/shp-probe`, hand-written CSV through the real extract script at the reviewed head): repeated `item` values on one `ListItem` produce **no** foreign-host flag; a nested `item` node typed `WebPage` yields the same url occurrence twice in one flag's evidence.

## Criteria and plan conformance

- Criterion 1/2/3 mechanical results: proven by the committed tests; chain case proves ingest emits one schema-review per flag end-to-end.
- Criterion 4: invariant present and green; sha256 pin deleted with the cited brief line in the `Test-Change` trailer; schema-required green on base and head with same counts.
- Criterion 5 (model-choice form): read the edited row. Record exists; severity `warning` and fixability `review-needed` hold; the pattern names `foreign-host` and `placeholder-value` beside the existing four and the guidance ("structured-data values need review; never a stated policy breach") fits both flags — a foreign host may be intentional and a placeholder is template residue, both review outcomes, never violations. Nothing contradicts the locked design; the unproven-until-N8 reading stands.
- Design exclusions held: no eTLD+1, no waiver file, no ingest-script change, no build-side conformance change. `verify-schema-required.ts` untouched and green.
- Docs: no documented behavior claim went stale — `spider-findings-ingest.md` is generic over `flags[]`; grep confirms no other doc enumerates the flag rules. No AREA.md in the diff.

## Findings

### Fix F1 — repeated `item` values on one `ListItem` are never checked

- **Defect:** `extract-schema-values.ts` `walkEntity` handles `item` only when it is a single string or a single non-array object. When a `ListItem` carries repeated `item` triples (a repeated predicate becomes an array in the rebuild — the same mechanics `sameAs` relies on), every entry is skipped: arrays match neither branch.
- **Realistic source:** a real site's JSON-LD with repeated `item` on a `ListItem` (or a spider export that emits one triple per value, exactly how `sameAs` arrays arise) — the crawl export represents it as repeated `http://schema.org/item` rows. Probe evidence at the reviewed head: `item` = `https://cdn.example.net/a` + `https://cdn2.example.net/b` on one `ListItem` yields zero occurrences for either host.
- **Consequence today:** criterion 1 is violated for a reachable input shape: a BreadcrumbList `item` as a string (or nested node) on a foreign host must flag, and here it does not. The very position family the leaf exists to catch passes silently.
- **Criterion hit:** done-criterion 1 (BreadcrumbList `ListItem.item` "as a string or a nested node's identifier or url" — nothing in the criterion restricts this to single-valued items).

### Fix F2 — a typed nested `item` node's identifier/url is counted twice in one flag

- **Defect:** a nested `item` node that itself carries a site-owned type (WebPage and subtypes are the natural case — breadcrumb leaf items are often typed) is counted once through the `ListItem` item-node rule and once again through the generic recursion into the same node, producing duplicate identical entries in `examples` and an inflated `count`.
- **Realistic source:** same probe at the reviewed head: nested `item` node typed `WebPage` with `url https://cdn3.example.net/page` yields two identical `{path: itemListElement.item.url, value}` entries and `count: 2` in one flag — observable in the emitted `schema-values.json` evidence the triage row surfaces verbatim.
- **Consequence today:** wrong evidence content reaches findings.json on a common shape: counts misstate the number of foreign values, and the 5-example window is wasted on duplicates, hiding distinct values. Not a flag-presence error — the flag correctly exists once per host.
- **Criterion hit:** criterion 1's flag-evidence correctness as consumed by the `schema-review` finding; consequence is artifact-level, not classification-level. Judged a Fix, not a Nit: it is wrong output on an ordinary, in-scope input shape, not an edge crafted to be rare.

## Nits

- **N1.** `hostKey` returns null for non-absolute or non-http(s) strings including protocol-relative `//host/path` values; such a value in a checked position passes silently. Deferred: the export almost always carries absolute URLs in these positions, and no realistic producer of a protocol-relative `@id`/`identifier` is traced today. Promotion evidence: a real export row showing `//` in an identifier or url position at a site-owned entity.
- **N2.** Flag ordering inside `flags[]` follows first-occurrence order rather than sorted order; ingest replays it verbatim. Deferred: deterministic for a fixed input (insertion order is stable), so the ingest byte-identical rerun test is unaffected; ordering is cosmetic. Promotion: a criterion or consumer that depends on flag order.

## Verdict

`fix` — F1 blocks (criterion 1 unreachable for a reachable shape); F2 blocks as wrong emitted evidence. Both are small, localized repairs in `walkEntity` with reproduction cases that belong in the leaf's test file under the repair rules.
