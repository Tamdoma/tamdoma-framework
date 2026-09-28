# A bypass-lane operation that trusts a producer-supplied path is only as gated as the producer

## Case

repair-shutdown-deploy added `shutdown-core.ts`, a script-entry deploy lane that skips ledger, quota, build freshness, and deploy-index writes (plan D8). Its `restore-link` mode seeds the upload tree from `restore_source_dist`, an arbitrary absolute path. The only integrity check compares the work copy hash to that same source directory — tautological. Integrity actually rests on teardown-core pointing the field at the stage-1 snapshot dist, a fact enforced nowhere in the deploy process. A non-teardown caller could redeploy arbitrary bytes through the gate-free lane. Review held it as a Nit because the contract is documented and the sole producer supplies the correct path, and N1's stricter `assertRoute` was adopted in repair.

## Evidence

`.claude/skills/dev-cf-pages-deploy/scripts/shutdown-core.ts` restore branch (`cp(restore_source_dist)` then self-hash compare); `issues/open/legacy-route-retirement/repair-shutdown-deploy/review-A.md` N2; plan D8.

## Learning

When an operation intentionally bypasses a gate (ledger, quota, build freshness) for one trusted producer, the strongest cheap check is comparing the supplied source to an independently recorded baseline (snapshot manifest, receipt hash), not to the source itself. Absent that, document the trust boundary explicitly in the contract doc so a later caller knows the field is producer-assumed, not self-verifying.
