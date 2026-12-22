# Sending setup

## Question

What do we send from: which mailbox provider, how many domains and mailboxes, set up and warmed how, and at what pace do they start?

## Carries

- Operator, 2026-12-17: "Everything will be done agentically", and any provider must be swappable.
- Operator, 2026-12-17, asked where warm-up goes in the process. Setup is Part 0, and its choices come early because warm-up is the longest wait.
- ManyReach is the engine, on a lifetime Agency plan. Tamdoma sends first, for itself, to US companies. Other senders and clients come later.
- The operator approves each batch. A person sends the replies. Buying domains by script is out of scope.
- Needs N1, N4, N5 and N6 in [signposts](signposts.md). Nothing is bought before the choice is taken.
- Map K16, P16, P22 in the [merged map](../slots/merged/map.md). ManyReach's advice: [playbook by fork](../slots/merged/playbook-by-fork.md).

### Round, 2026-12-17

Your answers are saved: Anymail Finder for now, any other provider can be plugged in later, and agents do the work.

Next is **what we send from**. A new email address has no history, so it needs a few weeks before it can write to strangers. That wait is why we choose this early.

#### 1 · How do we warm up the new address?

**Real warm-up:** you send a few normal emails to people you know, then we slowly add new people. **Fake warm-up:** software sends emails between its own mailboxes and pretends people open and answer them. ManyReach has this built in.

Research: blocklist rules, read 2026-12-17 · https://lookup.validity.tools/listing-policy · Heatwave, a new blocklist, lists domains caught using fake warm-up, and that record is permanent. Normal cold email alone does not put you on it · this ruled out the software.

- **1a (recommended)** Real only. Weeks 1 and 2: 2 to 5 normal emails a day to people you know. Week 3: 3 new people a day. From week 4: 5 a day. Cost: about 10 minutes of your time a day for two weeks.
- **1b** ManyReach's software for about 3 weeks. Cost: no work for you, but a risk of that permanent record.

How to choose: 1a. We found no fair test showing that the fake kind helps.

#### 2 · Who gives us the mailbox?

Research: the rules of 16 providers, read 2026-12-17 · https://www.mailforge.ai/terms · https://www.microsoft.com/licensing/terms/product/ForOnlineServices/all · none is perfect · these two fit best.

- **2a (recommended)** Microsoft 365, about $4 to $5 a month. Cost: its rules ban spam without saying if researched cold email counts, and it can block an account without warning.
- **2b** Mailforge, $30 a month, because you must buy 10 places. Its rules clearly allow business cold email. Cost: you share servers with other cold emailers, its guide tells you to use fake warm-up, and every email needs an "Unsubscribe" link. You chose no links in the first email.

How to choose: 2a for a cheap start with normal business email. 2b if clear permission matters most. We own the domain, so we can switch.

Pitfalls avoided: Google's rules ban "unsolicited mass email, promotions, advertisements, or other solicitations". ManyReach's own mailboxes are Google accounts with fake warm-up switched on.

#### 3 · How many do we start with?

- **3a (recommended)** One new domain (about $15 a year) with one mailbox. It reaches 5 new people a day, about 25 a week. Cost: if it gets blocked, we stop for up to six weeks.
- **3b** Two new domains with one mailbox each. Cost: double the price and warm-up work, but one can keep going if the other is blocked.

How to choose: 3a for the first test. We add more when you can answer more replies.

Pitfalls avoided: the domain is separate from your main one, which lowers the risk to your client email but does not remove it. It carries your company name and leads to your website.

#### Challenge check

- The consultants split three ways: Microsoft, Google and Mailforge. The one for Google says its rules are unclear about a few personal emails.
- One wants two domains, for a spare and a faster test.
- Spamhaus, the best-known blocklist, prefers an address under your main domain. We don't, because trouble there could reach your client email.

### Round 2, 2026-12-17

Both reports are checked. Neither winner holds up as a first choice, and both reports missed a better one. You need to pick two things: who hosts your mailboxes, and which domains to buy. ManyReach stays the tool that sends your campaigns. The mailbox company only supplies the addresses it sends from.

**1. Who hosts your two mailboxes?**

You don't pay for this yet. New domains should rest about 30 days first, so there is time to get one answer in writing.

- **1a (recommended): Winnr, $69 a month, if its written answer is good. If not, Maildoso.** Winnr's terms allow cold email and let an AI agent run the account. Failed emails come back to your mailbox, so ManyReach should see them. There are two catches. Winnr passes some emails through another company, and its technical documents point to Amazon, which bans unsolicited mass email. We don't know yet if yours would go that way. It also quietly holds back emails to suspected spam-trap addresses, and ManyReach may still show those as sent.
- **1b: Maildoso, $35 a month.** Its terms also allow cold email and it can be automated. But it never tells you when an email fails, so ManyReach keeps writing to dead addresses and its safety stop won't work. It also skips personal Outlook, Yahoo and AOL addresses without telling you.
- **1c: Google and Microsoft directly, about $11 a month.** You see every failed email. But their rules are against this kind of email and against warm-up software, so you could lose the mailboxes.

How to choose: take 1a if seeing failed emails is worth $34 more a month. Take 1b if price matters more.

**2. Which two domains?**

- **2a (recommended): two .com domains at Porkbun, $11.81 each per year.** The renewal price is the same.
- **2b: cheaper endings.** The biggest saving we found is about $17 per domain over two years, on .top, which spammers use heavily. A cleaner one, .xyz, saves about $7.

How to choose: take 2a unless saving a few dollars matters more than looking familiar to the people you email.

**What was wrong in the reports**

- The first picked InboxKit. Its rules want people who agreed to be emailed or already showed interest, so it's out.
- The second picked Maildoso but missed that it hides failed emails.
- ManyReach does sell mailboxes, but only Google ones, at least 3 at a time, and without the logins. That's why I'm not using them.

**Pitfalls avoided**

- Pay for the mailboxes only after the 30 days. Winnr refunds only the latest month.
- On the first day, I test that ManyReach sees a reply and a failed email. If it doesn't, you ask for the refund right away.
- With Winnr, warm-up runs in ManyReach: 5 emails a day, rising to 20, weekdays only, for 4 weeks. Maildoso needs 60 or more a day.
- The first real email goes out about 8 to 9 weeks after you buy the domains. We build and test the rest meanwhile.

**If you pick 1a, send this to support@winnr.app:**

> Hi, I'm thinking of buying the Startup plan for cold B2B email to people who have not opted in. Before I pay, can you confirm in writing:
> 1. Your documents say some mail is relayed through an upstream provider. Which provider is it, and does it allow this kind of email?
> 2. Can you keep all my mail off that provider?
> 3. Is a line like "Reply stop and I won't email you again" enough as the unsubscribe option?
> 4. Do all failed emails come back to the sending mailbox, including relayed ones?

**Reply like this:** `1a | 2a`

**Challenge check:** the consultants agree on .com, Porkbun and the 30-day wait. On Winnr they agree too, but only after that written answer. They checked the other companies in a public list of 51, and none clearly passed every point.

Don't buy the domains yet. After you answer, I'll suggest names, and then you buy them.

## Findings

- [Merged notes](../slots/merged/sending-setup-notes-1.md), batch `sending-setup-notes-1`, labels d2, p5, z4, with the rebuttals a8, r6, x0 in its last section.
- Second research after the answers: [merged notes 2](../slots/merged/sending-setup-notes-2.md), labels e2, p5, x2. It waits for the operator's reports.
- ManyReach API 2.26.0: senders are added, connected by sign-in link, tested and read by API. Mailbox orders need at least 3 mailboxes and a person pays at the checkout link.
- Microsoft 365: an admin turns on authenticated SMTP and IMAP for the mailbox and allows the ManyReach app once, then the mailbox owner opens one sign-in link.
- The operator's two reports, checked: [merged notes 3](../slots/merged/sending-setup-notes-3.md), with the rebuttals and the Winnr deal-breaker check in its last sections.

## Taken

2026-12-17, operator, verbatim: "1b - as much automation as possible. | 2 - we need to do some deep research on this. Do it with the agents. Tell me the prompt so I can send it to the deep research agents. Also, what about ManyReach? Doesn't ManyReach offer the mailbox itself? What does it even do in our entire stack? | 3b - we also need to do research on this. What about buying cheaper domains with cheaper ltds. We need to take all of this into account. | I got the YES from them, don't worry about that."

- 1b: warm-up by software. The blocklist risk was shown twice and accepted. Automation comes first.
- 3b: two new domains with one mailbox each. Which endings and which registrar wait for research ("ltds" read as TLDs, domain endings).
- 2: open. The operator runs [this prompt](../sending-setup-research-prompt.md) with their own agents, the consultants research the same. 1b removes the reason that put ManyReach's own mailboxes out, so they are back in.
- ManyReach's yes: recorded in N1.

2026-12-17, operator, second answer, verbatim: "1a - Winnr definitely allows cold email | 2a - why porkbun, can I choose whatever I want to? For example, Spaceship from Namecheap? | I answered, what now?"

- 1a: Winnr, $69 a month, paid only after the domains have rested about 30 days and its written answer on the Amazon relay is good. Otherwise Maildoso. Winnr's own terms allow cold email. The open point is only the company that relays some of its mail.
- 2a: two new .com domains. Registrar: Porkbun recommended, the operator may pick another. Read 2026-12-17: Porkbun's [domain agreement](https://porkbun.com/legal/agreement/domain_name_registration_agreement) has no line on unsolicited email, the ban sits in its [email service terms](https://porkbun.com/legal/agreement/product_terms_of_service), which we don't use. Namecheap's [domain agreement](https://www.namecheap.com/legal/domains/registration-agreement/) bars using its services to "transmit any unsolicited commercial or bulk email". Report M quotes the same line for Spaceship, whose page is blocked to us.

2026-12-18, Winnr support's written reply, pasted by the operator, verbatim:

> Unsubscribe: we can't give legal advice, and what is required depends on where your recipients are. A plain line like "Reply stop and I won't email you again" is common in cold B2B email. Whatever wording you use, honour every opt-out and stop emailing that person from all of your mailboxes.
>
> Bounces: yes. A failed delivery comes back as a delivery-failure email to the mailbox that sent it, with the receiving server's error message, so your sending tool sees it too. Temporary failures are retried automatically, and you only get a notice if delivery keeps failing. More here: https://winnr.app/help/troubleshooting/bounces-and-rejections.html
>
> The Startup plan is $69/month with 50 email accounts and no contract, cancel anytime. You can sign up here: https://app.winnr.app/signup

- Question 3 (stop line): answered, common in cold B2B, no legal advice. The lawyer question N7 stays.
- Question 4 (failed emails): answered yes in general. It doesn't say whether relayed mail is included. The linked help page (read 2026-12-18) doesn't mention relaying either.
- Questions 1 and 2 (which provider relays, and keeping mail off it): not answered. This was the condition on 1a, so 1a is not cleared yet. A follow-up asks them again.
- No objection to cold B2B email to people who haven't opted in, and they sent the sign-up link.

2026-12-18, operator, after the follow-up to Winnr, verbatim: "yes, both answers were good, let's continue, what else do you need from me?"

- Winnr's answers on the relay provider and on keeping mail off it were good, on the operator's word. The text itself is not on file. 1a stands: Winnr, paid after the 30-day rest.
