# Rebuttal C: dilutor-connection-retry merged map

## R1 · Fork 1: I still disagree with "keep dead" (A,B)

Three points the keep-dead line does not answer.

1. **The classification is evidence-free in both directions.** A transport failure means no HTTP exchange happened: the probe learns nothing about whether the content exists. `checkDilutorLiveness` (`audit-core.ts` `dilutorOutcome`) already encodes this epistemics for 401/403/429 — an answer the host *did* give — as `unverified`. "Persistent across seconds" does not change what was observed; it only re-measures nothing. Envelope-of-time reasoning belongs to retry spacing (fork 2), not to the verdict. A host down for a week still tells the probe nothing about the content — only the operator's eyes do, which is exactly what the attestation contract already requires and what the attested-dilutor-sources leaf built a lane for.

2. **The keep-dead mitigation concedes the fork.** B's addition — reword the remedy to show the error code and warn the swap is permanent, "so check reachability first" — makes the operator's own eyes the decider anyway. That is the unverified lane's existing, documented contract (runbook.md line 49: "after you open the page yourself and see it live"). The difference is only whether that human judgment rides an existing lane with a non-destructive default (attest or swap after looking) or a patched remedy string hanging off a verdict the probe never earned. Signpost 3a: fix the earliest point that makes the bad state impossible — the bad state is "transport failure reads verified-dead" — and delete the chore it makes redundant, here the remedy rewording itself.

3. **The asymmetry is harsher than the merged file states, because withdrawal is irreversible.** `appendWithdrawal` (`update-cycle.ts`) has no inverse: no unwithdraw path exists anywhere in the ledger library, the withdrawal is permanent network-wide, "never offered again" (`predeploy-dilutor-swap.ts` header), and the same write deletes the URL's attestation rows. A false dead that the operator acts on destroys a working source forever and cannot be undone by any script. A false unverified costs one human look. Erring toward `dead` errs toward the irreversible side; a gate whose errors are asymmetric should err toward the reversible one.

The one honest cost of my option stands as stated: a truly gone host takes one extra human step. That cost is the human verifying death — which is the only way death can actually be verified from a single vantage point in the first place.

## R2 · The concurrency correction is misattributed in substance, though tagged to me

The merged report-corrections section reads: "B reads the same code as up to 4 parallel hits on one host when a site cites several URLs on it. Differ: B sees self-inflicted bursts; C sees none beyond one site's own citations." The second half misstates my position. My map (W1) corrected the intake's claim that the pre-pass probes "while the build starts" — that is factually wrong, the pre-pass completes before any build write. I never claimed a host cannot see parallel hits; I said one host sees at most its own cited URLs. The burst question itself is thin either way: dilutor-count per page is small (fixtures use `dilutor_count_range {min: 1, max: 1}`), a burst exists only when several of those citations land on one host, and the intake gives no evidence the georgia.gov hosts rate-limit at that level. This is a factual record correction; it changes nothing in any fork, because spaced retries (fork 2) already push any same-host requests seconds apart regardless of who is right.

## R3 · Jitter: one argument the merged file does not record

Beyond the no-herd point: jitter makes the retry schedule nondeterministic in production, and the injected-delays test path (agreed by all) then either freezes the jitter — testing a schedule production never runs — or injects randomness into the test, the flake shape signpost 6a and the operator's "No flaky tests" forbid. B's lockstep concern applies only when several URLs share one host, and even then the collision cost is a few simultaneous connections seconds apart, below any rate threshold — the herd jitter exists to break up does not exist at this scale.

Everything else in the merged file states my position accurately; no other disagreement.
