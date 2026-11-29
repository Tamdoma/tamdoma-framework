# Review A: pagespeed-cause (check.review, initial round)

## Base and head

- Base: `3349fa3e73` (origin/main at the implement refresh; merge-base of HEAD and origin/main confirmed identical at review time)
- Reviewed head: `27be2937ed0efe04a40d47e4fb8f620745fae77c` — commits `25d26013e9` (red-first tests), `68f67ecbb3` (U1), `3ce3582308` (U2), `fbe1662d23` (U3), `c70dc39d0c` (test lint repair), `27be2937ed` (lesson)
- Blind review: B's review file was not read; no contact with the peer.

## Verification evidence read

- `implementation/report.md` — mode, base, worker validation, commands, per-criterion proof.
- `implementation/check-impl-c1-collect-urls-rerun-1795885884317-1292289.log` — exit 0, 43 pass / 0 fail on the final test text (the test file's only post-green change is `c70dc39d0c`, and this run postdates it).
- `implementation/check-impl-c2-rank-samples-1795885662926-1214035.log` — exit 0, 23 pass / 0 fail; `rank-pagespeed.test.ts` unchanged since this run, so it proves the current cases.
- `implementation/check-impl-c3-ingest-guard-1795885667742-1214527.log` — exit 0, 12 pass / 0 fail; same reasoning.
- `implementation/check-cheap-1795885991421-1323709.log` — zero `(fail)` lines, `verify leaf 27be2937ed…: green` printed by the verify run on the reviewed head itself.
- Plan's red-before evidence spot-checked: `check-plan-c1-collect-urls-red` shows 41 pass / 2 fail with both new tests red for missing behavior; `check-plan-c2-rank-samples-red` shows 21 pass / 2 fail; violation logs C1-V1 (cap removed, 4th URL over the cap) and C2-V4/V5 present and red as the plan records; green controls present for both proofs. No rerun needed: evidence is complete and consistent with the file states I can reproduce from the diff.
- `akrogon verify` green receipt exists on the reviewed head; `checks` failed nowhere in the kept logs. No covered/paid operation exists in this leaf (n 0, m 0), so no grant comparison applies.

## Judgment against brief, design and plan

### Criterion 1 — collect item URLs

`parsePsiMeasured` derives URLs from `details.items[].url` via `new URL` (origin+pathname, fragment and query dropped), dedupes after stripping in first-seen order, caps via `urls.slice(0, 3)`, omits the key when empty — D2 exactly. Derivation inside the `.map` before sort/slice means URLs are computed for all candidates but only kept opportunities carry them; the test asserts the exact expected list (gtag/js, gtm.js, fbevents.js; lens.tamdoma.ai over the cap) and the planted `?dup=1#frag` duplicate collapses. The criterion scenario passes on the final head. The `new URL(item.url)` call can throw on a malformed URL string; traced source: Lighthouse item URLs come from network records, which are absolute URLs by construction, so no realistic input reaches the throw — not even a Nit.

### Criterion 2 — rank sample spread

`attachLcpSpread` matches D3–D6: guarded `existsSync` read (old folders rank unchanged — verified by the fixture test asserting zero `lcp_spread` keys across all slots with measuredSlots > 0), parse through the existing validated parser, spread attach measured-slots-only, bands via the same `bandFor`/`rules.metrics.LCP` the slot itself uses, opportunities copied only when bands differ, pick restricted to counted measured attempts. The pick semantics match `spreadOfSamples` exactly (`!attempt.counted || attempt.slot.status !== 'measured'` — same condition, verified in shared.ts lines 364–384). The two-band fixture's hand-computed spread (2400/4200/4800 counted) matches production semantics; the 9000 ms uncounted attempt with its marker id proves the exclusion. `banded.slowest_sample_opportunities = slowest.opportunities` is a shared reference, but nothing mutates either object and the value is serialized immediately — the verbatim-copy requirement holds in every observable. No defect.

### Criterion 3 — ingest guard

Ingest copies the slot whole (`result: slot`); the guard test asserts `lcp_spread`, `slowest_sample_opportunities` and item `urls` verbatim at the CLI boundary over the real ingest path. Green before and after, as the brief predicts. No edit to ingest was needed and none was made (D7).

### Criterion 4 — triage rules

Independent line-by-line check of rows 151–153 against the brief's four rules:

1. Element-naming — present verbatim on the poor and needs_improvement rows (grep count 2 confirmed): file named only when the LCP element's `lcp_diagnosis` snippet is found in a component the failing route renders, otherwise the element. Matches the brief.
2. Unstable — present on all three rows (count 3): different low/high bands ⇒ unstable, finding names `slowest_sample_opportunities` opportunities and URLs as seen on slow samples. Matches the brief; the added clarifying clause "the kept sample's numbers are not the evidence" is consistent, not a contradiction.
3. Candidate cause — present on the poor row only (count 1), and the opportunity filter (`metricSavings.LCP` number) means the on-row premise (LCP savings on a poor slot) holds for every opportunity the data can carry. Matches the brief.
4. Cross-run — present verbatim on all three rows: never a regression/improvement/change attribution, both runs stated with collection times, side-by-side same-time confirmation. Matches the brief, including design pitfall 4 (the real regression is not unsaid — both values and times stay).

Severity/When/Fixability cells are byte-identical to base; banding still keys on the metric's own `band`; low/high bands feed nothing but the unstable rule. The brief's criterion text is satisfied on the page as written. Whether a model follows the rules is the stated-unproven model choice, not mine to prove.

### Exclusions and negatives

Confirmed unedited per the plan's Negative section: `ingest-spider-findings.ts`, triage Process steps, `spider-findings-ingest.md` (its generic pagespeed shape line remains true — measured values still carry `band`/`source`), `consumer-design-notes.md`, blueprints, the top-5 cap, the median projection. No `prior_audit_path` work. No AREA.md in the diff (none exists under `test-audit-technical-seo` or `integrations/pagespeed`), so no AREA check applies. No migration, no paid call, no live traffic.

### Test quality and report conformance

Tests run at real boundaries: the collect CLI path over the recorded PSI fixture, `runScript` CLI for rank, `runIngest` CLI for ingest — no mocking of the unit under test. No assertion matches model-written text. The implement-time test repair (`audit?.` → `audit!`) does not weaken any assertion and was rerun green (`impl-c1-collect-urls-rerun`). The first `verify` red (biome lint on the test) was diagnosed as leaf-caused and fixed at its cause; the rerun green on the committed head is in evidence. The report carries no material gap. `Test-Change:` trailer judgment is B's. The lesson commit is not review input.

## Findings

None. No Fix, no Nit.

## Verdict

`ready` — every done-criterion proven mechanically or read green on the reviewed head; decisions D1–D9 implemented as locked; exclusions honored; evidence complete.
