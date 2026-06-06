# Digital PR Angles — Provenance Index

This index maps each research section to the campaign prompt phase it backs and
the leaf that owns reconciling that phase. The reconciliation rule is **library
precedence**: where the research conflicts with the prior prompt text, the
research wins. Reconciliation edits land on the merged per-leaf surfaces
(Option Y); no separate master prompt is installed, and nothing is `force_load`ed.

## Source files

- `digital-pr-angle-library.md` — primary methodology.
- `digital-pr-proof-ledger.md` — evidence ledger and sourcing discipline.
- `pr-angle-agent-checklist.md` — operator/agent checklist form.

## Provenance map

| Research section | Source file | Backs prompt phase | Reconciled into (surface) | Owning leaf | Status |
|---|---|---|---|---|---|
| Reusable formulas F01–F25 | angle-library §3 | Phase 5 Campaign Format Menu | `filled-prompt.md` overlay + `angle-options.md` | `05s-pr-angle-checkpoint` | merged → this issue |
| High-probability formulas | checklist | Phase 5 Campaign Format Menu | `angle-options.md` | `05s` | merged → this issue |
| Extraction algorithm Steps A–E | angle-library §2 | Phase 6 Generate Concepts | `filled-prompt.md` `Dormant Overlay` | `05s` | merged → this issue |
| Angle scoring matrix + pass gate | angle-library §4 / checklist scorecard | Phase 7 Score the Ideas | `angle-options.md` (scoring scaffold) | `05s` | merged → this issue |
| Kill rules | angle-library §6 / checklist | Phase 7 Score the Ideas | `angle-options.md` / `selected-angle.md` | `05s` | merged → this issue |
| Present-to-operator rules | angle-library §5 | Phase 8 Choose Winner | `selected-angle.md` | `05s` | merged → this issue |
| Human-unit conversion (Step D) | angle-library §2 / checklist | Phase 6 / findings framing | research surfaces | `06s-pr-research-build` | open leaf |
| Source hierarchy + red flags | proof-ledger | Phases 10–11 sourcing/originality | research surfaces | `06s` | open leaf |
| Scoring matrix as deterministic check | angle-library §4 | Phase 7/11 QA | `research-qa.md` checks | `07s-pr-research-qa` | open leaf |
| JT01–JT09 triggers | angle-library §1 | Phase 20 Journalist Pitch | `journalist-pitch.md` | `10p-pr-journalist-pitch` | open leaf |
| Journalist filters + pitch output format | checklist | Phase 20 Journalist Pitch | `journalist-pitch.md` | `10p` | open leaf |
| Proof patterns | angle-library §7 | Phases 16–18, 20 | deliverable surfaces | `08p`/`09p`/`10p` | open leaves |
| Agency case studies + cross-case conclusions | proof-ledger | reference only | — | — | provenance |
| Source IDs | angle-library §9 | reference only | — | — | provenance |

## Reconciliation status

- **Foundation (done):** the three research docs relocated here; this index + `SKILL.md` written.
- **Merged angle phases (pending — issue `pr-angle-library`):** reconcile Phases 5/6/7/8 into the `05s` runtime-pack surfaces (`filled-prompt.md` overlay, `angle-options.md`, `selected-angle.md`), library precedence.
- **Open phases (each leaf's own planning):** `06s`, `07s`, `10p` (and light touches on `08p`/`09p`) reconcile their phases against this library.
