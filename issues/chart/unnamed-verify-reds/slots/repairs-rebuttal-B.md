# Slot B disagreement-only rebuttal: repairs

RR1. My Q1 objection to 1a partly stands after P3.
P3 removes the missing-attribution objection for the requests it observed.
Stopping that observed sender is outside this repo, so 1c is no longer
an available repo repair for it.

However, 1a's predicate does not distinguish "a local process outside
the build" from the build itself. It accepts any origin-form request
with the matching Host, regardless of sender. An intentional direct
build-time request to the listener has that same shape.
The merged notes acknowledge this cost, but their final statement claims
a narrower accepted variation than the proposed rule actually implements.

Write the proposed contract truthfully: it excludes self-addressed traffic
from every sender, including build subprocesses. That changes the current
zero-request blocker and still requires the operator's decision under the
signposts. Attribution and a justified valid variation supply evidence
for that decision, not approval while the operator is away.
I cannot endorse 1a as an already-authorized implementation pick.

Evidence: repairs-merged Q1's stated cost and New evidence P3, Nov 11;
repairs Question 1a's method/Host predicate; scope Taken Q2's attribution
condition; signposts Taken Nov 11 reserves every blocker change to the
operator. Tiers: operator for authority, better-than-training for P3 and
the recorder's existing zero-request assertion.
P3 supports the historical explanation but does not prove every old
red's sender, as its own Limits section says.

RR2. The proposed self-Host rule does not yet cover P3's whole pair.
The listener's address is 127.0.0.1:<port>, but P3's second request carries
Host localhost:<port>. Under 1a as written, a different Host still fails.
Ignoring only the literal listener address therefore leaves one request
and the test red.

The final shape must specify the exact accepted Host forms and prove
both P3 requests together, plus refusal for another Host and port.
Do not claim that the current predicate fixes the pair, or silently
broaden it to all local-looking addresses.

Evidence: repairs-merged P3's four request records, Nov 11;
repairs Question 1a's equality rule and other-Host refusal.
Tier: better-than-training, measured request headers and proposed predicate.
