# Merged notes: mockup-content-evidence (#708)

Blind notes = the opening maps. Merged by A 2026-11-19.

## Facts

- `assertEvidencePathShape`, `assertContentPathCoverage` (E4), `loadObservedContent` + `assertContained` (one root from `--deliverable-dir`) (all).
- Refine contract says both "paths are deliverable-relative" and "the writer deliverable relative path" (A); refine resolves the writer file from its `content_path` input (B, D).
- Report evidence: refine wrote `service-pages/services-k-beauty.md` for a writer file at `.spec/workspaces/website/deliverables/writing/pages/cosmediclasermd-k-beauty/service-pages/services-k-beauty.md` (INTAKE #708). That path is relative to the writer content folder, not to the mockup folder (A).
- E4 was designed for `["final.html", "<writer deliverable>"]`; built-site evidence names Astro sources inside the deliverable root (B).
- The current tests hide the gap: the mockup test reads a sibling folder by hand (B), and the refine fixture puts `homepage.md` inside the deliverable (D).
- Committed recordings exist for refine (client-voice-spine website `refine` stage) and the write-content `apply-change` route (`.claude/hooks/tests/fixtures/apply-change-routes/recordings/`) (A, 2026-11-19). Any change to refine or apply-change instructions is a model-facing input change that needs a paid re-record under a leaf grant.

## Q1 How evidence names the writer file

- O1 Resolve takes a second root, the same `content_path` refine received, as `--content-dir` on mockup reviews; non-rendered paths resolve under it and rendered paths under `--deliverable-dir`, each with its own containment (B; C same with a typed `content_paths` field instead of the extension rule). Mockup resolve without it halts; site review unchanged.
- O2 The round declares the content root in the manifest (D): producer binds the pairing once. B rejects: the model that wrote the evidence would choose where it is read, removing containment.
- O3 Common ancestor root as `deliverable_dir` (A's first pick). D rejects: changes what `deliverable_dir` means and widens containment for built sites. A withdraws.
- O4 Exempt mockups from E4 (all reject).
- A's note on O1: with the extension rule (B), the refine output in the report already resolves under `content_path`, so refine and apply-change instructions need no change and no re-record. C's typed `content_paths` changes the manifest shape the refine model writes, which does need one.
- C question: `present` is matched on some path; for `applied_content` the applied text must also be found in the writer file, or a closure passes on `final.html` alone.

## Q2 One replacement per annotation

- In scope (all): `replacements: [{replaced_text, applied_text}]`, every literal in evidence, apply-change applies each; old single-pair shape fails loud.
- Split as its own leaf, no blocked-by (B); split, blocked-by leaf 1 or fold (C); fold into the same leaf (D).
- Cost A found: it changes the refine manifest shape and both apply-change routes, which are recorded model stages, so it needs paid re-records (refine stage, apply-change write-content) under a leaf grant. Grant approval is operator-only; earlier charts this session parked such leaves.

## Pitfalls

- Path escape via the second root: per-root realpath containment, absolute and `..` refused (C, D).
- A non-rendered path existing under both roots: extension decides the root, no lookup order (B).
- Fixture that hides the bug: move the refine and closure fixtures to the real sibling layout (B, D).
- In-flight manifests: fail loud, refine reruns (B, D; signpost 7a).
- `verify-closures` drifting from `resolve`: both share `loadObservedContent` (C).

## Proof

Q1: closure-proof and verify-closures tests on a sibling-layout fixture: passes with the content root, halts without it, escape refused, unsynced writer file refused, built-site cases unchanged. Script only. Q2: manifest parse and apply-change on an 11-string hand fixture, plus the paid re-records.

## Differences

Typed field (C) vs extension rule (B) vs producer-declared root (D). Split vs fold for Q2.
