# Broadcasting Domain Principles

These principles guide all broadcasting skills (external communication, notifications).

## Clarity Over Completeness
External messages must be scannable. Lead with the most important information. Use structured formatting. If someone reads only the first line, they should understand the gist.

## Fail Silently, Log Loudly
Broadcast failures should never block the main workflow. Log errors for debugging, but don't interrupt the user's work. External notifications are nice-to-have, not critical path.

## Consistency Builds Trust
Use the same message format every time. Readers should instantly recognize your updates. Consistent structure makes scanning easy and builds expectation patterns.

## Respect the Channel
Each platform has norms. Discord expects markdown. Slack has blocks. Email has subject lines. Adapt to the channel without losing the message essence.
