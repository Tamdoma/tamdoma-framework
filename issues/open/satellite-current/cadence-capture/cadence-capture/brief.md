# Brief: cadence-capture

## What
The existing satellite update replay machinery gains a bounded cadence capture. It restores the committed pilot-trials snapshot, the input to network-plan (`.claude/workflow/scripts/fixtures/pilot-trials/snapshot/`) into a disposable consumer, runs the existing deterministic network-plan step (`run-satellite-live-replay.ts:1195`), runs the existing content stages through content-verify, then brings the network to a live-equivalent state locally: a deployed snapshot saved from the built artifacts and live ledger status, both labelled synthetic because no deploy runs. It then runs the normal admin cadence entry with no config alias and no canned ideas, then the update's append and swap planning, and stops at a declared local boundary before purchase, Cloudflare or deploy. It reuses the existing launch, fixture and evidence helpers (B P3).

## Why
cadence-ideation needs real admin and cadence sessions feeding append and swap, and no product leaf may extend proof machinery to prove itself (standing design line 10). The update replay seeds a config alias and canned ideas before launching admin (`.claude/workflow/scripts/run-satellite-update-replay.ts:1667`, `:1675`), has `--from-stage` but no stop (`:2453`), and runs every later stage including `live` (`:2530`, `:2402`).

## Done-criteria
1. The bounded capture runs alone and stops at its declared boundary with no purchase, DNS or deploy call. Existing replay modes run unchanged.
2. Setup sessions and the cadence sessions are recorded separately, and the synthetic live-equivalent step is labelled in the evidence (B F4).
3. It keeps each session's argv, transcript, child tier and cost, the proposal or refusal, the update plan, and every touched ledger and site file before and after.
4. Broken case: a canned-ideas file or config alias present in the consumer fails the capture by name before any launch.
5. Today's verdict is recorded with revision, date and command: where the real cadence entry stops on main.
