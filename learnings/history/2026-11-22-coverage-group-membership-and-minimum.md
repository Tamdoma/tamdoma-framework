# Coverage group membership and minimum size

## Case

Finished-site capture requires coverage by page file and by page file plus composition template. The selector switches to template groups when a file has templates. A route without template membership then contributes nothing to the selected group's section union. The selector also switches to a greedy cover when no one- or two-member cover exists.

## Evidence

`site-capture.ts:1108–1125` builds the groups and `:733–769` chooses their cover. The Buffalo fixture run found complete coverage by file, including every overflowing action. The two-template fixture's unassigned route has no unique section. No published case established a miss or a larger cover. Slot B kept this as N1.

## Learning

When a selector promises coverage by several groupings, compare each required group's union independently. When a limit on the number of looks matters, check the cases where the search switches from exact to greedy.
