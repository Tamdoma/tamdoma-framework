# Brief: keep-several

## What

After a Lens review the client can keep several mockup variants. The others are dropped, the comments are applied to the kept ones, and the kept ones are published again as the next round, as often as needed, until one is picked. The walk to a single pick stays as it is.

It uses one output of close-by-reason: closing a comment by a reason the operator confirmed. Comments on kept variants have no edit manifest, and left open they come back with every pull.

## Why

Tamdoma/tamdoma-framework#1072. The framework knows only "one pick". A client who wants to see three of five variants again has no supported path: the second publish demands a single refined page, and dropped variants stay in the live set.

## Done-criteria

1. `select-mockup.ts select` with several planned variants keeps them, retires the rest, records the operator's words and leaves no pick. A path that is repeated, or is not itself a file the variant plan names (a copy in another folder included), is refused by name and changes nothing. With one path it does what it does today.
2. From five published variants, keeping three and editing them: the next publish is refused while the accepted review does not match their current bytes. After a matching review it holds exactly those three. Picking one of them then passes the refine freshness check, and the round after it publishes `final.html`.
3. With a pick recorded and `final.html` missing, a later round stops and names the file. With no pick recorded, an old `final.html` in the folder is never published, and a staged refined page does not pass the evidence check.
4. A fresh blueprint entry leaves no design marked as dropped from an earlier run.
5. One page holds the steps of a kept round as the design lists them, and the review checkpoint of all four blueprints with a mockup review loop points to it. Their refine inputs take the recorded pick after kept rounds, and `final.html` only when the active round published it. The refine instructions send a comment seen in an earlier round's snapshot, and not applied since, to the operator. No text in the connector, the variant assembler or the blueprints still says that a later round always publishes `final.html`, or that no pick means the full plan.
