# Slot A fork map: emdash-live-adoption (autopilot)

Facts by Explore (Haiku) at 77cde526f, cited lines spot-checked by A. L = `dev-build-emdash/scripts/launch-core.ts`, D = `dev-cf-workers-deploy/scripts/deploy-core.ts`, C = `dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`, all under `.claude/skills/`.

## System view
- One config field, `worker.name`, means two stocks at once: the Worker serving the live domain and the Worker launch builds into (L:503 via workerTagForLaunch, D:2797-2809). That double meaning is the root of #232: every launch step is aimed at the live Worker. (A)
- Wrong inflow: launch preflight flips `worker.runtime: emdash` and `review.mode: off` in the live deploy.yaml (L:234-239) before convert, launch or acceptance has proven anything. A halt leaves static tooling on the EmDash path (#232 consequence 5). (A)
- Missing outflow: there is no detach, move or rollback of a custom domain. Static go-live attaches with `PUT /workers/domains` naming `service: worker.name` (C:548-568). EmDash go-live binds domains through the Workers Build wrangler config routes (D:3318-3323, emdash-profile.ts:117). DNS restore exists only for some halt codes (D:1398-1411). (A)
- Missing balancing loop: nothing stops the old static Worker's production trigger from rebuilding and re-binding the domain after a cutover if its config declares the domain (config_declared path, D:3620-3633). Trigger pause does not exist, only delete (C:299-310). (A, low confidence on re-bind, needs a provider check)

## Q1 candidate Worker
- O1 (A,B,C earlier): the candidate is a second deploy config with its own `worker.name` and no custom domains. It runs the normal fresh launch (emdash-launch leaves) on workers.dev, acceptance there, then cutover. No new config field, the double meaning is removed by giving each stock its own config. (A)
- Cutover: EmDash go-live on the candidate config with the domains. Whether a hostname bound to the old Worker moves on the candidate's bind or refuses is unknown (needs a provider proof on a throwaway domain). (A)
- Rollback: re-bind the hostname to the old Worker with the existing attach (C:548) while the old Worker is kept, deployed and its trigger kept until a retirement step. (A)
- Lock amendment: emdash-cms "one Worker" becomes "one Worker serves the domain at a time". "Attach before go-live" gains the adoption path. (A)

## Q2 attach
- admin-select-extensions refusal is terminal after the attach point (admin-select-extensions/SKILL.md:63-72). admin-design-mini-blueprint never mentions extensions (Explore, absence, low confidence).
- A leans: the mini-blueprint composes the emdash-cms extension phases for an adoption walk, plus the adoption-specific phases (candidate config, cutover, retirement). The refusal text already points there (SKILL.md:69), so the existing door stays the entry. Reopening select-extensions would make the attach-point boundary meaningless for every extension. (A)

## Local-only candidate leaf
- preflight-write: move the runtime and review-mode flip out of preflight to the point where launch writes the EmDash block (prep, D:2208-2222), so a halted convert or launch leaves the static config untouched. Local, independent of held leaves. Check: does convert or launch read `runtime: emdash` before prep (L:153-172 guard reads it)? (A, open)

## Outside proofs
- P7 move a custom domain from Worker X to Worker Y on a throwaway domain and back (attach, observe, rollback, cleanup). Needs a grant on a zone the operator names.
- P8 old Worker trigger after cutover: a static push does not re-bind the domain, or the trigger is removed.
- Depends on emdash-launch fresh-bringup for a working candidate launch.

## Leaf split (A)
- preflight-write (local, transfers now).
- adoption-entry (mini-blueprint composes cms phases, lock amendment text). Local, but useless before cutover exists. Hold with cutover, or transfer if the plan is only docs.
- candidate-cutover (P7, P8, blocked-by fresh-bringup). Held.
