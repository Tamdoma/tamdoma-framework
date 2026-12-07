---
name: satellite-network-v2
version: "2.0.0"
type: blueprint
_schema_version: "1.0.4"
workspace_package: seo
workspace_scope: named
artifact_root: seo/
planning_root: .spec/workspaces/seo/
bindings: [network_id]
entry_phases: [network-plan, content-writing, content-review, network-photo-gate, network-homepage-design, network-build, review-prep]
phases:
  - name: foundation-init
    skill: arch-plan-satellite-network
    route: init
    checkpoint: false
    actor: system
  - name: network-research
    skill: arch-discover-providers
    route: default
    checkpoint: false
  - name: network-plan
    skill: arch-plan-satellite-network
    route: plan
    checkpoint: false
  - name: content-prep
    skill: write-satellite-content
    route: prep
    checkpoint: false
  - name: content-writing
    skill: write-satellite-batch
    checkpoint: false
    parallelizable: true
  - name: content-finalize
    skill: write-satellite-content
    route: finalize
    checkpoint: false
  - name: content-review
    skill: write-review-copy
    route: satellite
    checkpoint: false
    inputs:
      writer_brief_path: /.claude/skills/write-satellite-content/kit/quickref.md
      writer_brief_section: Writing brief
  - name: content-verify
    skill: write-satellite-content
    route: verify
    checkpoint: false
    repairs_with: write-satellite-batch
    reviews_with: write-review-copy
    reviews_route: satellite
  - name: network-photo-gate
    skill: dev-render-satellite
    route: photo-gate
    checkpoint: false
  - name: network-homepage-design
    skill: design-satellite-homepage
    route: default
    checkpoint: false
    parallelizable: true
  - name: network-build
    skill: dev-render-satellite
    route: default
    checkpoint: false
  - name: review-prep
    skill: test-audit-satellite-network
    route: rendered-review-prep
    checkpoint: false
  - name: network-rendered-review
    skill: test-rendered-satellite-batch
    checkpoint: false
    parallelizable: true
  - name: network-review-verify
    skill: test-audit-satellite-network
    route: rendered-review-verify
    checkpoint: false
    repairs_with: test-rendered-satellite-batch
  - name: network-human-gate
    skill: manual
    checkpoint: true
    approval_skill: admin-satellite-approve
    actor: user
  - name: per-site-domain-purchase
    skill: dev-cf-domain-purchase
    route: default
    checkpoint: false
  - name: network-deploy
    skill: dev-cf-pages-deploy
    checkpoint: false
    inputs:
      deploy_mode: satellite-network
    route: per-network
---

# Satellite Network v2

End-to-end workflow for taking a **client satellite network** from config to deploy in a linear route: init, research, plan, content, copy review, photo gate, build, rendered review, one human gate, domain purchase, deploy. Deterministic work runs in scripts; agents run only the judgment lanes (research, content units, copy review, rendered review). Business identity (NAP) is operator-supplied only and is never invented.

## Entry

Operators start with `/admin-activate-workspace seo`, then `/admin-select-blueprint satellite-network-v2`. The blueprint declares one binding: `network_id`. New networks enter at `foundation-init` (index 0); returning operators may re-enter at any declared `entry_phases` entry (`network-plan`, `content-writing`, `content-review`, `network-photo-gate`, `network-homepage-design`, `network-build`, `review-prep`) through the `--at <phase>` flag on `enter-blueprint.ts` or `/admin-select-blueprint`, keeping the `network_id` binding.

Every v2 handoff carries `network_id` from `blueprint_bindings`; each phase derives `network_config_path`, `ledger_path`, and `network_root` from it through `lib/network-paths.ts`.

## Workflow

```text
foundation-init -> network-research -> network-plan -> content-prep -> content-writing -> content-finalize -> content-review -> content-verify -> network-photo-gate -> network-homepage-design -> network-build -> review-prep -> network-rendered-review -> network-review-verify -> network-human-gate -> per-site-domain-purchase -> network-deploy
```

## Dispatch

Each phase's `route:` key names the skill's `routes:` entry; phases on skills with a `routes:` map must carry `route:`. `network-photo-gate` collects operator-supplied photos before `network-homepage-design`; `network-homepage-design` writes each site's saved homepage design (`05-design-system/homepage-design/`) from the network plan's per-site directions; its lane runs `design-prep.ts`, then the `network-plan` handoff, then the site handoffs (see the skill's Phase lane section). Tokens and image assets are produced inside `network-build`; there is no separate audit phase.

## Close Branches

Execution phases close on their completion record. `parallelizable` phases close through `bun .claude/workflow/scripts/advance-phase.ts --from <phase> --manifest <batch-manifest>`. Gate phases (`repairs_with`) close through `advance-phase --from <phase> --gate-handoff <handoff>` after their gate script accepts with an empty `repairs` list; a repair round runs inside the gate phase and re-dispatches the `repairs_with` worker. When the gate halts `VERIFY_COPY_REVIEW_DUE`, the walk dispatches `write-review-copy` scoped to the printed `unit_ids` inside `content-verify` and reruns the gate after the review's completion. `network-human-gate` is the only checkpoint and advances on operator approval.

## Human Gate

`network-review-verify` writes the pre-gate STATUS as part of its gate run, including each site's planned domain name and assigned account. `/satellite-approve` resolves the checkpoint and records the purchase approval (planned names, assigned accounts, and the operator's spend caps). Nothing follows the gate except `per-site-domain-purchase` and `network-deploy`.

## Domain Artifacts

`per-site-domain-purchase` runs `scripts/purchase-domains.ts` once for the network through the skill's default `phases/per-network` route, then finishes each site's zone, NS and ledger steps.

Schemas, examples, fixtures, scripts, and reference data live under `.claude/workspaces/seo/satellite-network/`, not beside this manifest in the `blueprints/` directory.

## Runbook

The operator runbook lives at `.claude/workspaces/seo/satellite-network/runbook.md` so the `blueprints/` directory remains pure manifests only.

## Verification

The blueprint-essentials walk at `.claude/hooks/tests/blueprint-walk/satellite-network-v2.spec.ts` walks this manifest's phase list end to end: resolution, handoff schema, validators and gates on the recorded fixture network, the human gate's rejection path, and the purchase/deploy order after it. `write-satellite-content` moved to `claude-sonnet-5-5`/high per operator-2026-09-29, and `write-review-copy` is new with its operator-2026-10-07 pin; pins on the remaining named skills stay unchanged.

The fixture spine (`.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`) also carries the design chain on a second seeded network `homepage-chain-2026-q4`: `chain-per-site-display-copy` (model/recorded), `chain-network-design-plan` and `chain-per-site-site-design` (model/fixture), `chain-per-site-design-check` and `chain-per-site-site-render` (script/real), then `chain-network-variety-review` (model/fixture). The design stages copy committed hand-written directions and light and dark-only packages from `test/fixture-network/homepage-chain/design-plan/` and `site-packages/` over `homepage-chain/seed/`. The real save check validates each package plus one cross-site sentence-repeat pass over them, the renderer builds both sites, and variety review replays the hand-written `homepage-chain/review/negative` and `accept` legs through the real gate. Only display copy uses the existing `homepage-chain/recordings/`.
