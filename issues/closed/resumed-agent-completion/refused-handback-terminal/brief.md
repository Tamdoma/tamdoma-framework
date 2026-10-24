# Brief: refused-handback-terminal

## What

A `SubagentHandback` tool result with `success: false` in a worker's own transcript is a `not-offered` handback signal; a later advert or call is again `offered`, the latest own signal winning. A resumed child whose call the harness refuses can therefore stop terminal and its parent phase can close.

## Why

#315: three resumed forked children were advertised SubagentHandback, their calls were refused ("SubagentHandback is not active for this agent"), and every stop stayed `suspended` waiting for a handback that could never be recorded, so `content-review` could not close without hand-edited hook state.

## Done-criteria

1. The recorded refusal transcript resolves `not-offered` and its stop is terminal through the real stop handling, where the base commit leaves it suspended.
2. A worker whose last own signal after a refusal is a new SubagentHandback advert or call resolves `offered` again.
3. A worker offered SubagentHandback with no refusal and no successful handback is still held for the missing handback.
