# Digital PR Angles — Provenance Index

This index maps each research section to the campaign prompt phase it backs and
the leaf that owns reconciling that phase.

**Standing reconciliation rule (governs every PR-prompt leaf, now and future):**
mold, don't destroy. Every prompt that goes into ChatGPT is **shaped by** this
library — modified only where the prior prompt text genuinely conflicts with or
is bettered by the research, in which case **the research wins (library
precedence)**. Everything else from the old master prompt **stays as-is if it
does not contradict the library**; it is never rewritten or dropped just because
the leaf is touching that phase. Supersession is scoped to the specific
conflicting element, never a blanket override. The library is never
`force_load`ed: reconciliation edits land on the per-leaf runtime-pack surfaces
(Option Y), and no separate master prompt is installed. This rule applies to all
leaves below, not only the merged phases.

## Source files

- `digital-pr-angle-library.md` — primary methodology.
- `digital-pr-proof-ledger.md` — evidence ledger and sourcing discipline.
- `pr-angle-agent-checklist.md` — operator/agent checklist form.

## Provenance map

| Research section | Source file | Backs prompt phase | Reconciled into (surface) | Owning leaf | Status |
|---|---|---|---|---|---|
| Reusable formulas F01–F25 | angle-library §3 | Phase 5 Campaign Format Menu | `angle-options.md` + `filled-prompt.md` `Anti-Index Steering` framing slice | `05s-pr-angle-checkpoint` | merged - library formula menu supersedes conflicting Phase 5 format-menu framing only where needed |
| High-probability formulas | checklist | Phase 5 Campaign Format Menu | `angle-options.md` | `05s` | merged - library formulas shape candidate generation |
| Extraction algorithm Steps A–E | angle-library §2 | Phase 6 Generate Concepts | `angle-options.md` + `filled-prompt.md` `Anti-Index Steering` framing slice | `05s` | merged - generation lives in angle review; `Dormant Overlay` remains evidence-gated only |
| Angle scoring matrix + pass gate | angle-library §4 / checklist scorecard | Phase 7 Score the Ideas | `angle-options.md` (scorecard scaffold) | `05s` | merged - library criteria and 80+ gate supersede the referenced master prompt's Phase 7 criteria set |
| Kill rules | angle-library §6 / checklist | Phase 7 Score the Ideas | `angle-options.md` / `selected-angle.md` | `05s` | merged - library kill rules govern angle review and selection |
| Present-to-operator rules | angle-library §5 | Phase 8 Choose Winner | `selected-angle.md` | `05s` | merged - library pick menu governs final selection rationale |
| Human-unit conversion (Step D) | angle-library §2 / checklist | Phase 6 / findings framing | research surfaces | `06s-pr-research-build` | open leaf |
| Source hierarchy + red flags | proof-ledger | Phases 10–11 sourcing/originality | research surfaces | `06s` | open leaf |
| Scoring matrix as deterministic check | angle-library §4 | Phase 7/11 QA | `research-qa.md` checks | `07s-pr-research-qa` | open leaf |
| JT01–JT09 triggers | angle-library §1 | Phase 20 Journalist Pitch | `journalist-pitch.md` | `10p-pr-journalist-pitch` | merged - pitch drafting gate reconciles beat relevance, non-promotional framing, original data, visual/data asset offer, localizable hooks, and 100-200 word pitch discipline |
| Journalist filters + pitch output format | checklist | Phase 20 Journalist Pitch | `journalist-pitch.md` | `10p` | merged - journalist-pitch template and script gate enforce one reusable pitch, 3-5 subject lines, beat-category hooks, and no targeting/contact artifacts |
| Proof patterns | angle-library §7 | Phases 16–18, 20 | deliverable surfaces | `08p`/`09p`/`10p` | merged for `10p` - journalist pitch requires approved-corpus evidence and campaign consistency while prior copy leaves retain their existing ownership |
| Agency case studies + cross-case conclusions | proof-ledger | reference only | — | — | provenance |
| Source IDs | angle-library §9 | reference only | — | — | provenance |

## Reconciliation status

- **Foundation (done):** the three research docs relocated here; this index + `SKILL.md` written.
- **Merged angle phases (done — issue `pr-angle-library`):** Phases 5/6/7/8 are reconciled into the `05s` runtime-pack surfaces: `angle-options.md` carries generation, scoring, and kill rules; `filled-prompt.md` `Anti-Index Steering` carries the framing slice; `selected-angle.md` carries selection.
- **Open phases (each leaf's own planning):** `06s`, `07s` (and light touches on `08p`/`09p`) reconcile their phases against this library. `10p` is merged for journalist-pitch scope.
