# Review A: brief-direction-kinds

Base `a565da8da1`, reviewed head `4cb5d8086b` (test commit `f9bc3809fb` + product commit). Verification evidence: `akrogon verify` green on the head per `implementation/report.md`, with kept logs `implementation/check-setup-1796303061552-2916800.log` and `check-cheap-1796303084053-2916800.log`; criterion proofs green per the report's table (check-c1-gate, check-c1-prep, check-c2-gate, check-c3-gate, check-c4-instructions, check-c4-file logs read, exits 0); full satellite suite 1010 pass 0 fail (check-full-suite-final log). `bun run skills:typecheck` exit 0.

## Method

Read plan.md, design.md, brief.md, implementation/report.md. Inspected the full diff `a565da8da1...HEAD` file by file: the four scripts, the six instruction surfaces, the three test files, the fixture and the regenerated baselines. Traced consumers: `plannedDirectionPages`/`projectDirectionPages` callers (check-editorial-direction.ts:121, prepare-briefs.ts:913), `unlandableFactDiagnostics` semantics (per-page proper-noun allowlists; the removed pages simply stop counting as carriers), `verify-network.ts pageBriefInputsFor` (passes `site.direction` through the same `pageBrief` branch, so repair briefs inherit the skip — grep shows no consumer splices a parsed brief's `direction`), assemble and batch skills (no direction mentions). Greped `.claude` and `docs` for stale `section_intents` references: the client-voice-spine hook fixtures carry `direction` blocks in historical captures — replay-provenance recordings, never regenerated against current prep, so no contradiction (the verify receipt's green cheap run confirms the capture suites pass); the 13 other page-kind files keep their splices for kinds outside the set, as the design's exclusion states. No AREA.md in the diff; `docs/` carries no `section_intents` mentions, so no documented behavior page exists beyond the skill internals the diff already updates — no doc finding.

## Judgment

The implementation matches D1-D7 exactly: one exported set, the splice skip generalized, both gate loops skipping set keys, both projection filters generalized, the fixture filtering what prep's step now writes, and the baselines regenerated with a diff limited to the two contact files' dropped `direction` blocks. Criterion tests exercise the real gate subprocess and real `runPrep`; deliberate-break evidence (base reds and violation demos K1-K6) is recorded with kept logs. Test-Change trailers are present on both commits covering every changed test path (`direction-fixture.ts`, both baseline snapshots in the product commit; the planning commit's three test files carry theirs).

## Findings

No Fixes.

N1 (Nit) — `kit/quickref.md` Writing brief: "Briefs of the contact, thank_you and dilutor_choice kinds carry no `direction`; their page-kind rule fixes what they say." The second clause is inaccurate for `dilutor_choice`: no page-kind-dilutor_choice.md exists (it is an update unit, never a written page), so no page-kind rule fixes what it says. Concern: a reader mapping the three kinds onto the sentence could hunt for a dilutor_choice page-kind rule that does not exist. Deferred because nothing ever writes or reads a dilutor_choice brief — no path reaches the inaccurate reading, so no consequence today; the contact and thank_you half of the claim is accurate. Evidence that would promote it to a Fix: any consumer or instruction that acts on dilutor_choice briefs as written pages, or a misroute traceable to this sentence.

## Verdict

nits
