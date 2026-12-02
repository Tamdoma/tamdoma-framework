# Leaf recheck, slot B (ownerless-reports)

Defects in the corrections only. T2 = code on origin/main 62a67b1670 or `slots/955-port.patch`, read 2026-12-01. The env-variable mechanism for #956 checks out: `runUpdateWithGenesis` calls `parseArgs` first, and `runReleaseRunner` spawns the incoming updater with `env: { ...process.env, ... }` and the same argv. A release-runner fixture already exists (`admin-factory-update/test/release-runner.fixtures.ts`), so criterion 5 needs no new machinery.

## pagespeed-lab-pool

- K1. Criterion 3, new sentence "URLs already in flight when quota is hit still finish" is false for the patch. T2, `labPass` in the patch: the per-URL loop skips a strategy when `quotaHit` is set (`if (quotaHit || !slotEligible(entry, strategy))`), and the patch's quota case asserts the stopped URLs "never reach desktop". An in-flight URL finishes its current call only. Its next call does not start. Criterion 4 already says this correctly ("starts no new lab call"). Consequence: criteria 3 and 4 contradict each other, and a seat proving 3 as written must change the port. Rewrite: "calls already in flight when quota is hit still finish".
- K2. Criterion 4, "No write follows the failure" has two readings. T2: with a hold in the field pass, the lab pass keeps calling `persist` until it completes, and only then does `settleAllOrThrow` rethrow. Writes do follow the moment the hold happens. They do not follow the collect's return. Consequence: read the first way, the criterion fails on the port. Rewrite: "no write happens after the collect returns".

## accept-covered-edits

- K3. Criterion 5's proof line does not match the criterion. It says "Proof: own-test form, reading the stop output", carried over from the old criterion 4. Criterion 5 is about a completed accepted run through an installed pre-leaf updater, which is proven by the run's result (files hold the release version, commit body lists the reasons), not by stop output. Consequence: the check seat proves the wrong thing or flags the mismatch. Fix the proof line.
- K4. The design's own text still describes a flag. `## Leaf architecture` says "Shared-root stops ... are outside `--accept`" and "with `--accept` and `--overwrite` both", and the Interpretation says "A new flag shows one deliberate break". The verbatim decision blocks may keep `--accept` because the last correction translates them. The leaf's own sections are not verbatim. Consequence: an implementer can build a flag beside the variable, which is the path a pre-leaf updater refuses. Replace those three mentions with the variable.

## schema-host-placeholder-flags

- K5. The new site-owned type list may be a second copy. T2: `.claude/skills/arch-discover-page-schema/schema.schema.json` and `mapping.json` already name WebPage subtypes (`CollectionPage` and others). The corrected brief adds a hand-written list to `schema-value-rules.yaml` "from model knowledge". Consequence: two lists of the same schema.org types that can drift, against carried pick 5a (fix at the owning boundary, remove the second copy). The design should say which it is: the audit rule file is the one home for the audit and the planner's list serves a different job, or the leaf reads the existing list. One line settles it.

## claim-number-reader

none
