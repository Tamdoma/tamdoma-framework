# Systems pass, slot C

Code read at abf845de2, 2026-10-10. Paths relative to the framework root. Seed claims are tier operator unless marked. Method sources at the end.

## 0. Cross-chart mechanisms (one mechanism, many charts)

### M1. Fixture-defined truth
Gates balance toward "suite agrees with the fixture the skill author wrote", not "works on the real host".
- Stock: fixture/reality gap = connector behaviours asserted only against hand-written stubs. Inflow: every new connector test written from the author's belief about the tool. Outflow: a consumer runs it on a real host and files a seed (weeks). Rate control: none in-repo; no record says "pinned tool X was exercised for commands [..]".
- Evidence: `dev-cf-pages-deploy/test/offline-cloudflare/index.ts:3-5` stub "answering the wrangler 4.54.0 CLI surface ... whoami --json"; real 4.54.0 rejects `--json` (#185). `data/wrangler-version.txt` = 4.54.0. `subroutines/validation/preflight/index.ts:137,159,167` skip whoami, liveness on `dryRun`, so every blueprint dry run is green. `test-audit-satellite-network/scripts/audit-core.ts:143-145,925` reads `urls?`; producer writes `pages[].dilutors[]`; no schema file names `dilutors.json` (only SKILL.md/process.md and fixture-network tests) (#184). `admin-emdash-fleet/test/fixtures/export-raw.sql` no FTS (#196). `admin-emdash-fleet/test/schedule-install.test.ts` path `/repo/consumer` (#198). Install-time verify runs under the session PATH (#200). `write-satellite-publish-cadence/scripts/run-drip-cadence.ts:585-602` canned `canned-llm-output` or `local-deterministic` drafts (#188). `dev-build-emdash` launch-preflight passes a site convert cannot handle (#186). Inverse case: `admin-factory-update/test/fixture-harness.ts:21` red only in test, production fine (#190).
- Loops: B1 (wrong target) "suite green" ⇒ stop. R1: fixture-green release ships → consumer hits host → local patch → seed → fixture edited to match the patch, still a fixture → next pin bump repeats. Archetype: Shifting the Burden (stub replaces host probe) with Eroding Goals (dry-run accepted as proof).
- Charts: satellite-deploy-truth, satellite-maintenance, emdash-fleet-hosts, emdash-convert-fit, test-paths-with-spaces.
- Leverage (information flow + rule): a per-pin conformance record. Any pinned external tool (wrangler, bun, D1 export, systemd) carries a recorded real-run transcript for every command the skill issues, re-recorded on pin bump; stubs replay those recordings instead of hand-written answers. Done rule: a connector fixture without a matching recording fails contracts. Breaks: pin bumps need credentials and a throwaway account; mitigate by recording per bump, not per run. Invites: stale recordings; tie recording hash to the pin value so a bump without re-record fails.

### M2. Split contracts: producer and consumer each own a private definition of one shared artifact
- Stock: unverified contract assumptions = artifacts with more than one independent definition. Inflow: each new skill or subroutine declares its own reader type or doc prose. Outflow: consumer report. Rate control: contracts-verify checks skill shape, not cross-skill artifact agreement.
- Evidence: #184 shape (above). #176 seed form vs prep base: blueprint `local-business-website.md:1056-1057` seeds `output_dir`+`repo_subdirectory`, prep decides base per closed leaf workers-subfolder-deploy D3 (repo-clone-relative), `kit/quickref.md:44` and `emit-deploy-config.md:86-89` name no base. #177 registry schema read only at bring-up: `deploy-core.ts:89,708`; prep consumes `handoff.inputs.workers_dev_url` at `:369,399` and never derives it from the registry (`:1064` does, in bring-up). #180 internal subroutine outputs declared as handoff inputs: `arch-create-analytics-config/subroutines/apply/execute-api-sequence.md:10-16,69-71`. #181 path form: parity wants `/.spec/...`, gate scripts `path.resolve`, binding passes raw at `hooks/posttool/skill-completion.ts:1010-1022`. #183 blueprint names a route the skill does not declare: `local-business-website.md:1203,1611` vs `dev-cf-workers-deploy/SKILL.md:160-168`; caught at runtime by pretool, not at contracts-verify. #188 items 1-2: engine reads a file nothing in v2 writes (`run-drip-cadence.ts` network-root `network-config.json`; no producer of the pools or page inventories found outside `cast-satellite-status-report/test/run-fixtures.ts`). #194 schema const bump without migration or compatibility: `workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json:37-38` "no upgrade step exists", `additionalProperties:false` at `:6`. #186 converter assumes current kit, no kit version marker on built sites (`write-profile.ts:50,52,298,342,443`). #192 frontmatter rule changed (lock fix-mechanism), guard unchanged: `hooks/infrastructure/effort-guard.ts:97-98` blocks null pin, no `lane` input anywhere in the file.
- Loops: R2: more skills → more private copies → more drift → hand workarounds and direct-mode handoffs (#194 "fall back to a direct-mode handoff") → fewer blueprint-mode runs exercise the contracts → drift found later. Archetype: Fixes that Fail (each point fix adds one more private copy).
- Charts: workers-deploy-run (#176 #177 #183), analytics-apply-declined (#180 #181), satellite-deploy-truth (#184), satellite-maintenance (#188 #194), emdash-convert-fit, script-lane-effort.
- Leverage (rules): one schema module per shared artifact under `_shared`, imported by writer and reader; contracts-verify rule: an artifact file name read by skill A and written by skill B must resolve to one schema; blueprint route references (`route:` in phase text and the gate table) checked statically against skill `routes:` at contracts-verify. Handoff inputs are only values the orchestrator can know at dispatch; values produced between subroutines are route-internal (rule, enforced by the handoff schema check). Breaks: one-time migration of about a dozen artifacts. Invites: schema sprawl; mitigate with one artifact registry file listing name → schema → writer → readers, which the rule reads.

### M3. Validation after the irreversible step (long feedback delay)
- Stock: side-effects created on inputs later found bad: half-wired Workers, approved checkpoints, merge-slot minutes, live 404s.
- Evidence: #177 checkpoint approved before the registry check (`deploy-core.ts:708` first read in bring-up). #178 `verifyRemoteProductionCommit` exists (`deploy-core.ts:92`) yet static bring-up creates Worker and Builds before the remote is proven, failing at `BUILD_POLL_FAILED`. #186 one failure at a time at convert step 1 after 12 phases. #207/#212 merge is the first full suite (`issues/config.yaml` checks = parity, contracts, selftest; lint, typechecks, schema bumps only in `package.json:166`). #209 red known at the end (`package.json:165` `--sequential --no-exit-on-error fast core`). #211 no duration output anywhere in `hooks/scripts/run-with-root-state-guard.ts` (grep for Date.now/performance.now/duration: none). #201 404 live for months; #203 found by Clarity, not a gate.
- Loops: B3 (wrong target): a phase gate checks "inputs present for this step" and the checkpoint signals "safe to proceed", so the operator approves on false confidence. Archetype: Fixes that Fail. Meadows: delay length in a feedback loop is itself a leverage point.
- Charts: workers-deploy-run, emdash-convert-fit, merge-gate, storefront-build-quality.
- Leverage (rule): first step of every route validates everything the whole route needs (registry schema, remote state, kit version, tool version) before any write, and a route-level "fit check" is a mandatory subroutine shape, checked by contracts-verify (route step 1 declares `validates: [..]` covering every later step's inputs). At merge, cheap checks run before the slot (see merge-gate). Breaks: longer preflights. Invites: preflight drift from the steps it covers; the declaration ties them.

### M4. Consumer patch stock, merge throughput as the drain (capability trap)
- Stock: consumer local patches. 11 of 37 seed files say a local patch or local fix was applied (grep `issues/seeds`, 2026-10-10): #181, #183, #195, #196, #197, #198, #200 among them. Inflow: every M1/M2/M3 hit on a real host. Outflow: upstream leaf merged and consumer updated. Rate control: merge throughput 1.92 leaves/h with about 40% bounce (#207, tier operator) and `admin-factory-update` stopping on local edits (`SKILL.md:5,27,31`: list, seed, then `--overwrite` removes them).
- Loops: R4: patches accumulate → update cost rises (diff listing, re-patch after overwrite) → operator defers updates → consumer drifts from release → more patches. B4 (wrong target): factory-update balances toward "consumer byte-identical to release", not "consumer works". Archetype: Shifting the Burden (Senge) / capability trap (Repenning and Sterman): firefighting in consumers starves the upstream fix, and the upstream never sees the host.
- Charts: all. merge-gate is the drain rate for every other chart's stock, so it is first in order of effect even though no akrogon dependency exists.
- Leverage (flow structure + information): raise the drain (merge-gate) and carry the consumer diff into the leaf as the starting patch (seed template field, akrogon side). Breaks: nothing in framework. Invites: patches copied upstream without the schema fix (M2); the M2 rule catches that.

### M5. No outcome goals in blueprints; findings land in consumer commits
- Stock: quality knowledge held only in consumer repos (commits 37f86e5a7, 623314904, 2b481edff, f7fc58bb6, 30a63b5a1, 49a09fc4b, dfcaedef2, tier operator). Inflow: each post-launch finding fixed in place. Outflow: a seed, months later.
- Evidence: `workspaces/website/blueprints/ecommerce-website.md` has no first-screen rule (grep fold/390: none), intake lists shipping policy (`:624,659`) but no per-product facts; `design-create-components` has no card tap rule (grep stretched/tap target: none); `dev-build-astro/scripts/verify-nav-closure.js:90-95` checks nav spec hrefs, not emitted anchors; `kit/pattern-optimized-image-template.astro:34` local only. #188 item 3: gate checks "suggestions file exists", stub strings pass.
- Loops: B5 (wrong target): blueprint gates balance toward "phase artifacts produced", not "buyer can buy on a phone", "crawler gets 200", "idea is real". Archetype: Eroding Goals (the acceptable outcome drifts to whatever shipped) plus Shifting the Burden to the client's correction rounds.
- Charts: storefront-build-quality, product-facts-intake, satellite-maintenance (#188 item 3), satellite-deploy-truth (#193 live URL truth).
- Leverage (goals + information flow): blueprint phases carry outcome contracts measured on the built dist or the live host (first-screen geometry at 390x844, every emitted internal href resolves, image bytes vs rendered size, whole-card link, product fact fields present), and a sanctioned path from a consumer fix to a blueprint contract edit. Breaks: more render-time checks; keep them in the existing verify lanes. Invites: a checklist that grows without pruning; each contract names the finding it came from.

### M6. Strings crossing an interpreter boundary unencoded or unquoted
- Stock: 29 `new URL(..., import.meta.url).pathname` sites (grep 2026-10-10; 69 files already use `fileURLToPath`), unquoted systemd `ExecStart` (`admin-emdash-fleet/scripts/run-schedule-install.ts:57,79`), bare `"bun"` child spawns (`run-backup.ts:57,74`, `run-health.ts:51,68`), `BUN_OPTIONS: "--preload " + path` (`dev-cf-pages-deploy/test/_helpers/network-fixture.ts:332`, `test/offline-cloudflare/self-test.test.ts:62`).
- Loops: B6 (wrong target): tests run on paths without spaces (M1), so the class is invisible until a Windows/macOS-migrated folder. R6: each fix quotes one site; the pattern keeps being copied.
- Charts: test-paths-with-spaces (#190), emdash-fleet-hosts (#198 #200).
- Leverage (rule): lint ban on `.pathname` of a file URL (require `fileURLToPath`), one shared systemd unit renderer that quotes every argument and writes `Environment=PATH`, child spawns use `process.execPath`. Plus one verify run from a spaced checkout path recorded as fixture reality (M1). Removes the class; cost is one lint rule and one shared helper.

## 1. Per chart

### workers-deploy-run (#176 #177 #178 #183)
- Stocks: operator confusion about `output_dir` base (doc drift after D3); registries that pass prep and fail bring-up; half-wired Workers; stale `workers-deploy-error.json` (`deploy-core.ts:238-239` writes, nothing clears on a crash path); consumer route patch (#183).
- Flows: inflow from each blueprint run on a new consumer; outflow by hand (push, registry edit, local route). Rate control: none; checkpoint approves before validation.
- Loops: B3 wrong target (checkpoint = inputs for prep, not whole route). R2 (route in blueprint prose, skill routes separate). Archetype: Fixes that Fail.
- Root mechanism: M2 + M3. Shared with analytics-apply-declined, satellite-maintenance.
- Leverage: route step 1 preflight for the whole deploy (registry schema, `workers_dev_url` derived from registry not input, remote production commit proof via existing `verifyRemoteProductionCommit`, `output_dir` resolved and echoed); error file written on every halt and crash path, stale one replaced. Fork retained: proof vs push (operator consent). Doc alignment of `quickref.md:44`, `emit-deploy-config.md:86-89` under closed D3, not a new fork. Route `review-deploy` added and blueprint-route static check (M2 rule).
- Grouping: keep. Mark it an instance of the M2/M3 systemic leaf.

### analytics-apply-declined (#179 #180 #181)
- Stocks: operator decisions with no sanctioned write path (`hooks/validation/business-write-gate.ts:280` "Business writes open only during info-gathering"); marker-string placeholders in handoffs (#180 workaround); gate failures on correct outputs (#181).
- Flows: every no-OAuth run adds a hand-written file and placeholder inputs. Rate control: write gate phase list and handoff input list, both static prose.
- Loops: B wrong target: write gate protects "business data only in info-gathering" and blocks the only phase where the decision exists. R2: internal values as handoff inputs force fake inputs, which then look like contract usage.
- Root mechanism: M2. #181 is the single most systemic fix here: `resolveGateArg` at `skill-completion.ts:1010-1022` binds raw; `resolveRepoPathField` already imported; one line removes the class for every gate using `${deliverable_dir}`/`${log_path}`.
- Leverage: #181 resolve at binding (no fork). #180 rule: handoff inputs = dispatch-time knowledge only; execute reads deliverable dir. #179: election is an info-gathering question or a declared output of preflight; do not widen the write gate (keeps the goal of the gate intact).
- Grouping: keep; #181 can ship as a one-leaf fix ahead of the rest.

### satellite-deploy-truth (#184 #185 #193)
- Stocks: passing audits that probed nothing; a pin never exercised against the real tool; 181 of 191 live URLs redirecting (tier operator).
- Flows: each network deploy adds sites with the same defects. Rate control: dry-run gates and stubs (M1).
- Loops: B1 wrong target (stub agreement). R1. Archetype: Shifting the Burden.
- Root mechanism: M1 (#185, #184) + M2 (#184 shape) + M5 (#193 live truth not a gate).
- Leverage: per-pin conformance recording (M1) replaces the hand-written wrangler stub; `dilutors.json` gets one schema shared by writer and audit; a live post-deploy check that every sitemap `<loc>` and canonical answers 200 without redirect (dist-emitted URL list vs host), which makes the trailing-slash fork a detail: pick the URL form, the check proves it. Third option on that fork: emit `/about.html` and keep default `html_handling`; probe first (model-knowledge).
- Grouping: keep, as an instance of the M1 systemic leaf.

### satellite-maintenance (#188 #194)
- Stocks: config consumers with no producer (pools, inventories, network-root config); frozen networks with no status surface; placeholder ideas accepted as output.
- Flows: each schema bump adds stranded networks (`schema.json:37-38` "no upgrade step exists"); each live network adds a drip engine nobody can run.
- Loops: B wrong target: schema const protects "no silent upgrade" and strands the sanctioned shutdown lane (`admin-satellite-decommission/SKILL.md:39` regenerates STATUS.html; `runbook.md:91` allows only shutdown). R: stranded networks → hand config edits → frozen inputs altered → freeze lock meaningless. #188 item 3 is B5 (stub passes).
- Root mechanism: M2 (#188 1-2, #194), M5 (#188 3), M1 (canned output).
- Leverage: rule change: a schema bump ships either a migration or a version-keyed read-only loader; frozen networks are read through the loader their ledger version names. Drip engine inputs become declared blueprint outputs (artifact registry, M2) or the engine is removed from v2 until a producer exists; the stub ideation is labelled non-shippable or replaced. Lock challenge below (L3).
- Grouping: keep.

### emdash-convert-fit (#186)
- Stocks: sites built on older kit contracts with no version marker; one-failure-at-a-time reruns; risk of overwriting SSR routes.
- Flows: each dev-build-astro contract change widens the set of unconvertible sites; nothing records which contract a site was built with.
- Loops: B3 wrong target: launch-preflight passes on "site exists", not "convert can finish". R2: converter hardcodes current kit shape (`write-profile.ts:50,52,298,443`).
- Root mechanism: M2 + M3.
- Leverage: kit contract version stamped into the built site at build time (information flow), convert fit-check as route step 1 listing every incompatibility (M3 rule), route families from a declared list, never touch `prerender = false`. Breaks: old sites need a one-time stamp step. Invites: version checks without migrations; pair each bump with a migration or an explicit refuse.
- Grouping: keep.

### emdash-fleet-hosts (#196 #197 #198 #200)
- Stocks: silent missed backups; manifests recording the wrong package tree; timers that never start; consumer patches (all four seeds carry one).
- Flows: each real host layout (search on, subfolder, spaced path, boot before login env) adds one failure class; fixtures model none of them (M1).
- Loops: B1 wrong target. R4 consumer patch stock: "a framework update that re-renders the units would remove a local patch" (#200).
- Root mechanism: M1 + M6 (#198 #200) + M2 (#197: `repo_subdirectory` read by dev-build-emdash, dev-cf-workers-deploy, dev-cf-workers-setup, not admin-emdash-fleet; grep 2026-10-10; backup-site.ts/run-restore-drill.ts contain no `repo_subdirectory`).
- Leverage: one shared project-layout resolver for `repo_subdirectory` (every reader of deploy.yaml imports it); systemd renderer and spawn rules (M6); FTS5 export strategy needs a real D1 probe (M1 recording). Breaks: nothing beyond the fleet scripts. Invites: a second layout field; the resolver is the only place it lives.
- Grouping: move #198 #200 to a mechanism chart with #190 (below); keep #196 #197 here.

### test-paths-with-spaces (#190)
- Root mechanism: M6 + M1 (verify never runs from a spaced path). Fixing 29 sites one by one is R6.
- Leverage: lint rule + spaced-path verify run recorded once.
- Grouping: rename to the mechanism, `paths-cross-boundaries`, owning #190 #198 #200. One rule and one helper close all three; splitting them repeats the pattern fix per skill.

### script-lane-effort (#192)
- Stocks: admin entry points not dispatchable; operators bypassing dispatch (`bun run framework:update`), so dispatch records stop.
- Loops: B wrong target: the guard balances toward "every skill has a pin", the lock moved the goal to "script lane needs none"; the guard never received the new goal. R: bypass → fewer dispatch records → guard failures invisible.
- Root mechanism: M2 (rule held in two places: registry contract and guard).
- Leverage: `evaluateDispatch` takes the lane and skips the pin rule for `lane: script`; one contracts test that the guard rule and the frontmatter rule derive from the same predicate. Lock challenge L2 below.
- Grouping: keep as a one-leaf chart; cite M2.

### storefront-build-quality (#201 #202 #203 #204) and product-facts-intake (#205)
- Stocks: consumer-only fixes (seven commits); live 404s; dead taps; below-fold buy action; buyer questions.
- Flows: every new commerce site rebuilds the same gaps. Rate control: none; findings leave through client complaints and Clarity.
- Loops: B5 wrong target, Eroding Goals.
- Root mechanism: M5 (one mechanism, both charts). #201 also M3 (verify checks spec, not dist: `verify-nav-closure.js:90-95`).
- Leverage: outcome contracts on dist (`href` resolution dist-wide, image byte/size ratio incl. remote URLs, single-destination card = one link, first-screen geometry) and an intake schema with per-product fact fields. Plus the channel: consumer fix → blueprint contract (information flow).
- Grouping: merge into one chart `commerce-outcome-contracts`. Two charts share one mechanism and one leaf shape (blueprint contract + render check); separate charts invite two channels.

### merge-gate (#207 #208 #209 #211 #212, #210 operator step)
- Stocks: merge queue (9-12 leaves), bounces (34 in 36 h), slot minutes burned on known-red runs, stale `checks` list in `issues/config.yaml`, in-tree test scratch (81 test files reference `.temp`; `hooks/tests/internal-gate-function.test.ts:57,120,311` own `mkdtemp`), unmeasured gate growth.
- Flows: inflow = leaves reaching merge with pre-merge checks that omit lint, typecheck, schema bumps (`config.yaml` checks vs `package.json:166`); outflow = green merges at about 2/h. Each bounce lengthens the queue, which raises drift (50-235 commits behind), which raises bounces: R7 reinforcing. B3 wrong target: pre-merge checks balance toward "parity and contracts pass", the merge gate toward "everything passes"; two definitions of "checked" (M2 again: config list vs package.json).
- Root mechanism: M3 (late feedback) + M2 (two check definitions) + M4 (drain rate for all charts).
- Leverage, in order of strength:
  1. Rule: pre-merge `checks.test` = `bun run framework:verify:fast` (one definition; lock gate-composition 3b package.json aliases respected). Removes the stale-list class, not just lint and schema bumps.
  2. Owed operator step #210 `merge_covers` applied so the fast set runs once.
  3. Information flow: per-lane and total duration printed by `run-with-root-state-guard.ts` and recorded in the merge log (round 4 2a: recorded number, no ceiling; this adds the recording the lock already wants per run).
  4. Flow structure: outer `framework:verify` exits on fast failure (see L1).
  5. Scratch rule: test scratch under `os.tmpdir()`; one contracts check greps `mkdtemp`/`writeFile` roots in `*.test.ts`. B's "scanner tolerates ENOENT" (`test-audit-satellite-network/test/transient-fs.ts:27-34`) removes the one symptom, not the class.
  Breaks: longer pre-merge checks per seat (about 109 s). Invites: seats skipping `test`; akrogon runs it, not the seat.
- Grouping: keep; order first as the drain (M4). Orchestration half (admission, drift, base-red) stays akrogon.

## 2. Lock challenges (explicit)

- L1 verify-speed / reporting-main-run 1a ("every failure shown, non-zero exit"), reopened in part. Mechanism: `package.json:165` runs `fast` then `core` with `--no-exit-on-error` at the outer level, so a typecheck failure still pays the core minutes (#209). Proposal: outer level exits after a red `fast`; inside each lane `--no-exit-on-error` stays, so every failure within the reached lanes is still listed. Reason: the lock's goal (complete failure list for repair) and the merge slot's goal (free the slot) conflict only at the outer level, and the fast set is the one most leaves fail on (#212: 6 of 12 DEFECT). Round 3 "no selector" and round 4 "no ceiling" untouched.
- L2 inline-effort-block fix-mechanism, not reopened, but its guard half was never implemented: `inline-effort-unpin/plan.md:21,63` deferred guard behaviour on the premise that script-lane skills never dispatch via Skill; `admin-factory-update/SKILL.md:1-9` is `lane: script` + `user-invocable: true`. The guard must carry the lane rule. Lock inventory (`fix-mechanism.md:13`, 8 skills) misses dev-build-emdash.
- L3 satellite freeze (runbook.md:91) vs schema const ("no upgrade step exists", `schema.json:37-38`): the two rules together make the sanctioned shutdown lane's STATUS step unrunnable (#194). One must give. Recommend: keep the freeze, add a version-keyed read-only loader for frozen ledgers, and change the schema rule to "a bump ships a migration or a frozen-read path". Reopens satellite-network-simplify's "no upgrade step" wording only.

## 3. Grouping proposal

- Add two upstream systemic leaves (or one chart `shared-contracts`) owning the rules in M1 and M2: artifact registry + one schema per shared artifact + static blueprint-route check + per-pin conformance recordings. Charts 1, 2, 3, 4, 5, 8 become instances; each keeps its point fixes but cites the rule.
- `test-paths-with-spaces` → `paths-cross-boundaries` (#190 #198 #200), M6.
- `storefront-build-quality` + `product-facts-intake` → one chart (M5).
- `merge-gate` first by effect, not by dependency: it is the drain for every other chart's consumer-patch stock (M4).
- Count: 11 → 10 charts plus one systemic chart, or 10 with the rules carried as leaves in merge-gate's neighbour. Either way the systemic rules land before the fourth or fifth point fix repeats the pattern.

## 4. Method sources
- practitioner · Donella Meadows, "Leverage Points: Places to Intervene in a System" (1999) and "Thinking in Systems" (2008). Counts: standard ordering of leverage (parameters weakest; information flows, rules, goals stronger) used above. Cited from memory, titles not re-read today (model-knowledge for exact wording).
- practitioner · Peter Senge, "The Fifth Discipline" (1990), archetypes Fixes that Fail, Shifting the Burden, Eroding Goals; Daniel Kim, "Systems Archetypes I" (Pegasus, 1992). Counts: archetype names used above. From memory.
- practitioner · John Sterman, "Business Dynamics" (2000); Repenning and Sterman, "Nobody Ever Gets Credit for Fixing the Problems that Never Happened" (California Management Review, 2001). Counts: capability trap, the loop in M4 where firefighting starves the fix. From memory.
- better-than-training · repo reads listed inline, 2026-10-10, abf845de2.
- operator · seed texts in each INTAKE.md and the 2026-10-10 correction.
