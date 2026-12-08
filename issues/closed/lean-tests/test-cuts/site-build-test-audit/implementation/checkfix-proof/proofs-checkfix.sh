#!/bin/sh
set -e
cd /home/ivan/.akrogon/worktrees/framework/site-build-test-audit
LEAF=/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/site-build-test-audit
BASE=731cdf04a876a6430e3aa5c07cfd8aaea2fb4932
D=/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/site-build-test-audit/implementation/checkfix-proof
echo "== A1/A2 runner-coverage parser (reconciled live surface)"
python3 "$D/a1parser-checkfix.py" "$LEAF/implementation/verdicts"
echo "== A3 non-blank objection/answer/batch fields"
python3 "$D/a3-blanks.py" "$LEAF/implementation/verdicts"
echo "== A4 protected files diff (must be empty)"
git diff --name-status "$BASE"...HEAD -- .claude/skills/dev-build-astro/test/lighthouse-floor.test.ts .claude/skills/dev-build-astro/test/section-reader.test.ts .claude/skills/test-verify/test/site-capture-reuse.test.ts
echo "(no lines above = pass)"
echo "== A5 R flags on design list lines (expect 0; grep exit 1 means none)"
grep -c '^- `\.claude/[^`]*` (.*R[0-9]' "$LEAF/design.md" || echo "0 (none)"
echo "== A5 commit order (T1 batch first)"
git log --format='%ct %h %s' --reverse "$BASE"..HEAD
echo "== A6 size scan over leaf test-data files (nothing between header and footer = pass)"
echo "OVER 512KB:"
for skill in arch-create-analytics-config design-bootstrap-image-slots design-create-components design-create-compositions design-create-design-system design-create-mockup dev-build-astro test-audit-design-impeccable test-verify; do
  git ls-files ".claude/skills/$skill" | while read -r f; do
    case "$f" in
      */test/*|*/tests/*|*/fixtures/*|*/recordings/*|*/snapshots/*)
        case "$f" in *.test.ts|*.test.js|*.test.mjs|*.spec.ts) continue;; esac
        if [ -f "$f" ]; then
          sz=$(stat -c %s "$f")
          if [ "$sz" -gt 524288 ]; then printf '%12d %s\n' "$sz" "$f"; fi
        fi
        ;;
    esac
  done
done
echo "(scan complete)"
echo "== A8 trailer set vs changed test-classified paths"
python3 "$D/a8-trailers.py" "$BASE"
echo "== image-prop-wiring fixture tree intact"
ls .claude/skills/dev-build-astro/test/image-prop-wiring/ | wc -l
echo "== branch head"
git rev-parse HEAD
