# Plan: bun-test-path-args

Coverage check in `verify-aliases.test.ts` must refuse a `bun test` arg under a dot-directory written without `./`, and live instruction lines under `.claude/` with the bare form get `./`.

Base: `7923277b287a714a9693f38e83c3058ccd50641d`. Worktree: `/home/ivan/.akrogon/worktrees/framework/bun-test-path-args` (deps installed with `bun install --frozen-lockfile --backend=copyfile`).

## Read-first

- `issues/open/bun-test-path-args/bun-test-path-args/brief.md`, `design.md` — authoritative leaf folder.
- `.claude/hooks/tests/verify-aliases.test.ts` — `normalizeTestArg` (~line 125), `bunTestInvocations` (~line 155), `expandScriptFiles` (~line 199). The committed red test sits before `expansion honours --path-ignore-patterns`.
- `package.json` scripts — every `bun test` arg at base already uses `./.`; none is bare-dot (verified by grep below, zero bare matches).
- `learnings/history/2026-10-03-bun-hidden-test-path.md` + `learnings/LESSONS.md:161` — stays (design: Retire clause unmet, prose lines stay unguarded).
- `issues/chart/test-proof-integrity/forks/test-path-args.md` — fork record with the Bun 1.4.4 proof (mixed command skips the hidden file, exit 0).
- `.claude/hooks/AREA.md`, `.claude/guides/testing.md` — area docs; no doc change needed.

## Decisions

- **D1** — Refusal lives in `expandScriptFiles`'s `arg` loop, on the **raw** `arg` before `normalizeTestArg` strips `./`. Condition: `arg.startsWith('.') && !arg.startsWith('./')` → throw naming the script and the raw arg. `normalizeTestArg` is unchanged — checking after it would erase the distinction the check exists to enforce. `.` alone still reaches the existing `entry === ''` whole-repo throw; `..`/`../` forms also refuse (outside the criterion's dot-directory scope but equally unreadable as paths by Bun; no live arg uses them).
- **D2** — Error message contains the script name and the raw arg verbatim, matching the file's existing throw style (`` `Whole-repo bun test arg in ${name}: ...` ``). Tests assert both substrings, not the full string.
- **D3** — Answering the design's `Open for the plan:` — the coverage path already reads a scripts map through `expandScriptFiles(scripts, name, tree)`; the smallest seam is that existing signature. No new entry point: the committed test calls `expandScriptFiles` with a fixture scripts map for the broken/good cases and loops `Object.keys(current.scripts)` for the real-manifest clause. `bunTestInvocations` stays unchanged — it has no script name for the message, and the refusal is per arg anyway.
- **D4** — Broken fixture bodies are built from a `bare` constant inside the test so the criterion-2 report grep finds no `bun test .x` instruction literal inside `verify-aliases.test.ts` itself.
- **D5** — Report grep for criterion 2 (same command at plan re-grep and implement proof):

  `grep -rnE 'bun test[^&#|;]*? \.[^/.[:space:]]' .claude/ | grep -v node_modules`

  Matches `bun test .x` first-arg, later-position and flag-separated forms (`bun test --timeout=60000 .claude/x`); excludes `./.` and `../` forms. Known blind spot: a second `bun test` segment after `&&`/`|`/`&`/`#` inside one line is not matched — acceptable; the corrected lines contain none.
- **D6** — Exemption boundary at implement time: `dev-cf-pages-deploy/kit/quickref.md:83`, the three `recording/` READMEs and the two `client-voice-spine` `meta.json` `proof` fields stay byte-identical. Everything else that matches D5's grep gets `./`.
- **D7** — `verify-lane-limit` also edits `verify-aliases.test.ts` (runner-flag pins) — textual overlap only, no coordination in this leaf; merge handles whichever lands second.

## Waves

2 units, 1 wave. Disjoint owned paths, no shared test resource, no prerequisite ordering.

### Unit 1 — coverage gate

Owns: `.claude/hooks/tests/verify-aliases.test.ts` (implement the D1 throw; the test case is already committed on the leaf branch as `4a43e25d4a`).

Changes:
- In `expandScriptFiles`, inside the `for (const arg of invocation.paths)` loop before `const entry = normalizeTestArg(arg)`, add the D1/D2 throw.
- No changes to `normalizeTestArg`, `bunTestInvocations`, `worktreeTree`, `baseTree`, `coreCoverage`, or package.json.

### Unit 2 — instruction lines

Owns:
- `.claude/hooks/tests/satellite-review-spine.test.ts:23` — `Run:` comment: add `./` (keep `--timeout=60000`).
- `.claude/skills/arch-define-entity/test/business-name.test.ts:10` — `// bun test` comment: add `./`.
- `.claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts:7` — `// bun test` comment: add `./`.
- `.claude/workflow/scripts/check-unit-outcome-proof.test.ts:22` — `Run:` comment: add `./`.
- `.claude/hooks/tests/fixtures/unit-outcome/extraction-review/README.md:38` — command line: add `./`.
- `.claude/hooks/tests/fixtures/unit-outcome/satellite-update/README.md:38` — command line: add `./`.

The 4 edited `.test.ts` paths are test-matched files — their commit carries a `Test-Change:` trailer naming each touched test path (one line each, single trailer block; see learnings/history/2026-10-24).

No agent or human doc is affected beyond these lines: `.claude/hooks/AREA.md`, guides, skill docs and `learnings/LESSONS.md` are unchanged (the 2026-10-03 lesson line stays per design).

## Criteria → proofs

### Criterion 1

*Given a fixture manifest whose script runs `bun test .claude/x.test.ts vis/v.test.ts`, the coverage check fails naming that script and `.claude/x.test.ts`. With `./.claude/x.test.ts` it passes. The repo's own `package.json` still passes.*

- Boundary: `expandScriptFiles` in `.claude/hooks/tests/verify-aliases.test.ts`.
- Test (committed `4a43e25d4a`): `a bare dot-directory bun test arg is refused naming script and arg` — broken manifest throws naming script and arg (first, second and flagged arg positions); good manifest with `./` returns both files; every `current.scripts` entry expands without throwing (the `package.json`-still-passes clause).
- Observation: throw vs return value at the function boundary; before-fix state observed red — `Received function did not throw; Received value: [".claude/x.test.ts", "vis/v.test.ts"]` (the file was counted covered, exactly the #669 blind spot).
- Proof command: `bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts` — exists at base; criterion wording locks it.
- Product failure caught: a bare-dot arg lands in `package.json`, Bun skips the file in a mixed command, exit 0, coverage map calls it covered — the only gate owning "every listed test file runs" stays blind. With the fix, `coreCoverage` propagates the throw and the run fails.
- Size: seconds. Rerun trigger: any change to `expandScriptFiles`, `bunTestInvocations`, `normalizeTestArg`, or `package.json` script bodies.
- Red evidence: `check criterion-1-red: 1` — log `implementation/check-criterion-1-red-1795000297731-2718533.log`: 30 pass, 1 fail, only the new case.

**Conditions traced (each decision vs the criterion):**

| Condition | Decision | Case or traced reason |
|---|---|---|
| Fails *naming script and arg* | D1/D2 | `toThrow('lane-broken')` + `toThrow('.claude/x.test.ts')` — shown red at plan (no throw exists). |
| Passes with `./` | D1 | `lane-good` returns `['.claude/x.test.ts', 'vis/v.test.ts']`. |
| Repo `package.json` still passes | D1 | per-script `current.scripts` loop inside the committed test; green today (the not.toThrow leg already holds). |
| Refusal is not positional (only first arg checked) | D1 | `lane-broken-second` (bare arg second) and `lane-broken-flagged` (bare arg after a flag) — both shown red by the same missing throw. |
| Check judges the raw form, not the normalized path | D1 | check is placed before `normalizeTestArg`; a check after it would pass `lane-broken` — the red state is exactly that hole, already shown. |
| Non-path filter words still allowed | D1 | `name-filter-word` arg in `lane-good` produces no throw (not a file, not a dot-arg). |
| `--path-ignore-patterns` values not refused | D1 | the flag value never enters `invocation.paths` (existing parsing, covered by the `--path-ignore-patterns` test). |

### Criterion 2

*Outside `quickref.md` and recording artifacts, no line under `.claude/` tells a session to run `bun test .<dir>/...` without `./`.*

- Observation: the D5 grep output committed at the head of `implementation/report.md`, each remaining match classified as the exempt `quickref.md` file or a recording (`recording/` folder or `meta.json` proof field).
- Base re-grep at plan (16 matches): the 6 lines to fix (unit 2), exempt `quickref.md:83`, 3 `recording/` READMEs, 2 `meta.json` proofs, and — after D4 — zero matches in `verify-aliases.test.ts`. Re-ran after the D4 test refactor: remaining matches are exactly the 6 fix lines + 6 exempt lines = 12 expected.
- Size: seconds. Rerun trigger: any `.claude/` text edit.
- Conditions: no plan decision reachably breaks the criterion — D1 guards `package.json` content only; the only `.claude/` text writes are unit 2's own `./` insertions and the already-committed D4 test (which adds no matching literal by construction).

## Env / grants

No `Missing:` lines in `akrogon status bun-test-path-args`; `env: []`, `grants: []`. No paid or model launches in the plan — no count lines needed.

## Notes for review

- Brief vs design: no conflict found.
- The `--path-ignore-patterns` parsing, `normalizeTestArg` and the coverage consumers are all unchanged; the only new behavior is the throw, so `hooks:selftest` and every other existing consumer keep working once the fix lands (the red test is the only failure until then).
