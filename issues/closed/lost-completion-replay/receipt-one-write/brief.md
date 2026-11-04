# Brief: receipt-one-write

## What

posttool-skill persists each forked Skill receipt in one hook-state write instead of up to four. In that one write: the slot is released (slot skills) on every bind outcome; then the worker is bound, or its real ids kept as unbound ids when the bind is refused, and the fork stamp set; and a held SubagentStop is drained only when the bind succeeded. A lease-refused receipt whose admission record proves the same session and tool_use_id still binds, as today. (B,C) The bind rule (which record a receipt may bind and which identity fields it writes) lives in one exported in-memory helper used by `bindDispatchAgent` and by this write, so leaf lost-receipt-replay can bind under the same rule. (C) Held-stop completion and suspended-stop recording stay outside that write, unchanged. No retry and no lock timeout change.

## Why

Each strict hook-state write takes the lock and rewrites the whole state file (9.8 MB in the reporting consumer). A forked receipt took the lock up to four times in a row, so a lock loss between writes left a torn record (bound without stamp, slot released without bind). #522's lost receipt happened while sibling stops held the lock (Tamdoma/tamdoma-framework#522). Fewer acquisitions per receipt remove the redundant rewrites and the torn states; this is not claimed as a measured timeout cure.

## Done-criteria

1. A forked Skill receipt takes the hook-state lock once in posttool-skill before any held-stop completion, for a bound receipt, a refused bind, a lease-refused receipt with admission proof and one without, each for a slot skill and a non-slot skill.
2. After that one write the record and slot state match today's end state for each case: slot released on every outcome; agent id and `forked: true` on a bound receipt (including lease-refused with admission proof), with a supplied task id and the record's existing pin kept as today, absent when not supplied; (B) unbound ids and `forked: true` on a refused bind or a lease-refused receipt without admission proof; a held stop drained only for a bound receipt and left untouched otherwise.
3. Behavior around the write is unchanged: a held terminal stop not superseded by a later start completes the bound dispatch; a held suspended or superseded stop records `suspended_stop` with its conditions; a non-fork reply stamps `forked: false` and drains nothing. (C)
