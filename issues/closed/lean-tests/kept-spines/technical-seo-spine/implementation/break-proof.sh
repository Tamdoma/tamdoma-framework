#!/bin/sh
# Atomic deliberate-break proof for leaf technical-seo-spine criterion 2a.
# Breaks meta-description length extraction in the real ingest script, runs
# the full suite (spine red, kept tests green), then reverts whatever happened.
set -u
FILE=.claude/skills/test-audit-technical-seo/scripts/ingest-spider-findings.ts
python3 - <<'PYEOF'
path = '.claude/skills/test-audit-technical-seo/scripts/ingest-spider-findings.ts'
src = open(path).read()
broken = src.replace('"meta-description": (ctx) => textHandler(ctx, "meta-description", "meta-description", "Meta Description 1", "Meta Description 1 Length",', '"meta-description": (ctx) => textHandler(ctx, "meta-description", "meta-description", "Meta Description 1", null,')
assert broken != src, 'break pattern not found'
open(path, 'w').write(broken)
print('deliberate break applied: meta-description length emission off')
PYEOF
bun test --isolate --timeout=45000 ./.claude/skills/test-audit-technical-seo/test/
STATUS=$?
git checkout -- "$FILE"
echo "break reverted; suite exit under break: $STATUS"
# The criterion requires the suite RED under the break: exit 1 is the proof.
# Translate: red suite (nonzero) is success for this proof, green suite is failure.
if [ "$STATUS" -ne 0 ]; then echo "PROOF PASS: suite went red under the deliberate break"; exit 0; fi
echo "PROOF FAIL: suite stayed green under the deliberate break"
exit 1
