# First list

## Question

How do we build lead lists for any type of business: which routes, which tools, what is built first, and what is bought first?

### Carries

- Signposts 2a, 3a, 5b, 6a: the receiver decides local or national, no checked fact means no email, the operator approves everything, US and one type first while all types stay supported.
- Operator, 2026-12-16: one repeatable method for any type, several routes fine, cost rules nothing out, building our own lists by scraping and other ways comes first, great ready-made lists are included too.
- Cost freedom is a research limit. Every purchase still needs the operator's yes.
- Settled in the map: one internal row shape, raw file kept untouched, every row ends ready, held or refused, personal data only under `.spec/`, unsigned countries held.
- [First business type](first-business-type.md) is still open. A national type goes first.

### Operator, 2026-12-17, verbatim

> /home/ivan/Downloads/gemini-research-building-a-cold-emailing-list.md
> /home/ivan/Downloads/Business_Lead_List_Field_Guide.md
>
> Here are the two guides. Make sure to incorporate, and spawn 2-3 subagents per consultant, including you -- those will make sure nothing was missed. Still, the new docs you create have to be succinct and fit the new LLM models paradigms (they don't need too much detail, just maximum information density).

Sources, copied unchanged: [Field guide](../../sources/cold-outreach/Business_Lead_List_Field_Guide.md), [Gemini research](../../sources/cold-outreach/gemini-research-building-a-cold-emailing-list.md).

### Round, 2026-12-17

Both guides are in, and they are now one short method that works for any type of business. Neither guide got a single ready contact, so we need our own small test. A ready contact is a company that fits, with one true website fact, and the right person's own working email address. These three answers start it. Nothing is bought and no email is sent.

#### 1 · Who do we test first?

I suggested online shops before. The research changed that. Many shops, mostly on Shopify, have website rules that forbid software from reading them. Our system has to read a website to find the one true fact each email is about.

Research: own check · rules read on 65 websites of US makers from one directory, 2026-12-17 · 17 of 25 Shopify shops forbid software or business use, against 4 of 40 others · Shopify is no longer the first pick.

- **1a (recommended)** I test 100 US makers, drawn at random from a free government file of company benefit plans. 50 have their own online shop, not on Shopify. 50 have no shop. The group that gives more ready contacts becomes your first type. If both give almost none or come out equal, I come back to you. Cost: one more step before the first email.
- **1b** We go straight to makers with their own online shop, not on Shopify. It fits the shop work you have already done. Cost: we are guessing that enough of them can be reached.
- **1c** We stay with Shopify shops. Lists are easy to buy, from $29. Cost: we lose about two out of three because of their rules.

How to choose: 1a if you want proof first. 1b if you want to move faster.

Pitfalls avoided: picking a type that only looks good on paper. The companies are drawn before anyone looks for people, and failures stay in the count. The file has about 42,000 makers with 10 to 200 people in the plan. That is only a clue to company size, so size is checked again.

#### 2 · What do we do when a website forbids software?

Some rules forbid only software. Others forbid any business use, and we skip those in every case. A website with no rules at all counts as open.

Research: guides and own check · both guides say to stop when the rules forbid software, read 2026-12-17 · they differ on whether a person may continue by hand.

- **2a (recommended)** Skip the company. Everything stays automatic. Cost: fewer companies, mostly Shopify shops.
- **2b** A person reads the site by hand when the rules leave that open. Cost: someone's time for every such company, and again before sending.

How to choose: 2a is the safe one. You can switch later.

Pitfalls avoided: every website's rules are saved with the exact sentence and date, so you can always see why a company was skipped.

#### 3 · Can we use Hunter for the email addresses?

Hunter is a tool that finds work email addresses and checks if they work. It can show only addresses it really saw on a public page, with no guesses. In my small test of 20 makers, only 1 website showed the boss's own address, so we need help here.

Research: primary documentation · https://hunter.io/api-documentation/v2, read 2026-12-17 · it has a search that never returns a guess and costs nothing when it finds nothing · this put Hunter first.

- **3a (recommended)** You open a free Hunter account and save its key in the framework's `.env` file as `HUNTER_API_KEY`. It gives 50 credits a month, and one found address costs one. If they run out during the test, I stop and ask you. Cost: a few minutes of your time.
- **3b** We use only public pages for now. Cost: we will probably find very few addresses.

How to choose: 3a, unless you don't want another account yet.

Pitfalls avoided: paying too early. One paid month is €49, and I ask you only if the free test shows it helps. I also write a short question for you to send to Hunter: may we use its addresses in ManyReach, and keep them if we cancel? Until they answer, we don't email those addresses.

Reply `1a 2a 3a`, or write your own answer.

Challenge check

- All three consultants now agree that Shopify should not go first. One prefers makers in general, two prefer makers with a shop. 1a tests both.
- The 65 websites came from one directory, so the numbers show a direction and not an exact share.
- Two consultants want written permission from ManyReach before the first real email. Its policy says users may not send "unsolicited bulk commercial email or other unsolicited advertising". You told me you can send. A short written yes from their support would protect your account.

## Findings

- [List method](../list-method.md): the two guides in one short text. It replaces reading them during the build.
- [Merged notes](../slots/merged/first-list-notes-1.md), batch `first-list-notes-1`, labels f4, h1, w3, z3, with the rebuttals of `first-list-rebuttal-1`, labels o5, p4, v4.
- Guide errors settled at the primary page: Hunter's filter is `provenance=found`, not `type=public`. BigQuery and SAM.gov are out for this use.
- Own counts, 2026-12-17: Form 5500 and 5500-SF hold 42,328 US manufacturing sponsors with 10 to 200 active plan members, 30,533 with 20 to 200, 26,423 with 11 to 50. Plan members are not staff.
- Test of 20 random manufacturers: 19 websites found, 2 forbid software, 2 block it, 6 name a leader, 1 shows that leader's address, 8 a shared one, about 5 had a usable fact after recheck. 3 of 9 claimed facts were wrong or doubtful because forms load later.
- Cold test of the method by a helper, 3 furniture makers: none showed a staff count. The size rule now has proven, likely and unknown.
- Test design: 50 makers with their own shop not on Shopify and 50 without, taken in random file order until both are full. A plain random 100 would hold few shops.
- Round and method checked by four read-only helpers of A's, and by the helpers of each consultant. Valid points are in the texts.
- Standing disagreements: makers without a shop first [p4]. Hold sites without terms [o5]. Written ManyReach clearance before launch [o5 p4].

## Taken

2026-12-17, operator, verbatim:

> 1a | 2a | 3 - Yes, and not just Hunter, but all the other competitors. Do some research with the consultants to see what other platforms for email we can get. I don't mind using Hunter, but there are others as well. We can use all of them interchangeably, or just one at a time, or one per specific business type that we're chasing, if it is better. In fact, tell the consultants to do that, and I will also run my own research with deep research agents. So give me the prompt for that as well. Just to make sure that we cover all the angles And don't miss good email hunter platform opportunities. |

- 1: 1a. The list part is built first, then tested on 100 US makers, 50 with their own online shop not on Shopify and 50 without. More ready contacts picks the first type. A tie or almost none comes back to the operator.
- 2: 2a. A site that bars software is skipped. Can be changed later.
- 3: address platforms are allowed, Hunter included. Which ones, and whether one, several or one per business type, moves to [email finders](email-finders.md).
