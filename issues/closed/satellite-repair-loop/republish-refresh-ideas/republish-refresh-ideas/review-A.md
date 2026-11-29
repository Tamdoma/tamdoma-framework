# Review A: republish-refresh-ideas

check.review, slot A, 2026-11-28. Base `1ff8da8f28`, reviewed head `940fff64c2` (4 leaf commits: tests `8edf0b2576`, test correction `8435e621dd`, product `fa434b1511`, docs `940fff64c2`). Blind review — B's not read.

## Verification evidence

- Criterion proofs green on the pre-rebase head `fb1952bc27` (inputs unchanged by the rebase, verified: upstream `b111a972c6..1ff8da8f28` touches nothing in the proofs' dependency closure): `check republish-criteria: 0` (25 pass 0 fail) `implementation/check-republish-criteria-1795905140218-2692913.log`; `check prep-refresh-accepts: 0` (64 pass 0 fail) `implementation/check-prep-refresh-accepts-1795905152852-2694331.log`.
- `akrogon verify` receipt: `verify leaf 940fff64c217c120206add7ea8b59c0d38843990: green` — setup 0, cheap 0 (`check-setup-1795905183175-2697997.log`, `check-cheap-1795905218501-2697997.log`).
- Proofs ran through the commands plan.md names; the planned tests run unfiltered and unchanged except A's one expectation correction (`no-page` variant slug), which carries its cited evidence — the fixture's shared artifact root, demonstrated by the worker's full-run red with an empty halt message and green isolated run — and its `Test-Change:` trailer.

## Diff review against plan, brief, design

1. republish.ts matches plan D1-D6: input-only validation first (blank angle, within-invocation duplicate), artifact validation and `pageBodySha256` hashing ahead of the lock, duplicate-pending detection inside the locked mutate callback against the locked ledger (never the pre-read), `appendCycleIdeas` on append with outcome `already_open` and no extra phase-log row, ideas carried on created entries for open/new/add, `suggestions_sha256` unchanged, `deployedEntryPlacement` untouched. Non-null `entry!` is unreachable-null by construction: any path reaching those branches with snapshot null is halted by `deployedEntryPlacement`'s `REPUBLISH_BASELINE_MISSING` inside mutate; verified, not a defect.
2. CLI: strict pair parsing, `MISSING_INPUT` for malformed structure and unknown tokens, `MISSING_CONFIRM` kept, report carries refresh count. No consumer parses the republish stdout beyond the existing tests (grep of `.claude` confirms).
3. Idea shape matches the ledger schema (`angle`/`rationale` required strings, 64-hex hash); `idea_id` format `refresh-<slug>-<8hex>` per plan.
4. The hash source is byte-for-byte the consumer's: same `pageBodySha256` on the same file path (`<networkArtifactRoot>/<siteId>/04-content/pages/<slug>.md`), and the C2 test proves agreement end-to-end through the real `runPrep` — the idea stays `pending`, the `review_only` unit emits, the brief carries the angle.
5. Halts before any ledger write are byte-verified in the tests for all four codes; the mutation halts inside mutate precede `writeJsonAtomic` structurally.
6. No-pairs behavior: the 17 pre-existing tests pass unchanged, including the write-free `already_open` byte comparison.
7. Docs: runbook line 42 no longer claims `no ideas`; the new Rework row names the full route (optional recorded-network citations and topic-facts refresh, republish with refresh, plain entry with no `--at`) and states the angle adds no facts, satisfying criterion 5 on my read; SKILL.md frontmatter, Input and step 3 document the pairs and the four halt codes accurately against the implementation. No other doc claims republish behavior (`idea-less`/`no ideas` grep: only the corrected in-code comment and unrelated uses remain).
8. No AREA.md in the diff. No lessons touched. No model-choice criteria in this leaf (all mechanical). No paid operations.
9. Test quality: the new tests assert at the real boundary (library + real CLI spawn), byte-compare ledgers, validate against the schema, and each negative case asserts the named code plus ledger immutability. The deliberate-break demonstration for hash agreement is the mechanism of the C2 test itself (a raw-file hash would flip the idea to SOURCE_CHANGED and vanish the unit). No test mocks the unit under test.

## Findings

No Fixes. No Nits worth deferring: the U1-reported race (entry closing between pre-read and lock) resolves correctly — when the snapshot exists the mutation reopens the entry carrying the ideas, and `REPUBLISH_BASELINE_MISSING` is the accurate halt when it does not; this is correct behavior, not a defect.

## Verdict

ready
