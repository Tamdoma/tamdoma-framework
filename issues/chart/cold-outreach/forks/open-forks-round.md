# Open forks, combined round

## Round, 2026-12-18

These are all 16 questions still open. Together they decide how the whole email process works, from finding the fact to deleting old data. The consultants researched each one separately. They agree fully on eight and differ on the other eight. Where they differ, the main other view is shown as option b. A short reply works: `all recommended`, or list only the ones you change, for example `all recommended, 9b, 13b`.

**1. Build order.** Do we build the local version before the first test, or after?
Research: the website workspace's two blueprints share 51 of their phases, so local is mostly a copy.
- **1a (recommended)** Build national only, local after the first live test. Local waits a few weeks.
- **1b** Build both first. More untested work to fix twice.
How to choose: 1a unless you have local clients waiting now.

**2. Who we write to.** May we email shared inboxes like info@, and how many people per company?
Research: Hunter's data shows shared inboxes unsubscribe 75% more often (2.06% vs 1.18%).
- **2a (recommended)** One named person per buying decision. Shared inboxes are counted but not emailed. Fewer contacts.
- **2b** Shared inboxes allowed when no named person exists. More unsubscribes.
How to choose: 2a. Revisit 2b when local is built, where owners often only list info@.

**3. Fact-finding.** Where do we find the true thing we mention, and who checks it?
Research: the playbook says never guess that something is broken behind the scenes, and reopen the exact page on the sending day.
- **3a (recommended)** The fact comes from the company's own website, seen in a real browser, saved with link, date and picture, and reopened on the sending day. When the fact is "something is broken", a person repeats it before it is used.
- **3b** Agents only, you check a sample at approval. Faster, more wrong claims slip through.
How to choose: 3a. A wrong claim in a cold email loses the company for good.

**4. Second page for the "two pages disagree" offer.** Which second page may we compare against the website?
Research: the playbook allows only two permitted sources. Google Maps and Yelp are already out.
- **4a (recommended)** Only the company's own pages, for example its branch page against its locations page. Fits fewer companies.
- **4b** Also official public registers such as state license boards. More matches. Each source's terms are read first, and an open map dataset is weak proof because the owner may never see that record.
How to choose: 4a for national makers. 4b matters more once local starts.

**5. Which offer wins** when two fit one company?
Research: a fair test needs about 2,300 to 7,800 companies per offer, counting only companies where both offers fit.
- **5a (recommended)** A fixed order you can change: broken thing first, then pages that disagree, then rewrite. Results are logged per offer.
- **5b** A fair split from day one, among companies where both fit. Slow to show anything.
How to choose: 5a now, a fair split once enough companies qualify.

**6. Email text.** How long, what changes per person, whose words?
Research: one study's working band is 25 to 100 words; another (Hunter) found its peak at 180 to 200. Wiebe: fill blanks only with real customers' words, never invented names, quotes or numbers.
- **6a (recommended)** One fixed frame per business type and offer, 50 to 80 words. Three parts change: the fact, the offer line, the question. No client results until you send permission (N8).
- **6b** Only the fact changes. Reads like a template.
How to choose: 6a.

**7. Follow-ups.** How many reminders, and when?
Research: Hunter found 3-email sequences got about twice the replies of single emails (6.8% vs 3.3%). Timing advice differs and is opinion.
- **7a (recommended)** Two reminders, about day 5 and day 12. Each adds one new detail or makes the ask smaller, and the last closes politely. You approve them with the batch. None go out until a test proves a stop really cancels them.
- **7b** No reminders in the first batch. After that one reminder about day 8, and a second by day 15 at most if it adds something. Gentler, fewer replies early.
How to choose: 7a for replies, 7b if you want to go slower.

**8. Away hours.** How do you hear about replies and stops when no session is open?
Research: ManyReach's API lets a timed job read replies, but it returns only the first 500 characters, so full threads must be tested.
- **8a (recommended)** An always-on job in the cloud checks every 5 to 10 minutes from the first live batch. It copies stops and alerts you. Your ManyReach key is stored there.
- **8b** A timer on your computer for the first batch, moved to the cloud before any reminder goes out. Works only while your computer is on.
How to choose: with no reminders queued, 8b is safe for batch one. The cloud job is required before the first reminder either way.

**9. Footer and stop line.** What sits under every email?
Research: US law needs an advertisement notice, a real postal address and a stop route that works for 30 days. Winnr's terms ask for an easy unsubscribe honored within 7 days. EU rules (Tamdoma is in the EU) say people must be told about their data at first contact, and a privacy page alone may not count.
- **9a (recommended)** Your name, legal company name, postal address, "advertisement", where we found the address, and "reply stop to opt out". The full privacy notice lives on your privacy page. A hidden unsubscribe header only after Winnr confirms it and a test passes.
- **9b** The full privacy notice written into every email. Safer under EU rules, much longer email.
How to choose: your legal sign-off (N7) decides. Ask specifically whether 9a is enough.

**10. Approval screen.** Where do you read the emails before they go?
Research: the framework already uses an approval step that only its own skill can pass.
- **10a (recommended)** One page per batch on your computer: each email, its reminders, the fact, the picture and the link. You approve in one step. How many you read is a number in a settings file, reset to "all" for a new type, offer or sender.
- **10b** A plain review file in the project instead of a page. Nothing new to build, more scrolling.
How to choose: 10a for comfort, 10b to build less.

**11. Pace and halt.** How big are batches, and when does sending stop by itself?
Research: the strategy says keep bounces under 2% and stop above 3%. ManyReach's API has no complaint count.
- **11a (recommended)** First batch 25 people, then 50, growing after each clean batch. 5 emails a day per mailbox at first, reminders included, rising to 15. Sending pauses for review at the first hard bounce, and stops above 2% over the last 100. You check complaints weekly in Google Postmaster Tools.
- **11b** Pause only at 3%. Faster, riskier for the domains.
How to choose: 11a. Burned domains cost two months.

**12. Stop list.** Whom does one "stop" cover?
Research: the law requires only that sender to stop. Sharing someone's stop with other senders may itself need legal clearance. ManyReach's block list doesn't cancel emails already queued.
- **12a (recommended)** Forever, that address, for the business that emailed them (Tamdoma now). The whole company when the person asks. Hard bounces too. Shared across clients only after your legal sign-off. Free email domains like gmail.com are never blocked whole.
- **12b** Forever, for every business we ever send for. Fewer complaints, may need legal clearance.
How to choose: 12a until clients send through the system.

**13. Replies.** Who sends the answer to interested people, and how fast?
Research: answering within an hour converts far better (vendor data). Your earlier answer 4a says a person sends.
- **13a (recommended, as taken)** The agent labels the reply and drafts an answer. A person sends it in ManyReach within 60 minutes during working hours.
- **13b (changes 4a)** You approve the draft and the framework sends it, after a test proves it lands in the same thread. Faster, one more thing to build.
How to choose: 13a to start, 13b once volume grows.

**14. Promised item.** Who makes the small thing promised in the email?
Research: the playbook estimates 6 to 12 minutes for a fix or a listing correction, but 30 to 50 minutes for a rewrite.
- **14a (recommended)** The agent drafts it, a person checks it and sends it typed into the reply, the same working day.
- **14b** Made by hand. Caps how many yeses you can serve.
How to choose: 14a. Rewrites take longest, so they limit how many yeses one person can serve.

**15. Results.** What counts as a win, and when is a test done?
Research: the playbook says set sample size and end date before launch, and an offer request alone is not a sales talk.
- **15a (recommended)** Two stages. First a machine test: 100 first emails where every step works, bounces stay under 2%, and stops and replies are handled. Then offers are judged on yeses, talks held and customers per business, with size and end date set first. If about 400 first emails bring no human reply, we stop and review.
- **15b** Count paying customers only. Takes months to learn anything.
How to choose: 15a.

**16. Keeping data.** How long do we keep people's details?
Research: Tomo's package pauses contact for 90 days and makes stops permanent. EU rules say no longer than needed.
- **16a (recommended)** Delete 90 days after the last activity, or sooner if the data source's license ends, here and in ManyReach. Keep stops, totals, open talks, and a scrambled copy of the address with its domain and last contact date, so nobody gets emailed twice by mistake.
- **16b** Keep one year. More data to protect.
How to choose: 16a.

**What only you can do**

Now:
1. Buy two .com domains at Porkbun, on different days. Send me the names.
2. Email Winnr the four questions and paste the answer.

Before the first batch:
3. N6: your legal company name, postal address, the sender's real name, and a live privacy page.
4. N7: your written OK, or a lawyer's, for the US, including questions 9 and 12.
5. N8: your offers, and client results marked allowed or not.
6. N9: who answers replies, a backup, their hours, and where alerts go.
7. N10: your do-not-contact list, or "none".
8. N11: a spending limit for paid lookups, or "free only".
9. New: set up Google Postmaster Tools on the two domains (I'll guide you).
10. New: how many hours a week you can give to promised items.
11. New, if 8a: OK to store the ManyReach key in the cloud job.

Later, I'll tell you when:
12. N12: keys for Anymail Finder, MillionVerifier and Hunter, once the list part is built.
13. N4: one inbox for test emails, once the mailboxes exist.

**Pitfalls avoided**

- No reminder goes out before a test proves a stop cancels it (7, 8, 12).
- Each fact is rechecked on the sending day, and broken-thing claims are repeated by a person first (3).
- Small first batches protect domains that take two months to prepare (11).
- You still approve every batch, and only you decide to send more (10, 15).

**Challenge check:** the consultants differ on 4, 7, 8, 9, 10, 11, 12 and 13. Two of three rebuttals moved question 12 to Tamdoma-only until legal sign-off, and all three said automatic complaint pausing can't run, so 11a uses your weekly check instead. One consultant wants the framework to send approved replies (13b). One wants the full privacy notice in every email (9b).

**Reply like this:** `all recommended`, or `all recommended, 9b, 13b` with your changes.

## Taken, 2026-12-18 (operator, verbatim)

"1a | 2b | 3 - how much is this going to be in token costs when it expands to thousands of businesses? We need to think about it, and maybe use a cheap model with API like Ember 1.1 for cost efficiency. I don't want the entire subscription to disappear because of this. In fact, maybe this is where we should start abstracting the framework away from just Claude Code and making sure it's on a level above in Herdr Core so we're not stuck with Claude Code only. But only for this one particular thing, and then we can abstract it away to the fullest later on. Do you understand what I mean? Consult with consultants abpout this. | 4a | 5 - We need to come up with better offers than this. Something unique based on our expertise that the framework can replicate that's fast and cheap, but still provides value for the customer. Research this, and give me the prompts to send to my research agents. | 6a <- we need to include VOC research inside to separate us from the competition. Probably in the browser. See what VOC consists of in the context of what Joanna teaches, and then we need to make this phase of the blueprint as well. I agree, short messages. Maybe also connect the VOC to the first short pitch as a deliverable from the previous question. | 7a - if this is based on real actual research, yes | 8a - it needs to go into the real email and maybe even notify us on Discord. Yes, that would be amazing. This needs to be scalable on a per project basis (framework-consumed repo), so all of the config has to be easy, everything in variables and easy to find inside of a project (.spec folder I presume for the cold-email workspace) + the project .env file. Everything that's missing, check it and make sure we have it | 9 - minimum that's required. But absolute minimum. | 10a - consult what the best way to display it is in the context of the framework. Maybe .md files, because we're usign everything on a PC, and read stuff through the code editor (like VS Code) and inside of the terminals. | 11 - find the best outreach pace. I have no issues to buy more domains to make it faster and safe at the same time. We need to be able to tweak the amount of domains we're gonna buy at the same time. | 12a | 13a - but this needs to be connected to our Discord, all the notifications | 14 - it can be any process we're offering inside of the framework, as long as it's short and doable for us at scale. In fact, it can be anything really, not just what's inside of the framework. Eventually, we'll build extension blueprints to deliver those level 1 deliverables, makes sense? | 15a - but check what acutal success means from the real online trenches | 16a |"

Status per question:
- Taken: 1a build-order, 2b who-we-may-write-to, 4a listing-source, 12a stop-list, 16a data-keeping.
- Taken with additions: 6a (short, plus a VOC phase), 8a (real email plus Discord, per-project config in `.spec/` and `.env`), 13a (all notifications to Discord).
- Taken if research holds: 7a.
- Reopened with new direction: 3 (cost and a cheap API model through Herdr Core for this step), 5 and 14 together (new offers that are fast, cheap and valuable, any process, later delivered by extension blueprints; research prompts wanted), 9 (absolute legal minimum), 10 (best display in the framework, maybe .md), 11 (best pace, domain count adjustable), 15 (success as practitioners measure it).

## Round 2, 2026-12-18

Your answer opened nine follow-up questions. The consultants researched them, rebutted the draft, and a checker reviewed it. Same numbers as before.

**3. Cost of the per-company work.**
Context: Ember 1.1 is real: Meta's Muse Ember 1.1, $0.07 per million tokens in, $0.35 out. A worker that clicks through a site costs about $17 to $90 a month at 5,500 companies. Companies with no usable fact still cost tokens, so the worst case is $400 to $800. Ember must have its thinking capped, or one company can burn about 96,000 output tokens. Haiku 5.5 costs about 1.4 times Ember, but 5 times more once one prompt passes 100,000 tokens. Your Claude subscription is not meant for this: its terms bar automated use except through an API key. Its limits are also shared with your normal work. Max and Ultra plans include $100 or $200 a month of separate API credit, which could pay for Haiku.
- **3a (recommended)** One skill starts one small worker per company through Herdr Core (Pi). The model is a setting. The worker can click in the browser. The rest of the framework stays on Claude Code. Before scale, we test 50 companies on Ember and Haiku with capped thinking and compare quality and cost.
- **3b** A script does the browsing and clicking, and the model only reads what it saved. Fewer tokens, less flexible. The 50-company test can try this too.
How to choose: 3a. The test shows the real cost before you spend more.
Note: Pi on this PC uses a workaround to pass Meta's subscription check. At this volume that could get the account blocked, so Ember needs a paid OpenRouter or Meta key. Haiku could instead use your plan's API credit, if your plan has it.

**5 and 14. New offers.**
Context: the research prompt for your agents is ready. Until results arrive, the consultants' first picks are one real website fault with its fix, a short sheet of the company's own customers' words set against its homepage, and one homepage section rewritten in those words. The last two only work where customers' words are public, which is rarer for manufacturers. A person used to take 30 to 50 minutes per rewrite, so agent drafts must cut the check to minutes.
- **5a (recommended)** Send the prompt and pick offers from the results. Each winning offer later becomes an extension blueprint.
- **5b** Start with the three picks now and replace them when research arrives.
How to choose: 5a. Nothing gets sent for about two months anyway, while domains rest and warm up.

**6. VOC phase.**
Context: in Joanna Wiebe's teaching, VOC means taking your message from what customers already say. Sources are reviews (mostly 2 to 4 stars), surveys and interviews. The framework's `write-research-voc` skill already collects the quotes, and `write-draft-landing-copy` writes from them.
- **6a (recommended)** Two kinds. The first runs once per business type: how owners of that type talk about their problems, used for our email words. The second runs per company, in the same browser visit as the fact: what that company's customers say, used for the free item and stored apart so quotes never get mixed up. Review sites that ban copying are skipped.
- **6b** Only once per business type. Cheaper, loses the customer-words offers.
How to choose: 6a. It is what makes our emails different.

**7. Reminders.**
Context: three emails getting about twice the replies of one is real research (Hunter, 31 million emails, checked live). The days are not. No study tests any timing fairly. One dataset favors 8 to 14 day gaps. A larger one finds top campaigns use 1-day gaps. Either way, no reminder goes out until a test proves a stop cancels it.
- **7a (recommended)** Two reminders, day 8 and day 15. Gentler, and it leaves a full week to judge first-email replies.
- **7b** Day 5 and day 12. Faster.
How to choose: both are judgment. Each day is a setting you can change.

**8 and 13. Notifications.**
Context: the framework already has a small always-on Cloudflare job that emails alerts, built for the website fleet. Missing: the ManyReach reply checker, a Discord sender inside the project, the settings file, and a warning when the job itself stops.
- **8a (recommended)** One always-on job per project. Every 5 to 10 minutes it checks ManyReach and sends replies, stops, bounces and problems to your email and Discord. Messages show only the company and the type, not the reply text, until your legal OK allows more. If the job stops working, sending pauses.
- **8b** The same, with full reply text in Discord. Faster to read, sends personal data to Discord.
How to choose: 8a. You open ManyReach for the text anyway, because a person sends the answer (13a).
Setup: settings in `.spec/workspaces/cold-email/notifications.yaml`, keys in the project `.env`: `MANYREACH_API_KEY`, Discord webhook links, Cloudflare account and token (already there), and an alert sender domain set up in Cloudflare that never sends cold email.

**9. Absolute minimum footer.**
Context: US law needs an honest sender, a clear sign it's a sales email (any wording), a postal address and a way to stop. Tamdoma is in the EU, so EU privacy law also applies: people must learn where we got their address and that they can object, at first contact. A privacy web address in the email would break your "no link" rule, because email apps turn it into a link. The lawyers' question is whether the rest of the privacy notice may follow in the reply.
- **9a (recommended, if your lawyer agrees)** Three short lines, no link:
  `Name, Company d.o.o., street, city, country`
  `Business offer. Your address came from [source, or: built from your name and company domain, then checked].`
  `You can object anytime: reply "stop" and I won't write again.`
  The full privacy notice goes in the first reply, or to anyone who asks.
- **9b** The full privacy notice inside every first email. Several more lines, the safest under EU law.
How to choose: ask your lawyer (N7) two things: is 9a enough, and do Croatian company details (court register, capital, directors) apply to email.

**10. Approval screen.**
Context: all three consultants recommend the same thing you suggested.
- **10a (recommended)** One Markdown file per batch in `.spec/`, read in VS Code or a terminal, showing each email, its fact, link, picture and reminders. You approve in words and can name emails to drop. If the file changes after you approve, the approval no longer counts.
- **10b** A web page. Better for pictures, needs a browser.
How to choose: 10a.

**11. Pace and number of domains.**
Context: the one setting is the number of domains. When fully warmed and ramped, each domain has 2 mailboxes sending up to 15 a day each, and people reached a month = domains × 220. 25 domains reach 5,500. Winnr costs $69 a month for 50 mailboxes, then $1 per extra mailbox, and domains are added free. A domain costs $11.81 a year. Each new domain needs about 2 months before full use. The first test keeps your earlier setup of 2 domains with 1 mailbox each.
- **11a (recommended)** 2 mailboxes per domain at scale, 5 a day rising to 15. The brakes stay from round 1: pause at the first hard bounce, stop above 2%. Complaints from business inboxes have no automatic monitor (ManyReach doesn't count them, and Google's free tool only sees personal Gmail), so a person reads hostile replies.
- **11b** 3 mailboxes per domain. Fewer domains, more lost if one burns.
How to choose: 11a.

**11-2. How many domains to buy now?**
Context: your earlier answer was two. Domains bought now finish resting in 30 days.
- **11-2a (recommended)** 10 now, about $118 a year. All rest together, but only the 2 test domains get mailboxes and warm-up. The other 8 start warming once the test runs clean, so a setup mistake can't burn all 10. This saves the 30-day rest later.
- **11-2b** 2 now, more after the test. Cheapest, slowest.
- **11-2c** All 25 now, about $295 a year, warmed the same careful way.
How to choose: 11-2a. This is my judgment, not research.

**15. What success means.**
Context: reply rates differ up to seven times between reports, depending on what they divide by. The cleanest large dataset (Sales.co, 336,257 contacts) gives 0.84% human replies and 0.29% positive replies per person. Its own campaigns booked about 0.8 calls per 1,000 people from cold email.
- **15a (recommended)** A scorecard per 1,000 people: bounces under 2%, positive replies, and meetings held, with clients and cash counted at 90 and 180 days. Goals to beat: 3 positive replies and 1 meeting per 1,000. Picking a winning offer needs thousands of people per offer (2,300 to 7,800), so early batches only show whether something is clearly broken.
- **15b** Count only total replies. Easy, but rewards replies that never buy.
How to choose: 15a.

New needs from this round: a paid OpenRouter or Meta API key, or your plan's API credit (3); Discord webhook links, an alert email address and an alert sender domain in Cloudflare (8).

Reply key: `all recommended`, or list changes like `7b, 11-2c`.

## Round 3, question 3 revised, 2026-12-18

The operator asked for a middle way: issues that fit a whole group, personal enough, without spending much. Merged notes with rebuttal: [segment-personal-notes-1](../slots/merged/segment-personal-notes-1.md).

- **3a (recommended)** Group first. Once per small group of similar companies, agents read about 50 of their sites and their buyers' words and propose 2 or 3 problems a script can check. You approve them and the email. Per company, a script checks them in a real browser on the company's own site and saves page, date, exact text and screenshot, and rechecks on sending day. No match means no email, no finder spend and no AI tokens. The email states what was seen, offers to send the fix, and fills one checked detail. A person reviews every match in each group's first batch. Before choosing, a 50-company test on fresh companies compares script only, script plus one small model call, and deeper research. The cheap model through Herdr Core then does group research, the optional call, and after-yes work.
- **3b** A small AI worker researches every company. About $17 to $90 a month, worst case $400 to $800. The one dataset that tested machine-written opening lines found no gain, but those lines came from public profiles, not checked site facts.
- **3c** Group email with name and company only, no site check. Breaks "no checked fact means no email".

Pool limit: about 42,328 US manufacturers with 10 to 200 staff. At about 1 usable fact in 4 sites, 5,500 emails a month needs about 22,000 sites a month, so this pool lasts under two months at full speed. Full speed needs more business types or groups.

## Taken, round 2 and 3, 2026-12-18 (operator, verbatim)

"3a | 5a | 6a | 7a | 8a | 9a | 10a | 11a | 11-2a | 15a | I'm still waiting for research to give to you."

- 3a: group first, 2 or 3 script-checkable problems per group approved by the operator, real-browser check and send-day recheck per company, no match means no email; a 50-company test compares script only, script plus one small model call, and deeper research; the cheap model runs through Herdr Core for group research, the optional call and after-yes work.
- 5a: offers wait for the operator's research ([prompt](../offers-2-research-prompt.md)); winners later become extension blueprints.
- 6a: VOC once per group for our wording, and per company for the free item, stored apart.
- 7a: two reminders, day 8 and day 15, as settings; none before a test proves a stop cancels them.
- 8a: one always-on job per project, email and Discord, company and event type only until N7; sending pauses if the job fails; settings in `.spec/workspaces/cold-email/notifications.yaml`, keys in the project `.env`.
- 9a: three-line footer, no link, full privacy notice in the first reply, if the lawyer agrees (N7).
- 10a: one Markdown file per batch in `.spec/`, approved in words, void if changed.
- 11a: 2 mailboxes per domain at scale, 5 rising to 15 a day, pause at the first hard bounce, stop above 2%; the test keeps 2 domains with 1 mailbox each.
- 11-2a: buy 10 domains now; all rest, only the 2 test domains warm up; the other 8 warm after a clean test.
- 15a: scorecard per 1,000 people: bounces, positive replies, meetings held, clients and cash at 90 and 180 days.

## Round 4, offers, 2026-12-18

Research: the operator's two reports, checked by three consultants, rebutted and checked. Merged notes: [offers-notes-1](../slots/merged/offers-notes-1.md). No report has reply or client numbers for any offer sent to manufacturers, so the picks rest on fit and cost.

**1. Which free items do we offer US manufacturers?**
- **1a (recommended)** Three, each checked by a script on the company's own site: a broken main step (named in the email), a quote request helper (when their quote form lacks guidance their own instructions ask for), and "choose A or B" (two products in one family with published specs and no comparison). Customer words go into the item after a yes, where the company's own site has them.
- **1b** The same three plus customer words as a fourth first offer. Fewer sites qualify than it looks, and a script cannot judge the quotes.
- **1c** Quote request helper only, for custom shops first.

**2. When two fit one company, which goes?**
- **2a (recommended)** Broken step first. Otherwise a random pick, saved in the log, so results stay comparable.
- **2b** By reader: owner or sales get the quote helper, marketing gets choose A or B. No data supports this routing.

**3. Who receives it?**
- **3a (recommended)** The person who controls the quote page or website, usually the owner, an executive, sales or marketing. Operations and engineering only when a public page shows they own it. Published shared inboxes (2b) get the quote helper.
- **3b** Any role.

Settled by existing rules, not asked: sites that ban software or copying by hand (Trustpilot, Reddit, Thomasnet, G2, Thumbtack and others) join the banned list in `list-method.md`, and VOC reads only companies' own pages and permitted sources (list-method step 4, "by hand included").

## Round 4, question 1 reshaped, 2026-12-18

Operator, verbatim: "1 - But wait, this is just for manufacturer potential prospects, right? What about all other types? We need to have a flexible system for that."

**1. How do offers work for every business type?**
- **1a (recommended)** One offer library. Default offers ship with the framework and are copied into the project's `.spec/workspaces/cold-email/` on first use, where the project edits them as data. Each entry names: the promise, one check kind from a fixed set the skill ships (a broken link or button, missing guidance on a form, two comparable products, a booking button that only requests) with its settings (words, counts, page type), the email line, how the item is made after a yes, the paid next step, and whether it suits a shared inbox. When a new group starts (3a), agents read about 50 of its sites and pick 2 or 3 entries whose check fits, or propose a new entry. The operator approves, and the approval is saved per sender and group. Each batch freezes the exact promise it made. A new entry using an existing check kind needs no code. A new check kind is a framework change. The free item is made by one delivery skill that reads the entry. Extensions are for paid work after that, because an extension cannot be chosen per reply. Manufacturers start with broken main step, quote request helper and choose A or B. Local service businesses can start with book versus request and a broken step on phones.
- **1b** A fixed offer set per blueprint, one for national and one for local. Simpler, but every new type needs a blueprint edit.
- **1c** The agent picks an offer per company with no library. Breaks 3a, because nothing is checked by script ahead of time.

**3. Who receives it?** (generalized) The person who controls the page or spend the offer touches. For manufacturers: owner, executive, sales or marketing, and operations or engineering only when a public page shows they own it. A published shared inbox gets an offer whose entry allows shared inboxes.

## Taken, round 4, 2026-12-18 (operator, verbatim)

"1a | 2a | 3a"

- 1a: one offer library, defaults shipped with the framework and copied into `.spec/workspaces/cold-email/`; each entry picks a shipped check kind with settings; groups pick 2 or 3 entries, operator approves per sender and group; each batch freezes its promise; one delivery skill makes the free item; extensions for paid work. Manufacturers start with broken main step, quote request helper, choose A or B; local with book versus request and broken step on phones. Corrects answer 14: extensions do not deliver free items.
- 2a: broken step first, otherwise a logged random pick.
- 3a: the person who controls the page or spend the offer touches; shared inboxes only get entries that allow them.
- Settled by list-method step 4: Trustpilot, Reddit, Thomasnet, Thumbtack, Amazon, BBB, Capterra, Clutch and US commercial ad libraries added to the Out line; VOC reads companies' own pages and permitted sources only.
