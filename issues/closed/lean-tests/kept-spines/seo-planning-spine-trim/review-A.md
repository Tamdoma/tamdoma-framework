# Review A: seo-planning-spine-trim (initial, check.review)

Base: 4726897681 (rebased head carrying P1/P2/P3). Reviewed head: 11e9d23c34 (single squashed commit, 235 paths, tree ae5bd2ff — verify receipt reused on the identical tree).

## Verification evidence (independent of the report)

- T2 pairing re-verified from the junit XMLs: before 206 / after 146 / kept 135 / dropped 71 / added 11 — exact match with t2-ledger.md; zero failures or skips in either run.
- T1 mechanism independently confirmed: mutated one volume in phrases/buffalo/run/phrases.yaml in place, full spine run went 145 pass / 1 fail, file restored byte-exact (git diff clean).
- Cross-leaf readers run live on the reviewed head, all green: keyword-intent + projection-builder + pretool-personal-browser + capture-bench-flags + trust-facts + business-facts-check (117 pass / 0 fail), page-identity + business-record-lane (50 pass / 0 fail), emit-site-chrome (5 pass), test-audit-live-site suite (77 pass / 0 fail), meta-row-edits (10 pass), validate-handoff-schema (323 pass).
- T4 diff re-run: empty over scripts/ and every byte-protected input path from plan D11 class 5. Wireframes-run `deliverables` diffs are confined to the evidence payload trees, which are not inside the protected `architecture/wireframes/<case>/**` glob — consistent with the plan's protected list.
- T5 audit re-run: 26 meta.json files; the 7 service-answer capture metas carry `command`+date+revision and no model (DataForSEO answers) exactly as report-listed; wireframes/buffalo/meta.json carries model in parent_pin — report accurate.
- Scope: zero files outside the owned set; package.json untouched; no new test files; validate-inputs is the first describe in the file and runs real validators (spot-read).
- Every plan-kept tag from D1–D9 is present in the trimmed spine — with one exception, see Fix F1.
- 512 KB scan: exactly locations-ads-us.json over the line, as reported.

## Fix

### F1 — [wf-a2] dropped whole against the locked plan, with a justification the facts contradict

Plan D6 records, verbatim: "`[wf-a2] gate AREA_SECTION_MISSING` — hmm, distinct finding code: KEEP. Correction: stays; drop only its second arm's duplication." The implementation dropped the entire case. The report's deviation list calls this "wf-a2 dropped per plan", which is not what the plan says. The ledger justifies it with "two-office area behavior covered by wf-c13/wf-a1" — fact-checked: wf-c13 exercises prohibited_sections/required_topics override keys, not local-area sections; wf-a1 asserts the positive single-topic mapping, not the refusal. In the trimmed spine `AREA_SECTION_MISSING` appears nowhere: zero spine coverage of a distinct gate refusal verdict that plan D6 explicitly locked as kept.

Realistic source: the wireframe pipeline's own authoring flow — an operator edits a sidecar and drops a local-area section, or a regression in assemble stops propagating stem sidecar sections into the gate input. The unit fixture tests in arch-create-wireframe/test/section-traceability bypass the assembly wiring, so only the spine-level case catches an integration regression there. Consequence today: such a regression ships green through the selftest. Criterion hit: T1 — a deliberately broken copy (sidecar local-area section removed) no longer turns red anywhere in the spine, and the plan's locked keep list is unmet. Repair is small: the helpers (twoAreaSet, wireTwoAreaSet, editYaml, wfPaths, gateRun) all survive in the file; restoring the refusal arm is a few lines in the existing stage-6 describe.

## Nits

- N1 — locations-ads-us.json: plan D11 class 3 prescribes an output-neutral trim attempt before falling back to the exception report; the report instead calls it byte-protected capture input, which is inaccurate (only capture-phrases.ts — not capture-seo-planning.ts — reads it among capture scripts). The outcome (reported exception with waiting readers business-record-lane and trust-facts) is legitimate under the shared fixture rule, so this stays a Nit. Promoting evidence: none expected unless a reader set shrinks.
- N2 — Evidence thinness for T1/T3: the plant table and deletion-batch results are recorded as narrative (fail counts, error codes) without kept red-output excerpts or run-check capture logs, and the deletion run records no per-reader before/after pass counts. This review re-verified the mechanism live (see above), so the outcome is proven; the record itself is thinner than plan D12's "cited run-check log" wording. Deferred because re-running is cheap and the live re-verification exists.
- N3 — [seo-c4] kept in reduced form (output-absence arm) although plan D7 drops the case as R-TEXT; ledgered and conservative (extra coverage), not a defect.

## Docs

No documented behavior changed: the leaf edits one test file and two fixture folders; both fixture READMEs are owned and were corrected in place (verified present in the diff). No AREA.md exists in the owned paths. `docs/reference-index.md` untouched as planned.

## Verdict: fix
