# Opening map, slot A (written before reading map-B/map-C)

## Loops

- R1 lesson → report → guard → refusal → lesson (reinforcing). 37 of 45 reports came from one /learn-issues pass. Fixes that add a check (#996 source pins, #995 DONE-log guard, #957 residue void, #972/#977 asked-for lint bans) later refuse valid work and write new lessons. Cut: the filing bar (akrogon, recorded only) plus signpost 1a/2a in this session (close guard-only reports, delete source-form pins).
- R2 split truth (reinforcing). Two readers of one fact drift: stale manifest SHA vs live manifest (#957), DONE log vs unit-outcomes (#995), raw config vs schema default (#990), TS type vs YAML manifest (#993, #973), dilutor-fit vs PROVIDER_WEBSITE_LINKED host rule (#998, #999), docs vs live controller (#979, #980, #985). Cut: one reader per fact.
- R3 absence reads as pass (reinforcing through false confidence): zero cases exit 0 (#960), missing trap.log passes (#994), NaN TTL never fires (#990), awaiting_reply exits 0 and advances (#975), lint hides the one error under 29k infos (#968). Cut: absence is failure at the boundary reader.
- R4 shared test process (reinforcing): one process across files leaks env, cwd and module state (#974, #988, #997, #978), cleanup that never runs (#977, #987, #964), host env leaks (#958, #982, #984). Seats then file new lessons for each leak. Cut: isolate at the runner, one fixture/cleanup primitive.
- B1 model review loop with no bounded exit (balancing loop that never settles): #1000 variety pairs move instead of clearing; one repair allowance plus pairwise re-judging. Cut: bound rounds and hand the residue to the existing network-human-gate.
- B2 operator as the only balancing actor: every stuck gate ends with "only the operator can" (#957, #959 quit denied, #1000). Cut: gates end on recorded state, not on an operator rescue.

## Categories (charts)

1. issue-loops (framework): gates refuse only on current, deterministic state. #957, #995, #996. Reduces code (#995, #996 delete; #957 rebinding or narrowing).
2. test-runner-isolation (framework): multi-file runs isolated, one fixture/temp/cleanup primitive, lint shows errors. #974, #988, #997, #958, #978, #984, #987, #977, #964, #992, #976, #971, #960, #968. Mostly reduces (deletes per-file workarounds); the isolate default is config.
3. satellite-convergence (framework): satellite walks end at the human gate on recorded state, provider rules have one host reader. #1000, #975, #998, #999, #990, #994. Mixed: #1000 bounds a loop (small add), #999/#998 one host rule (reduce), #990/#994 absence-as-failure (replace).
4. contract-drift (framework): one source per contract. #973 + #993 (prune or validate the variants feature), #985, #979, #980, #966 + #991 (migrate-to-baseline), #989, #986, #970, #961. Mixed.
5. blepsis-browser-owner (blepsis): a refused launch names its holder and idle time, and an idle shared browser frees itself. #959. Adds code in blepsis; framework adds none.

## Close candidates (signpost 1a/5a/6a)

- #963 no live site (no braced bang line remains; fix would be a guard).
- #965 no live site (no dispatchFetch call remains).
- #982 no live site (no test reads child (pass)/(fail) text).
- #983 no live site (emitter retired e3cef45a3f; only test strings).
- #981 contradicted (both generated files already have freshness checks).
- #1001 not reproduced (theory only, reporter says so).
- #967 fix belongs to akrogon (lifecycle seats write report.md proof commands).
- #969 guard for code nobody wrote (lesson case fixed; asks a schema gate).
- #972 guard only (asks a lint ban; casts compile today).
- #962 already refuses loudly (stack trace instead of usage line; exit non-zero either way).

## Forks I expect

- issue-loops: #957 rebind accepted residue to the current manifest vs drop manifest binding from residue disposition vs retire residue blocking in direct mode.
- test-runner-isolation: bunfig/package-level isolate default vs a single runner script; delete per-file env workarounds or leave them.
- satellite-convergence: #1000 round bound and residue disposition at network-human-gate; #975 make awaiting_reply non-zero vs checkpoint: true.
- contract-drift: delete variants[].when/optional feature vs validate keys; migrate-to-baseline parse-check via installed parser vs close.

## Pitfalls

- Deleting a gate removes protection it gave: each removal names the test that still catches the real harm (standing design).
- Isolation slows the suite: measure before and after on the same host.
- Bounding #1000 can ship look-alike sites: the bound hands off to the human gate, never auto-passes.

## External operations

- blepsis CLI `launch`/`list_tabs`/`quit` (local binary) for #959.
- None paid in the framework charts except possibly a recorded satellite review replay for #1000.
