I stopped at content-prep. Nothing after network-plan has been dispatched, so the segment is not finished.

**What happened**
1. network-plan passed. It wrote all 32 planning files for site-1 to site-4, and the workspace moved on to content-prep.
2. content-prep stopped with `PERSONA_INVALID`. In `seo/satellite-network/fixture-network-2026-q1/site-2/01-persona/persona.json`, the field `editorial_identity.topic_focus` is an empty string. Prep wrote no briefs, no manifest, no batch handoffs and no chrome files. Its log is saved with `result: PARTIAL`.

**Something outside the run changed the file**
- The plan wrote every site's files at 15:56:18.98. site-2's `persona.json` alone was rewritten at 15:56:54.74. That is 0.46 seconds after I wrote the content-prep handoff, as prep was being dispatched.
- The plan copies this field from the `ed-03` entry in `.claude/skills/arch-define-entity/data/editorial-identities.json`. That entry has a real value: "Side-by-side comparisons of materials, service plans, and warranty terms."
- So the plan script did not produce the empty field. Something else rewrote site-2's persona after the plan finished.

**Why I didn't fix it myself**
This is invalid input, not a leftover problem you could choose to accept. Editing the persona by hand would be doing the plan skill's job outside the skill. Rerunning network-plan would overwrite the changed file, and you asked me to keep every output where it was written. The workspace has also already moved past network-plan, so the phase-order check would likely refuse a rerun.

**Decision needed:** choose one.
- Rerun network-plan to rebuild site-2's persona, after I copy the changed file aside as a timestamped version so it is preserved. Then I continue from content-prep.
- Find out first what rewrote the file.

Result: stopped at content-prep with `PERSONA_INVALID`, because site-2's persona was changed after network-plan passed.
