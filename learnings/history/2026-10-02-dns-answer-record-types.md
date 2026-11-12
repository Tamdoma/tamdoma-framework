# DNS answer record types

Case: emdash-launch review B N1. A domain verifier selects an address by punctuation in DNS answer data. No real CNAME-first response was captured, so the concern remains a Nit.

Evidence: issues/open/emdash-cms/emdash-build/emdash-launch/review-B.md, N1. The live fixture returned a usable address and its pinned domain proof passed.

Learning: DNS answer text does not identify its record type. When a real supported response shows this failure, select A/AAAA records by their type before passing an address to curl --resolve. Promote this concern only with the captured response and resulting failure.

Applied 2026-11-12 by .claude/skills/_shared/libraries/cf-transport/transport.ts:78: address selection filters Answer entries by type === the queried record type, so a CNAME-first answer can never hand a name to curl --resolve.
