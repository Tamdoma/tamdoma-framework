# Systems pass, merged (A, B, C), 2026-10-10, abf845de2

Sources: systems-A.md, systems-B.md, systems-C.md. Method: Meadows leverage points, Senge/Kim archetypes, Sterman delays and Repenning-Sterman capability trap (A,B,C; B checked Meadows, Sterman 2005 paper and Kim online 2026-10-10, A and C from memory).

## Cross-chart mechanisms
- X1 Fixture-defined truth. Balancing loop closes on "suite agrees with author's fixture", not "works on real host" (A,B,C). Evidence: dry run skips whoami preflight/index.ts:137,159 (A,B,C); offline-cloudflare stub claims 4.54.0 answers whoami --json, index.ts:3-5 (C); export-raw.sql no FTS (A,B,C); schedule fixture /repo/consumer (A,B,C); canned drip ideas run-drip-cadence.ts:585-602 (A,B,C); audit reads its own shape (A,B,C); install-time PATH (A,C). Archetype Shifting the Burden + Eroding Goals (A,C), hypotheses not diagnoses (B).
  Leverage options: (a) per-pin conformance recordings: real-run transcripts per pinned tool command, stubs replay them, re-record on pin bump, fixture without recording fails contracts (C); (b) consumer tests read the producer's real output (round trip) (A,C); (c) dry run must exercise the read-only form of what it validates (A,C); (d) representative real-condition scenarios drawn from reports, smallest proofs at owners, no mega-suite or support-claims manifest (B).
- X2 Split contracts: writer and reader, lock and guard, blueprint and skill each hold a private copy (A,B,C). Evidence: #184 #188 #183 #192 #177 #176 #180 #194 #186 (A,B,C). validate-handoff-schema.ts:1334 flattens subroutine inputs into dispatch inputs (B); write-lane reachability checks declaration not phase permission (B); blueprint route refs not checked by contracts-verify (C).
  Leverage options: (a) one schema module per shared artifact, imported by writer and reader, plus an artifact registry file name -> schema -> writer -> readers that contracts-verify reads (C); (b) contracts-verify cross-checks declared pairs from existing declarations, no new registry file whose drift becomes a stock (B); (c) handoff inputs are dispatch-time knowledge only, subroutine-internal values are route-internal (A,B,C); (d) static check of blueprint route references against skill routes (B,C).
- X3 Validation after the irreversible step (A,B,C). Evidence: #177 checkpoint before registry check, #178 Worker created before remote proof (static bring-up skips verifyRemoteProductionCommit that EmDash bring-up runs at deploy-core.ts:2477 (C rebuttal R1)), #186 after 12 phases, #207/#212 lint at merge, #209 red runs on, #201 months, #203 Clarity.
  Leverage: route step 1 validates everything the route needs before any write (A,C); B rebuttal F1: outside inputs before any mutation, each producer output before its consuming effect; C adds a contracts-verify rule that step 1 declares `validates:` covering later inputs (C only).
- X4 Gates measure artifacts, not outcomes (A,B,C). Storefront, product facts, #188 stub ideas, #193 live URL. Leverage: outcome checks on built dist or live host plus a sanctioned path from a consumer fix to a blueprint contract (A,C).
- X5 Consumer patch stock, capability trap (A,C; B as per-chart R loops). 11 of 37 seeds report a local patch (C grep). R: patches -> update cost -> deferred updates -> drift -> more patches. merge-gate throughput is the drain for every chart (C).
- X6 Strings crossing interpreter boundaries (B M2, C M6). 29 `.pathname` file-URL sites, 69 files already use fileURLToPath (C). C: lint ban + one shared systemd renderer + process.execPath. B: one resolved context, but URI, BUN_OPTIONS and systemd are different grammars, no universal escaping helper.

## Grouping proposals
- Systemic chart: A `proof-reality` (X1+X2); C `shared-contracts` (X1+X2 rules, charts 1,2,3,4,5,8 become instances); B `dispatch-contract coherence` (#179 #180 #183 #192 seams) plus shared scenario capability. All three: per-bug charts keep their concrete fixes.
- Splits (B): satellite-maintenance -> current-network production vs frozen compatibility; emdash-fleet -> recoverable snapshot (#196 #197) vs unattended execution (#198 #200).
- Merges (C): #190 #198 #200 -> paths-cross-boundaries; storefront + product facts -> commerce-outcome-contracts.
- merge-gate first by effect, as drain (C). No dependency ordering (A,B,C).

## Lock challenges
- L1 verify-speed "every failure shown": challenge at merge only, outer level exits after red fast, lane-internal lists kept (B,C,A). Cancellation must clean children and keep root-state guard (B).
- L1b "no ceiling": keep; per-run timing recorded fits the lock (A,B,C). Blocking budget would reopen it.
- L1c "no selector": merge keeps full proof; seat-time test_changed selector is a different scope, ask operator (A,B,C).
- L2 inline-effort-block: not reopened; guard half never implemented (C: inline-effort-unpin plan.md:21,63). Discriminator: `lane: script` (C) vs `context: fork` declaration as the lock wording says (B). Lock inventory misses dev-build-emdash (C).
- L3 satellite freeze vs schema const "no upgrade step": keep freeze, add version-keyed read-only loader for status/shutdown; schema rule becomes "bump ships a migration or a frozen-read path" (B,C,A).

## Points where slots differ
- Artifact registry file (C) vs derive from existing declarations, no new registry (B).
- Conformance recordings per pin (C) vs representative scenarios at owners (B).
- Effort discriminator lane:script (C) vs context:fork (B).
- Granularity: B splits two charts, C merges two pairs.
- #208 scratch rule: contracts grep rule (C) vs no leaf without a live conflict (B).

## After rebuttals
B: systems-rebuttal-B.md (F1-F4). C: systems-rebuttal-C.md (R1-R7). C withdrew lane:script, the registry file, the #208 leaf and paths-cross-boundaries, and accepted the emdash-fleet split.
