# walk-gates final-shape check, slot C (round 1, pick 1a 2b)

Citations read 2026-12-02. Paths relative to `.claude/`.

## 1a

None beyond my standing dissent.

## 2b

F1 (contract error). "Every affected site" is the wrong site set for the phase-visit gate. The CLI accepts a subset: `targets = input.site_ids ?? affectedSites(ledger, config)` (`skills/dev-render-satellite/scripts/photo-gate.ts:411`), and a reply writes `photos.json` only for those targets (:659-663). A legal `--sites a,b` run leaves the other affected sites' files older than the phase entry, so the gate would refuse it every time. The phase could then never close on a subset run.
Smallest change: the gate checks the handoff's `site_ids` when present, else `affectedSites`. This is the open item "Gate site set vs handoff `site_ids`" from the merged notes. The Taken text must settle it.

F2 (mechanism error). "The hook's `isStaleLog` rule" does not compare against phase entry. It compares file mtime against the dispatch's `openedAt` with a 100 ms tolerance (`hooks/posttool/skill-completion.ts:1072-1075`, call at :290). The Taken text names two different clocks as one.
Smallest change: pick one and say it. Use phase entry (`phase_entered_at` from state.md). With `openedAt`, a reply written in an earlier dispatch of the same visit would read as stale, which defeats the reply-later purpose.

F3 (missing input, not verified as an error). The existing gate pattern passes only handoff template values as args (`skills/write-satellite-content/verification-gates.json`, `chrome-copy-complete` args: `${network_config_path}`, `${network_root}`, `${network_id}`). No gate file there passes a phase entry time. I did not verify that a `${phase_entered_at}` template value exists.
Smallest change: the leaf names how the script gets the entry time (a template value if one exists, else reading state.md) before the contract is fixed.

F4 (naming). `PHOTO_MIN_VERSION` is a module-private const in `photo-gate.ts:102`. The render-sites floor needs it exported from one place, not a second literal.

No contradiction found with the signposts `## Taken` picks.
