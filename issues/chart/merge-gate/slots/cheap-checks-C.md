# Cheap checks, slot C, 2026-10-10

Question: do cheap checks run before merge through one fast entry or per suite? Repo evidence is practitioner tier at HEAD b7ff45e46 (read and measured 2026-10-10) unless marked. akrogon paths are absolute.

## 1. Pick

Per suite, as named `checks` entries that are the same scripts the gate already runs, with one mechanical assertion that `checks` and `framework:verify:fast` name the same scripts. Not a new alias.

- Add to issues/config.yaml `checks`: `lint`, `hooks:typecheck`, `hooks:typecheck:state-fixtures`, `skills:typecheck`, `fingerprint:typecheck`, `test:schema-version-bumps`, `validators:verify-secret-env`, `validators:verify-secret-env-index`, each as its own name running the package script. Add the same names to `merge_covers` (src/config.ts:65-70 refuses a name not in `checks`).
- Move `test:schema-version-bumps` from `framework:verify:rest-a` (package.json:163) into `framework:verify:fast` (package.json:166) and into `fastBaseline` (.claude/hooks/tests/verify-aliases.test.ts:11-22). The core-file conflict test (:285) is unaffected: it is a script, not a test file.
- Replace the hand-kept pair of lists with one check: verify-aliases.test.ts reads issues/config.yaml and asserts the set of `checks` commands equals the `framework:verify:fast` members plus `test_changed`. Drift in either direction fails `hooks:selftest`, which both seats and merge run.
- `hooks:selftest` stays its own `checks` name and is not part of the "cheap" claim (see pitfall P2).

Reason: akrogon runs each `checks` name separately and the red output of a named command is the finding (/home/ivan/Work/infra/akrogon/skills/implement-issue/SKILL.md:41,63,68,80; check-issue/SKILL.md:85; merge-issue/SKILL.md:41,63). A per-name entry tells the seat which suite failed without reading a bundle log, and `merge_covers` skips exactly those names at merge. The systemic defect is two lists maintained by hand that already disagree (fast lacks schema-version-bumps, checks lack lint and typecheck); the equality assertion removes the class, not the instance.

Cost, measured 2026-10-10 at load 2.35 on 32 cores: hooks:typecheck 1.9 s, hooks:typecheck:state-fixtures 0.5 s, skills:typecheck 1.8 s, fingerprint:typecheck 0.5 s, test:schema-version-bumps 0.03 s, contracts:verify 2.6 s, validators:verify-secret-env 0.01 s, biome lint over `.claude integrations shared` 0.7 s. The added set is about 8 s per `checks` run. A leaf runs `checks` at least three times (A twice, B once), so about 25 s per leaf against a 12 min merge run lost per bounce (#207: 6 of 34 bounces were lint or schema bumps). Operator edits: issues/config.yaml once. Framework leaf: package.json, verify-aliases.test.ts.

## 2. Rejected

- O1 one fast entry: `checks.fast: bun run framework:verify:fast`, `merge_covers: [fast]`. The entry is not cheap: it contains `hooks:selftest` (2398 tests, 164 files; motion-coverage-probes review-B.md:64) and today it stalled (P2). It re-runs parity, selftest and contracts that `checks` already name, so a seat runs them twice. Its red output is a bundle (`--no-exit-on-error`, package.json:166) the seat must read to find the suite. And it leaves two lists: `checks` still names parity/contracts/selftest beside `fast`.
- O2 a third alias (`framework:verify:cheap` = fast minus selftest and parity) as one `checks` name. Removes the duplication of O1 but adds a third hand-kept list and keeps the bundle output. The equality assertion in the pick gives the same guarantee with no new alias.
- O3 lint at write time through a pretool hook on Edit/Write. Catches 4 of the 10 late defects earlier still, but covers neither typecheck nor schema bumps, adds latency to every edit, and a seat's shell writes bypass it. Not a replacement for a check that blocks; could be a later addition.
- O4 run `framework:verify` at the seat. 12 min serial per run, three times per leaf, and the reviews that did it ran "against protocol" (#212). Round 3 1a keeps full verify at merge only.
- O5 pull the three core-lane defect suites (#207 class 1, x3) forward. unit-outcome-evaluator failed in `hooks:selftest` (review-B.md:148-149, unit-outcomes.test.ts), which `checks` already runs; motion-coverage-probes and log-facts-reader failed in rest-a lane suites (`test:motion-coverage`, package.json:157; log-facts tests under hooks). Those lanes are minutes, not seconds; they stay at merge under round 3 1a.

## 3. Evidence

- operator · INTAKE.md #207 class 1: 10 of 12 DEFECT bounces in suites only `framework:verify` runs (biome x4, schema-version-bumps x2, core suites x3). #212: `checks` are parity, contracts, test, test_changed, selftest; `test` and `test_changed` duplicate parity+contracts. 2026-10-10.
- practitioner · issues/config.yaml:7-15 `checks` and `merge_covers: [parity, contracts, test, test_changed, selftest]` (applied b7ff45e46). package.json:166 fast = parity, selftest, contracts, 4 typechecks, lint, 2 secret-env validators; :163 rest-a holds `test:schema-version-bumps`; :131 the gate script. 2026-10-10.
- practitioner · verify-aliases.test.ts:246-250 locks fast to exactly `fastBaseline`; :253-281 requires fast steps and base core names stay reachable from `framework:verify`; :285-287 no test file under two core scripts. Moving a script between lanes passes these once `fastBaseline` is edited. 2026-10-10.
- practitioner · /home/ivan/Work/infra/akrogon/src/config.ts:48-51 `checks`, `merge_checks`, `merge_covers`, `advisory`; :65-77 refine: covered names must exist in `checks`, non-empty covers need non-empty `merge_checks`. merge-issue/SKILL.md:41,63: merge runs uncovered `checks` then `merge_checks`, same set on rerun. implement-issue/SKILL.md:41 "cheap proof first", :63 after last unit, :68 every `checks` blocks, `advisory` is Nits. 2026-10-10.
- practitioner · measured member times above; `bun run framework:verify:fast` at the root checkout did not finish in 13 min 25 s and was killed: `hooks:selftest` had a defunct `date` child under `bun test --isolate` (pid 669578) and batch-lane-rewrite.test.ts:365 timed out at 5000 ms, with host load 2.35/32. Same shape as learnings/history/2026-10-08-bun-test-isolate-zombie-stall.md (zombie child, 11+ min). Running Bun 1.4.2 (`bun --version`); package.json:242 pins `bun: 1.4.2-canary.20261008.1`. 2026-10-10.
- practitioner · `bun run lint` exits 1 at the root checkout: biome 2.5.13 reports "Found a nested root configuration" for biome.json copies under issues/worktrees/<6 leaves>/ and .temp/proof-34b*/ (find, 2026-10-10). `biome lint .claude integrations shared` (the biome.json:10-19 include roots) exits 0 in 0.7 s.
- practitioner · `validators:verify-secret-env-index` exits 1 at b7ff45e46: env-example-drift, `.env.example` holds BOTPOISON_PUBLIC_KEY, FORMSPARK_TOKEN, FORMSPARK_WORKSPACE_ID with no declaring skill; last change abf845de2 "add issues" (operator commit, 2026-10-10). `.env.example` is byte-identical on origin/main 26320418e; whether that tip declares the names is unverified. So the next merge may bounce on BASE for a check no seat runs.
- practitioner · schema-producer-gate.ts:98 resolves the base as `git merge-base main HEAD`, not `AKROGON_BASE`; :51,67 diff `.claude/schemas/` against it. 2026-10-10.
- practitioner · run-test-changed.ts:1-10 and test-changed-ownership.json (53 lines) exist unwired (#212); selector-lock fork owns that. 2026-10-10.
- operator · systemic-structure Taken 4a: check everything outside the route before any real change. verify-speed round 3 1a: no selector or map at merge; round 4 3: `merge_covers` semantics and the 106 s saving. 2026-10-08/10.

## 4. Pitfalls

- P1 Root-checkout lint fails on nested biome roots in issues/worktrees and .temp, so `lint` as a `checks` name is red wherever worktrees live (the operator's root, any future shared checkout). Removed by linting the declared include roots explicitly (`biome lint .claude integrations shared`, 0.7 s) instead of `.`; biome.json:10-19 already names those roots.
- P2 `hooks:selftest` is treated as cheap because it sits in fast. It is the heavy member and stalled today for 13 min with a zombie child on a near-idle host. Removed from this fork by keeping the cheap claim to the seconds-long members; the stall itself belongs to load-flakes or the Bun runtime record (the pin at package.json:242 differs from the running 1.4.2).
- P3 Two lists drift again after the fix (next suite added to fast, not to `checks`). Removed by the equality assertion in verify-aliases.test.ts over issues/config.yaml.
- P4 `test:schema-version-bumps` compares against local `main` (schema-producer-gate.ts:98). In a seat worktree `main` can be hundreds of commits behind the stack base (#207: 50-235), so the gate can miss a bump or demand one already made. Removed by resolving the base from `AKROGON_BASE` as `test_changed` does (config.yaml:12), falling back to nothing.
- P5 Covered names skipped at merge are still run inside `framework:verify:fast` at merge, so no coverage gap. But a check added to `checks` and not to `merge_covers` runs twice at merge. Removed by the same equality assertion covering `merge_covers` = `checks` minus `test_changed`.
- P6 main is red today on a fast member (secret-env-index) through an operator commit. Every pre-merge check passes on the leaf, and the merge bounces as BASE. Not removed by this fork; see Q1.

## 5. Questions the fork does not ask

- Q1 Do operator commits to main (abf845de2) pass the same `checks` before push? Today main is red on `validators:verify-secret-env-index`, a check no seat runs and only merge sees.
- Q2 Should the cheap set assert the Bun runtime against package.json:242 first? The stall observed today ran Bun 1.4.2 against a 1.4.2-canary pin, and #207 attributes two bounces to a Bun pin without runtime records.
- Q3 Should `framework:verify:fast` be derived from `checks` (one source) rather than asserted equal? package.json cannot read config.yaml, so equality is the cheapest form; a generator would be a third mechanism.
- Q4 Does `advisory` (config.ts:51, Nits only) fit any of the added members, or do all block? I see none that should be advisory.
