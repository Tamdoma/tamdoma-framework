# A prose prefix does not prove the meaning of an audit explanation

Case: test-cleanup-shared, review B N1. The replacement Lens closure audit test checks the four partition keys and a shared `Resolved in Lens` prefix. It permits swapped explanations and rejects an alternative prefix even when the documented partition meanings stay correct. Current output is correct, so this remains a Nit.

Evidence: `integrations/tests/lens-verify-closures.test.ts:190-198` and the distinct partition definitions in `integrations/lens/README.md:195`. The recorded seeded key deletion proves key membership, not the explanation distinctions.

Learning: when replacing a prose snapshot, define the guarantee separately from wording. A shared prefix regex can retain wording coupling while dropping the differences the original assertion checked. Seed a break of the claimed meaning and a harmless wording change to distinguish the two.
