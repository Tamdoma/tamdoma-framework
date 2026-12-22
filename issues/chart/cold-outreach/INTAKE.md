# Intake: cold-outreach

## Scope

A new workspace with cold email outreach blueprints for local and national businesses, their phases, skills, subroutines and a ManyReach integration, built to the framework's own conventions. Grouping is proposed after the map.

## Provenance

- Operator: 2026-12-15, door session at t4vv

Operator material, referenced and not copied here because it holds client results and business terms:

- /home/ivan/Downloads/AI Agency Organic Lead Strategy.docx (sha256 a93af91730ca40d75c4aad51814664cd4dcf306cbb4ffc7769c72c95291afde1)
- /home/ivan/Downloads/Joanna-Wiebe-48-storytelling-hookova.docx (sha256 a24452810e2db7eb26425791b2639c3f8f7c6bf9917d2ee6332c0eee16a954d9)
- /home/ivan/Downloads/tamdoma-b2b-paket-ivan-2026-12-09/ (33 files)

## Source: operator 2026-12-15

/home/ivan/Downloads/Joanna-Wiebe-48-storytelling-hookova.docx,
/home/ivan/Downloads/tamdoma-b2b-paket-ivan-2026-12-09

I need to create a new workspace in the framework. We can call it outreach, cold emailing, cold email, or whatever you think fits the best what we're doing.

I need you to create the entire process by using framework only conventions on how everything is done. That includes the workspace, the blueprint itself, the phases, and the correct skills. Everything needs to be done according to the framework conventions, which means all the skills that are needed have to be made in the same image of what the skills that we already have are done in its scope. That also includes the subroutines and all the files. All of the file placement conventions have to be in their place.

## What I'm looking to build:
- I need a cold email outreach blueprint for each type of business, whether it's national or a local business.
- In writing, we need to use Joanna Wiebe's concepts. You can find them online, but you can also read the following documents:

/home/ivan/Downloads/Joanna-Wiebe-48-storytelling-hookova.docx,
/home/ivan/Downloads/tamdoma-b2b-paket-ivan-2026-12-09

- The way everything is set up has to be heavily taken from this research that we've done.

/home/ivan/Downloads/AI Agency Organic Lead Strategy.docx

- This is going to be your starting point on setting everything up for both local and national cold email outreach.
- The goal of the blueprints is to create a process that will give us the highest amount of responses and to automate the entire process of emailing according to the organic lead strategy document.
- I already have a ManyReach Agency account lifetime, so we will use ManyReach's API as an engine (https://api.manyreach.com/api#v2).
- I'm very new to cold emailing outreach, so we need to do a lot of research and I will be doing all the forks and signposts myself. I will have a lot of questions, so prepare for lots of additional forking.

## Consultants:

- Slot B: agy neon xhigh effort -> We will use this agent because Google has the best research capabilities. So there should be some slight leaning towards its research information, not necessarily its decisions.
- Slot C: pi harness gpt 6.3 astra high effort
- Slot D: claude code claude fable 5.2 high effort
- Fully manual mode.

## Agent findings

- The strategy document and the B2B package disagree on the email goal. The strategy wants a reply to an interest question, with zero links in email 1 and a founder answering within 60 minutes. The package wants a click to a landing page and a contact form, has employees run first talks, and says it overrides an earlier strategy file (`spec/NACELA-kampanje.md` front matter, `spec/FUNNEL-SPEC.md` section 0).
- The package requires the Owner's approval before any email goes out (`00-PROCITAJ-ME.md` rule 2), and test emails only to the Owner's test address (rule 3).
- The strategy document prices Google Workspace plus Smartlead or n8n as the sender. The operator names ManyReach instead.
- ManyReach API v2 (spec 2.26.0, read 2026-12-15) covers campaigns, sequences, follow-ups, prospects, lists, lead search, email validation, blacklists, senders, warmup stats, domain and mailbox orders, messages and replies, and separate client accounts. Its webhooks are set on the web app's API & Integrations page; the spec has no webhook endpoint. Rate limit: 300 requests a minute on the Agency plan's main account, 60 for each client account.
- Framework survey (2026-12-15): local and national are separate blueprint files that share skills and differ by `route:` (`.claude/workspaces/website/blueprints/local-business-website.md`, `national-brand-website.md`). A workspace package is a `manifest.yaml` plus `blueprints/`, with `schemas/`, `reference-packs/` or a per-process code folder where needed. The closest integration is `integrations/formspark` (key auth, writes). No integration polls or receives webhooks, and no blueprint mechanism resumes by itself days later; recurring work exists only as Worker cron and systemd timers in `admin-emdash-fleet`. No per-prospect record schema and no cold-email compliance rule exist. `write-research-voc` and `write-review-copy` (a new lane needs code) are reusable, and `_shared/libraries/conversion-copy.md` already cites Wiebe.
- QA of these findings through a separate hc agent (2026-12-15): the package also covers landing pages, a contact form, its own CRM and Meta ads, which the request does not name. Its follow-up rules wait for "no click nor reply" (`config/touchpoints.yaml`), while new campaigns made through the API have click tracking off. Nothing proves that the strategy file the package overrides (`STRATEGIJA.md v0`) is the operator's docx. Audiences in `config/silosi.yaml` include the whole EU, while the strategy marks several EU countries as no cold email.
- Operator 2026-12-15, during the research, verbatim: "while doing research tell both consultants and yourself as well, to spawn QA subagents to make sure nothing was missed. Everything through hc". Sent to B, C and D; each research exchange in this session carries a QA step through hc.

## Standing operator instruction, 2026-12-15 (verbatim)

> During all of this charting process you and the consultants will continue using subagents to catch mistakes and notifiy the main consultants and you, ok? This has to do with everything: framework conventions, research, etc.

Applies to every later exchange: each seat runs read-only QA helpers through hc on its own output before it returns, and A does the same on merged files, rounds, proofs and leaf drafts. Every later brief carries this.

## Added by the operator, 2026-12-15 (verbatim)

> That reminds me: we need to be able to get the lists into the system as well, right? Do some research on how to get the lists and what format do these people put them in that are selling them. We're not just going to be buying the lists, but we're also going to be creating our own lists. We need to get this figured out as well. So use the consultants to help with this. After the research is done, what we also need to do is you will give me the prompt just like you gave me the prompt before so I can send it off to my researchers.

Operator research on first-email offers, "a basis for the analysis", kept in `issues/chart/sources/cold-outreach/`: `b2b-cold-email-first-offers.pdf` (86 pages) and `cold-email-offer-selection-playbook.md`.

Operator research on lead lists, sent 2026-12-15, kept in the same folder: `b2b-lead-sourcing-and-schemas.pdf` (80 pages) and `business-lead-list-research.md`.
