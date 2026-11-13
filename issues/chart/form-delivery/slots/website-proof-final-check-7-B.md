# Shape 7 focused check, slot B

## S7-1

**F11: Producer identity is not a CSP permission, so the proposed stop rejects unchanged policy.** The drop comparison uses `(producer, directive, source)`, but `_shared/libraries/csp/compile.ts`, `compileCsp`, renders production contributions using only their directive and source. `_shared/libraries/csp/scripts/write-policy.ts`, `formsContributions`, emits Botpoison grants under producer `botpoison`. A previously recorded grant under `live-headers` therefore fails the proposed comparison even when the compiler preserves exactly the same permission under its current producer.

Proof: I ran `bun -` importing the live `toPolicyFile`, with one production `connect-src https://api.botpoison.com` contribution, first with producer `live-headers`, then with producer `botpoison`. Result: `samePolicy: true`, `proposedStop: true`. Both rendered headers were `script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src https://api.botpoison.com`. No files were created.

This can block a working consumer's rebuild without narrowing its policy, contrary to the stated reason for the stop and signpost 6a. Base the stop on lost effective permissions rather than producer provenance. The known `live-headers` consumer makes this distinction relevant to this leaf.

## S7-2

none

## S7-3 (block changes, item 3)

See **F11**: the stop can fire when policy is identical, so it is not limited to narrowing a working policy.

## Draft application

**F11** also applies to criterion 6 and design **Producer: compile before the build that ships**. They make every dropped contribution a stop, with the design explicitly using the same producer/directive/source comparison. Otherwise none.
