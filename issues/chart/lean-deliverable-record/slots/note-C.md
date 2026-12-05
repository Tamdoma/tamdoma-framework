# Fork notes: note (slot C)

Slot C, 2026-12-05. Blind peer notes on `forks/note.md` questions 1–6, building on `forks/outbox.md` (`## Taken`); no other slot's note file read; no other file edited.

---

## Q1 · Who writes the note, when, where it lives, and visit binding on `parallel-with`

- **Pick:**
  - *Who & when:* The orchestrating session writes the note **after** `advance` closes and promotes the visit, through one small CLI (`write-deliverable-note.ts --workspace <ws> --visit <token> ...`), with no extra forked skill dispatch.
  - *Where it lives:* One per-visit note file at `/.spec/workspaces/<workspace>/outbox/notes/<encoded-visit-key>.json`, saved atomically (temp + rename) inside the same `flock` lock (`forks/outbox.md` `## Taken` `1a`) right before the CLI runs the projector to append the updated `(header + note)` line to `outbox/deliverables.jsonl`.
  - *Visit binding (including `parallel-with`):* On exit 0, `advance` prints one `closed_visit: <encoded-visit-key>` line per visit it just closed (two lines when a `parallel-with` slot closes two visits). The orchestrator passes that exact token (or `--phase <name>`, which resolves to the latest closed visit of that phase and refuses if open or missing) to `write-deliverable-note.ts`; the CLI refuses any unknown or still-open visit instead of dropping the note silently.
- **Reason & cost:** Directly honors `forks/outbox.md` `## Taken` `1a` (the projector reads "the current note file" inside `flock`), so a later header correction or catch-up preserves existing notes instead of wiping them back to `note: null`. Running post-close avoids binding notes to pre-promotion paths (`promoted-to.txt`) at checkpoints (`interaction-checkpoints.md` `## Post-Phase Checkpoint Protocol`), and printing one closed-visit token per closed visit handles `parallel-with` pairs without hand-typed timestamps (B R5). Cost: one small `notes/` directory beside `deliverables.jsonl` and one short post-close CLI call when the orchestrator annotates a visit.
- **Rejected:**
  - *Store notes only inside `deliverables.jsonl` (no note file):* Contradicts `forks/outbox.md` `## Taken` `1a` ("reads ... the current note file") and forces any header-only catch-up or schema-bump rebuild to either lose notes or parse them back out of the output file.
  - *Write notes while the visit is open / print a note path per open visit (B's earlier R5):* At checkpoint phases, the orchestrator summarizes before `advance` runs `shared-promotion.ts` (`promoteSharedDeliverableForHandoff`), so open-visit notes bind to pre-promotion paths (`promoted-to.txt`) and pre-close hashes.
  - *Dispatch a forked producer skill per annotated phase:* Wastes fork startup context and tokens when the orchestrating session already holds the skill mini-log (`.claude/workflow/templates/skill-log-template.md` `## Summary`).
- **Evidence:**
  - Tier: lock/primary code · `issues/chart/lean-deliverable-record/forks/outbox.md` (`## Taken` `1a`, 2026-12-05) — writer rereads "the current note file" inside `flock`; projector takes `(phase-record line, note or none)`.
  - Tier: primary code · `issues/chart/lean-walk-control/forks/advance.md` (`## Taken` 3, 4, 2026-12-05) — shared promotion and `phase-records.jsonl` run inside `advance`, and one `advance` closes both members of a `parallel-with` slot.
  - Tier: primary code · `.claude/workflow/templates/skill-log-template.md` (`## Summary`) & `.claude/workflow/orchestrator/interaction-checkpoints.md` (`## Post-Phase Checkpoint Protocol`, inspected 2026-12-05) — orchestrator already reads mini-logs and summarizes phases.
  - Tier: named practitioner · Peli de Halleux, `gh-aw` PRs 72415 (2026-10-27), 78880 (2026-11-18), 82948 (2026-12-02) & AWS AI Labs AECP (arXiv:2610.06481, 2026-10-05) — keep authored note slots separate from harness-verified execution facts.
- **Pitfalls & removals:**
  - *Two concurrent note-CLI calls race between note-file save and outbox append:* acquire the `outbox/deliverables.jsonl` `flock` lock *before* writing the note file and hold it through projection + append.
  - *`encoded-visit-key` contains path separators or unsafe characters (`blueprint:entered_at`, slashes):* sanitize/encode the filename deterministically (same safe-segment pattern as `.claude/hooks/infrastructure/walk-receipt.ts` `walkReceiptPath`) and store the raw visit key tuple inside the note JSON so the projector matches by exact key, not filename parsing alone.
  - *Orphan note written for an unclosed or mistyped visit:* CLI checks `phase-records.jsonl` (excluding open visits) and exits nonzero with a clear message if no matching closed visit exists; never stops `advance` (G2).
- **Unasked question:** Should `write-deliverable-note.ts` accept the note payload via `--input <json-file>` or stdin (so multi-paragraph markdown bodies never hit shell-quoting corruption in Bash tool calls)? (Yes — stdin or `--input` JSON avoids shell-escaping bugs.)

---

## Q2 · Which visits get a note

- **Pick:** **Model's choice per visit (B, C)**, while keeping an explicit distinction on disk between `note: null` (unannotated base record — not eligible for client use) and an authored note (`audience: "client" | "internal"` with a non-blank `reason`).
- **Reason & cost:** Across blueprints there are 274 phases (`local-business-website.md` alone has 54), 81 of which run `output-type: log` plumbing/verify skills (`map-merged.md` `## Facts found`). Requiring a note on every closed visit wastes tokens on ~40 internal steps per website walk (violating operator 2026-12-03: "so tokens aren't wasted for non-important things") and clashes with `standing-design.md` ("which items apply" is the model's choice). Keeping `note: null` distinct from `note.audience === "internal"` addresses D's real semantic concern ("not authored yet" vs "explicitly judged internal") at zero token cost on plumbing phases. Cost: an orchestrator could forget to annotate a client milestone — recoverable anytime by running `write-deliverable-note.ts` later against the closed visit key.
- **Rejected:** **Every closed visit gets a note, internal allowed (D).** Adds dozens of low-value model calls per walk (T7); without a blocking gate (forbidden by G2), "every visit" cannot be enforced anyway, and adding a gate violates G2 and 4a.
- **Evidence:**
  - Tier: operator material · `issues/chart/framework-lean/INTAKE.md` (twelfth message, 2026-12-03: "so tokens aren't wasted for non-important things") & `standing-design.md` ("which items apply" is the model's choice).
  - Tier: primary code · `issues/chart/lean-deliverable-record/slots/map-merged.md` (`## Facts found`, 2026-12-05) — 274 phases across blueprints, 81 log-only, 54 in `local-business-website.md`.
- **Pitfalls & removals:**
  - *Downstream N8 pusher treats `note: null` as "model reviewed and hid this":* represent unannotated records explicitly as `note: null` and reserve `audience: "internal"` + `reason` for authored notes, so N8 (or a human reviewer) can list unannotated finished phases if needed.
  - *Orchestrator never remembers to write notes:* add one short rule to the orchestrator close guidance (lean-walk-control L5 text) telling it to write a note after closing client-facing milestones, reports, or approved checkpoints.
- **Unasked question:** Should a tiny read-only command (or flag on the catch-up CLI) list closed visits with `note: null` so an operator or end-of-walk session can spot missed milestones in one glance? (Yes — cheap, read-only, zero enforcement.)

---

## Q3 · Internal text (`<!-- METADATA -->`)

- **Pick:** **Both ends using ONE shared helper** (`stripDeliverableMetadata`, reading `.claude/skills/_shared/constants/metadata-boundary.json` — literal `<!-- METADATA -->` first, else line-anchored `^##\s+(SEO Principles|Handoff Notes|Writing Notes)`):
  1. *Upstream (D):* expose a small `--read-source <path>` / helper (and teach the orchestrator to read stripped source markdown) so internal sections never enter the note-writing prompt when reading deliverables.
  2. *Write boundary (C):* inside `write-deliverable-note.ts`, when `audience === "client"`, refuse (exit nonzero with a clear error, never touching `advance` per G2) if `summary`, `body`, or chart text contains the literal `<!-- METADATA -->` delimiter or a line-anchored canonical fallback heading from `metadata-boundary.json`.
  3. *Proof (D):* one sentinel headless test placing a unique marker below `<!-- METADATA -->` in a source markdown file and asserting it never appears in summary, body, or chart rows.
- **Reason & cost:** Solves both real leak vectors with one ~25-line deterministic module (`8a`, one implementation per job): upstream stripping prevents the model from reading internal notes and paraphrasing them into a client summary (D), while write-boundary literal-marker refusal catches raw text pasted from a file the orchestrator already opened earlier in the session (C). Strictly objective check on literal markers from `metadata-boundary.json` (`standing-design.md` compliant; zero prose-style guessing). Cost: ~25 lines of code + one sentinel test; rare false hit only if a client body intentionally uses the exact heading `## Handoff Notes`, `## Writing Notes`, or `## SEO Principles`.
- **Rejected:**
  - *Nothing beyond default internal (B):* Protects zero client records — the moment the model sets `audience: "client"`, default-internal is off, and files like `cast-draft-changelog/scripts/render-changelog.ts` (`renderDocument`) and `remediation-plan.md` contain `<!-- METADATA -->` sections right below the body.
  - *Output-only stripping without upstream stripping:* Cannot catch internal notes the model already read and paraphrased into `summary` without keeping the literal marker (D).
  - *Upstream-only without write-boundary check:* Cannot catch raw text already in the orchestrator's session context pasted into `body`.
- **Evidence:**
  - Tier: primary code · `.claude/skills/_shared/subroutines/conventions/deliverable-metadata-boundary.md` (`Reference Implementation` `stripWriterMetadata`), `.claude/skills/_shared/constants/metadata-boundary.json`, and `.claude/skills/cast-draft-changelog/scripts/render-changelog.ts` (`renderDocument`, inspected 2026-12-05) — canonical delimiter exists, has no shared TS stripper yet, and producers actively append `<!-- METADATA -->`.
  - Tier: model knowledge / 2026 industry literature (targeted search `"metadata" OR "internal notes" "paraphrase" OR "data leakage" OR "context sanitization" LLM client summary 2026` returned 2026 security syntheses without a single dominant named Aug–Dec 2026 author) — prompt instructions alone suffer "prompt blindness"; stripping internal metadata before context entry plus deterministic output boundary checks is required.
- **Pitfalls & removals:**
  - *Unanchored substring scan (like `dev-build-astro/scripts/verify-metadata-boundary.js` `new RegExp(h, 'i')`) falsely blocks ordinary sentences containing "writing notes":* anchor fallback headings to markdown heading lines (`^##\s+...`, matching `deliverable-metadata-boundary.md`), never unanchored prose substrings.
  - *Secrets (N3, B R7 `pull-client-credentials.ts`) leak into a client note:* document in the chart's Destination/N8 boundary that N3 secret-scanning covers outbox bodies before any external push (do not invent an ad-hoc regex list here).
- **Unasked question:** Should `stripDeliverableMetadata` also warn (not block) on `audience: "internal"` notes if `<!-- METADATA -->` appears, or stay strictly silent on internal notes? (Silent on internal notes — internal notes are not client-visible and keeping the boundary check exclusively on `audience: "client"` avoids friction.)

---

## Q4 · Client note's summary as the phase client changelog entry

- **Pick:** **Yes — by teaching contract (never a script wording check), a `client` note's `summary` IS the plain-language client changelog entry for that phase (B R3).**
- **Reason & cost:** Operator 2026-12-03 (`framework-lean/INTAKE.md`, fifth, eighth, and ninth messages) requires shipping easy-to-understand client changelogs (`"We ..."` list on the whiteboard). Because 0 of 14 blueprints run `cast-draft-changelog` (`map-merged.md` `## Facts found`) and `forks/outbox.md` `## Taken` `5a` defers standalone direct runs, the `client` note's `summary` is the only changelog a blueprint walk produces. Teaching the note writer that `summary` is one or two plain-language sentences describing what was completed for the client (no jargon, no internal paths) satisfies the operator's requirement with zero extra fields, zero new skills, and zero prose-linting stops (script checks only that `summary` is non-blank, per `4a` and `standing-design.md`). Cost: ~3 lines of teaching text in the orchestrator note-writing instructions.
- **Rejected:** **Generic recap summary, defer client changelogs to N8 or `cast-draft-changelog`.** Leaves every blueprint walk producing developer-toned or missing changelogs until N8, risking rework once the portal displays a client timeline.
- **Evidence:**
  - Tier: operator material · `issues/chart/framework-lean/INTAKE.md` (fifth, eighth, and ninth messages, 2026-12-03) — explicitly names easy-to-understand client changelogs (`"We ..."` list) as a core portal deliverable across workspaces and blueprints.
  - Tier: lock/primary code · `issues/chart/lean-deliverable-record/forks/outbox.md` (`## Taken` `5a`, 2026-12-05) & `.claude/workspaces/*/blueprints/*.md` (0 of 14 blueprints call `cast-draft-changelog`, inspected 2026-12-05).
  - Tier: named practitioner · Vineet Kumar, Kanishka, Bhuvanesh Mandora, *Structure Tax: How Structured Output affects LLMs Performance* (arXiv:2610.12056, AACL-IJCNLP 2026, 2026-10-08) — keeping client prose free-form (unconstrained by rigid block/phrase syntax) preserves writing quality.
- **Pitfalls & removals:**
  - *Someone adds a deterministic `"starts with 'We '"` or word-count check on `summary`:* explicitly forbid prose/phrase/length checks in the done-criteria (`standing-design.md`, G7); check only non-blank string when `audience === "client"`.
  - *`cast-draft-changelog` looks redundant and gets deleted in `lean-removals`:* keep it explicitly in `CHART.md` Destination (G8) for standalone git-verified client changelogs outside walks.
- **Unasked question:** What language should `summary` and `body` use for non-English clients (`report-build-method.md` `report_language`)? (Teach the orchestrator to match the project/deliverable client language when known; keep it teaching text, never a language-detector gate, and keep multi-language storage in Fog.)

---

## Q5 · Stale evidence when a cited file's hash no longer matches the phase record

- **Pick:** **Stamp actual cited file hashes in the note CLI + pure comparison in the projector, surfacing an objective mismatch list without blocking (combines B, C, D X10 while keeping `forks/outbox.md` `1a`/`4a` 100% pure):**
  1. When `write-deliverable-note.ts` saves a note citing source files (e.g., `charts[].source` or `cited_outputs[]`), the CLI hashes each cited file on disk and writes `source_sha256` into the note file automatically (the model never hand-copies hashes). If the cited path is in `phase-records.jsonl` `outputs[]` and its current disk hash already differs from `phase-records.jsonl`, the CLI warns immediately so the orchestrator knows bytes drifted since close (`advance.md` `Standing dissent`).
  2. Inside the pure projector (`(phase-record line, note or none)` — zero disk I/O!), compare each `note` citation's `source_sha256` against the matching `phaseRecord.outputs[].sha256`. On any mismatch (or cited path absent from `outputs[]`), record an objective `stale_sources: [{ path, note_sha256, phase_sha256 }]` field on the projected outbox line and emit a warning on stderr so the model can revise and rewrite the note (appending a new clean line to `deliverables.jsonl` without redoing the phase). Never block `advance` (G2).
- **Reason & cost:** Catches BOTH failure modes — late worker writes / post-close edits before the note is written (D X10, `advance.md` `Standing dissent`), AND a corrected `phase-records.jsonl` line arriving after the note was saved (B X10) — while keeping the projector a 100% pure function of `(phase-record line, note)` with zero disk reads (`forks/outbox.md` `## Taken` `1a` and `4a`!). Cost: ~20 lines of hash-stamping in the note CLI + pure array comparison in the projector, plus an optional `stale_sources` field when non-empty.
- **Rejected:**
  - *Check path existence only (ignore digest mismatch):* Silently attaches stale numbers/prose to a newer closed visit whose file contents changed (D X10).
  - *Re-hash files on disk inside the projector:* Violates `forks/outbox.md` `## Taken` `1a` (pure projector) and `4a` (no stored live-disk "still current" flag).
  - *Block `advance` or force redoing the phase on mismatch:* Violates G2 and wastes a phase rerun when only the note needs updating.
  - *Ask the model to copy SHA-256 strings into the note:* Error-prone token waste when the CLI can hash the file deterministically.
- **Evidence:**
  - Tier: lock/primary code · `issues/chart/lean-walk-control/forks/advance.md` (`## Taken`, `Standing dissent`, 2026-12-05) — explicitly documents that a late-finishing worker can write after `phase-records.jsonl` hashed outputs.
  - Tier: lock · `issues/chart/lean-deliverable-record/forks/outbox.md` (`## Taken` `1a`, `4a`, 2026-12-05) — projector is pure over `(phase-record line, note)` with no live disk freshness flag.
  - Tier: named practitioner · AWS AI Labs AECP (arXiv:2610.06481, 2026-10-05) & `tevu` PR 72 (2026-10-02, cited in `map-merged.md`) — tie model claims/numbers to harness-verified evidence digests rather than unverified text.
- **Pitfalls & removals:**
  - *Note cites a real audit file outside `phaseRecord.outputs[]` (e.g., an upstream input file read to compute a delta):* allow citing any existing repo file, record `phase_sha256: null` if not in `phaseRecord.outputs[]` (not a mismatch if clearly marked as an external input, or restrict `charts[].source` to paths inside the visit's `outputs[]` — restricting `charts[].source` to `outputs[]` is cleaner and ensures every chart traces to this visit's deliverables!).
  - *Model ignores the stderr warning and leaves stale data marked `client`:* because `stale_sources` stays visibly attached on the projected outbox line, the N8 pusher (or operator) can refuse or flag `stale_sources.length > 0` before sending to a client!
- **Unasked question:** What if a note has NO `charts[]` and NO `cited_outputs[]` (pure prose summary from the skill log) and a later crash retry updates `phaseRecord.outputs[]`? (Optionally stamp a single `outputs_fingerprint` — hash of `phaseRecord.outputs` at note-write time — into the note file so even prose-only notes detect when the visit's `outputs[]` changed after the note was authored!)

---

## Q6 · Chart rows (real audit fixture proof vs field only)

- **Pick:** **Optional `charts[]` field filled by the note writer from existing data files — NO new per-skill chart producer — AND prove at least one real chart table against an existing on-disk audit data file (D rebuttal X6)**, specifically `.claude/skills/test-audit-technical-seo/kit/fixtures/recordings/technical-pack-selection/output/findings.json` (which holds `crawl.url_count` and `handlers[]` findings) or `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/coverage-unavailable-guard/render-client-report/input/classification.csv`.
- **Reason & cost:** Keeps scope lean (no throwaway per-skill chart extractors before N8), while D's X6 proof ensures the `charts[]` contract actually works end-to-end against real framework audit files (not just a toy synthetic object) — verifying shape (`id`, `title`, `kind`, `columns`, `rows`, `source`, `source_sha256`), signed finite numbers (allowing negative deltas), no raw HTML, and `source` digest binding (Q5). Aligned with operator 2026-12-03 eleventh message (few fast cheap headless e2e proofs on realistic inputs). Cost: one extra fast fixture case in the headless proof using files already committed in the repo (zero new fixture data, zero paid model calls required for the deterministic CLI/projector proof; one cheap note-authoring check if run live).
- **Rejected:**
  - *Field + toy schema-only test (no real audit data file):* Proves JSON parsing only; does not verify that real audit files (`findings.json`, `classification.csv`, `shares.json`) ground cleanly into `charts[]` with digest binding (D X6).
  - *Build a dedicated chart producer in one audit skill now:* Premature before N8 defines portal chart payloads and violates `8a` / `signposts-semi-merged.md`.
- **Evidence:**
  - Tier: primary code · `.claude/skills/test-audit-technical-seo/kit/fixtures/recordings/technical-pack-selection/output/findings.json` (`crawl.url_count`, `handlers[]`, inspected 2026-12-05) & `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/coverage-unavailable-guard/render-client-report/input/{classification.csv,shares.json}` — real structured audit data already exists in the repo.
  - Tier: operator material · `issues/chart/framework-lean/INTAKE.md` (ninth and eleventh messages, 2026-12-03) — wants reporting charts across workspaces/blueprints and few fast cheap headless e2e proofs.
  - Tier: named practitioner · Simon Willison, `datasette-charts` (0.1a0–0.5a0) & `datasette-agent-charts` (0.1a3) (simonwillison.net, 2026-11-23 to 2026-11-28) — agents emit tidy tabular rows + lightweight chart hints rendered deterministically by the host app; `tevu` PR 72 (2026-10-02, cited in `map-merged.md`) — numbers come from saved data files, model only frames them.
- **Pitfalls & removals:**
  - *Script over-validates chart semantics (e.g., checking row counts, banning negative values like `portal-old`'s `>= 0` rule, or asserting which metrics the model picked):* validate only objective invariants (non-blank `title`, `columns` array, each row matches column count with string/finite-number/null values, no raw HTML tags if disallowed, `source` resolves and hashes per Q5) — per G6, G7, and `standing-design.md`.
  - *Huge CSV/JSON dumps pasted verbatim into `rows`:* keep `charts[]` for small summary tables (teach the model to aggregate, never dump raw 5,000-row crawls; if a hard byte/row safety cap is needed, cite `old-portal-spec.md` §5.4 1 MiB envelope limit as the named bound per `standing-design.md`, otherwise keep it teaching text).
- **Unasked question:** Should `charts[].source` allow referencing a path inside a promoted directory (e.g., `outputs[]` lists individual files vs a directory)? (`lean-walk-control/forks/record.md` lists individual output files with `path`, `sha256`, `bytes`, `mtime`, so exact file path match against `outputs[].path` works directly — verify L4 always expands promoted directories to per-file entries in `outputs[]`, not a directory path!)
