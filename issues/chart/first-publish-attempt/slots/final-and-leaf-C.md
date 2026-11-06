# Final and leaf C: first-publish-attempt

Part 1:
- deploy-core.ts, header comment on `reconcilePendingSite`: it still states the deleted rule ("first publication is identified by the recorded version id. Ambiguity halts rather than guessing which actor published"). Replacement text: "// The tag is the redeploy identity; a first publication is identified by its recorded version id, and one that recorded none resets and deploys again rather than adopting the active version."
- Taken 1a, "the halt are deleted" can be misread as deleting the code. `DEPLOY_RECONCILE_UNRESOLVED` is still raised by the recorded-id branch in `reconcilePendingSite`. Append to 1a: "The code DEPLOY_RECONCILE_UNRESOLVED stays: the recorded-id branch still raises it."
- Otherwise the shape holds against the code as read: the new case lands on the same `resetPendingAttempt` path the no-deployment and pre-window cases already take through `run-network.ts`, and no skill doc states the deleted halt (SKILL.md is silent on it; kit/quickref.md only lists the code, which stays).

Part 2:
- Missing owned surface in design.md: deleting the compare leaves `created_on` on the `ActiveDeployment` type in `readActiveDeployment` with no remaining reader in deploy-core.ts, and Owned surfaces name only the reconcile branch and comment. Replacement for the first Owned surfaces bullet: "- `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts` (`reconcilePendingSite` first-publication branch and its header comment; `readActiveDeployment` and the `ActiveDeployment` type, where the now-unused `created_on` field is removed with the compare);"
- Unnamed must-stay in design.md Exclusions. Append: "`DEPLOY_RECONCILE_UNRESOLVED` in `scripts/libraries/halt-codes.ts`, `data/deploy-error.schema.json` and `kit/quickref.md`: the recorded-id branch still raises it, so the code stays listed."
- Otherwise none: every brief criterion can pass inside the owned surfaces (the reset-then-deploy-to-live shape is already exercised by the existing reset cases), and no criterion names a test file, assertion or test count.
