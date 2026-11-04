# Plan: ranking-label

Slot A synthesis from `brief.md` and `design.md` in this folder. Design answers its one open
choice (Q1 · 1a, taken): delete the raw-key fallthrough; a label-less ranking loads only for
`google_rating` / `google_review_count`. No credentials, models, or outside calls.

## Decisions

- D1 · Halt site: `validateDossierRanking` in
  `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` gains a label
  check after the blank-label check: `label === undefined` and criterion not
  `google_rating`/`google_review_count` → `providersInvalid` naming the dossier path, the
  geography (`target_city`, already inside `cause`) and the criterion. Message shape:
  `PROVIDERS_SCHEMA_INVALID: <providersPath>: geography <city> ranking criterion <criterion>
  requires a label`. This is the only halt that can carry the dossier path: `parseRanking`
  receives no path.
- D2 · Path plumbing: `loadProvidersDossier` passes `providersPath` into
  `validateDossierGeography`, which forwards it to `validateDossierRanking`. One new parameter
  each; no other `providersInvalid` message changes shape.
- D3 · `parseRanking` loses the `ranking.criterion` arm. Stored label still wins trimmed;
  label-less `google_rating` → "Google rating", `google_review_count` → "number of Google
  reviews"; any other label-less criterion → `providersInvalid(
  `ranking criterion <criterion> requires a label`)`. The throw is a backstop for readers that
  never loaded through `loadProvidersDossier` (baked brief `provider_context` reaching
  `sourcedProperNouns` / `runReviewPageChecks`): it converts the printed-key bug into a halt.
  Its comment is rewritten: only Google criteria derive; anything else halts.
- D4 · Schema and docs untouched: both `providers.schema.json` copies keep `label` optional
  (design exclusion; the key stays valid JSON Schema input, the loader is the gate).
  `build-providers.ts` already requires `operator_ranking.label`; existing docs describe
  `label` as required for operator rankings and writer-facing for dossiers — no doc line
  asserts the raw-key fallthrough.
- D5 · Collateral fixture edits (existing green tests that exercise `parseRanking` with a
  label-less custom criterion, illegal after D3):
  - `content-weaver-contract.test.ts` "author name joins the review allowlist": geography
    `criterion: "rating"` → `"google_rating"` (no label needed; derives "Google rating").
  - `assemble-page.test.ts` "a pre-fix brief assembles a fact person and the derived label":
    `factGeography` override gains `label: 'Response Time Score'` (label-less non-Google is
    unreachable post-D3; the test's real subject — fact-name allowlist union on a pre-fix
    brief — is unchanged; comment adjusted to "and the label").
  - `ranking-label-contract.test.ts` case "any other label-less criterion comes back as
    written" → expects `toThrow(/PROVIDERS_SCHEMA_INVALID/)`; file header line "derives it for
    pre-fix dossiers" adjusted to name the Google derivations and the halt.
- D6 · No new schema gate, humanizer, or prose detector (design exclusions). `label: null`
  and non-string labels are already `PROVIDERS_SCHEMA_INVALID` by the existing type check —
  no new case.

## Read-first

- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — `parseRanking`
  (~line 523), `validateDossierRanking` (~534), `validateDossierGeography` (~548),
  `loadProvidersDossier` (~594), `sourcedProperNouns` (~1161),
  `runReviewPageChecks` label use (~1307), `assertMethodologyNote` (~1222).
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` — `smellGate` ~608,
  `loadProvidersDossier(providersPath)` ~715, `provider_context` ~944.
- `.claude/skills/write-satellite-content/test/ranking-label-contract.test.ts` — the dossier
  fixture seam and existing label tests.
- `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` — `makeRepo`,
  `writePools` (writes the active-false dossier), `runPrep`, AC3.3 (~1596), AC4.1 "halts
  before any write" pattern (~689).
- `docs/reference-index.md` read; relevant lesson: none applies (no shared-detector, no
  recorded-output, no env pin).

## Interfaces

- `parseRanking(ranking: DossierRanking): DossierRanking & { label: string }` — signature
  unchanged; now throws `PROVIDERS_SCHEMA_INVALID` for label-less non-Google criteria.
- `validateDossierRanking(raw: unknown, cause: string, providersPath: string)` — internal,
  new third param.
- `validateDossierGeography(raw: unknown, clientName: string, providersPath: string)` —
  internal, new third param.
- `loadProvidersDossier(providersPath)` — signature unchanged.

## Waves

Serial-solo: every unit edits files owned by A in one product file plus three test files —
all surface to `parseRanking`, so one unit, one wave, A implements (implement-issue
serial-solo rule).

- Wave 1 · U1 (A): `content-weaver-contract.ts` D1–D3 +
  `ranking-label-contract.test.ts`, `content-weaver-contract.test.ts`,
  `assemble-page.test.ts`, `prepare-briefs.test.ts` test work D5/T1–T5 below.
  Shared test resource: none (tmp dossiers under `os.tmpdir()`).

## Done-criteria → observation

### C1 · Label-less custom criterion halts before any brief, naming path, geography, label

- Boundary: `loadProvidersDossier` (product load gate) and `prepare-briefs` (the real
  brief-writing consumer; its `loadProvidersDossier` call precedes every write).
- Before (main): dossier `{criterion:'response_time_minutes', no label}` loads, prep exits 0
  and writes briefs. After: `PROVIDERS_SCHEMA_INVALID` naming the temp path, the city, the
  criterion; prep exits 1 with `04-content/briefs` and `_content-manifest.yaml` absent.
- Catches: the #528 leak — a frozen dossier's raw criterion key reaching writers/pages.
- Proof commands:
  - T1 `akrogon run-check --name crit1-load-halt -- bun test --isolate
    .claude/skills/write-satellite-content/test/ranking-label-contract.test.ts` — new case in
    `loadProvidersDossier labels`: throw message contains the temp providers path, `Phoenix`,
    `response_time_minutes`, `label`. A second-geography case: `Phoenix` labelled Google,
    `Tucson` label-less custom → message contains `Tucson` (fires per geography, D1's once-
    per-load covers both orderings; first-geography halt already proven by the Phoenix case).
  - T2 `akrogon run-check --name crit1-prep-halt -- bun test --isolate
    .claude/skills/write-satellite-content/test/prepare-briefs.test.ts` — new case beside
    AC4.1: active dossier, label-less `response_time_minutes` ranking → `r.code === 1`,
    stderr carries `PROVIDERS_SCHEMA_INVALID` + providers path + `Tucson` + `label`;
    `briefs/`, `_content-manifest.yaml`, `_batch-assignments.yaml`, `content-handoffs/`
    absent; `ledger.json` byte-unchanged (AC4.1 pattern).
- Size: seconds. Rerun trigger: any edit to `content-weaver-contract.ts` load/validate
  functions or these test files.

### C2 · Same dossier with `label` loads; briefs and methodology-note check use that label

- Boundary: `loadProvidersDossier` label attach → `prepare-briefs` `provider_context` →
  `runReviewPageChecks`/`assertMethodologyNote`.
- Before/after: `criterion:'response_time_minutes'`, `label:'Licensed response time'` → load
  yields `ranking.label === 'Licensed response time'`; prep writes briefs whose
  `provider_context.ranking.label` equals it; a body naming the label passes methodology,
  the raw key does not.
- Catches: halt firing on valid labelled data, or the label being lost on the way to
  briefs/checks.
- Proof commands:
  - T3 `akrogon run-check --name crit2-label-propagates -- bun test --isolate
    .claude/skills/write-satellite-content/test/ranking-label-contract.test.ts` — new case:
    stored `label` on a custom criterion loads verbatim (extends "a stored label survives
    loading" to a custom criterion); methodology-note describe already covers stored-label
    pass and raw-key fail (existing, still green).
  - T4 `akrogon run-check --name crit2-briefs-label -- bun test --isolate
    .claude/skills/write-satellite-content/test/prepare-briefs.test.ts` — new case beside
    AC3.3: active dossier, custom criterion + `label:'Licensed response time'` → prep exits 0
    and every brief's `provider_context.ranking.label === 'Licensed response time'`.
- Size: seconds (T4 ~5s, prep fixture). Rerun trigger: same as C1.

### C3 · Label-less google_rating / google_review_count keep their fixed names

- Boundary: `parseRanking` derivation + `loadProvidersDossier` attach.
- Before/after: unchanged — "Google rating" / "number of Google reviews".
- Catches: over-broad halt on the two blessed Google derivations (the rejected "require label
  for every criterion" alternative).
- Proof: existing tests — `parseRanking` test.each (Google derivations), `loadProvidersDossier
  labels` pre-fix dossier test, `prepare-briefs` AC3.3, `verify-network` criterion-label 4/5.
  Command: `akrogon run-check --name crit3-google-derivations -- bun test --isolate
  .claude/skills/write-satellite-content/test/`.
- Size: ~16s whole skill suite. Rerun trigger: any edit to `parseRanking` or
  `validateDossierRanking`.

## Condition checks (traced per decision)

- D3 must keep Google derivations: temp edit `google_review_count → "Google review count"`
  ran suite red in 10 tests including `loadProvidersDossier labels`, prep AC3.3,
  verify-network 4/5 — evidence `implementation/check-probe-google-derivation-violation-
  *-57306.log`. D1's whitelist does not reach the derivation map (separate code paths), so a
  wrong whitelist also dies here via the load test.
- D3 must keep stored-label trim: temp edit dropping `.trim()` ran
  `returns the stored label trimmed` red — evidence
  `implementation/check-probe-trim-violation-*-55471.log`.
- D3 must not return the raw key: the changed `parseRanking` case expects a throw; its red on
  main is the condition's proof (`check-<crit1-load-halt>` log, recorded beside C1 at test
  time). A count of passing Google cases cannot prove this — hence the dedicated throw case.
- D1 must name path + geography: T1's message assertions (path, `Phoenix`, `Tucson`,
  criterion, `label`) fail on a `cause`-only message; shown red on main because no throw
  exists at all.
- C1 "before any brief is written": the halt lives in `loadProvidersDossier`, called at
  prepare-briefs.ts:715 before the brief-write loop (traced; the only earlier gate,
  `smellGate`, writes nothing and does not read ranking). T2 asserts absence of every
  artifact prep writes.
- Halt once per load for two geographies: T1 second-geography case covers the "later
  geography still checked" direction; first-geography halt covers the other.
- Readers that bypass the loader (baked `provider_context`): traced — `sourcedProperNouns`
  and `runReviewPageChecks` call `parseRanking` directly; D3's throw keeps the key out of
  assembly-time allowlists and methodology checks (traced reason, plus post-change green of
  the D5-edited tests).
- `label: null` / non-string / blank: existing check `typeof raw.label !== "string" ||
  trim().length === 0` already halts (blank-label tests green today); no new case.

## Docs

No agent or human doc changes: docs already describe `label` as required for operator
rankings and as the writer-facing name in briefs; the raw-key fallthrough is undocumented
code behavior.

## Red evidence at plan time

- Committed criterion tests on main (d0334387b): 4 fails — `parseRanking > any other
  label-less criterion halts`, the two `loadProvidersDossier labels` halt cases and
  `prepare-briefs > a label-less custom ranking criterion halts before any brief is
  written`; the C2 propagation cases pass pre-change (stored labels already propagate).
  Evidence `implementation/check-crit-tests-red2-1793663299566-62532.log`. An earlier run
  (`check-crit-tests-red-*-62106.log`) showed the prep fixtures' first draft red on
  pre-existing evidence-completeness rules; fixtures made fully valid, same red set.
- Candidate change probe (D1–D3 applied): 3 fails — `parseRanking > any other label-less
  criterion comes back as written`, `author name joins the review allowlist only when
  nonblank`, `a pre-fix brief assembles a fact person and the derived label`; evidence
  `implementation/check-probe-satellite-content-*-53028.log`. Reverted after recording.
- Trim violation probe: 1 fail (`returns the stored label trimmed`); log `-55471`.
- Google-derivation violation probe: 10 fails across contract, prep, assemble, verify
  tests; log `-57306`.
