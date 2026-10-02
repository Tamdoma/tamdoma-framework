# EmDash CMS

Operator-selectable extension for clients who need a CMS: it converts the verified static Astro site into the same site running on EmDash, deploys the EmDash profile behind a verified access gate, claims setup, imports once, and proves first boot and acceptance before the baseline go-live switches the domain. SEO audit, fixes, and indexing run on EmDash.

It attaches after `site-client-review` in `local-business-website` and after `analytics-apply-execute` in `ecommerce-website`, `national-brand-website`, and `advertising-landing-page`. Client review stays static and writes `src/data`; the extension then ships one production launch on the final runtime. The on-demand `go-live-checks` route runs right after `deployment-go-live`, and `client-acceptance` runs after the client gets access.

## Phase Contracts

### Coverage

| produced_by | consumed_by |
|---|---|
| emdash-launch-preflight | emdash-convert |
| emdash-convert | emdash-launch |
| emdash-launch | emdash-first-boot |
| emdash-first-boot | emdash-acceptance |
| emdash-acceptance | emdash-fleet-register |
| emdash-fleet-register | emdash-restore-drill |
| emdash-restore-drill | emdash-alert-test |
| emdash-alert-test | emdash-go-live-ready |

The preflight phase gates conversion on registry keys, brand files, and the import guard. Conversion produces the site package. The launch phase opens the gate, deploys, claims setup, imports once, and closes the gate. First boot verifies the deployed site, acceptance proves admin edits with revert, fleet-register adds the site to the fleet backup file and proves one backup, restore-drill proves that backup restores, alert-test proves delivery with operator confirmation of inbox receipt at its checkpoint, and go-live-ready confirms the domain callback before the baseline `deployment-go-live` switches the site.
