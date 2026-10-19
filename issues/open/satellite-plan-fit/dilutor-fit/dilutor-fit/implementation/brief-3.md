# Sub-brief U3: network-plan eligibility consumer + verbatim update dilutors

Worktree: /home/ivan/.akrogon/worktrees/framework/dilutor-fit-u3

## 1. Goal

Wire `network-plan.ts` (plan D5, D7): fresh plans require and verify `00-network/dilutor-eligibility.json` and draw dilutors from eligible sets; update plans preserve every drawn page's dilutors verbatim and keep the current append + swap behavior.

## 2. Acceptance criteria

1. Fresh plan (`ledger.update_cycles` empty/absent), artifact absent → halt message contains `missing`/`MISSING` (code `PLAN_FIT_MISSING`), and it throws only after the shared preview + pool checks run: `PAGE_RECORD_GROUP_CAPACITY` (site-draws c3 test) and `CONTACT_PAIRS_EXHAUSTED` (contact-page-e2e) must still fire first.
2. Artifact present but schema-invalid → `PLAN_FIT_INVALID`. Binding mismatch → `PLAN_FIT_STALE` naming the first differing axis in order config → citations → pages (`assertFitCurrent` already does this; call it with `configHash`, `citationsSha256 = sha256(raw bytes of citations.json)`, `pagesHash = pagesHash(preview.sites)` — all from `scripts/dilutor-contract.ts` in the same folder).
3. Allocation: per affected site build a `Map<string,string[]>` of slug → eligible URLs from `eligibleBySlug(file)` (keys `site_id/slug` → strip prefix; keep array order). Fresh path passes them to `allocateEligibleDilutors(pages, siteId, citations, config.dilutor_count_range, seed, now, eligibleMap)` and injects the result via `allocateSiteLinks({ ..., dilutors })`. A shortage surfaces `INSUFFICIENT_AUTHORITIES` with `details` `{ site_id, page, subject, need, candidates }`.
4. Update path (`update_cycles` non-empty): never load the artifact. Per site, `dilutors` starts as the live `04-content/dilutors.json` file contents (parse+validate like the sibling `parseLinkPlan`/`checkDrift` reads do — look at `checkDrift` around line 330 for the established pattern; a missing or invalid file should surface a coded halt, not a raw ENOENT). `usedUrls` for appended exclusion is computed from that preserved file exactly as today. `allocateDilutors` for appended pages and `applyDilutorSwaps` stay unchanged. `linkPlan` on updates keeps the current `allocateSiteLinks` output (its link half is still needed); only its `dilutors` field is replaced by the preserved file before appended/swap handling.
5. `no dilutors file written on halt` — allocation happens before staging, unchanged.

## 3. Read-first list

- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` — `runPlan`, `planSites`, the `allocateSiteLinks` call at ~line 819, appended/swaps block ~838-852, `checkDrift` ~330.
- `.claude/skills/arch-plan-satellite-network/scripts/dilutor-contract.ts` — `loadDilutorEligibility`, `eligibleBySlug`, `assertFitCurrent`, `pagesHash`, `FitAxis` (whole file; it is already landed).
- `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts` — `allocateEligibleDilutors`, `AllocateSiteLinksArgs.dilutors`, `parseDilutors` (already landed).
- `.claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts` — the locked criteria test; read every assertion.
- `.claude/skills/_shared/libraries/artifact-contract.ts` — `ArtifactLoadStop` shape for wrapping invalid/missing.
- This skill folder's `ponytail.md` (`~/.pi/agent/skills/implement-issue/ponytail.md`).

## 4. Change list and needed interfaces

You own exactly one file: `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`.

Planned shape (adapt to local names):

```ts
// inside planSites, after `const draws = new Map(...)` (~line 672), before the
// persona/write loop:
const updateRun = (initialLedger.update_cycles ?? []).length > 0;
let eligibilityMap: Map<string, Set<string>> | null = null;
if (!updateRun) {
  const elPath = join(cli.artifactRoot, '00-network', 'dilutor-eligibility.json');
  if (!existsSync(elPath)) {
    throw new Error('HALT: PLAN_FIT_MISSING: ' + elPath + ': dilutor eligibility evidence is missing; run the research finalize route');
  }
  let file: EligibilityFile;
  try {
    file = loadDilutorEligibility(elPath);
  } catch (error) {
    throw new Error('HALT: PLAN_FIT_INVALID: ' + elPath + ': ' + (error as Error).message);
  }
  assertFitCurrent(file, {
    configHash,
    citationsSha256: sha256(readFileSync(citationsPathOrBytes)),
    pagesHash: pagesHash(preview.sites)
  });
  eligibilityMap = eligibleBySlug(file);
}
```

`citationsPath` is already a variable in `runPlan`; you need its raw bytes — `planSites` receives `citations` (parsed) today, so either pass `citationsBytes` through or read the file again at the check site (the path is `join(cli.artifactRoot, '00-network', 'citations.json')`).

Fresh allocation (per affected site inside the existing write loop where `allocateSiteLinks` runs):

```ts
const eligibleForSite = eligibilityMap === null ? undefined : new Map(
  [...eligibilityMap.entries()]
    .filter(([key]) => key.startsWith(site.site_id + '/'))
    .map(([key, urls]) => [key.slice(site.site_id.length + 1), [...urls]])
);
const fittedDilutors = eligibleForSite === undefined
  ? undefined
  : allocateEligibleDilutors(state.drawnSitemap.pages, site.site_id, citations, config.dilutor_count_range, seed, now, eligibleForSite);
const drawnLinks = allocateSiteLinks({ ...existing args, ...(fittedDilutors === undefined ? {} : { dilutors: fittedDilutors }) });
let dilutors = updateRun
  ? <parsed live dilutors.json at join(root, '04-content', 'dilutors.json')>
  : drawnLinks.dilutors;
```

For the preserved-file parse: read `join(root, '04-content', 'dilutors.json')` with the same coded-halt style `readJsonFile`/schema-parse uses elsewhere in this file (halt naming the path if absent or invalid — update sites always have it from their first plan; if not, halting is correct). Appended-pages block and swaps block stay verbatim. Note `usedUrls` derives from `dilutors.pages` — with the preserved file that set equals the old redraw set.

## 5. Do-not, reasons and exceptions

- Do not touch any test file, `dilutor-contract.ts`, `link-allocator.ts`, `site-draws.ts`, `dilutor-fit.ts`. A wrong or red test is a mismatch returned to me.
- Do not move the eligibility check before the preview/pool/capacity guards: three tests pin that ordering.
- Do not load the artifact on update runs even when it exists: criterion 5b deletes it and the update must pass.
- Do not change `inputHash` composition or the phase-log schema: outside scope.
- The `HALT:` convention in this file is `halt(code, detail)` → `Error('HALT: CODE: detail')` — reuse `halt` where it fits the call site.

## 6. Ordered steps

1. Add the imports (`dilutor-contract`, `allocateEligibleDilutors`, dilutors parse helper already imported).
2. Add the gate + load + `assertFitCurrent` after `draws` map construction.
3. Add the per-site eligible map + `allocateEligibleDilutors` + `dilutors` injection.
4. Switch the update dilutors source to the live file.
5. Run the tests below; iterate until green.

Advisory: 1 file, ~4 spots, under 30 turns.

## 7. Commands

- `bun test ./.claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts` — the criteria file; must end fully green.
- `bun test ./.claude/skills/arch-plan-satellite-network/test/` — whole suite green (network-plan.test.ts, link-allocator, site-draws-preview; baseline byte-diff test may legitimately fail on hash values — if `plumbing-plan-baseline.json` mismatches only on dilutor bytes, report it, do not edit the fixture).
- `bun test ./.claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts`
- `bun run hooks:typecheck`
- Keep output through `akrogon run-check --name <label> -- <cmd>`; cite the printed `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

Commit one commit on the detached worktree (any message, `feat:` style, no co-author). Report back:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
