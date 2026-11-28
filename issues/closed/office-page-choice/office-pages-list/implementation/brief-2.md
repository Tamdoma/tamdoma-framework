# Sub-brief U2: competition read slicing (office-pages-list)

Worktree: /home/ivan/.akrogon/worktrees/framework/office-pages-list-u2
Created at commit: 501cec3faec7203a5b3e840e65cd794cb47bd536

## 1. Goal

Implement plan decision D5 (criterion 4): `planReads` in `competition-reads.ts` fills each office's read cap from services that have a `servicePage` in `phrases.pages`, so a listed service ranked past `read_services_per_office` gets its read and unlisted services get no read or unread entry.

## 2. Numbered acceptance criteria

1. `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t 'opl-c4'` passes: over criterion 1's filtered phrases, `reads-plan.yaml` holds a read for each listed service's office page in every office, the past-cap listed service included; an unlisted service's office page is in neither `reads` nor `unread`; no `PAGE_UNPLACED`.
2. `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t 'omk-c4'` passes: the no-key regression — since every service keeps its office page when the key is absent, the filter is behavior-preserving and the recorded runs must replay unchanged.

A worker writes and edits no test: a planned test that is wrong or red once your code is correct returns a mismatch, never a test fix.

## 3. Read-first list

- `.claude/skills/arch-extract-competition-data/scripts/competition-reads.ts` — `planReads` (~L196), `servicePage` (~L70), `readNeeds`/`limitNeeds` slices, `phrasesPages` (~L166).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- The one upstream interface you depend on (already landed in your worktree's commit): `buildPhrases` in `keyword-research.ts` writes `city/<city>/<service>` page keys only for `office_pages`-listed services when the key is present, so `phrases.pages` is the authoritative filtered set.

## 4. Change list and needed interfaces

Owns (no other unit touches this):
- `.claude/skills/arch-extract-competition-data/scripts/competition-reads.ts`

Must land first: U1 (`keyword-research.ts`/`plan-keywords.ts` filtering) — already in your worktree's creation commit. No shared test resource; the criterion tests are already committed in `ia-spine.test.ts`, which you never edit.

Change in `planReads` — current code:

```typescript
const areaServices = dedupe(office.services);
const readNeeds = areaServices.slice(0, plan.read_services_per_office).flatMap((service) => readNeed(reads, phrases, office.office, service));
const limitNeeds = areaServices.slice(plan.read_services_per_office).flatMap((service) => limitNeed(phrases, office.office, service, plan.read_services_per_office));
```

Both slices derive from the subset of services that have a service page:

```typescript
const areaServices = dedupe(office.services).filter((service) => phrases.pages.some(servicePage(office.office, service)));
```

Adjust the type annotation of `areaServices` accordingly (it is currently typed on the `dedupe` line). Nothing else changes: `placed`, `PAGE_UNPLACED`, `servicePage` itself, the calls below, `phrasesPages` — all unchanged. The filter is behavior-preserving when every service has its page, which is exactly the no-key case.

This is a two-line change. Do not restructure the function.

## 5. Do-not, reasons and exceptions

- Do not edit any test file: tests are locked after planning; a red planned test with correct product code returns a mismatch. Exception: none in the worker.
- Do not touch `PAGE_UNPLACED` logic or `placed`: `phrases.pages` is consistent with `offices[].services` on the writer side, so every remaining page key still has a read place. Exception: none.
- Do not edit `keyword-research.ts` or any keyword-stage file: those belong to U1 and are already correct in your starting commit. Exception: none.
- Do not use `git stash` (any subcommand): every worktree of this repo shares one stash and a pop can lift a sibling worker's edit. To check base behavior use a second worktree of the base. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's one returned commit.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

Restated: no test edits (mismatch instead), no read-placement logic changes, no keyword-stage edits, no git stash — a conflict with any of these returns a mismatch with evidence to the plan author.

## 6. Ordered steps

Advisory size: 1 file, under 6 turns.

1. Read `planReads` and `servicePage` in context.
2. Apply the filter on the `areaServices` line.
3. Run the targeted tests (below): `[opl-c4]` must pass and `[omk-c4]` must pass. Red/green: `[opl-c4]` was red at base (`check-opl-c4-red` in the leaf implementation folder) and stayed red after U1 alone.
4. Commit the one file as one commit (no `Test-Change:` trailer — you change no test file).

## 7. Commands

Targeted tests, each through `akrogon run-check` with `<name>` as given:

- `akrogon run-check --name u2-opl4 -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t 'opl-c4'`
- `akrogon run-check --name u2-omk4 -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t 'omk-c4'`

Run no other suites. Never `akrogon verify` — that is A's.

## 8. Done-when, evidence and report

Both tests pass, exactly one commit on top of the creation commit touching only `competition-reads.ts`. Report the commit ID and paste the `check <label>: <exit> <path>` lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
