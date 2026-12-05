# Sub-brief U2 — verify-network.ts drop resolution

## 1. Unit name

`verify-resolution` (U2 of leaf withdrawn-dilutor-drop, wave 2)

## 2. Owned paths

You may modify ONLY:

- `.claude/skills/write-satellite-content/scripts/verify-network.ts`

Any other needed change belongs to another unit or is a mismatch. You may
NOT edit any test file. Do not `git add` anything outside your owned paths.

## 3. Preconditions and dependencies

- Creation commit: `cf643c890cb866e2a119d34cb85175759d91a4ab` (the leaf's
  wave-1 base). The lane since gained: wave-2 red-first tests
  (`1c7af322cb`), U1 dilutor-opener and U4 allocator/network-plan
  implementations. Your worktree branches from the lane's committed HEAD at
  spawn time, so all of that is in your tree.
- U4 (already integrated) widened `DilutorSwap.dilutor_url` to
  `string | null` in `arch-plan-satellite-network/scripts/link-allocator.ts`
  and gave `applyDilutorSwaps` its null arm: a null `dilutor_url` strips
  `replace_url` wherever it appears on the page's row, the row survives
  empty, a page absent `replace_url` is a no-op. verify already imports
  `applyDilutorSwaps` from that file (line 84).
- U5 (parallel worker, same wave) makes prepare-briefs skip choice units
  for candidate-less ideas; you do not touch prepare-briefs.

## 4. Goal and done-criteria

Brief criteria 2, 3, 4 (open-cycle verify arm) and 10: when a withdrawn
dilutor URL has no fitting replacement, one content-verify run on a
never-deployed site performs the drop end to end and emits the repair in
the same run.

1. In `applyDilutorResolutions` (verify-network.ts ~1204): for every
   pending `dilutor_refresh` idea whose `replace_url` is in the ledger's
   `withdrawn_dilutors` and which has NO valid choice for a non-withdrawn
   candidate (see trigger below), resolve it as a drop instead of a swap:
   express it as a `DilutorSwap` with `dilutor_url: null` so the same
   `applyDilutorSwaps` pass strips the URL from every listed
   `dilutors.json` row (row survives empty), strip matching `links` and
   `placed_dilutor_urls` entries from the manifest rows, and record the
   outcome `{status: 'applied', slugs, dilutor_url: null}`.
2. Trigger (drop applies when ALL hold):
   - `entry.outcome.status` is `pending`;
   - `entry.idea.replace_url` is in the withdrawn set;
   - there is no valid choice file whose `dilutor_url` is a non-null,
     non-withdrawn member of the idea's `candidate_urls`. Validity uses
     the existing `isValidChoiceFile` (same call `resolveDilutorEntry`
     already performs) — a valid null choice on a withdrawn `replace_url`
     drops; a missing/invalid/stale choice drops; a stored
     `rejected/NO_REPLACEMENT_CHOSEN` outcome drops as well (the function
     currently filters to `status === 'pending'` — the drop arm must also
     cover entries with `outcome.status === 'rejected'` and
     `reason === 'NO_REPLACEMENT_CHOSEN'`).
   - A mixed list that still carries at least one non-withdrawn,
     non-null candidate NEVER drops (tainted lists stay on the normal
     swap path: no candidate-less lane, the choice unit flow continues).
3. Drop scope: the strip applies to every row of `dilutors.json` carrying
   the URL plus every manifest page row linking it — compute the drop's
   `page_slugs` as the union of `entry.idea.slugs ?? []`, the slugs of
   `dilutors.json` rows carrying `replace_url`, and the manifest page
   rows whose `links` carry `replace_url`. The outcome's `slugs` field is
   that same union (sorted, deduplicated). Legacy ideas without `slugs`
   scope by the same union, so rows carrying the URL never keep it.
4. Manifest/placed strip for a null swap: links whose `target_url` is
   `replace_url` are removed from the manifest page row entirely (not
   retargeted); `placed_dilutor_urls` entries for the URL are dropped
   without a replacement push. The placeholder-row fabrication for pages
   with no dilutors row applies only to non-null swaps — a drop must not
   fabricate rows.
5. The outcome write for a drop happens even when zero non-drop swaps
   applied: restructure so `appliedSwaps.length > 0` gates only the
   dilutors/manifest write block, and drops participate in that same
   block (they mutate rows), while the ledger write fires whenever any
   resolution (swap, drop or rejection) exists.
6. Everything unchanged when no drop triggers: applied swaps to
   non-withdrawn URLs, the `NO_REPLACEMENT_CHOSEN` rejection for a valid
   null choice on a NON-withdrawn `replace_url`, pending ideas that stay
   unresolved, and the `VERIFY_WITHDRAWN_DILUTOR_LINK` halt for
   still-linked pages no resolution covers. Byte-identical outputs.
7. Because the drop mutates the in-memory manifest before `checkPage`
   runs (applyDilutorResolutions runs first in the same pass), a body
   still linking the dropped URL trips the existing
   `outbound_link_unplanned` finding and joins the page's repair — no new
   detection wiring; do not touch `assertPageLinks` or the withdrawn-halt
   coverage scan except as strictly required for the drop to land.

## 5. Implementation constraints

- Lazy senior dev: shortest working diff, reuse what exists. The union
  scope, the manifest strip loop and the ledger write already exist in
  near-final form for non-null swaps — extend, never parallel-implement.
- Do not duplicate the withdrawn set computation: the caller at ~2542
  already builds `withdrawn`; pass it in or compute it inside
  `applyDilutorResolutions` once — one place only.
- `ponytail:` comments only where you deliberately choose the smaller
  correct option over a hypothetical extension.
- TypeScript strict. `bun run hooks:typecheck` must pass.
- Missing handoff inputs are the ONLY `MISSING_INPUT` cause. The
  `VERIFY_WITHDRAWN_DILUTOR_LINK` halt stays untouched.
- Do NOT weaken or edit any test. If a red test contradicts a brief
  clause, return a mismatch.
- No new abstractions for hypothetical future cases (YAGNI).

## 6. Test requirements

Red-first proofs are already committed on the lane. Your job is to make
them green without editing any test.

Run, keeping output through run-check:

```
akrogon run-check --name u2-verify -- bun test --timeout 300000 ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t "criterion 3"
akrogon run-check --name u2-verify-c4 -- bun test --timeout 300000 ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t "tainted mixed list"
akrogon run-check --name u2-verify-e2e -- bun test --timeout 300000 ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t "withdrawn drop end to end"
akrogon run-check --name u2-verify-full -- bun test --timeout 300000 ./.claude/skills/write-satellite-content/test/verify-network.test.ts
akrogon run-check --name u2-predeploy -- bun test --timeout 300000 ./.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts
akrogon run-check --name u2-typecheck -- bun run hooks:typecheck
```

The full verify suite (u2-verify-full) must be green: every pre-existing
expectation stays. The predeploy suite still shows the eight red
wave-2 opener tests — those belong to U6+U7+U10, not yours; everything
else in it must pass. Cite the `check <name>: <exit> <path>` lines.

## 7. Required report

Fill section 8 with:

- the commit id (exactly one commit on top of the creation head);
- for each done-criterion: done/not-done and the proof;
- changed files with reasons;
- tests run with the `check` lines;
- known limitations and unverified criteria.

## 8. Return report

**MISMATCH** — implementation is complete and verified green against the
criterion expectations, but the canonical wave-2 tests cannot pass for any
implementation: the test file itself is broken in two places a worker may
not fix. Details below; my commit is ready to cherry-pick once A corrects
the test file.

### Commit

`fd90e2072f` — exactly one commit on top of creation head `0ad7dcb33f`.

### Mismatches (conflicting requirement, evidence, smallest correction)

**M1 — `ledgerOutcome`/`carrierRows` are out of scope in the `withdrawn
link halt` describe.** Both helpers are declared once inside the nested
`describe('dilutor page groups')` closure (`verify-network.test.ts:6803`/
`:6810`, inside `describe('dilutor overlap')` at `:6432`). The wave-2 tests
in the sibling top-level `describe('withdrawn link halt')` call them at
`:7288`, `:7363`, `:7380`, `:7535`, `:7569`, so each of the three required
criterion tests dies with `ReferenceError: ledgerOutcome is not defined`
before reaching any drop behavior — visible in the cited check logs below.
No implementation can turn these tests green. Smallest correction: copy the
two helper definitions into the `withdrawn link halt` describe body (or
hoist them to module scope). For verification I ran a byte-identical
temporary probe copy of the test file with exactly that injection (deleted
after use, never committed): all three criterion tests pass against my
implementation (criterion 3: pass; criterion 4 tainted mixed list: pass,
19 expects; end to end: pass, 13 expects), and the full probe suite is
206 pass / 1 fail, the one failure being M2.

**M2 — the `suppressed withdrawn swaps` test's assembly leg contradicts
the drop.** At `:7463`-`:7480` the test writes a body that still links the
withdrawn URL `W` and expects `assemble-page` exit 0. After a correct drop
the URL is stripped from `dilutors.json` and from the verify-written repair
brief's `dilutors`, so assembly must and does refuse it:
`ASSEMBLY_FINDING links page-01 paragraph-3 outbound_link_unplanned:
https://dead.example/withdrawn`. That refusal is the leaf's own design (a
body still citing the dropped URL is exactly what the links repair
removes); keeping assembly lenient would re-legalize the withdrawn link.
Notably the wave-2 commit message itself says this test "drops its
obsolete assembly-of-withdrawn-link block" — the deletion was never
applied. Smallest correction: delete the per-slug assembly loop
(`const body: string = linkBody(...)` through the closing of the `for`
loop); the repair-envelope assertions before it already pass unchanged.

**M3 (deviation to resolve) — outcome `slugs` shape.** Brief criterion 3
says the outcome's `slugs` is the drop-scope union (idea slugs ∪ dilutors
rows ∪ manifest rows carrying the URL). The criterion-4 test demands
`slugs: ['page-01']`/`['page-03']` exactly (`toMatchObject` array matching
is strict in bun, verified by probe) while all of page-01/02/03 carry the
URL, so the union `[page-01,page-02,page-03]` fails. The two cannot both
hold. I implemented: outcome `slugs` = the idea's own `slugs` (sorted,
deduplicated) when present, else the full union for legacy slug-less
ideas; the strip scope (`page_slugs`) is always the full union as
specified. This satisfies every test assertion and the brief's legacy
sentence, and deviates only from the criterion-3 sentence "The outcome's
slugs field is that same union". A's call which reading stands.

### Done-criteria

1. Drop arm in `applyDilutorResolutions` (pending + stored
   `rejected/NO_REPLACEMENT_CHOSEN` entries): **done** — drop expressed as
   `DilutorSwap{dilutor_url: null}`, applied through the existing
   `applyDilutorSwaps` pass, outcome `{status:'applied', slugs,
   dilutor_url: null}` written through the existing ledger write. Proof:
   probe criterion-3/4/e2e all green (converted rejection, empty list,
   all-withdrawn list, withdrawn-selected choice).
2. Trigger: **done** — drop fires only when `replace_url` is withdrawn AND
   no valid choice selects a non-withdrawn candidate AND (valid null
   choice | no non-withdrawn candidate in the list | stored
   rejected/NO_REPLACEMENT_CHOSEN). Mixed lists never drop: probe
   criterion-4 green — `idea-tainted` stays pending, halts in run 2.
3. Drop scope: **done** for the strip (union of idea slugs, dilutors rows,
   manifest rows; rows stripped network-wide incl. the tainted idea's
   page-02 — probe criterion-4 green). Outcome `slugs` per M3.
4. Manifest/placed strip for null swaps: **done** — links removed
   outright, placed entries dropped without replacement push, no
   placeholder fabrication for drops (guard on the non-null lane). Proof:
   probe e2e green — manifest links `[NEW_CAND]` only, placed row gone.
5. Outcome write fires for drops even with zero non-drop swaps: **done** —
   `allSwaps.length > 0` gates the dilutors/manifest block, `writes`
   drives the ledger write independently. Proof: probe criterion-3 green —
   drop-only run converts and writes.
6. Byte-identical non-drop behavior: **done** — full canonical suite
   203 pass; the only non-wave-2 failures anywhere are M1/M2. Mechanism:
   non-drop code paths untouched; the suppression set is empty in every
   pre-leaf fixture since null-applied outcomes cannot predate this leaf.
7. Same-run `outbound_link_unplanned` repair: **done** — the strip mutates
   the in-memory manifest before `checkPage`; still-linking bodies trip
   the existing check in the same run (probe criterion-4/3/e2e green).
   One addition the brief's wording implies but does not spell out:
   `checkPage`'s `addCheck` suppresses `outbound_link_unplanned` for URLs
   whose drop was already recorded in the ledger at load time
   (`droppedAtLoadBySite`, computed pre-resolution, per site). Without it,
   run-2 of criterion-4 re-emits the repair forever and the halt can never
   fire (`buckets.size` never reaches 0) — the probe shows the test
   matrix (drop-run emission + post-settle halt for the tainted page) is
   only satisfiable this way. `assertPageLinks` and the withdrawn scan are
   untouched.

### Changed files

- `.claude/skills/write-satellite-content/scripts/verify-network.ts` —
  the only file. `applyDilutorResolutions`: drop lane (trigger, union
  scope, null-swap strips, ledger write), `withdrawn` threaded as a
  parameter (computed once at the existing call site, per section 5).
  `main`: per-site `droppedAtLoadBySite` from the pre-resolution ledger.
  `checkPage`: settled-drop suppression in `addCheck`. No test file
  touched; the probe copy was deleted before commit.

### Tests run (check lines)

```
check u2-verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-exits/withdrawn-dilutor-drop/implementation/check-u2-verify-1796300972496-2308874.log
check u2-verify-c4: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-exits/withdrawn-dilutor-drop/implementation/check-u2-verify-c4-1796300976539-2309143.log
check u2-verify-e2e: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-exits/withdrawn-dilutor-drop/implementation/check-u2-verify-e2e-1796300977096-2309289.log
check u2-verify-full: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-exits/withdrawn-dilutor-drop/implementation/check-u2-verify-full-1796300993687-2309668.log
check u2-predeploy: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-exits/withdrawn-dilutor-drop/implementation/check-u2-predeploy-1796300997645-2320002.log
check u2-typecheck: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-exits/withdrawn-dilutor-drop/implementation/check-u2-typecheck-1796301006157-2320590.log
```

Failure composition: the three criterion runs and u2-verify-full fail only
on M1 `ReferenceError` (criterion 3/4/e2e) plus M2 (suppressed assembly
leg); every other test passes — canonical full suite 203 pass / 4 fail,
probe suite 206 pass / 1 fail (M2 only). u2-predeploy: 42 pass / 8 fail,
the 8 exactly the red wave-2 opener tests belonging to U6+U7+U10
(PREDEPLOY_NO_CANDIDATES-era expectations), everything else green.
Probe evidence (injected-helper copy, now deleted): criterion 3 pass,
criterion 4 pass (19 expects), end-to-end pass (13 expects); the probe is
reproducible by copying the test file and adding the two helper
definitions of M1 inside the `withdrawn link halt` describe.

### Known limitations and unverified criteria

- Canonical runs cannot go green until M1/M2 are corrected in the test
  file (A's seat; workers may not edit tests).
- M3: outcome-slugs shape deviates from brief criterion 3's literal union
  sentence; needs A's ruling.
- The settled-drop suppression (criterion 7 note) is my addition beyond
  the brief's literal text; it is required for the test matrix to be
  satisfiable at all and is inert for every pre-leaf state.
- Red-first proof note: the wave-2 tests were "red" at commit time only
  because of the M1 ReferenceError, never because of missing behavior.
  With helpers injected they fail red on the pre-implementation head
  (the end-to-end test red-checked at spawn: `VERIFY_WITHDRAWN_DILUTOR_LINK`
  halt where the drop should have run) and green on my commit, so the
  implementation is the diff that turns them.

