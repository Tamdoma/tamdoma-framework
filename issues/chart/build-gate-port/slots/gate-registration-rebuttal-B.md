# Rebuttal, slot B: build-gate-port / gate registration

## Q1 options

None on the pick. Keep stands.

## Where parity gets the mockup file

I concede to bind (A, C). A's fact check settles it: the `variant` field has three forms (a bare file name, a spec-rooted path, a repo-relative path). Deriving would need a resolver that guesses between them, or a producer change plus a rewrite of existing sites. Both are worse than one bound input. My trap argument also weakens: #810's omission was silent, and this one fails `GATE_INPUT_UNBOUND` naming the key.

One thing is missing from the bind option. See pitfall 1 below.

## Evidence

Mis-attributed to me:

- "`one-gate-path.test.ts` criteria 3 and 6 (B,C)": I cited criterion 6 only (`one-gate-path.test.ts:117-123`).
- "directory artifact `GATE_ARTIFACT_NOT_FILE` (B,C)": not mine. I cited only the unbound-placeholder failure (`verification-gates.ts:254-276,796`).
- "already required on build-verify (B,C)": I showed the three website blueprints bind them (`local-business-website.md:234-248` and the two siblings). I did not check that `build-verify.md` declares them required.
- "`_template.md` need checking (B,C)": I named `advertising-landing-page.md` only.

## Pitfalls

Missing:

1. A required `chosen_variant_path` and the no-op cannot both hold as written. The no-op covers a site with no `_variant-code/`. A required input fails binding before the script runs. So a build-verify dispatch with no mockup to name fails unbound instead of reaching the no-op. Cases to check in the leaf: `advertising-landing-page.md`, the offer lane (`post-build-gate.md` says `offer_slug` runs omit writer and composition inputs), and a Direct mode build-verify. What removes it: the leaf lists every dispatcher of route `build-verify` and proves each can bind a real file, or the gate's route set excludes the lanes that have none.
2. The timeout line drops half of what I wrote. I gave 600,000 ms as the size class and said the value must come from a measured run on a real composed site, not from fixtures (my pitfall 5).

Unclear, C's: "`artifacts: []` … the out folder is refused". The script writes `parity-report.json`, `parity.log` and traces under `--out` (`verify-variant-parity.ts:24-25`). The merged line does not say where they go once the gate declares no artifact. A failed parity run is only useful with its report, so the leaf should name the out folder and show the runner's failure output points at it.

## Open questions

Mis-stated: "Port and registration as separate leaves (B)". I proposed two ordered units inside each report's leaf, the port first, so each report keeps one completion owner. Separate leaves was the alternative I raised and did not pick.

## Points where slots differ

None left. I concede the variant input source.
