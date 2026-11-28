# Sub-brief U3: cut-scope, restamp, re-cut fixtures (leaf geo-reads-leave-ia-plan)

## 1. Goal

Implement plan decisions D4, D5 and the README half of D6. The leaf removed `reads` from `geo_area`/`geo_service` page-plan entries: `stamp-page-plan.ts` (already landed on your HEAD) drops `reads` from geo entries. Now the fixture machinery follows: `cut-scope.ts` keeps Buffalo geo entries by `office`, the three recorded IA plans are restamped, the three evidence scopes re-cut, and the Buffalo wireframe inputs re-derived — all by running the scripts, never hand-patching a recorded output.

## 2. Numbered acceptance criteria

1. `cut-scope.ts` `cutScope` gains an `office: string | null` last parameter: entries whose `office` equals it are kept (geo entries carry no `reads` after the stamp). `scopeOf('buffalo')` passes `BUFFALO_OFFICE`; national and ecommerce pass `null`. The existing keeps (reads intersection, unread read-less pages) stay. National and ecommerce scopes stay byte-identical; the Buffalo scope keeps all 16 geo entries.
2. `ia/{buffalo,national,ecommerce}/run/page-plan.yaml` restamped by running `stamp-page-plan.ts` on each — national and ecommerce byte-identical, buffalo unchanged except for the dropped geo `reads` keys. Never hand-edited.
3. `evidence/{buffalo,national,ecommerce}/scope.yaml` re-cut by running `cut-scope.ts` per case — national and ecommerce byte-identical.
4. `wireframes/buffalo/inputs/scope.yaml` = the re-cut evidence scope with the `/locations/buffalo-ny` entry's `locks` changed to `[Wasp removal service, Termite control service]`; `wireframes/buffalo/inputs/scope-first.yaml` = that scope.yaml minus the `/cockroaches` and `/cockroaches/buffalo-ny` entries.
5. `fixtures/ia-spine/README.md` `## Stage 5: evidence`: the scope sentence names the geo keep — `its geo pages` becomes `its geo pages (every entry whose `office` is the Buffalo office)` or equivalent wording.
6. The planned tests pass (section 7), and you change no test file.

## 3. Read-first list

- `.claude/hooks/tests/fixtures/ia-spine/scripts/cut-scope.ts` — `cutScope` (~L28-42), `scopeOf`, CLI at the bottom, `BUFFALO_OFFICE` at L20.
- `.claude/hooks/tests/fixtures/ia-spine/README.md` — stage 4 (stamp rule) and stage 5 (scope sentence).
- `.claude/skills/arch-create-ia/scripts/stamp-page-plan.ts` — usage header.
- The planned tests as the exact target: `.claude/hooks/tests/ia-spine.test.ts` `[we-c6a]` (~L4289, scope assertions), `[pci-c1]` in `.claude/hooks/tests/page-identity.test.ts` (~L245-290, byte-equality and inputs cases). Read them before editing.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Paths this unit owns (edit nothing else):

- `.claude/hooks/tests/fixtures/ia-spine/scripts/cut-scope.ts`
- `.claude/hooks/tests/fixtures/ia-spine/ia/{buffalo,national,ecommerce}/run/page-plan.yaml` (via the stamp only)
- `.claude/hooks/tests/fixtures/ia-spine/evidence/{buffalo,national,ecommerce}/scope.yaml` (via cut-scope only)
- `.claude/hooks/tests/fixtures/ia-spine/wireframes/buffalo/inputs/scope.yaml` and `scope-first.yaml`
- `.claude/hooks/tests/fixtures/ia-spine/README.md`

Chunks that must land first: U1 (`stamp-page-plan.ts` drops geo reads) and U2 (prose) — both landed; your creation commit `3d48dffd1959755c56f5b585e9ab135666228c8a` already carries them. No shared test resource.

Interface (already landed, verify with grep): `stampPlan` drops `reads` when an entry's `page_role` is `geo_area`/`geo_service`.

Commands for the restamp (run from the repo root of your worktree):

```bash
bun .claude/skills/arch-create-ia/scripts/stamp-page-plan.ts --ia .claude/hooks/tests/fixtures/ia-spine/ia/buffalo/run/ia.md --plan .claude/hooks/tests/fixtures/ia-spine/ia/buffalo/run/page-plan.yaml --phrases .claude/hooks/tests/fixtures/ia-spine/phrases/buffalo/run/phrases.yaml
```

and the same for `national` and `ecommerce`. The re-cut:

```bash
bun .claude/hooks/tests/fixtures/ia-spine/scripts/cut-scope.ts --case buffalo
bun .claude/hooks/tests/fixtures/ia-spine/scripts/cut-scope.ts --case national
bun .claude/hooks/tests/fixtures/ia-spine/scripts/cut-scope.ts --case ecommerce
```

(verify these invocations against the scripts' usage headers before running — the flags above are the usage-header forms).

## 5. Do-not, reasons and exceptions

- Do not write or edit any test file. A planned test that is wrong or red once your work is correct is a mismatch returned to A with evidence, never a test fix. Exception: a revised brief from A.
- Never hand-patch `ia/**/page-plan.yaml` or `evidence/**/scope.yaml`: they are recorded outputs and the chain only stays honest when scripts produce them. The `wireframes/buffalo/inputs/` files are derived inputs (not recorded outputs), so editing copies is correct there — copy the re-cut evidence scope, then apply the two documented edits.
- Do not touch `parse-list.yaml` or any evidence digests — every geo read duplicates a non-geo read, so the parse list is unchanged by design; the test `[we-c6a]` asserts it.
- Do not touch `phrases/`, `reads/`, `wireframes/` sessions, `seo-planning/`, `audit/` or any other fixture path — out of scope, no consumer reads geo reads.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit. To check behavior on the base, use a second worktree of the base instead. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft 3d48dffd1959755c56f5b585e9ab135666228c8a` and make the unit's returned commit once, so A's cherry-pick carries all the work.
- Do not widen scope; return a mismatch instead. Exception: a revised brief from A.

## 6. Ordered steps

1. Read `[we-c6a]` and `[pci-c1]` as the exact target assertions (criterion 6).
2. Edit `cut-scope.ts` (criterion 1): add the `office` parameter and the office-keep, wire `BUFFALO_OFFICE` in the buffalo branch, pass `null` for national/ecommerce. Confirm `ONE_READ` is still used for the non-buffalo read ids.
3. Restamp the three plans with the stamp commands (criterion 2). Verify byte-identity: `git status`/`git diff` on `ia/national/run/page-plan.yaml` and `ia/ecommerce/run/page-plan.yaml` must show no change; buffalo shows only dropped geo `reads` keys. If national or ecommerce changed, something is wrong — investigate, do not commit.
4. Run the three `cut-scope.ts` commands (criterion 3). Same byte-identity check for national/ecommerce.
5. Derive the wireframe inputs (criterion 4): copy `evidence/buffalo/scope.yaml` to `wireframes/buffalo/inputs/scope.yaml`, apply the locks edit on `/locations/buffalo-ny` (currently two services: Wasp removal service, Termite control service); copy to `scope-first.yaml` and remove the `/cockroaches` and `/cockroaches/buffalo-ny` entries. (Match the current files' exact YAML formatting.)
6. Edit the README stage 5 sentence (criterion 5).
7. Run the section 7 commands; all must pass. Before your change, the byte-equality and scope cases are red (fixtures still carry geo reads); after it, green.
8. Commit everything as ONE commit in your worktree (script + fixtures + README).

Advisory size: 7 files (most generated) and under 25 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run in your worktree after `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`:

```bash
akrogon run-check --name u3-we-c6a -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t 'we-c6a'
akrogon run-check --name u3-pci-c1 -- bun test --isolate ./.claude/hooks/tests/page-identity.test.ts -t 'pci-c1'
akrogon run-check --name u3-ia-c5 -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t 'all 25 geo areas'
akrogon run-check --name u3-geo-join -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t 'geo pages join area and office'
akrogon run-check --name u3-c13a -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t 'ia-c13a'
akrogon run-check --name u3-ipd1b -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t 'ipd-c1b'
akrogon run-check --name u3-gso -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts -t 'gso'
```

## 8. Done-when, evidence and report

Done when all section 7 commands exit 0, the byte-identity checks of steps 3-4 hold, and the owned paths carry the changes as ONE commit. Keep command output through `akrogon run-check` and cite the printed `check <label>: <exit> <path>` lines; paste at most short excerpts. Also paste the `git diff --stat` of your fixture changes.

The commit message carries no `Test-Change:` trailer — this unit changes no test file.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
