#!/bin/bash
# C1 correction proof (2026-11-23, D10 O1): the two paths excepted from byte
# identity carry R1's bytes plus ONLY the F1 content-guard repair and its
# regression case.
#   script: every R1 line dropped must be part of the names-only guard
#           (resourceNames or its call site).
#   test:   the diff must be purely additive (no R1 line changed/dropped).
BUFFALO="/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators"
R1=12d61837f6e77a9597b144a3f5ca0b974e924cae
FW=/home/ivan/.akrogon/worktrees/framework/reference-apply-port
SK=.claude/skills/arch-create-analytics-config
fails=0

removed=$(diff <(git -C "$BUFFALO" show "$R1:$SK/scripts/apply-gtm-api.ts") "$FW/$SK/scripts/apply-gtm-api.ts" | grep '^< ' || true)
bad=$(echo "$removed" | grep -vF 'resourceNames' | grep -vF 'publish their unpublished changes.' || true)
if [ -n "$bad" ]; then
  echo "FAIL: script diff touches lines outside the guard:"; echo "$bad"; fails=1
fi
echo "$removed" | grep -qF 'resourceNames' || { echo "FAIL: guard lines not found in script diff"; fails=1; }

# The test file diff must contain no removed or changed R1 lines at all:
# only additions (the appended regression case).
tdiff=$(diff <(git -C "$BUFFALO" show "$R1:$SK/test/apply-gtm-api.test.ts") "$FW/$SK/test/apply-gtm-api.test.ts" | grep '^< ' || true)
if [ -n "$tdiff" ]; then
  echo "FAIL: test diff is not purely additive:"; echo "$tdiff"; fails=1
fi
diff <(git -C "$BUFFALO" show "$R1:$SK/test/apply-gtm-api.test.ts") "$FW/$SK/test/apply-gtm-api.test.ts" \
  | grep -qF 'same-name content change halts before any change' || { echo "FAIL: regression case missing"; fails=1; }

[ "$fails" -eq 0 ] && echo "scoped-diff: only the F1 guard and its case differ from R1"
exit "$fails"
