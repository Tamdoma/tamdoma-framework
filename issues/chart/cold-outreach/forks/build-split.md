# Fork: build split and safety choices

Asked 2026-12-19. Findings: [merged notes with rebuttal](../slots/merged/build-split-notes-1.md). The round below was checked by two QA helpers before it was shown, and their findings were fixed.

## Question

This round settles how the build is cut into jobs and in what order they go out, plus five safety choices the consultants found while planning. A "job" (leaf) is one small piece of building that an agent does alone, checks and merges. Nothing gets built until you approve the jobs at a handoff review.

### 1 · How small should the build jobs be?

The whole workspace is too big for one job. Smaller jobs are easier to check, and jobs that don't depend on each other run side by side. Any job that calls an outside service (ManyReach, a finder, the cheap model, Cloudflare) must have that call tested with the real key before it goes out. The ManyReach calls tested on 2026-12-15 still count.

Research: better-than-training · four consultant plans and three rebuttals, `slots/merged/build-split-notes-1.md`, 2026-12-18 · plans ranged from 11 to about 25 jobs, and the rebuttals found 5 shared framework surfaces no plan owned (the path checker, the protected-path list, the test wiring, the routing table, the skill dependency list) · the small split gives those to the spine job and adds a shared replay job.

- **1a (recommended)** 22 small jobs in 7 groups. Each does one checkable thing, for example "block an address in ManyReach and read it back". More jobs to describe, but one failure holds back little.
- **1b** 12 bigger jobs in 4 groups. Fewer job descriptions. Each job mixes paid and free tests and several skills, so one failure holds back more work.

```
1a (22 jobs)
foundations  replay, spine
manyreach    read, draft-write, stop-controls
lead list    permission check, company import,
             finders*, list build*
offers       check kinds (+company VOC), cheap model*,
             group research (+group VOC)*, free item*
email        draft, approval file, batch load
replies      stop list, watch job* (+guard if 6a),
             reply triage, retention, scorecard
blueprint    national (last)*
             * = needs a key you haven't supplied yet

1b (12 jobs)
foundations  core, manyreach, finders, model runner,
             VOC + review checks
list+checks  site checks, list builder, group setup
campaign     copy + approval, launch + blueprint
replies      watch, replies + delivery
```

How to choose: pick 1a unless you'd rather read fewer, bigger job descriptions and accept slower recovery when one fails.

Pitfalls avoided: the spine job owns the 5 shared surfaces, so no job guesses about them. The replay job gives every job one shared way to test with saved real answers. It's proven by one passing case and one deliberate break.

### 2 · Should building start before all keys are in?

7 of the 22 jobs (marked * above) need keys you haven't supplied yet: the free finder keys (N12), the cheap-model key (N13), and the Discord links plus alert email setup (N14). The other 15 use only the ManyReach key, or the new one from question 4.

Research: better-than-training · `handoff.md`, preflight section · a job that names an outside call can't go out until that call is tested with the real key · that's why the 7 can't go out without keys.

- **2a (recommended)** Two handoffs, each with its own review. The 15 go out first and are built in waves: replay, spine and ManyReach read first, the rest as what they need lands. The 7 follow once their keys are saved and tested.
- **2b** One handoff once every key is in. One review, but nothing starts until you've supplied N12 to N14.

```
2a                                2b
review 1: 15 jobs, in waves       wait for N12, N13, N14
you save N12, N13, N14            review: all 22 jobs
review 2: 7 jobs, in waves        built in waves
```

How to choose: 2a if you want building to start this week. 2b if you'd rather approve everything in one sitting.

Pitfalls avoided: the second review checks the 7 on their own, so nothing untested slips into the first.

### 3 · When do we open the finder accounts?

Hunter (50 free lookups a month) and MillionVerifier (100 free checks) have no countdown. Anymail Finder, the main finder, has a 7-day trial with 100 credits that needs a card. It turns into a paid plan unless you cancel. The entry plan is $29 a month (€26) for 400 credits. Anymail is the only tool in our planned order that looks up "the CEO" or "the marketing person" by role (list-method step 8), and a public page must then confirm the person. 100 companies should use about 40 to 80 credits. Enrow is only used beside Anymail in the 100-company comparison.

Research: operator · `email-tools.md` (prices checked 2026-12-17) and `forks/email-finders.md` (Enrow and Hunter run beside Anymail in the 100-company test) · better-than-training · rebuttal estimate from `forks/first-list.md` (about 1 usable fact in 4 sites) · this changed the plan from deferring Anymail alone to deferring role lookup, the 100-company test and the first-business-type pick with it.

- **3a (recommended)** You open Hunter and MillionVerifier now. They get tested and go into the second handoff. You open Anymail and Enrow only once the list builder is built. Then a short third handoff adds both, role lookup runs, and the 100-company test uses the trial for real. You note the trial end date and cancel or keep it by day 7.
- **3b** You open the Anymail trial now so it's tested early. You cancel by day 7 and pay the $29 plan later for the real test.

How to choose: 3a costs nothing now. 3b only helps if you want Anymail built in the second handoff.

Pitfalls avoided: test lookups use only your own work address. It still goes to each provider, and a test on your own domain proves the key and call work, not how well a tool finds strangers. Hunter and Enrow are for our own outreach only. MillionVerifier needs a client's written OK before it checks that client's lists. This splits N12: the two free tools now, Anymail later.

### 4 · Should this project use its own, smaller ManyReach key?

We now use your main ManyReach key. It can do everything: every campaign, moving senders, and buying through orders. ManyReach's current spec (read 2026-12-18) also lets a main key pay an order with your saved card. ManyReach lets an agency make a workspace, a sub-account with its own campaigns, contacts and key. A workspace key can't touch other workspaces or check out orders.

Research: better-than-training · ManyReach API v2 spec, 2026-12-18 ("Scope of the API key: organization, workspace, or clientspace"; creating a workspace checks "agency limits"; moving a sender needs the main key, others get 403 MAIN_ACCOUNT_REQUIRED) · a smaller key also settles how a second sending business is kept apart: it gets its own workspace.

- **4a (recommended)** You make one workspace for Tamdoma's cold email in ManyReach and create its key. Save it yourself in the framework `.env` as `MANYREACH_API_KEY`, replacing the main key, and tell me only that it's saved. I rerun the free ManyReach tests with it. Before you make it, check whether your plan includes workspaces or charges for them, and whether the workspace shares your credits or needs credits moved to it. The later sender-setup job still needs the main key once to move mailboxes into the workspace.
- **4b** Keep the main key. Nothing to set up, but a leaked key or a buggy job can reach every campaign and order.

How to choose: 4a unless workspaces cost extra on your plan.

Pitfalls avoided: no job gets an order or payment command, and every ManyReach permission forbids `/orders` calls. With 4a, the key also can't check out at all.

### 5 · May the always-on job keep keys in Cloudflare?

The job that watches replies (8a) runs on Cloudflare every 5 to 10 minutes, so its keys have to live there as Cloudflare secrets. Secrets can be written but not read back. The framework's rule is that keys stay only in the project's `.env`. No job in the framework stores an outside key in Cloudflare yet, so this would be new.

Research: better-than-training · `standing-design.md` (secrets live in the gitignored `.env`) and the fleet watch job in `admin-emdash-fleet`, which uses a Cloudflare schedule, storage and alert email but stores no outside key · an always-on job can't run from your PC while it's off.

- **5a (recommended)** Yes. With your OK the agent creates the Worker in your Cloudflare account and stores the ManyReach key (the workspace key if you pick 4a, else the main key) and the Discord webhook links as secrets. Discord links are keys too. It also creates and later deletes the storage for "where I stopped reading" and "when I last ran", and adds the pinned Cloudflare deploy tool. You set up the alert sender domain in Cloudflare Email Service and give the alert address (N14).
- **5b** No. The job runs on your PC and stops whenever the PC is off, which breaks "always-on" (8a).

How to choose: 5a, unless you'd accept no alerts while your PC is off.

Pitfalls avoided: the job saves where it stopped reading, which is built to avoid repeat alerts for the same reply.

### 6 · What pauses sending if the always-on job itself dies?

You chose "sending pauses if the job fails" (8a). A dead job can't pause anything, and scheduled emails keep going. The fleet watch already uses one job to watch another and alert, but nothing pauses campaigns today.

Research: better-than-training · ManyReach `POST /campaigns/{id}/pause` (one active campaign per call) and the fleet watch's stale-heartbeat alerts (`plan-watch.ts`), 2026-12-18 · new from the rebuttals.

- **6a (recommended, needs 5a)** A second tiny Cloudflare job, the guard, checks every 10 minutes that the main job ran in the last 30 minutes. If not, it lists the project's running campaigns, pauses each and alerts you. It uses the keys already stored in 5a. If all of Cloudflare goes down, both jobs stop together.
- **6b** No guard. A dead job is noticed at the next batch load or check, whenever that is. Scheduled mail keeps going until then.

```
6a                                6b
main job dies                     main job dies
guard sees no run in 30 min       nothing notices
guard pauses each campaign        emails keep going
you get an alert                  next load or check
                                  notices it
```

How to choose: 6a. 6b only if you accept unwatched sending until the next batch.

Pitfalls avoided: the guard is tested by stopping the main job on purpose. Without real mailboxes, the test proves the pause call on a draft that never sends. Pausing a live campaign is proven later, in the start job.

### 7 · Where does the permanent stop list live safely?

Stops must hold forever (12a). The project's stop file sits in a folder Git ignores, so a wiped PC loses it. ManyReach's block list already keeps each stopped address and the date, but not the reason, whether the whole company asked to stop, or the 90-day repeat records.

Research: better-than-training · ManyReach block-list fields (`blockId`, email or domain, `createdAt` only), 2026-12-18 · with one sending business per workspace (4a), a rebuild blocks the right addresses for that business.

- **7a (recommended)** The ManyReach block list is the backup. If the local file is lost, it's rebuilt from ManyReach, and future emails to every stopped address stay blocked. Reasons, whole-company stops and repeat records come back only from your normal PC backup. No copy goes anywhere new.
- **7b** The always-on job also keeps the full stop file in Cloudflare storage. The full list survives a wiped PC, but it's one more place holding personal data, which needs its own legal OK, separate from the country sign-off (N7).

How to choose: 7a if your PC is backed up. 7b if it isn't.

Pitfalls avoided: every stop goes to the local file and ManyReach together and is read back from both before a batch loads. Neither list recalls an email already scheduled, so a stop also turns off sending for that contact in its campaign.

Reply `1a 2a 3a 4a 5a 6a 7a`, or a numbered free-text answer.

Challenge check
- One consultant plan had about 25 jobs, including Winnr mailbox setup by API. That waits for the sender-setup job, because no mailboxes exist yet and it needs paid, DNS and login permissions you haven't been asked for.
- One plan put the guard on a different host. A second job on the same Cloudflare account doesn't cover a Cloudflare outage, only a broken main job.
- The rebuttals rejected my first model route. The cheap model now runs through `hc exec` with a hard stop of at most 600 seconds. The entry script starts it with only the OpenRouter key and a fresh settings folder, and the test proves which account was billed. "Low thinking" isn't a spend cap, so N13 has to change to ask for a key with its own credit limit.
- The 2% rule changed form. ManyReach can't give "the last 100 emails", only daily bounce numbers per mailbox. At the start pace of 5 a day per mailbox, one hard bounce is 20% of that day, so "pause at the first hard bounce" trips first anyway.
- Reply triage first reads only the first 500 characters of a reply. Reading whole long threads waits until the first live batch produces a real long reply to test on.
- Later jobs come in three parts: Anymail, Enrow and the 100-company test after the list builder; sender setup and start after the mailboxes rest and N4 to N7 are in; the local blueprint after the first 100 live emails.

## Taken

- pending
