# Signposts: parked-needs

Original for the 2026-12-03 evening door session (Full autopilot). Every other chart of this session holds a verbatim copy naming this chart.

## Question

Missed angles came from one exchange: slots/signposts-B.md and slots/signposts-C.md. Earlier signposts offered as proposed answers: walk-exits/forks/signposts.md and ownerless-reports/forks/signposts.md.

### 1 · Main has moved under these reports. Chart the report, or what main still lacks?
- 1a (recommended) Reproduce each report on current main first. A leaf covers only what main still lacks; a report main already satisfies closes at the handoff review with evidence; a half-landed report keeps a leaf for the rest. Steers: #795, #810 (font part landed in a0b0d4ef78), every report's first step.
- 1b Chart every report as filed.

### 2 · Where the Buffalo walk's fix exists (consumer stash@{0} "local framework edits from 2026-11-21", consumer commit 0c0770e0a for #811), is it the base?
- 2a (recommended) It is the base wherever main has not solved the same problem another way; where main has, main wins and the hunk is not ported (one implementation). The door improves the base only where a hunk no longer applies, contradicts a signpost, or leaves the reported defect class alive (N6 latitude). Gaps the report itself names that share the mechanism go in the same leaf (#809 item 8 only if it reproduces on main). #795's non-blocking open items stay out unless a proof needs them. Steers: #795, #809, #810, #811.
- 2b Port byte for byte, even over a different fix on main.
- 2c Redesign on main, the consumer fix only as an oracle.

### 3 · When a worker or caller did something no rule forbade, what kind of fix?
- 3a (recommended) Remove the free choice deterministically at the step the framework owns, once for every skill that shares it (script owns the wait, the input is discovered or the call fails loud, the reply needs its log). Prose alone is never the whole fix; no new model check layer. Steers: #810, #848, #856, #858, #809 item 8.
- 3b Warning lines in each skill. 3c A downstream judge or audit.

### 4 · What counts as proven when the live system is off limits?
- 4a (recommended) A deterministic local proof, red before the fix, on recorded or synthetic input. The step that already runs on a real deploy reports the new outcome, so the next real run shows it, and that later run is not a done condition. A locked `Done when:` live step stays (#795 readback). An outside operation a brief names still needs its charting proof; when no safe proof exists the operation is cut (Take rule). Nested probes run with named tools. Steers: #795, #848, #855, #858.
- 4b Park until a real run can prove it. 4c Ship without reproduction.

### 5 · Hard limits
- 5a (recommended) (1) The only live outside change is the approved Buffalo readback; a run that would publish a new GTM version or change GA4 stops and becomes a needs row. (2) No Cloudflare change of any kind; read-only calls only where a proof needs them. (3) Sibling client folders are read only for #856, read-only; no client content enters framework fixtures. (4) Nested paid runs fall under the standing grant (3b, 2026-11-23), launched with named tools, never `bypassPermissions`. (5) GitHub closes with a comment are allowed.
- 5b The readback may publish. 5c No live call at all.

### 6 · Interface changes: cut over or keep shims?
- 6a (recommended) Cut over cleanly: remove replaced flags and files, update every in-repo caller and fixture in the same leaf, no deprecation shim, no retrofit command; tolerate a legacy shape only when reading an existing outside artifact. Steers: #795, #809, #810, #811, #855.
- 6b Keep shims and add retrofits.

### 7 · Charts and order
- 7a (recommended) Five charts by mechanism, in this order: Buffalo build-gate port (#809, #810, #811); research isolation (#856); worker stop truth (#848, #858); analytics API port (#795); satellite HTTPS edge (#855). Closes found under 1a are handled in their chart. When the session runs short, a ready handoff goes before new research. Steers: chart count, names, landing order. The map may refine the split.
- 7b One chart. 7c Eight charts.

### 8 · Which earlier answers carry?
- 8a (recommended) walk-exits 1a, 3a, 4a, 5a; ownerless-reports 1a, 2a, 4a, 5a with its standing-grant correction, 6a. Spent: walk-exits 2, 6, 7; ownerless-reports 3, 7.
- 8b Re-ask them.

Reply `1a 2a 3a 4a 5a 6a 7a 8a`.

Challenge check: B and C agree on direction. They differ on order (B: #856 second; C: #848/#858 second) and on #855 (C would ship Cloudflare setup code proven only on a fake API; B forbids any Cloudflare change). A takes B's order because #856 is a client-data boundary, and B's limit because the Take rule hands off nothing unproven. C warns that #795's lock may need a fresh publish rather than a readback; 5a(1) makes that a needs row, not an A pick.

## Taken

A's picks under Full autopilot (signposts: A), 2026-12-03. Not operator words.

1a 2a 3a 4a 5a 6a 7a 8a.

Reasons: the operator's words for this session and the last ("Simplicity, clarity, elegance. No stacking code on top of code ... Think about problems from the systems perspective."; N6 "you can always check if they need to be improved"; N7 "no test deploys, do your best") and the built-in values (removing over adding, function over form, systems thinking). 1a and 2a stop the session porting what main already holds. 3a and 6a remove the free choice and the dead path instead of adding guards. 4a and 5a keep every proof local and the one live call inside the approved grant. Dissent: C on 7a's order and on shipping fake-API-proven Cloudflare code (signposts-C.md 3a, 5a).

What the session prioritizes and gives up: it lands the Buffalo build-gate port and the client-data boundary first. It gives up a live proof of #855's edge behaviour and any retrofit of already-deployed networks.

## Needs

- N5 supplied 2026-12-03: operator says the three GOOGLE_OAUTH_* keys are present; checked by name at #795's handoff. Watchpoint: which repo's .env holds them (B P2) and Buffalo's GA4 property ID (C 2) are found at charting; a missing one is a late find.
- N5 grant supplied 2026-12-03: buffalo-live-readback approved by the operator. A run that would publish or change GA4 is outside it (5a).
- N6 supplied 2026-12-03: walk results verified with latitude to improve. The walk edits are in Buffalo's stash@{0} and commit 0c0770e0a.
- N7 declined 2026-12-03: no test deploy; #855 is cut to what is provable without one.
- N8 supplied 2026-12-03 for launches that name their allowed tools; `bypassPermissions` stays denied by the host classifier.
- N9 supplied 2026-12-03: cross-client reads accepted for #856's task only. Host setting unchanged; not asked further (B P4, C 1).
- No other row foreseen.
