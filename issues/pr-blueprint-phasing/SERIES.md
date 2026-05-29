# Pr Blueprint Phasing - Series Index

Parent seed: `issues/P-draft-pr-blueprint-phasing.md`
Source prompt snapshot: `issues/pr-blueprint-phasing/source-pr-prompt.md`

## Purpose

Create a reusable SEO-workspace blueprint for data-led digital PR campaigns run through `browser-core` against `chatgpt.com`. The blueprint must preserve the current master prompt as the source material, split the work into checkpointed phases, require a separate ChatGPT UI research QA prompt after research and before final drafting, and write three hard deliverables under `seo/deliverables/pr/`: the press release, the website research article, and the journalist pitch.

## Phase Model

```text
Wave 1: 01 Blueprint contract
          01 manifest || 02 artifacts || 03 skills

Wave 2: 02 ChatGPT prompt flow
          04 intake -> 05 angle checkpoint -> 06 research build -> 07 research QA

Wave 3: 03 Deliverable production + 04 Browser recording
          08 press release || 09 research article || 10 journalist pitch || 11 browser recording
          12 pack promotion starts after 11 has evidence

Wave 4: 05 Integration verification
          13 integration
```

## Execution Order

Use the numeric segment after `P-draft-` as the default run order. The letter immediately after the number is the execution symbol:

- `p` = parallelizable with the other issues in its wave after the wave's dependency barrier is satisfied.
- `s` = sequential; run it after the prior numbered issue or after the named dependency in the table.

Parallel groups are category-level waves with explicit dependency barriers:

| Wave | Run Mode | Issues |
|---|---|---|
| 1 | Parallel after parent seed import | `01p-pr-blueprint-manifest`, `02p-pr-artifact-contracts`, `03p-pr-skill-contracts` |
| 2 | Sequential | `04s-pr-prompt-intake`, then `05s-pr-angle-checkpoint`, then `06s-pr-research-build`, then `07s-pr-research-qa` |
| 3A | Parallel after research/QA contract is accepted | `08p-pr-press-release`, `09p-pr-research-article`, `10p-pr-journalist-pitch`, `11p-pr-browser-core-recording` |
| 3B | Sequential after browser recording has evidence | `12s-pr-pack-promotion` |
| 4 | Sequential integration | `13s-pr-blueprint-integration` |

Parallelizable means the planning/implementation work can be developed concurrently within a wave because the files and acceptance surfaces are separate. It does not mean the future live ChatGPT PR run executes those client-facing phases in parallel; the operator checkpoints still gate the actual campaign workflow.

## Phases

### 01-blueprint-contract

- Parallelization claim:
  - files_disjoint: Blueprint manifest, artifact contracts, and skill contracts target separate framework surfaces.
  - runtime_independent: Each leaf can be planned from framework docs and the copied source prompt without executing ChatGPT.
  - acceptance_independent: Each leaf has its own acceptance surface before the integration leaf assembles them.
- Dependency barrier before next phase: Blueprint, artifact, and skill contracts must be accepted before prompted workflow leaves hard-pin handoff names.

| Order | State | Leaf | Issue Root |
|---|---|---|---|
| 01 | P-draft | pr-blueprint-manifest | `01-blueprint-contract/P-draft-01p-pr-blueprint-manifest/` |
| 02 | D-merge | pr-artifact-contracts | `01-blueprint-contract/D-merge-02p-pr-artifact-contracts/` |
| 03 | P-draft | pr-skill-contracts | `01-blueprint-contract/P-draft-03p-pr-skill-contracts/` |

### 02-chatgpt-prompt-flow

- Sequentiality claim:
  - artifact_chain: Prompt intake produces the business-filled prompt, angle checkpoint consumes its first ChatGPT response, research build consumes the selected angle, and research QA consumes the completed research bundle.
  - live_run_order: The future client-facing ChatGPT workflow must run `04 -> 05 -> 06 -> 07`.
  - separate_acceptance: Each step still has its own artifact and checkpoint, so failures return to the exact upstream step instead of reopening the whole campaign.
- Dependency barrier before next phase: Prompt-flow artifacts must exist before final deliverable leaves can consume QA-approved findings.

| Order | State | Leaf | Issue Root |
|---|---|---|---|
| 04 | P-synth | pr-prompt-intake | `02-chatgpt-prompt-flow/P-synth-04s-pr-prompt-intake/` |
| 05 | P-draft | pr-angle-checkpoint | `02-chatgpt-prompt-flow/P-draft-05s-pr-angle-checkpoint/` |
| 06 | P-draft | pr-research-build | `02-chatgpt-prompt-flow/P-draft-06s-pr-research-build/` |
| 07 | P-draft | pr-research-qa | `02-chatgpt-prompt-flow/P-draft-07s-pr-research-qa/` |

### 03-deliverable-production

- Parallelization claim:
  - files_disjoint: Press release, research article, and journalist pitch have separate output files and copy rules.
  - runtime_independent: Each leaf consumes the approved research/QA bundle and can be implemented as an independent phase.
  - acceptance_independent: Each deliverable has a separate operator approval checkpoint.
- Dependency barrier before next phase: All three deliverables must pass their own checks before the integration leaf declares the blueprint complete.

| Order | State | Leaf | Issue Root |
|---|---|---|---|
| 08 | P-draft | pr-press-release | `03-deliverable-production/P-draft-08p-pr-press-release/` |
| 09 | P-draft | pr-research-article | `03-deliverable-production/P-draft-09p-pr-research-article/` |
| 10 | P-draft | pr-journalist-pitch | `03-deliverable-production/P-draft-10p-pr-journalist-pitch/` |

### 04-browser-recording

- Parallelization claim:
  - files_disjoint: Browser-run recording and pack-promotion criteria target separate framework surfaces.
  - runtime_independent: Run logging can be specified without promoting a global pack.
  - acceptance_independent: Dry-run recording can pass while pack promotion remains candidate-only or deferred.
- Dependency barrier before next phase: Recording evidence must exist before integration verification can claim the workflow is reproducible.

| Order | State | Leaf | Issue Root |
|---|---|---|---|
| 11 | P-draft | pr-browser-core-recording | `04-browser-recording/P-draft-11p-pr-browser-core-recording/` |
| 12 | P-draft | pr-pack-promotion | `04-browser-recording/P-draft-12s-pr-pack-promotion/` |

### 05-integration-verification

- Sequentiality claim:
  - final_barrier: Integration runs after all prior leaf contracts are accepted.
  - single_leaf: There is no parallel peer in this wave.
  - acceptance_scope: This leaf checks the assembled blueprint, hard deliverables, prompt gates, research QA gate, and browser evidence as one system.
- Dependency barrier before next phase: none.

| Order | State | Leaf | Issue Root |
|---|---|---|---|
| 13 | P-draft | pr-blueprint-integration | `05-integration-verification/P-draft-13s-pr-blueprint-integration/` |
