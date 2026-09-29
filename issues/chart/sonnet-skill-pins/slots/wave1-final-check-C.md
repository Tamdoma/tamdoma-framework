# Final-shape check C: wave1 (batch-pool and skill-table, writing and design)

Slot C, 2026-09-29. P1 matches the operator's words and is implementable as recorded. Disputes are on T1 and T2 membership and one citation.

## V1. T1 lists two skills that are not website copy
Operator words: "writing website copy" (message 2) and answer 2a, landing copy "is not website copy". `write-draft-pitch-copy` writes "client pitch presentation copy ... and TTS-friendly narration scripts for the pitch workspace" (its SKILL.md description). `cast-draft-changelog` writes "client-facing changelog artifacts ... an unpublished markdown deliverable for operator review". Neither is a web page. If a landing page is excluded, a pitch deck and a changelog are further outside the answer. Correction: move both to T5.

## V2. T1 lists a skill that writes no copy
`write-satellite-content` covers "the network-wide prep, finalize and verify phases of the batch content lane"; its SKILL.md:101 says these routes "are the script-backed network phases of the batch lane; the batch worker skill is `write-satellite-batch`". The copy is written by `write-satellite-batch`, already in T1. The parent's pin is Opus low, so its trial under T1 would compare Sonnet medium against Opus low on script-backed routes, which is the script-backed class T5 leaves open. Correction: move `write-satellite-content` to T5. Keep `write-satellite-batch` in T1.

## V3. T2 lists a deterministic asset generator as design work
`design-bootstrap-image-slots` "Creates deterministic SVG logo, background, and OG-card reference assets ... without raster generation, image APIs, external fonts, or model-emitted SVG" (description), and derives its slot plan from `slot-planner.ts` (SKILL.md:104). The model does not design anything; it runs a fixed generator over inputs. Correction: move it to T5 with the script-backed commands. If the operator wants it in wave 1 anyway, its paired check is an artifact hash replay, not a design judge.

## V4. P1 cites D1 for the pool configuration
P1 says the pool configuration lists each group and "`make-batch-slots.sh` generates from it (D1)". D1 is the per-skill oracle entry `{ model, effort, basis }` in `contracts-verify.ts:342`. Slot groups are not oracle entries (gate-final-check-C V3, accepted). Correction: drop "(D1)" or say "from the pool configuration, not the oracle".
