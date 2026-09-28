# Atomic Write Per Site

Write each wet-run site artifact to a temporary file under the target `09-maintenance` directory, then rename it to `drip-suggestions.json`. Never write ledger, persona, sitemap, or pool artifacts. On a 0.4.0 ledger under `--apply` the bundle writes run only after the cycle commit.

