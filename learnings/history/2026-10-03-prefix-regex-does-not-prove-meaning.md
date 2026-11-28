# A prose prefix does not prove the meaning of an audit explanation

Case: test-cleanup-shared, review B N1. The replacement Lens closure audit test checks the four partition keys and a shared `Resolved in Lens` prefix. It permits swapped explanations and rejects an alternative prefix even when the documented partition meanings stay correct. Current output is correct, so this remains a Nit.

Evidence: `integrations/tests/lens-verify-closures.test.ts:190-198` and the distinct partition definitions in `integrations/lens/README.md:195`. The recorded seeded key deletion proves key membership, not the explanation distinctions.

Learning: when replacing a prose snapshot, define the guarantee separately from wording. A shared prefix regex can retain wording coupling while dropping the differences the original assertion checked. Seed a break of the claimed meaning and a harmless wording change to distinguish the two.

Transferred 2026-11-25 to /home/ivan/.akrogon/releases/4325f9ce566c5d8588f84b7a214422e1dffe62a0/skills/chart-issues/assets/standing-design.md § Standing design lines "A script decides only what has one right answer" at release 4325f9ce566c5d8588f84b7a214422e1dffe62a0, approved by Ivan Juras
