# Plan recheck 1, merged (2026-12-19)

Batch `plan-recheck-1`, labels m4, q5, r4, r7. All read vendor pages on 2026-12-19 with QA helpers. Feeds `overview.html`.

## Prices

- Porkbun .com $11.81, renewal the same. Holds [m4 q5 r4 r7]. 10 = $118.10, 25 = $295.25.
- Winnr Startup $69 a month, 50 mailboxes, +$1 each, domains free, refund of the latest month only. Holds [m4 q5 r4 r7]. New: no free trial, 10 domain slots doubling once a day [r7]. Winnr's own warm-up is $0.60 per mailbox, not needed [m4 q5 r4 r7]. Winnr's ManyReach export sets warming off and cap 15, override [r4]. 90 days to resubscribe after cancelling [r7].
- ManyReach 300,000 a month: unverified, AppSumo page 404, operator's account is the only source [m4 q5 r4 r7]. 1 credit per campaign email (reminders and re-attempts too), 1 per 10 warm-up emails, contacts free, workspaces free and unlimited, client subaccounts paid from $29, verification and lead finding on Data Tokens [m4 q5 r4 r7]. No plan daily cap, 20 to 25 a day per sender advised [q5 r4 r7]. API 60 requests a minute [q5 r7]. Rollover depends on release, the account shows it [q5 r4 r7]. Workspaces share credits by default [r4].
- Anymail Finder €26 a month (title "from $29") for 400 credits, ex VAT. Trial 100 credits, card checked, plan starts after 7 days. 1 credit per found person, 2 per role find, misses free, repeats in 30 days free [m4 q5 r4 r7]. Results already returned may be kept, per the terms [r4 r7]. Unused credits expire after cancelling [m4 q5 r7]. Bigger tiers: 1k €39, 2k €69, 5k €129, 10k €179, 25k €259 [q5 r7].
- MillionVerifier 100 free, $39 for 10,000, never expire, catch-all and unknown not charged [m4 q5 r4 r7].
- Hunter: 50 free a month holds. Starter shows €49 a month for 2,000, so "$49" in email-tools.md is a currency slip [m4 q5 r7]. 1 credit per found email, 0.5 per verify, misses free [all].
- Enrow: 50 free a month and $17 for 1,000 hold [r4 r7]. Its API page says "The API opens with any purchase", its pricing page lists "API Access" in every plan [q5, checked by A]. Free API use is not confirmed. Plan for $17 if Enrow runs in the test.
- OpenRouter: Muse Ember 1.1 $0.07 / $0.35, Haiku 5.5 $0.10 / $0.50 per million, key-level USD limit with optional reset. Holds [all]. New: 5.5% card top-up fee, $0.80 minimum [q5 r4 r7]. Credits may expire after a year [r7]. Ember's reasoning defaults to max, cap it [q5].
- Cloudflare: free plan fits one project. 5 cron triggers per account, 10 ms CPU and 50 subrequests per run, KV 1,000 writes a day [all]. Email Sending free only to verified addresses, Paid ($5 a month minimum) for any address [all]. Paid needed for a busy poller, a third project, or many KV writes. R2 needs a checkout step even at $0, KV doesn't [r4 r7].
- Discord: no price or fixed webhook limit published, read rate headers [all].
- Postmaster Tools: personal Gmail only, likely empty at our volume [all].

## Plan

- V1 first email about 8.3 weeks after the 2 test domains are bought, holds. Buy the test pair first [r7]. First test ends about 10 to 14 weeks after purchase, because 100 first emails at 10 sends a day take 10 to 30 sending days [r7 r4]. N4, N6 to N11 and the stop-cancels-reminder proof can delay it [all].
- V2 arithmetic holds. 10 domains = 2,200 people a month, 25 = 5,500 people (16,500 emails) [all]. 25 is an example, 10 is taken [r7]. ManyReach default campaign settings (cap 50, 30 s gaps) must be raised [r4].
- V3: 42,328 are plan sponsors by plan members, not staff. CHART Fog and round 3 say "staff" and "5,500 emails" [all]. 1 in 4 is facts only, ready contacts fewer [all].
- V4: one event under three wordings. Gate: the first 100 people emailed with every step working [r4 r7 q5 m4].
- V5 holds. Set whether shared inboxes count as ready before the test [r7]. The 100-company test won't give the first 100 people, about 400 companies needed, so finder credits beyond the trial fall before the first email [r7].
- V6 counts hold (22, 7 starred). Two handoffs become three with 3a, plus later jobs for sender setup, start and local [all]. The national blueprint first ends at an inert draft and is extended later [r7 q5]. Config env names go in only after values are saved [q5 r7]. Block-list scope per workspace unproven, one free test [r7]. VOC file and review-lane ownership not assigned [q5].
- V7: stale texts (domain count, "both names", list-method shared inboxes, N11, N12 vs 3a, Hunter $/€) [all]. 2% rolling rule can't be read from ManyReach [all]. ManyReach out-of-office resumes after 14 days, auto bounce pause above 10% only [r4]. Normal reply-detection speed unpublished [r7]. Winnr bills $138 to $207 before the test ends [r7]. Finder at full speed €179 to €259 a month, the largest monthly line [q5 r4 r7]. GDPR article 14 notice timing vs "notice in the first reply" goes to N7 [r4].

## Not carried

- "V1 wrong" as a verdict [q5]: the arithmetic holds, the defects are wording. Carried as wording fixes.
- Enrow "wrong" [q5] vs "holds" [r4 r7]: carried as unconfirmed, pages conflict.
