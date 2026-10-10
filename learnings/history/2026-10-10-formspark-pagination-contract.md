# Provider pagination tests must follow the provider contract

Case: formspark-integration slot B review, 2026-10-10, head 1f3b3a183219b1b47363771cba83544ca17c9812.

Evidence: client.listAll sent nextCursor through the query parameter cursor. The pagination test stub read cursor and asserted cursor, so the test passed. The live https://api.formspark.io/public/v1/openapi.json declares startingAfter for forms and workspaces. A bounded fetch proof following that contract received the same first-page request three times. Review: issues/open/formspark-api/formspark-integration/review-B.md, F1.

Learning: derive provider-facing test request expectations from the provider's current contract. A stub that copies the implementation's query parameter can prove internal agreement while missing a broken integration. A single-page live proof cannot verify cursor traversal.
