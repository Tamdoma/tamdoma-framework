# Sub-brief U1: keyword filtering and refusals (office-pages-list)

Worktree: /home/ivan/.akrogon/worktrees/framework/office-pages-list-u1
Created at commit: 3fdbda62462843f1cc592c1b19210c926a53fa95

## 1. Goal

Implement plan decisions D1, D2, D3, D4 and D6 in the keyword-research scripts so the `[opl-c1]`, `[opl-c3]`, `[opl-c5]` and `[opl-c7]` planned tests pass and `[omk-c3]` (criterion 2) stays green. `office_pages` in `<deliverable_dir>/overrides.yaml` carries through `plan-keywords.ts` into `plan.yaml` and filters the `city/<city>/<service>` pages `buildPhrases` writes; invalid or misplaced lists refuse before any write.

## 2. Numbered acceptance criteria

1. `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t 'opl-c1'` passes: `plan.yaml` carries the list in overrides order; `city/<city>/<service>` pages exist for exactly the two listed services in all 3 cities; everything except `pages` deep-equals the no-key replay.
2. `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t 'opl-c3'` passes: `office_pages: []` writes no office service page, keeps all 12 hubs and 3 landings, and `plan.yaml` holds `office_pages: []`.
3. `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t 'opl-c5'` passes: a targeted `--office` run with the same overrides merged without `--head-terms` reproduces the base subset pages for that office.
4. `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t 'opl-c7'` passes: the three refusal kinds exit 1 naming the entry or the one-city condition and write nothing — the non-offering refusal uses code `OVERRIDE_STALE`, repeats and one-city use `OFFICE_PAGES_REFUSED`.
5. `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t 'omk-c3'` stays green: the no-key replay deep-equals the committed recordings (no regression on the absent-key path).

A worker writes and edits no test: a planned test that is wrong or red once your code is correct returns a mismatch, never a test fix.

## 3. Read-first list

- `.claude/skills/arch-research-keywords/scripts/keyword-research.ts` — `OVERRIDES_SHAPE` (~L434), `PLAN_SHAPE` (~L156), `planPins` (~L480), `planMainKeywordPins` (~L499), `buildPhrases` pages construction (~L800), `object`/`openObject` semantics (~L100), and the `unique`/`slugify`/`cityOf` helpers and `readGbpProfiles`/`GbpOffice` already imported in this file.
- `.claude/skills/arch-research-keywords/scripts/plan-keywords.ts` — the whole CLI; write order: overrides (only with `--head-terms`), then `plan.yaml`, then `ideas-tasks.json`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- The existing pattern to copy: `planMainKeywordPins` in `keyword-research.ts` — same shape of checker (services lookup, `KeywordResearchError` with file path in the detail).

## 4. Change list and needed interfaces

Owns (no other unit touches these):
- `.claude/skills/arch-research-keywords/scripts/keyword-research.ts`
- `.claude/skills/arch-research-keywords/scripts/plan-keywords.ts`

Must land first: nothing. Shares no test resource with other units; the criterion tests are already committed in `ia-spine.test.ts`, which you never edit.

Changes in `keyword-research.ts`:

1. `OVERRIDES_SHAPE` gains `office_pages: optional(list(text))` (`optional` and `list` and `text` are already in scope).
2. `PLAN_SHAPE` gains `office_pages: optional(list(text))`. `openObject` drops absent keys but keeps `[]`, so `plan.yaml` is present-or-absent, never omitted when empty.
3. `KeywordResearchCode` gains `'OFFICE_PAGES_REFUSED'`.
4. New exported checker, placed just before `const MAX_SEEDS_PER_TASK` (after `planMainKeywordPins`):

```typescript
// Every office_pages entry checked against the plan offerings and repeats; a present list, [] included, refuses on a
// business whose GBP offices sit in one distinct office city (the slugify key buildPhrases dedupes on), over every GBP office.
export function planOfficePages(overrides: Overrides, file: string, plan: Plan, business: string): string[] | undefined {
  const pages = overrides.office_pages;
  if (pages === undefined) return undefined;
  const services = plan.offerings.map((offering: Offering) => offering.service);
  pages.forEach((entry: string, index: number) => {
    if (!services.includes(entry)) throw new KeywordResearchError('OVERRIDE_STALE', `${file}: office_pages[${index}]: "${entry}" is not a plan offering`);
    if (pages.indexOf(entry) !== index) throw new KeywordResearchError('OFFICE_PAGES_REFUSED', `${file}: office_pages[${index}]: "${entry}" appears more than once`);
  });
  const cities = unique(readGbpProfiles(business).offices.map((office: GbpOffice) => slugify(cityOf(office.read_place))));
  if (cities.length === 1) {
    throw new KeywordResearchError('OFFICE_PAGES_REFUSED', `${file}: office_pages: the GBP offices sit in one office city (${cities[0]!}); office_pages needs more than one office city`);
  }
  return pages;
}
```

This exact shape was validated green against all four opl tests during planning; deviations that still pass every test are acceptable only when they keep the detail wording the tests assert (`termites`, `ants`, `office_pages`, `one office city` substrings).

5. In `buildPhrases`, filter only the office service page construction. Current code:

```typescript
...cityOffices.flatMap((entry): Page[] => [
  { page: `city/${entry.city}`, queries: [homepage.term] },
  ...entry.phrases.services.map((service: ServicePhrase): Page => ({ page: `city/${entry.city}/${service.service}`, queries: [service.head_term] }))
]),
```

becomes: `entry.phrases.services.filter((service: ServicePhrase) => plan.office_pages === undefined || plan.office_pages.includes(service.service)).map(...)` — everything else (`offices[].services`, landings, hubs, `main_keywords`, geo, homepage) untouched.

Changes in `plan-keywords.ts`:

6. Import `planOfficePages` from `./keyword-research` (add to the existing import list).
7. After `const mainPins = ...` and before the plan object assembly:

```typescript
const officePages = pinned === null ? undefined : planOfficePages(pinned.overrides, pinned.file, built, business);
```

and spread `...(officePages === undefined ? {} : { office_pages: officePages })` into the `pinned === null ? built : {...}` object. Validation must run before every write in the file: the `--head-terms` overrides write, the `mkdirSync`/`writeAtomic` pair for `plan.yaml` and `ideas-tasks.json`. It already does when placed there — keep it there.

Do not touch `merge-office.ts`, `build-phrases.ts`, `cut-ideas.ts` or anything in `arch-extract-competition-data` — mergeOffice is unchanged by design, and `planReads` belongs to another unit.

## 5. Do-not, reasons and exceptions

- Do not edit any test file: tests are locked after planning; a red planned test with correct product code returns a mismatch. Reason: the plan owns the proofs. Exception: none in the worker — the mismatch goes to A.
- Do not change the `SERVICE_SHAPE`/`OFFICE_PHRASES_SHAPE` or anything affecting `offices[].services`: criterion 1 requires them byte-equal with the no-key replay. Exception: none.
- Do not reorder, rename or reformat unrelated code in the two files: minimal diff. Exception: none.
- Do not use `git stash` (any subcommand): every worktree of this repo shares one stash and a pop can lift a sibling worker's edit. To check base behavior use a second worktree of the base. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's one returned commit, so A's cherry-pick carries all the work.
- Do not widen the refusal conditions: the one-city count keys on `slugify(cityOf(office.read_place))` over every GBP office, never the `--office` selection — a targeted run of a multi-city business must pass. Exception: none, this is locked design.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

Restated: no test edits (mismatch instead), no `offices[].services` changes, no unrelated churn, no git stash, no widened or narrowed refusal conditions — a conflict with any of these returns a mismatch with evidence to the plan author.

## 6. Ordered steps

Advisory size: 2 files, under 12 turns.

1. `keyword-research.ts`: shape keys, error code, `planOfficePages` checker, `buildPhrases` filter (criteria 1, 3, 7).
2. `plan-keywords.ts`: import, call before writes, spread into the plan (criteria 1, 7).
3. Run `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t 'opl-c'` — all six cases run; `[opl-c4]` FAILS and is expected to fail (`planReads` filtering is unit U2's, not yours); the other five must pass. Red/green: at base all six were red (`check opl-all-red-final` in the leaf implementation folder).
4. Run `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t 'omk-c3'` — must pass (criterion 2, absent-key regression guard).
5. Commit exactly your two files as one commit. Then `git reset --soft` is NOT needed if you made exactly one commit.

## 7. Commands

Targeted tests, each through `akrogon run-check` with `<name>` as given:

- `akrogon run-check --name u1-opl -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t 'opl-c'`
- `akrogon run-check --name u1-omk -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t 'omk-c3'`

Run no other suites. Never `akrogon verify` — that is A's.

## 8. Done-when, evidence and report

All five non-c4 opl cases pass, `omk-c3` passes, exactly one commit on top of the creation commit touching only the two owned files, and the commit message carries no `Test-Change:` trailer because you change no test file. Report the commit ID, paste the `check <label>: <exit> <path>` lines, and note the expected `[opl-c4]` failure explicitly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
