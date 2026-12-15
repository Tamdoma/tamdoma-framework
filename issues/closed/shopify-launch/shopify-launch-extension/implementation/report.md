# Implementation report: shopify-launch-extension

Base: `5da5558ba7e542f3989bfdeaa16966ff0a5c252f` (origin/main at pass start and end; merge-base unchanged, no rebase moved the branch)
Head: `c5bc488c162c7dbde0b53b28192dbf1bcce085e4` (`feat: add shopify-launch extension with store-facts checkpoint`, no co-author)
Refresh: fetched origin before work and before verify. Branch was already on current main both times, so no refresh moved it and no refresh rows apply.

## Changed files

- `.claude/extensions/shopify-launch/extension.yaml` (new): `id: shopify-launch`, `version: "1.0.0"`, one-line description, `activation_mode: insert-or-skip`, `nesting: forbidden`, one phase `shopify-store-facts` (`skill: manual`, `checkpoint: true`, `actor: user`), `contributions: []`. Binding decision item 2.
- `.claude/extensions/shopify-launch/extension.md` (new): short purpose, `## Store facts`, `## Launch matrix`, `## Handover checks` carrying binding items 4-6 as amended by C1-C7, plus the item 7 exclusions list. Criterion 2.
- `.claude/workspaces/website/blueprints/ecommerce-website.md` (+7 lines): one `extension_points` entry `after_phase: info-gathering` with `shopify-launch`; one extension-point paragraph beside the existing ones naming the inserted phase and `extension.md` `## Store facts`; one conditional `shopify-launch` line at `deployment-go-live` beside the `emdash-cms` line (binding item 3 as amended by C6). `deployment-go-live` frontmatter untouched, still `checkpoint: false`. Criterion 3.

No other file changed. Per the plan's gap decisions, `.claude/extensions/README.md` stays unchanged (its Verification paragraph is not a complete enumeration) and no existing kept test changes for the new attach point. No new kept test: criterion 1 proof is the recorded run, and `framework:verify` already scans every registry entry and blueprint attach point.

## Commands and results

Setup for the outside-printed proof, under the config `setup` lock:

```text
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'
Checked 836 installs across 928 packages (no changes)
```

Criterion 1 recorded run (throwaway script outside the worktree in the seat's `$TMPDIR`, recreating the plan's red script checks: real `readExtensionRegistry` and `composeEffectivePhases` on the real blueprint, selected `["shopify-launch"]` and empty `[]`). Ran on the exact file contents committed as `c5bc488`; no input changed between the run and the commit.

```text
akrogon run-check --name criteria-green -- bun /var/tmp/akr-1000/6855/3ccb7efa/shopify-launch-criteria.ts
REGISTRY_FINDINGS_SHOPIFY=[]
REGISTRY_IDS=["emdash-add-offer","emdash-cms","fixture-extension-proof","journey-strategy-buildout","redirect-continuity","shopify-launch"]
EXTENSION_POINTS=[{"afterPhase":"info-gathering","extensionIds":["shopify-launch"]},{"afterPhase":"info-gathering-research","extensionIds":["journey-strategy-buildout"]},{"afterPhase":"development-page-assembly-finalize","extensionIds":["redirect-continuity"]},{"afterPhase":"analytics-apply-execute","extensionIds":["emdash-cms"]}]
BASELINE_COUNT=51
SELECTED_STATUS=resolved
SELECTED_COUNT=52
SELECTED_AROUND_INFO_GATHERING=[{"name":"project-init","skill":"manual","checkpoint":true,"actor":null},{"name":"info-gathering","skill":"manual","checkpoint":true,"actor":null},{"name":"shopify-store-facts","skill":"manual","checkpoint":true,"actor":"user"},{"name":"info-gathering-research","skill":"write-research-voc","checkpoint":false,"actor":null}]
EMPTY_STATUS=resolved
EMPTY_COUNT=51
EMPTY_AROUND_INFO_GATHERING=[{"name":"project-init","skill":"manual","checkpoint":true,"actor":null},{"name":"info-gathering","skill":"manual","checkpoint":true,"actor":null},{"name":"info-gathering-research","skill":"write-research-voc","checkpoint":false,"actor":null},{"name":"keyword-research","skill":"arch-research-keywords","checkpoint":false,"actor":null}]
GO_LIVE={"name":"deployment-go-live","skill":"dev-cf-workers-deploy","checkpoint":false,"scope":null}
CRITERIA_PASS=shopify-launch registered, offered after info-gathering, selected splices one manual checkpoint phase, empty selection unchanged
check criteria-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/shopify-launch/shopify-launch-extension/implementation/check-criteria-green-1797154454111-2041144.log
```

Note: `GO_LIVE.scope` prints `null` because the script's baseline mapper (same shape as the kept test helper) drops scope; the blueprint diff touches no `deployment-go-live` frontmatter field.

Full check on the committed head:

```text
akrogon verify
verify setup: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/shopify-launch/shopify-launch-extension/implementation/check-setup-1797154468953-2043020.log
verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/shopify-launch/shopify-launch-extension/implementation/check-cheap-1797154478326-2043020.log
verify leaf c5bc488c162c7dbde0b53b28192dbf1bcce085e4: green
```

No command sized minutes, hours or unknown ran in this pass, so no wall times to record. No `merge_checks` run (land run only). No paid launches, no known-red.

## Proof by criterion

- Criterion 1: recorded run above, exit 0, on head `c5bc488`. Red form on base `5da5558` is the plan's red run (exit 1, id unregistered and not offered, empty selection 51). Selected: 52 phases, `shopify-store-facts` (`manual`, checkpoint true, actor user) directly after `info-gathering`, no registry finding for the id. Empty: unchanged 51 baseline phases.
- Criterion 2: reviewing-seat reading of `extension.md` against binding items 4-6 as amended by C1-C7. For the reviewer: record path and fields and pre-order block in `## Store facts`; checkpoint-blocker list and custom-Worker stop there too; policies/legal references and legal-copy separation there; row fields, verdicts, payment-evidence and per-row evidence rules, boundary quantity and packing checks, untestable-row handling, isolation, page comparison, and readiness rule in `## Launch matrix`; handover list, billing-profile check, and post-transfer recheck in `## Handover checks`.
- Criterion 3: `extension_points` entry proven by criterion 1's run; paragraph and `deployment-go-live` line by reviewing-seat reading against binding item 3 as amended by C6. `deployment-go-live` keeps `checkpoint: false` and all other fields (diff adds text lines only).

## Known limitations

- Procedure text only: whether a main session follows `extension.md` correctly in a real launch is unproven and out of this leaf's scope, as the plan states.
- No live Shopify run, no secrets touched, no outside calls.
