# Review A: dilutor-site-cap

Base `8c89b42d01`, reviewed head `142c073739`. Diff judged against plan.md
D1–D8, brief criteria 1–7, and the design's Taken/K1–K10 ownership lines.

## Verification evidence

- `impl-final-criteria` (exit 0): 24 tests across the three criterion files.
- `impl-alloc` (exit 0): link-allocator/network-plan/dilutor-liveness suites,
  99 pass — unchanged-behavior legs intact.
- `impl-predeploy` (exit 0): opener suite incl. new C7 snapshot-only leg.
- `impl-b4-break` (exit 1→reverted→green): deliberate break on
  `dilutorKeepers` deployed-first ordering.
- `akrogon verify` on `142c073739`: green receipt.
- `bun run hooks:typecheck`: clean.
- `Test-Change` trailers in `8c89b42d01..HEAD` name all three touched test
  files; each cites a real source (allocator citation invariant, short-page
  refusal semantics, config-order keepers, K10 convergence).

## Traced against the criteria

- C1/C2: `siteTaken` per-call set implements K1 within-draw reuse; callers
  without `takeable` run the identical `hashOrder(...).slice(0,count)` path
  (`atCap`/`filtered` no-ops), so below-cap draws stay byte-identical — the
  C2 regression leg pins it.
- C3: fixture fill runs the real allocator at the real pool; the forced
  count-4-page trick in `dilutor-fit.test.ts` turns eligibility into
  carriage (the earlier form tested nothing — eligibility is not carriage).
- C4: fresh-arm skip at allocator boundary; update-run seeding verified
  end-to-end (preserved files, pending candidates, fit verbatim, shrunk
  citation pool forcing the uncapped draw onto at-cap URLs — red before the
  change, green after).
- C5: pending `dilutor_refresh` candidates on `state: 'open'` sites reserve;
  rejected/deployed/discarded don't. Absent file → no carriers (existsSync
  guard); unreadable → loader halt preserved.
- C6: keepers = deployed carriers in config order, then config order,
  first 3. B4 break confirms the test catches the ordering.
- C7: helper moved verbatim to `lib/deployed-set.ts`; the opener's split
  loop is call-equivalent (sequential `currentSnapshot` per config site,
  same order, same set semantics).

## Boundary reads

- Tally seeding skips affected sites only on fresh runs (`!updateRun &&
  affectedSet.has`) — matches K2 (update seeds every site).
- Per-site admission uses the final post-swap file, so a swapped-out URL
  keeps its carrier in the tally: conservative (refuse-take) for later
  sites, never an unsafe admit.
- `at_cap` lists eligible-order skipped URLs only when `takeable` runs;
  `candidates` counts the filtered remainder — matches the brief's named
  fields plus `at_cap`.
- `dilutorKeepers` ranks absent-from-config carriers last within the
  deployed bucket — sensible for carriers on removed sites; unreachable in
  this leaf's draws (config sites only) but correct for the sibling leaf's
  keeper use over arbitrary carriers.

## Findings

### Nits

- **N1 — `allocateEligibleDilutors` header comment silent on the new
  parameter.** The block comment above the function still describes only
  the uncapped draw ("each page takes the first count URLs of its own
  eligible set... A page short of its count refuses naming page, subject,
  need and candidates") and omits `takeable`, `siteTaken` and the `at_cap`
  refusal field. Deferred: the signature and inline comments carry the
  semantics, no consumer misuses it today. Promotes to Fix if a caller or
  doc copies the stale "first count URLs of its own eligible set" claim.
- **N2 — no test for mid-draw K1 reuse (siteTaken).** The reuse arm proves
  carrier-reuse via the seeded tally; the in-call `siteTaken` path is
  product-tested only through the fit file's criterion-1 reuse leg.
  Deferred: a criterion's named outcome (a site reuses its own URL at cap)
  is covered; mid-draw admission is an implementation detail the same
  outcome reaches. Promotes to Fix if a future caller draws without the
  allocator's own siteTaken set (e.g., hands a stale per-page predicate).

No documented behavior changed: SKILL.md and anchor-allocation.md describe
the plan pipeline and loader stops, not the draw rule; no AREA.md files in
the diff. The report's proof-command corrections are expectation fixes
committed with trailers, within the one-wrong-expectation rule.

## Verdict: nits
