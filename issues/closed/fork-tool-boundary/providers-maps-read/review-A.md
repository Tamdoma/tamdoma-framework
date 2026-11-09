# review-A — providers-maps-read check.review

Base: `5468ef7e2a` (AKROGON_BASE). Reviewed head: `6ce5b95936`.

## Evidence cited

- `check wave1-tests: 0` — implementation/check-wave1-tests-1794179029262-1189328.log (68 pass)
- `check maps-read-halts: 0` — implementation/check-maps-read-halts-1794179272358-1368759.log (65 pass)
- `check providers-check: 0` — implementation/check-providers-check-1794179284961-1378397.log (8 pass)
- `check sitemap-reads: 0` — implementation/check-sitemap-reads-1794179272748-1369316.log (3 pass)
- `check provider-discovery: 0` — implementation/check-provider-discovery-1794179278333-1369511.log (136 pass)
- `check satellite-fixture-network: 0` — implementation/check-satellite-fixture-network-1794179305333-1384029.log
- `check satellite-network: 0` — implementation/check-satellite-network-1794179575319-1481940.log (193 pass)
- `check satellite-content: 0` — implementation/check-satellite-content-1794179760579-1746018.log (785 pass)
- `check replay-print-plan: 0` — implementation/check-replay-print-plan-1794179787395-1773633.log (8 pass)
- `akrogon verify` green on `6ce5b95936` (receipt required by the move; ran during implement end).
- Abandoned capture pair `capture-satellite-network-c0edb4bd-*` cleared per protocol in `implementation/cleared-c0edb4bd-059d-40da-9ee5-c207077bd71c.md`; superseding green run recorded.
- Grants audit: `grants: []`, `proofs[]` hold no live bounds; zero covered operations launched this pass; no count lines needed.

## Findings

### F1 (Fix, handed to A) — `implementation/report.md` was never written

Source: the implement pass itself. `implementation/` holds briefs, check logs and the cleared note but no `report.md`. Consequence today: the implement-issue contract ("write `<leaf>/implementation/report.md` with changed files and reasons, commands run with pasted results and artifact paths, each proof result recording the command, the commit it ran on and the result, the base and committed head, known limitations and unverified criteria, folding worker returns into it") is unmet, and the check.review rule "B checks that the implementation report runs the planned tests through the commands `plan.md` names" has no artifact to check. Material to verification — B cannot audit the proof mapping from the branch alone. Criterion: skill contract, leaf record completeness.

### F2 (Fix, handed to A) — plan.md D8 text contradicts the shipped check order

Source: worker-reported deviation folded in by A without recording it. plan.md D8 says "`assertGbpValid` runs before `assertMapsReads` so an invalid GBP `value` … still reports `PROVIDERS_GBP_INVALID`"; `build-providers.ts` `buildProviders` calls `assertMapsReads` first (required by the committed contract tests: a GBP-form violation under a present read reports `PROVIDER_MAPS_READ_INVALID`, a malformed record, before GBP form). `validateProviders` still runs GBP-first. The behavior is correct and test-pinned; only the plan text is stale. Consequence today: the leaf's own record misstates a decided ordering — check.fix's rule says a constraint changing a decision goes under `## Implementation notes`, and none was appended. Criterion: leaf record accuracy / check.fix plan-correction rule. Repair is one dated implementation-notes line in plan.md naming the refined ordering and the test contract that pins it — not a code change.

### F3 (Fix) — `maps_read.observed_at` lost its date-shape validation

Source: A's own schema correction (commit `328e2fb2e5`'s spirit, landed in `6ce5b95936`): removing `"format": "date"` from `$defs.mapsRead.properties.observed_at` in all three schema copies to silence `unknown format "date" ignored` warnings emitted by format-less AJV instances (`generate-sitemap.ts`, `prepare-briefs.ts`, `verify-network.ts`, `finalize-network.ts`, `editorial-direction.ts` compile schemas without `addFormats`). Consequence today: `maps_read` is the only record in these schemas whose `observed_at` accepts arbitrary strings — `"not a date"` passes schema and lands in `providers.json`, while every sibling `observed_at` still enforces `format: "date"` under build-providers' `addFormats` AJV. Criterion: design's record shape ("the date of the read") + criterion 3 ("build validates observations against its schema"). Correct repair keeps the warning fix: a `pattern` of `^\d{4}-\d{2}-\d{2}$` in place of `format`, enforcing the shape in every AJV instance without a formats plugin. Alternative of adding `addFormats` to the five format-less instances widens the leaf's file set.

### Nits

- N1: `evidence/best-tucson-hvac.json` was re-dumped at 2-space indent over a 1-space original (~280-line diff hiding 7 `source_url` changes). Semantic equivalence proven by `satellite-content` 785-pass run; the noise is deferred. Would promote if a merge conflict or review miss traces to it.
- N2: `runCheck` builds the dossier before checking `providers.json` exists — a missing-file check pays a full build halt-first for observations that themselves halt. Current routing still reports the right exit (4 is unreachable only when the build halts, which exit 1 wants surfaced anyway). Would promote if a real run shows confusing ordering.
- N3: The code comment cites "Plan D2/D8" while implementing the opposite of D8's written order; fixed by F2's implementation note. Tracked under F2, no separate work.
- N4: Fixture-network `provider-observations.json` files moved `gbp.value` from `null` to synthetic profile URLs — a data-meaning change beyond what the read record needed; downstream suites green, so deferred. Would promote if a fixture consumer asserts `googleForm` false-path crediting on these files.
- N5: `runCheck`'s `MISSING maps_read <n>` counts observations, not providers; duplicated names inflate n. Schema-invalid obs halt 1 first, so n stays accurate for valid input. Deferred.

## Doc-surface check

`search-providers.md` step 6 verified against `cdp-core.mjs` L761-763 (`context.mode` on `browser_already_running` is real) and D7 text; SKILL.md step 2 exit routing verified against `runCheck` (0/1/3/4 verdict strings match); quickref halt table and `build-providers-file.md` halt list match emitted codes; no personal-browser tool named in any instruction (R3 holds). `PROVIDER_MAPS_READ_FAILED` is correctly described as the read procedure's own halt, not a script code.

## AREA.md check

No AREA.md in the reviewed diff — no listing command needed.

## Lessons

One pending lesson line planned by A (`map-first sourcing` mechanism: GBP rating source_urls bound to the Maps read URL) — being recorded under `learnings/` this pass per the plan's own "left uncommitted" note.

## Verdict

`fix` — F1 blocks B's mandated report audit; F2 is an A-owned record correction; F3 is a small schema repair B can land. All three carry named repair routes; nothing here disputes the contract tests or the D1–D7 behavior, which verify green.

## check.fix round 2 (merge attempt 42e30a7b repair)

The merge B attempt went red on two units. Findings and repair:

- M1 `B-F3: a three-handoff copy repair ...` (merge-b unit 1, leaf-caused, REPAIRED): my sourced-profile fixture change moved google bindings onto the google_form credit path, which requires a link to the provider's google_business_profile value. The `normalizeRecordedAttribution` helper still normalized to host credit, so recorded claim runs died at CLAIM_BINDING_WRONG_PROVIDER before reaching the mocked session refusal the test asserts. Repaired the helper to emit the contract's shared Source line (`Source: [Name](gbp), YYYY-MM-DD`) for each provider whose rating/count prints on the page — the only credit form that also covers table rows, where the link scanner never sees anchors. Host text kept so fact bindings still credit by host name. Commit 1b2e102296, Test-Change trailer citing the test path and the merge-red cause. Expected stderr unchanged (UNEXPECTED_PAID_LAUNCH reached again, not rewritten).
- M2 `no network attempts during build` (merge-b unit 2, no identified cause): cleared as inconsistent — the remote-image negative suite wraps an inner build inside proxy-control and asserts the inner run fails; the flagged CONNECT line is the assertion input, and the suite exits 0. Logged via `check merge-remote-image-repro: 0`. Not a leaf cause; no repair needed.

Receipts: `check merge-recorder-repro: 0` (7/7, last run post-fix), `check merge-recorder-suite: 0` (16/16 across both recorder files), `check merge-fixture-network: 0` (contract/boundary/negative/pools/rendered-pairs all PASS). `akrogon verify` green on 1b2e102296c5411922dc535bbc85c0c6816f9884.

One latent scanner limitation noted for the record, not repaired (no leaf scope): table-cell links never register in pageLinkSpans because a table cell's state.src is the whole row line, so span.src === token.content never matches — links in cells surface as RAW_URL_IN_TEXT. The shared-line credit form sidesteps this by covering the whole page.

## check.fix round 3 (check.repair B: M3 report handoff)

B handed M3 — the missing post-red-merge report entry — to A under the existing-runner recording exception. No code or test changes were requested or made.

Done: appended "Merge-red repair (attempt 42e30a7b-...)" to `implementation/report.md` carrying the rejected verify run `cddc60b1-b7bb-4b7a-bf60-82dacae2dae9` (receipt `bun run framework:verify` exit 1), attempt id, base `bfcf2bbdde`, rejected head `a8983604fb`, the exact red reproducer and its log, repair commit `1b2e102296`, all rerun commands with green logs, B's final-head 16-case proof (`recheck2-recorder-current`), and M2's withdrawal as expected negative-control output with its evidence logs. No refresh/rebase occurred — repair sits directly on the rejected head.

Head unchanged: `1b2e102296c5411922dc535bbc85c0c6816f9884`. Worktree clean. Verify receipt already green on this head (no new commit to re-verify).
