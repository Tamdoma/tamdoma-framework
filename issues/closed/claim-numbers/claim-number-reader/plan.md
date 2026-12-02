# Plan: claim-number-reader

Slot A, plan.synthesis, 2026-12-01. Bug fix under standing design: proof is the leaf's own cases in the existing test file at the real boundary (`assertClaimBindings`), each discriminating case failing on base. No model call, no outside call, no new machinery, no paid runs. `akrogon status` shows no `Missing:` lines; the declared env names are not needed by any proof command.

## Read-first

- `docs/reference-index.md` (grounding index), `.claude/skills/AREA.md`, `.claude/guides/testing.md` — opened; no number-format guidance exists in any doc
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — the six scan sites: `resolveBinding` fact scan (860), `dossierNumberSet` (1047), `rankingCategoryTotals` of-scan (1063), `categoryTotalOwners` (1083), `maskCategoryTotalFigures` reviewText scan (1143), `printedNumbers` (1177)
- `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` — `PHOENIX_GEO`/`binding()`/`assertCode`/`assertPass` helpers (~880–1010), the `inline-claim-credit` describe with the shared-Source-line credit pattern
- `issues/chart/ownerless-reports/forks/leaf-scope.md` — the locked Q1 decision and its correction
- `learnings/LESSONS.md` — applicable lessons: `bun test <path>` needs a `./` prefix (2026-09-13); leaf artifacts are written to the registered checkout's `issues/` tree, never the worktree (2026-09-13)
- Report #953 (`gh` view): production failure shape — the scan split "$1,800" into 1 and 800 on both sides

## Probed base behavior (evidence for the plan, free local runs)

- Page prints "$1,800", fact "$1,800", binding + shared `Source:` credit: **passes today** — fragments 1/800 exist on both sides and coverage is fragment-indifferent. The positive criterion-1 scenario therefore cannot be red at base; the discriminating red evidence is the unbound exact-message probe below.
- Unbound print "$1,800" against the "$1,800" fact: throws `CLAIM_BINDING_MISSING: 1` at base (must be `: 1800` post-fix).
- Print "$1800" unbound against the "$1,800" fact: passes silently at base (must throw post-fix).
- Unbound print "$1,900" against the "$1,800" fact: throws `CLAIM_BINDING_MISSING: 1` at base — the fragment collision the criterion-4 author observed. Post-fix it passes silently: 1900 is not a dossier number and coverage iterates printed dossier figures only.
- Regex arrangements: the brief's `\d{1,3}(?:,\d{3})+(?!\d)(?:\.\d+)?` and the correction's trailing-`(?!\d)` arrangement are observably identical on every probed input ("1,800", "12,500.5", "1,8000" → [1, 8000], "1, 2", "in 2026, patients", "1,234,5678" → [1,234, 5678], "2026,500" → [2026, 500], "123,456"). `matchAll` on a shared module-level global regex is safe: it clones internally, `lastIndex` stays 0, repeated scans are independent.

## Decisions

- D1. One module-level number reader in `content-weaver-contract.ts`: `NUMBER_PATTERN_SOURCE = \d{1,3}(?:,\d{3})+(?!\d)(?:\.\d+)?|\d+(?:\.\d+)?` (the brief's verbatim arrangement, grouped alternative first; observably identical to the correction's arrangement, probe recorded above — the correction's "ends with (?!\d)" requirement is satisfied either way, so no locked decision is touched), `NUMBER_PATTERN = new RegExp(NUMBER_PATTERN_SOURCE, "g")`, and `readNumbers(text)` returning `{ raw, index, digits, value }` per match where `digits` is `raw` with commas removed and `value` is `Number(digits)`. Module-level, unexported: the design's proof boundary is the contract functions, and nothing outside this file consumes the reader.
- D2. All six sites consume the one reader: the three `fact.claim.matchAll` scans take `.value`; `printedNumbers` keeps its letter-adjacency filter on the raw text offsets and pushes `digits` (comma-stripped, per the design's `Number("1,800")` NaN rationale); `maskCategoryTotalFigures` iterates `readNumbers` using `index` and `raw.length` for its blank ranges and `.value` for the total comparison; the of-scan regex is built from the shared source fragment as `of\s+(?:the\s+)?(${NUMBER_PATTERN_SOURCE})`, keeping its `of (the)` prefix, and strips commas before `Number`. No inline `\d+(?:\.\d+)?` scan literal survives anywhere in the file.
- D3. Error messages name the comma-stripped digits (`CLAIM_BINDING_MISSING: 1800`, not `1,800`), a direct consequence of the locked comma-strip decision; recorded so review does not read the message form as a defect.
- D4. Criterion-4 conflict resolution (design wins, note for review): the literal criterion-4 scenario — a page printing only "$1,900" against a "$1,800" fact — cannot fail `claim_binding_missing` post-fix under correct semantics, because 1900 is not a dossier number and `assertNumberCoverage` iterates printed dossier figures only. The pre-fix failure on that scenario is the fragment-collision artifact (1 colliding across prices), probed above, not a real guard the fix weakens. The only non-vacuous construction satisfying the criterion's words is the page printing "$1,900" **and** the dossier's real price "$1,800" unbound, which fails `CLAIM_BINDING_MISSING: 1800` post-fix — the guard fires on the real comma-grouped dossier figure, so no protection is weakened. The conflict between the brief's literal demand and the locked reader-only design is recorded here for review; planning continues with the satisfiable construction.
- D5. Masking-path consistency (the of-scan and mask scan, two of the six sites, are unreachable by the criterion cases) is proven by one synthetic behavioral case (comma category total, owner unnamed → exempt) plus one structural case asserting the contract source carries no inline `\d+(?:\.\d+)?` scan literal outside the shared reader — the structural case kills every missed-site or duplicated-pattern violation at the exact line.
- D6. Test placement: all new cases extend `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` under one `claim-number-reader` describe, reusing the file's `binding()`/`assertCode`/`assertPass` helper shape with a small inline `$1,800`-fact geography mirroring `PHOENIX_GEO`. The test-file commit carries the `Test-Change:` trailer for adding cases to an existing test file.

## Implementation notes

- 2026-12-01 (check.fix round 2, B's repeated F1): the round-1 account of base behavior was factually wrong, corrected here. B is right that fact fragments 1/800 and price fragments 1/900 share the fragment 1, so the wrong-price-only page did fail at base. The round-1 probe ran under the comma-join mutation, which reads groups atomically, not fragment reading — a probe artifact. Fresh probes on the true base product file show the sharper fact: the base artifact is price-indifferent. `Peel Co lists a chemical peel at $1,900.` fails `CLAIM_BINDING_MISSING: 1` at base AND `Peel Co lists a chemical peel at $1,800.` — the correct price — fails `CLAIM_BINDING_MISSING: 1` identically, because the fragment collision cannot distinguish right from wrong. So the base failure the criterion names never detected a wrong price; it rejected every comma-shaped same-provider print alike, right or wrong. Retaining it is not a option: it is exactly the bug this leaf exists to remove. At head the contrast inverts correctly: the correct price unbound fails `CLAIM_BINDING_MISSING: 1800` (the real guard), the wrong price unbound passes (1900 is not a dossier number), and the wrong price with the fact bound and credited passes. Rejecting the same-provider wrong print post-fix is impossible within the locked scope, from three independent angles: (a) with empty bindings it requires retaining fragment noise — the bug itself; (b) with a binding it requires making `covered()` value-aware; (c) without either it requires removing the dossier-membership gate in `assertNumberCoverage`, changing behavior for every number on every page — all three are value-comparison machinery or contract rewrites, exactly what the design excludes by name ("no new machinery", "a wrong value printed without the comma shape is outside this leaf", the three-to-four rejection). This is a genuine brief-versus-design conflict no leaf-internal construction resolves: the criterion's literal demand is satisfiable only by machinery the locked design forbids. Per the design-wins rule the design-consistent outcomes are the implemented behavior, the criterion-4 test encodes them on B's exact same-provider construction, and the conflict is surfaced here for a scope decision: either criterion 4 is reinterpreted as what the design already delivers (comma-grouped prints can no longer smuggle wrong values through fragment noise, and the true dossier figure is guarded exactly), or the detection machinery belongs to a different leaf that redefines the check's value semantics. Review judges.

- 2026-12-01 (operator scope decision, resolving the conflict): the operator revised criterion 4 — keep this leaf limited to normalization. The criterion now reads: a page printing the dossier's "$1,800" with no claim binding fails `claim_binding_missing` on the normalized value 1800; a page printing only "$1,900" against a "$1,800" fact is outside this coverage check — this leaf does not validate price mismatches (mismatch validation is consulted out to a separate leaf, `claim-number-reader-1`). The implemented behavior and the criterion-4 test already encode exactly these outcomes: no product or assertion change was needed, only the test comment now cites the operator decision. The impossibility analysis from the round below stands as the record of why the original literal demand could not coexist with the locked design: rejecting the same-provider wrong print post-fix requires one of three forbidden changes (retaining fragment noise — the bug itself, since at base BOTH `$1,900` and the correct `$1,800` failed identically with `CLAIM_BINDING_MISSING: 1` — value-aware `covered()`, or removing the dossier-membership gate for every number on every page), each value-comparison machinery the design excludes.

## Criterion proofs

Each done-criterion, its proving observation, size and rerun trigger. The single command for every criterion runs through `akrogon run-check --name content-weaver-contract -- bun test --isolate ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` from the worktree root (history: ~240ms green runs; size: seconds). Rerun trigger: any change in `content-weaver-contract.ts` or the test file. No other runner is needed: the file is the leaf's own test file at the real boundary, and the brief names no repo-wide check. No paid run exists in this leaf, so no paid budget applies.

Recorded planning evidence (all logs under `implementation/` in the leaf folder):

- Base red, all five discriminating tests failing exactly as planned (`check content-weaver-contract-base-red: 1`, check-content-weaver-contract-base-red-1796139596401-2231988.log): crit 1 red on the unbound plain-print probe (silent pass at base) and the exact-message comma probe (`: 1`, not `: 1800`); crit 2 red on both direction probes; crit 3 red on the "12,500.5" message (`: 12`); crit 4 red on the exact message (`: 1` — the fragment of the "$1,900" print, the production artifact); the structural test red on the six inline literals. The masking behavioral case passes at base as predicted (consistent-old masking), so it carries no base-red evidence; its red evidence is the M4 mutant below. The three unchanged regression pins ("1, 2", "in 2026, patients", "1,8000") pass at base by construction — recorded in the plan; their red evidence is the mutant demonstrations.
- Scratch green (`check content-weaver-contract-scratch-green: 0`, check-content-weaver-contract-scratch-green-1796139666175-2252952.log): all 95 tests pass under the correct scratch implementation, proving the tests are well-formed. The scratch implementation was fully discarded before the test commit.
- Mutant M1, no `(?!\d)` lookahead (`check cnr-mutant-m1-no-lookahead: 1`, check-cnr-mutant-m1-no-lookahead-1796139679619-2254795.log): the crit-3 pins test fails — the "1,8000" pin catches naive grouping (reads [1800, 0], both invisible, silent pass where `: 8000` is required).
- Mutant M3, comma-space-tolerant groups (`check cnr-mutant-m3-comma-space: 1`, check-cnr-mutant-m3-comma-space-1796139701923-2256291.log): the crit-3 pins test fails — the "1, 2" pin catches list merging (merged token reads NaN, silent pass where `: 1` is required).
- Mutant M4, of-scan diverges with its own inline plain capture (`check cnr-mutant-m4-ofscan-divergence: 1`, check-cnr-mutant-m4-ofscan-divergence-1796139709278-2256957.log): the masking consistency test and the structural test both fail — the missed-site violation is caught by behavior and by structure.

### C1 — comma-grouped price binds, printed value read as 1800

Observation: a dossier fact whose claim holds "$1,800", a page printing "$1,800" with the fact binding and shared `Source:` credit passes `assertClaimBindings`; the read value 1800 is proven by the unbound probes: the unbound comma print throws exactly `CLAIM_BINDING_MISSING: 1800` (base: `: 1`), and the unbound plain print "$1800" against the comma claim throws `CLAIM_BINDING_MISSING: 1800` (base: silent pass, fragments 1/800 invisible).
Test: `claim-number-reader` › positive + negative probes.
Red at base: the exact-message assertions fail — base throws `CLAIM_BINDING_MISSING: 1` and passes silently, respectively. The positive pass assertion cannot be red at base (probed: fragments pass the literal scenario); the value-reading assertions carry the discriminating red evidence.
Condition trace: "with a claim binding to it pass claim binding" — violations: commas never stripped (`Number("1,800")` NaN — coverage silently vacuous, caught only by the exact-message negative probes, which is why they exist); grouped alternative missing entirely (= base state, red without edit); plain fallback missing (mutant M2, red demonstration recorded in Checked conditions).

### C2 — comma and plain forms read as the same value 1800

Observation, both directions: (a) claim "$1,800" + page "1800" unbound → `CLAIM_BINDING_MISSING: 1800` (base: silent pass); bound + credit → passes. (b) claim "$1800" + page "1,800" unbound → `CLAIM_BINDING_MISSING: 1800` (base: `: 1`); bound + credit → passes.
Test: `claim-number-reader` › both directions, each with the discriminating unbound probe and the positive bound pass.
Red at base: both probes fail on base as recorded in C1's probe evidence; the bound positive for direction (b) passes at base unchanged (fragment-indifferent), direction (a) passes vacuously — traced, non-discriminating; the probes carry the red evidence.

### C3 — regression pins: "1, 2", "in 2026, patients", "12,500.5", "1,8000"

Observations, each as the exact unbound-probe message:
- "12,500.5": dossier fact "Costs 12,500.5 units", page prints "12,500.5" unbound → `CLAIM_BINDING_MISSING: 12500.5` (base: `: 12`) — discriminating, red at base.
- "1,8000": dossier figure 8000, page prints "1,8000" unbound → `CLAIM_BINDING_MISSING: 8000` — passes at base identically (non-discriminating pin: [1, 8000] both before and after). Violation case: naive grouped reader without `(?!\d)` reads [1800, 0], both invisible → silent pass → test red. Mutant demonstration recorded in Checked conditions.
- "1, 2": dossier figures 1 and 2, page prints "1, 2" unbound → `CLAIM_BINDING_MISSING: 1` — passes at base identically. Violation case: comma-space-grouping mutant merges the list into one token → silent pass → test red. Mutant demonstration recorded.
- "in 2026, patients": dossier figure 2026, page prints "in 2026, patients" unbound → `CLAIM_BINDING_MISSING: 2026` — passes at base identically. Violation case: open-ended-group mutant (`*` for `+` or unguarded `,\d{3}` continuation) fragments 2026 into 202 + 6 → silent pass → test red. Mutant demonstration recorded.
Red at base: the test is red through the "12,500.5" assertions; the three unchanged pins cannot be red at base by construction — recorded here transparently, their red evidence is the mutant demonstrations.

### C4 — wrong comma price still fails on the dossier figure

Observation (per D4): the page prints "$1,900" and the dossier's real price "$1,800" unbound → `CLAIM_BINDING_MISSING: 1800` post-fix. At base the identical body throws `CLAIM_BINDING_MISSING: 1` — the fragment "1" of the "$1,900" print itself, the production artifact. The exact-message assertion is discriminating and red at base.
Test: `claim-number-reader` › the mixed-price body, exact message assertion.

## Checked conditions

Each decision traced against the conditions its criterion states; violations get cases shown red, run in the same process against the test command. All runs through `akrogon run-check`, logs under the leaf folder. Base-red runs execute on the unmodified base; mutant demonstrations edit the contract in the worktree after a scratch implementation of the correct reader, then discard all contract edits before the test commit.

- C1/C2, D2 comma strip: violation `Number(raw)` without stripping — caught by the exact-message negative probes (positive passes vacuously under NaN collapse). Red evidence: base-red runs of the probes double as this demonstration, since base never strips (no grouping exists); additionally the scratch-implementation mutant without stripping is run and recorded.
- C1/C2, D1 grouped-before-plain alternation: violation — plain first or grouped missing (= base): the probes are red at base without any edit.
- C3 "1,8000", D1 `(?!\d)` guard: mutant M1 — grouped alternative without the lookahead — run on the scratch implementation; the pin case must fail.
- C3 "in 2026, patients", D1 strict `\d{1,3}` lead: traced reason no mutant can break this pin alone — every comma-grouped alternative requires a comma after the leading digits, so a four-digit year never enters the grouped alternative and always falls to the plain run whole; the `(?:,\d{3})*` star variant was designed and rejected before running because the plain fallback still reads "2026" whole. The two violations that could drop the year (a missing plain fallback, a capped digit run) both break every positive case in crits 1-2 as well, which the base-red and no-strip evidence already covers. Recorded as a traced-reason pin; the case stays as the criterion's written value pin.
- C3 "1, 2", D1 no comma-space merging: mutant M3 — comma-space-tolerant group `\d{1,3}(?:,\s?\d+)+` — merges the list; the pin case must fail.
- C3 "12,500.5", D1 decimal clause placement: red at base without edit (`: 12`); no further mutant needed.
- D5 masking sites: mutant M4 — scratch implementation with the of-scan keeping its own plain `\d+(?:\.\d+)?` capture (missed-site violation) — the comma-total case must fail. The structural source case fails on any missed site or duplicated inline scan literal without further mutants.
- D2 printedNumbers comma-strip: the C1 exact-message probe fails if strips are missing anywhere in the printed chain; no separate mutant.

## Scratch-implementation validation

Executed as planned: correct reader scratch-implemented, full command green (log above), three mutants applied in turn with red evidence recorded, then the contract file fully restored (`git checkout --`). The test commit `bf37f97f60` contains only the test file with the `Test-Change:` trailer; `git status` confirms no product code in it.

## Waves

One unit, one owned surface (the contract file; the test file is A's own at planning). Every wave holds exactly one unit → **serial-solo**: implement-issue's rule has A implement the plan itself with no workers.

- U1 `number-reader`: `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` (D1, D2). Targeted proof: the planned test command. No shared test resource, no prerequisites.

## Tests to write (before any product code, on the leaf branch)

All in `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts`, one `describe("claim-number-reader")` block:

1. C1: positive "$1,800"/"$1,800" binding pass with `Source:` credit; unbound comma print exact `: 1800`; unbound plain print against comma claim exact `: 1800`.
2. C2: direction (a) bound positive + unbound probe; direction (b) bound positive + unbound probe.
3. C3: four pins as exact unbound-probe messages: "12,500.5" → `: 12500.5`; "1,8000" → `: 8000` (dossier figure 8000); "1, 2" → `: 1` (dossier figures 1, 2); "in 2026, patients" → `: 2026` (dossier figure 2026).
4. C4: mixed-price body prints "$1,900" and unbound "$1,800" → exact `: 1800`.
5. D5 behavioral: dossier with criterion carrying "of 1,024", a provider owning review count 1024 unnamed in the sentence; body "The guide covers care of 1,024 patients." → passes (masked exemption consistent across of-scan, mask scan, printedNumbers).
6. D5 structural: the contract source contains no `/\d+(?:\.\d+)?/g` literal and no `of\s+(?:the\s+)?(\d` inline capture (reader shared everywhere); red at base since six exist today.

Commit: test file only, `Test-Change:` trailer naming the added cases and that no existing expectation changed. Then `akrogon phase claim-number-reader implement --slot A`.

## Docs

No agent or human doc is affected: a grep of `write-satellite-content` and `write-review-copy` skill docs for comma/number-format guidance finds nothing — no doc ever taught the workaround, and the fix restores the natural reading rather than adding a contract surface.

## Open limitations preserved

- Malformed multi-group input "1,234,5678" reads [1234, 5678] under the locked pattern (backtracking yields a valid strict prefix), not the plain-fallback [1, 234, 5678] one might expect from the "1,8000" rule. No criterion covers this input class; the locked pattern is implemented verbatim. Recorded here, not silently dropped.
- Criterion 4's literal single-print scenario cannot fail post-fix (D4); the satisfiable construction is the proof, and the conflict is recorded for review.
