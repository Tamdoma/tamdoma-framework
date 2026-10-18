# Brief: preflight-transition

## What
- `runLaunchPreflight` keeps its checks and evidence but no longer writes `worker.runtime: emdash` or `review.mode: off` into deploy.yaml (`.claude/skills/dev-build-emdash/scripts/launch-core.ts:232-239`) (A,B).
- Prep's EmDash branch makes the transition in its one schema-validated config write: it already sets the runtime (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:487`), and it now sets an existing review block's mode to off, keeping the block's other fields, and keeps an absent review block absent (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:497`). Static prep is unchanged (B R2).
- The `WORKER_UPLOADS` fit finding stops advising removal of the recorded upload bucket (`.claude/skills/dev-build-emdash/scripts/lib/convert-fit.ts:630`). It says to keep the static runtime until a supported path keeps old upload links working (B L2).

## Why
Preflight flips the live config to EmDash before conversion runs in the next phase (`.claude/extensions/emdash-cms/extension.yaml:7-14`). A failed conversion leaves a static site classified as EmDash, and later static tooling takes the EmDash path (#232 consequence 5). Nothing between preflight and prep needs the flag: launch accepts a static or absent runtime (`.claude/skills/dev-build-emdash/scripts/launch-core.ts:120`) and passes `runtime: emdash` to prep itself (`.claude/skills/dev-build-emdash/scripts/launch-core.ts:599`), and the sitemap gate passes `--runtime emdash` explicitly (`dev-build-emdash/verification-gates.json:188-195`) (B R1). The upload advice contradicts the form-uploads lock that old upload links must keep working (`issues/chart/form-uploads/forks/emdash-scope.md:57`).

## Done-criteria
1. A passing preflight leaves deploy.yaml byte-identical and still writes `preflight.json` and prints the callback URL, with secret values still redacted. `preflight.json.runtime` reports the unchanged config's runtime (`static` when absent), and `reviewMode` reports the existing review mode or is omitted when there is no review block (`.claude/skills/dev-build-emdash/scripts/launch-core.ts:243-256`). (B F1)
2. A conversion that fails after a passing preflight leaves deploy.yaml byte-identical.
3. Real prep in the EmDash branch writes `runtime: emdash` and turns `review.mode` from on to off with the review block's other fields kept. A config with `review.mode: off` stays off, and one with no review block gets none. Static prep output is unchanged.
4. The verified-import guard still halts when launch.json records a verified import and the runtime is not emdash, and passes after prep set it (`dev-build-emdash/test/launch-preflight.test.ts:168`).
5. The `WORKER_UPLOADS` finding's fix text no longer tells the operator to remove the bucket.

Not promised: config rollback after prep for a later launch failure (B R1).
