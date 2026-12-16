# close-by-reason — test census reason

Areas touched: `integrations`.

The leaf adds one kept step to `integrations/tests/lens-closure-proof.test.ts` proving criterion 1: an operator-reason resolve through the integration runner sends exactly one `{"status":"resolved"}` PATCH and refuses an unknown snapshot id. A later change letting the reason path skip the snapshot id check PATCHes a resolved status for a missing id into a client project while the canonical manifest-path runner test and the bare-id rejection test stay green, because no kept test reaches the operator-reason boundary. No new test file is added.
