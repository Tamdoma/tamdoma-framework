# Post Suggest

Validate every proposed artifact against the seven invariants: schema conformance, persona provenance, no sibling targets, no self-targets, no self-replacements, `drip_cadence.banned_outbound_domains` exclusions, and cap conformance. Hard-fail before any write.

