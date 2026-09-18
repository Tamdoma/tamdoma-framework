# Report 1: handoff-skill SKILL.md sweep

All 58 files transformed, grep gates green, parity and contracts green, script deleted.

Changed files and reasons:
- 58 handoff SKILL.md files under `.claude/skills/<name>/SKILL.md`: added `argument-kind: handoff` frontmatter (after `argument-hint` for 55, after `allowed-tools` for 3 without hint) and collapsed two `!` lines to the single inject line per D4. No other text changed.
- List: admin-apply-framework-update, admin-bootstrap-operator-ds, admin-create-resume-state, admin-design-mini-blueprint, admin-satellite-network-decommission, arch-create-analytics-config, arch-create-ia, arch-create-wireframe, arch-define-entity, arch-design-landing-wireframe, arch-differentiate-satellite-anatomy, arch-discover-page-schema, arch-template-build-batch, cast-draft-changelog, cast-satellite-status-report, design-bootstrap-image-slots, design-compose-batch, design-create-components, design-create-compositions, design-create-design-system, design-create-mockup, design-pick-from-pool, design-shape-extraction-batch, design-variant-batch, dev-anonymize-dom, dev-assemble-batch, dev-build-astro, dev-build-redirects, dev-cf-domain-purchase, dev-cf-pages-deploy, dev-cf-workers-deploy, dev-cf-workers-setup, dev-create-pitch, dev-extract-batch, dev-index-urls, dev-lens-connector, meta-create-blueprint, meta-create-extension, meta-create-skill, meta-update-skill-subroutines, test-audit-backlink-portfolio, test-audit-deliverable, test-audit-design-impeccable, test-audit-journey-strategy, test-audit-satellite-network, test-audit-technical-seo, test-check-batch, test-content-quality, test-meta-tag-batch, test-schema-batch, test-verify, write-batch, write-content, write-draft-landing-copy, write-draft-pitch-copy, write-network-link-plan, write-satellite-content, write-satellite-publish-cadence.
- Shapes found: 40 plain double-blank (deleted cat+2 blanks), 8 plain single-blank (deleted cat+1 blank), 10 fenced batch (deleted cat only, kept ```json fences per minimal-diff).
- `git diff --stat`: 58 files, 58 insertions, 146 deletions. Per-file: fenced 1+/1-, single-blank 1+/2-, double-blank 1+/3-. Inject line was already exact, so no insertion for it.
- Sweep script `sweep-handoff.py` written, dry-run passed, applied, then deleted. `git status` shows only the 58 SKILL.md modifications.

Tests run:
- `grep -c '^!'` over 58: all 1. PASS.
- `!` line exact match to criterion 1 (with frontmatter `name:`) for all 58. PASS.
- `grep -l 'ARGUMENTS#/'` over 58: empty. PASS.
- `grep -L 'argument-kind: handoff'` over 58: empty. PASS.
- `grep -l '|| true'` over 58: empty. PASS.
- `grep -l 'cat "$(git rev-parse'` over 58: empty. PASS.
- `export AKROGON_BASE=3f7b9b6eab1661b2a842b57060cb9ba8c6fa2b65; bun run hooks:parity && bun run contracts:verify`: parity 13 pass 0 fail; contracts ok (with pre-existing test-audit-backlink-portfolio outputs_written warns). PASS.

Known limitations:
- 10 fenced batch files keep an empty ```json block after cat deletion. Removing fences would break the minimal-diff contract. After brief-3 inject prints ## Handoff, these files will have an empty fence plus the injected Handoff. Flagged, not fixed.
- Diff is 1 insertion per file, not ~2, because the inject line already matched. Expected.
- `contracts:verify` warns on test-audit-backlink-portfolio subroutines are pre-existing and unrelated to this sweep.

Unverified criteria:
- Criterion 3 full-tree part (zero ARGUMENTS#/ under .claude/skills/ after brief-1+brief-2): needs brief-2 and brief-3. This unit verified zero in the 58 files. Template, 21 positional files, and replay-injection.sh still carry the pattern.
