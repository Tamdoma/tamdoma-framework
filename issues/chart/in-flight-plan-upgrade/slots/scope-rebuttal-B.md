R1. Q2 attributes “reach for a rare state” to A,B.
I did not call partial deployment rare. Its production frequency is unknown.
Every successful multi-site deployment has a partial interval, and failures
can leave one indefinitely. Remove the rarity claim and its B credit.
My reason for 2a is the network-level boundary and shared planning inputs.

R2. Q2's B detail changes both the duration claim and the failure contract.
I said a successful first deployment with more than one site has an interval
between the first and last success. I did not establish that it is short.
NETWORK_INCOMPLETE is the error thrown by runNetworkDeploy, not a stored
network or site state that lasts until retry.
Replace the sentence with: sites deploy sequentially, successful sites remain
deployed when others fail or are unready, and the run reports NETWORK_INCOMPLETE.
Evidence already inspected: run-network.ts::runNetworkDeploy and SiteOutcome.

R3. Q2 says per-site reach can be added later “without undoing 2a”.
That would change 2a's explicit whole-network prohibition.
It may reuse implementation, but it requires reopening the operator's scope
decision. Do not present that future expansion as compatible with the lock.

R4. Q3 credits A,B with rejecting 3c because “the route would have no real
failing case”. That is not my reason and does not follow.
Keeping #592 separate would not erase its failure or the other proof cases.
My rejection was that 1a explicitly includes the domain case, so leaving
#592 separate creates overlapping work and an incomplete ownership boundary.
Remove that B credit or use the reason I gave.
