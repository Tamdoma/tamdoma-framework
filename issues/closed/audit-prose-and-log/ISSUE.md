# Issue: audit-prose-and-log

- [prose-variance](prose-variance/brief.md): sentence-length variance measures prose sentences only, so nav and footers stop blocking sites.
- [comparison-log](comparison-log/brief.md): a halted network comparison still writes its execution log.

The two leaves are independent. Both edit `audit-core.ts`, and whichever lands later rebases.
