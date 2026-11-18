# Report: bun-test-path-args

Criterion-2 grep at head `61aaeada25` (command: `grep -rnE 'bun test[^&#|;]*? \.[^/.[:space:]]' .claude/ | grep -v node_modules`; kept: `check criterion-2-grep: 0 implementation/check-criterion-2-grep-1795000700505-2948160.log`):

```
.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/meta.json:74:    "proof": "bun test .claude/hooks/tests/client-voice-spine-adaptations.test.ts replays each declared transform over original/ and reproduces the committed file byte-for-byte; the diff.txt case regenerates it from the live before/after trees",
.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/meta.json:58:    "proof": "bun test .claude/hooks/tests/client-voice-spine-adaptations.test.ts replays each declared transform over original/ and reproduces the committed file byte-for-byte",
.claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/recording/README.md:45:`bun test .claude/workflow/scripts/check-unit-outcome-proof.test.ts`
.claude/hooks/tests/fixtures/unit-outcome/rendered-review/nav-wrap/recording/README.md:30:`bun test .claude/workflow/scripts/check-unit-outcome-proof.test.ts` replays this snapshot. It
.claude/hooks/tests/fixtures/unit-outcome/rendered-review/stub/recording/README.md:45:`bun test .claude/workflow/scripts/check-unit-outcome-proof.test.ts`
```

Each remaining match is a recording per the criterion's exemption: 2 `client-voice-spine` `meta.json` `proof` fields (recording meta.json files) and 3 READMEs inside `recording/` folders. `dev-cf-pages-deploy/kit/quickref.md` no longer matches at all — `client-skill-verify` removed its `bun test` line on main (`9797fd04e6`).

## Refreshes

- Base `7923277b28` → `9797fd04e6`, head `4a43e25d4a` → `5d09c678d0` (rebase, no conflicts). `quickref.md`'s bare line was removed on main between plan and implement; plan D6's exemption list still holds since no match remains.
- Post-implement refresh: main unchanged, branch already current.

## Units (delegated, 1 wave of 2)

- **u1** commit `5694a82ac5`, cherry-picked as `02b7fed544`: `expandScriptFiles` throws `Bare dot-path bun test arg in <name>: refusing to expand <arg> silently` on a raw arg starting `.` but not `./`, before `normalizeTestArg`. 3 lines added.
- **u2** commit `592b711a5a`, cherry-picked as `61aaeada25`: `./` inserted in 6 instruction lines (4 Run: comments, 2 fixture READMEs). Exempt recording files untouched.
- Both worker worktrees removed after picks.

## Changed files and reasons

- `.claude/hooks/tests/verify-aliases.test.ts` — test commit `5d09c678d0` (planned red, plan phase) + `02b7fed544` (the refusal, unit 1).
- `.claude/hooks/tests/satellite-review-spine.test.ts`, `.claude/skills/arch-define-entity/test/business-name.test.ts`, `.claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts`, `.claude/workflow/scripts/check-unit-outcome-proof.test.ts` — `./` in Run: comment (unit 2, `61aaeada25`).
- `.claude/hooks/tests/fixtures/unit-outcome/extraction-review/README.md`, `.claude/hooks/tests/fixtures/unit-outcome/satellite-update/README.md` — `./` in replay instruction line (unit 2, `61aaeada25`).

## Proofs

- **Criterion 1** — `bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts` on head `61aaeada25`: `check criterion-1-proof: 0 implementation/check-criterion-1-proof-1795000700559-2948158.log` — 31 pass, 0 fail. The planned test now throws on the bare form (first/second/flagged positions), passes `./`, and every real `package.json` script expands cleanly.
- **Criterion 2** — grep at head of this report: `check criterion-2-grep: 0` — exactly the 5 exempt recording matches remain.
- **Per-pick checks**: `check u1-verify-aliases: 0`, `check pick-u1-verify-aliases: 0`, `check pick-u2-changed-tests: 0` (63 pass across the 4 edited test files), `check u2-grep: 0`.
- **akrogon verify** on committed head `61aaeada25`: `verify leaf 61aaeada2572915392a9b4d25a6d0a0ea5647dae: green` — ran every `checks` command (cheap lane) on a fresh checkout.

## Count lines / grants

No paid or model launches; `grants: []`. Nothing counted.

## Later commits

- `923544e1d9` trailer-only citation commit: the two unit-outcome fixture READMEs are test-matched files and needed `Test-Change:` lines after the `check.review` move refused them. Committed head at handoff: `923544e1d9` (verify green on `61aaeada25`, the last code commit; the trailer commit changes no files).

## Known limitations / unverified criteria

- None. The grep has one recorded blind spot (plan D5): a second `bun test` segment after `&&`/`|`/`&`/`#` on one line is not matched; no such line exists under `.claude/` at this head.
