# Epic: satellite-deploy-truth

- [account-access](account-access/ISSUE.md): real satellite deploys pass preflight on Wrangler 4.54.0, with one account-scoped Workers read replacing whoami (#185)
- [dilutor-liveness](dilutor-liveness/ISSUE.md): the satellite audit reads the dilutors producers write and GETs every distinct dilutor URL (#184)
- [pages-replay](pages-replay/ISSUE.md): Pages Wrangler test fakes answer only from the real 4.54.0 recordings, and an absent Worker reconciles (blocked by account-access)
- [url-serving](url-serving/ISSUE.md): satellite pages answer 200 at the URLs they publish, with a direct-200 smoke after deploy (#193)
