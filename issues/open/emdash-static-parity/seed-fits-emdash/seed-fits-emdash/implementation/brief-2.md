# Worker brief U2: seo storage keys, bucket labels, kind catalog words, wave 1

Worktree: `/home/ivan/.akrogon/worktrees/framework/seed-fits-emdash-u2` (detached at creation commit `b7181d6351`).

## 1. Goal

Implement plan decisions D7, D8, D9 of the seed-fits-emdash leaf: seo rows and entry ids keyed by the collection the entry is stored in, multi-bucket family labels carrying the parent path, and page-kind words read from the language catalogs.

## 2. Numbered acceptance criteria

1. `buildPageEntry` gains a trailing `storageCollection: string` parameter. The entry id is `<storageCollection>:<slug>` and the `ctx.seo` record key is `<storageCollection>/<slug>`. Block-type resolution inside keeps using `plan.collection.slug` exactly as today.
2. Every call site passes the storage collection: in `build-seed.ts` the rule-built family loop passes `bucket.collection` (lines ~496 and ~501, both the data-file skip and the normal call), the legacy-family loop passes `bucket.collection` (~553), the custom pages loop passes `pageCollection` (~414); in `offer-content.ts` `buildOfferEntry` passes `plan.collection.slug` (offer storage equals plan, unchanged behavior there).
3. Grep after your edit shows no remaining `buildPageEntry(` call without the new argument, and nothing else keys `ctx.seo` or entry ids by the family collection.
4. Bucket labels: for a family with more than one bucket, the root bucket (parent `""`) label is the family label, every other bucket's label is `<family label>: <parent literal path>`; single-bucket families keep the family label. `labelSingular` keeps its current derivation. No duplicate-label check anywhere — uniqueness is by construction.
5. Page-kind options and default come from the catalogs: `labelFor(labels, "kind-standard")` and `labelFor(labels, "kind-landing")` replace the hard-coded `["standardna", "odredišna"]` (~line 323) and the default `"standardna"` (~line 405). Data-carried kind values still append to the options list exactly as today, and the `SEED_OPTION_NOT_STRING` path is unchanged.
6. `kit/emdash/labels/en.json` gains `"kind-standard": "standard"` and `"kind-landing": "landing"`; `kit/emdash/labels/hr.json` gains `"kind-standard": "standardna"` and `"kind-landing": "odredišna"`. Key order inside each file follows the file's existing ordering convention; both files must end up with identical key sets.
7. The planned tests pass through the commands in section 7: the new label case and the new English-kind case in `build-seed.test.ts` are green, the catalog coverage test in `block-map.test.ts` is green, and every pre-existing case in both files still passes — including the Croatian happy-path assertions (`standardna`/`odredišna` on the hr fixture), which must keep passing unchanged. You write and edit NO test: a planned test that is wrong or stays red once your code is correct is a mismatch returned to A.

## 3. Read-first list

- `.claude/skills/dev-build-emdash/scripts/lib/offer-content.ts` — `buildPageEntry` at ~line 217, `buildOfferEntry` at ~297 delegating to it, `ctx.seo` keyed at the end of the function. Read it whole.
- `.claude/skills/dev-build-emdash/scripts/build-seed.ts` — the file you edit most: hard-coded kind words ~323, default ~405, `toBucketCollection` label assembly ~620-700, the four `buildPageEntry` call sites. Read the whole file before editing.
- `.claude/skills/dev-build-astro/kit/emdash/labels/en.json` and `hr.json` — the catalogs you extend.
- `.claude/skills/dev-build-emdash/test/build-seed.test.ts` — the planned tests, your acceptance oracle; read what the two new cases expect, change nothing in it.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

Owned paths (you touch nothing else):
- `.claude/skills/dev-build-emdash/scripts/lib/offer-content.ts`
- `.claude/skills/dev-build-emdash/scripts/build-seed.ts`
- `.claude/skills/dev-build-astro/kit/emdash/labels/en.json`
- `.claude/skills/dev-build-astro/kit/emdash/labels/hr.json`

You do NOT own `lib/block-mapping.ts` (that is U3) or `lib/route-families.ts` (that is U1). Your units are independent: nothing you write imports or depends on their output.

Concrete changes:

a. `offer-content.ts`: add the trailing `storageCollection: string` parameter to `buildPageEntry`; use it for the entry id `<storageCollection>:<slug>` and the `ctx.seo` key `<storageCollection>/<slug>`. In `buildOfferEntry`, pass `plan.collection.slug` at the delegation call. Nothing else in this file changes.

b. `build-seed.ts`:
   - Pass the storage collection at every `buildPageEntry` call site per criterion 2.
   - In `toBucketCollection`, the label is: `family.parents.size > 1 && bucket.parent !== ""` → `<family label>: <bucket.parent>`; otherwise the family label as today. The family label itself keeps its current derivation (`labelFor(labels, templateType)` with its existing fallbacks).
   - Replace the hard-coded kind options with `labelFor(labels, "kind-standard")` and `labelFor(labels, "kind-landing")`, same list assembly as today (data-carried kinds append; the `Set` dedupe keeps working). Replace the default literal `"standardna"` with `labelFor(labels, "kind-standard")`. Check every use site of the two literals in the file, including the `normalizeKind`/validation path if one exists.

c. Catalogs: add the two keys per criterion 6 to both files. Look at how the files order keys (alphabetical or grouped) and follow it exactly.

Chunks that must land first: none — you are wave 1. Shared test resource: none; your files are disjoint from U1 and U3.

## 5. Do-not, reasons and exceptions

- Do not edit any test file, fixture or helper: tests are locked; a red or wrong planned test is a mismatch returned to A with evidence. Exception: none.
- Do not touch `fill-local.ts`, `add-offer.ts`, `write-profile.ts` or any other script: the seo-key fix reaches them through `ctx.seo` keyed correctly at write time. Exception: a revised brief from A.
- Do not change how seo is stored in the seed rows (the `.emdash/seed.json` meta block shape) or the seo-plan.json shape: only the keys change. Exception: a revised brief.
- Do not add fallback logic for missing catalog keys: `labelFor` already handles resolution; the catalogs you write guarantee the keys exist. Exception: none.
- Never run any `git stash` subcommand, because every worktree of a repo shares one stash and a pop can lift a sibling worker's edit; to check behaviour on the base use a second worktree of the base instead. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft b7181d6351` and make your single returned commit once, so A's cherry-pick carries all the work.
- You run commands unattended: write no command that waits on a human; write no poll or sleep loop; run a slow command once in the foreground with the tool timeout above its expected time and wait on its exit inside your turn. A harness denial is a formulation problem: re-express the same operation inside the same grant and identity, never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch to A with the denial text verbatim. Name no env file path on a command line; a value you need that is not declared is a mismatch, not a workaround. Reason: no human answers your commands.
- Do not stop any process by command-line pattern (`pkill -f`, `killall`, `pgrep | xargs kill`): the pattern matches A's, sibling workers' and other leaves' runs. A stuck run is stopped with `akrogon stop-run <run-id>` or reported in your report.
- Restating the reasons: tests are locked because A owns them; scope discipline keeps the wave disjoint; no shape changes because fill-local consumes today's shapes; no stash because the stash is shared; unattended commands because no human is present; no pattern kills because they hit sibling processes.

## 6. Ordered steps

1. `cd /home/ivan/.akrogon/worktrees/framework/seed-fits-emdash-u2` and install dependencies: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` (budget: a few minutes; other leaves share the lock, so a wait on it is normal).
2. Read the read-first files whole.
3. Implement 4a, then 4b, then 4c. Acceptance criteria 1-6.
4. Run the targeted tests from section 7. Acceptance criterion 7. If a case other than the new ones turns red, your diff broke existing behavior — fix the product code, never the test.
5. Commit exactly your four owned files in one commit. Message: `fix(seed-fits-emdash): seo rows key the storage collection, bucket labels carry the parent path, kind words come from the catalogs` (or close). NO test files in your commit.

Advisory size: about 4 files and under 40 turns.

## 7. Commands

Targeted tests, from the worktree root:

```
bun test --isolate ./.claude/skills/dev-build-emdash/test/build-seed.test.ts -t "label"
bun test --isolate ./.claude/skills/dev-build-emdash/test/build-seed.test.ts -t "English fixture"
bun test --isolate ./.claude/skills/dev-build-emdash/test/build-seed.test.ts -t "happy path"
bun test --isolate ./.claude/skills/dev-build-astro/test/emdash-kit/block-map.test.ts
```

The `-t` filters cover the new cases plus the Croatian happy-path regression oracle without running the file's multi-minute unrelated cases; A runs full suites at implement end. Keep output through `akrogon run-check --name u2-<label> -- <cmd>` and cite the printed `check u2-<label>: <exit> <path>` lines in your report.

## 8. Done-when, evidence and report

Done when: the four commands are green, the commit holds exactly the four owned files, and criteria 1-7 hold. Report back with the commit id, pasted command results (the check citations), and these four lines filled in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
