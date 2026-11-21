---
scope:
  offer: "Outpatient physical therapy, one-on-one for the full hour with the same licensed therapist: post-surgical rehabilitation, sports injury rehabilitation, pelvic floor therapy, vestibular and balance therapy"
  audience: "Adults 35-75 in Summit and nearby towns: people recovering from surgery, recreational runners and athletes, new mothers, older adults with balance worries; mostly referred by a surgeon or primary care doctor, comparing two or three clinics online"
  market: "Summit, NJ and nearby towns (New Providence, Chatham, Berkeley Heights, Madison)"
  sources: [client reviews, competitor reviews, local business listings, forums, reddit, q&a]
built: 2026-11-20
route: default
sources_tried:
  - { source: "client reviews (web search for Hollow Brook Physical Therapy Summit NJ)", url: "none (WebSearch query: Hollow Brook Physical Therapy Summit NJ reviews)", result: none, reason: "No public listing or review of the client found. The business folder marks it as an invented fixture." }
  - { source: "competitor reviews: Summit Physical Therapy (MapQuest listing showing Yelp reviews)", url: "https://startpage.mapquest.com/us/new-jersey/summit-physical-therapy-914486", result: found, reason: "Five Yelp review excerpts for 60 Morris Turnpike, Summit, shown truncated. Only complete sentences were kept." }
  - { source: "competitor reviews: Summit Physical Therapy (Atly listing)", url: "https://www.atly.com/location/SummitPhysicalTherapyInc", result: found, reason: "Three short community review quotes, no names or dates." }
  - { source: "competitor reviews: JAG Physical Therapy Summit (Atly listing)", url: "https://www.atly.com/location/JAGPhysicalTherapy88", result: found, reason: "Two short review quotes for 89 Summit Ave, Summit." }
  - { source: "competitor site: JAG Physical Therapy Summit page", url: "https://jagpt.com/physical-therapy-clinics/nj/summit/", result: none, reason: "Page returned Page Not Found with no reviews." }
  - { source: "competitor reviews: Zocdoc therapist profile", url: "https://www.zocdoc.com/professional/alyssa-kellish-pt-dpt-410715", result: blocked, reason: "HTTP 403." }
  - { source: "competitor reviews: Professional Physical Therapy on WebMD", url: "https://doctor.webmd.com/practice/professional-physical-therapy-2daa3d77-f301-4b99-a6e9-da5206ce344f", result: blocked, reason: "HTTP 403." }
  - { source: "competitor reviews: Ivy Rehab Summit", url: "none (WebSearch query: Ivy Rehab Summit NJ physical therapy reviews yelp)", result: none, reason: "No Summit listing or review found; results covered other NJ towns only." }
  - { source: "reddit r/physicaltherapy (aide to PT ratio thread)", url: "https://www.reddit.com/r/physicaltherapy/comments/1g4665d/aidept_ratio/", result: blocked, reason: "Fetch tool cannot read reddit.com. A mirror was refused (connection refused)." }
  - { source: "forum: Mayo Clinic Connect (stairs after TKR, vertigo threads)", url: "https://connect.mayoclinic.org/discussion/stairs-after-tkr-1-side-72-yrs-old/", result: blocked, reason: "HTTP 403 on discussion and comment pages." }
  - { source: "forum: patient.info rotator cuff repair thread", url: "https://community.patient.info/t/so-frustrated-after-rotator-cuff-repair/727927", result: found, reason: "Post-surgical patient describing pain, fear and goals." }
  - { source: "forum: Straight Dope BPPV thread", url: "https://boards.straightdope.com/t/tell-me-about-your-or-someone-you-knows-bppv-benign-paroxysmal-positional-vertigo/697924", result: found, reason: "Patients describing BPPV fear and what they tried." }
  - { source: "forum: Mumsnet postnatal health thread on leaking when running", url: "https://www.mumsnet.com/talk/postnatal_health/5262990-still-incontinent-when-running-8-months-pp", result: found, reason: "New mothers describing postpartum incontinence. UK forum." }
  - { source: "forum: Slowtwitch ITBS and knee pain thread", url: "https://forum.slowtwitch.com/t/itbs-knee-pain/813368", result: found, reason: "Runners and triathletes describing IT band pain and lost training." }
  - { source: "q&a / people-also-ask (web search on aides vs one-on-one care)", url: "none (WebSearch query: physical therapy aides never saw the therapist one on one)", result: none, reason: "Results were clinic marketing and policy pages, no patient words." }
  - { source: "news: NPR on therapy costs and visit limits", url: "https://www.npr.org/2011/06/06/135385837/high-costs-limited-care-a-pain-for-therapy-patients", result: blocked, reason: "Fetch timed out after 60 seconds." }
entries:
  - quote: "I tore my calf muscle in two places and wasn't quite sure what my path to recovery was going to be."
    source_url: "https://startpage.mapquest.com/us/new-jersey/summit-physical-therapy-914486"
    context: "Cathy J., Yelp review shown on MapQuest listing for Summit Physical Therapy, 60 Morris Turnpike, Summit NJ, about starting PT for a calf tear"
    retrieved: 2026-11-20
    source_tag: competitor
    bucket: pains
  - quote: "Prior to the surgery I researched where to go for PT."
    source_url: "https://startpage.mapquest.com/us/new-jersey/summit-physical-therapy-914486"
    context: "Risa O., Yelp review shown on MapQuest listing for Summit Physical Therapy, Summit NJ, about choosing PT before a total knee replacement in February 2023"
    retrieved: 2026-11-20
    source_tag: competitor
    bucket: triggers
  - quote: "I recently had a hip resurfacing. As I am in my mid forties it was important for me to not only return to activities of daily living, but also regain the active lifestyle that I had been missing"
    source_url: "https://startpage.mapquest.com/us/new-jersey/summit-physical-therapy-914486"
    context: "Jeffrey K., Yelp review shown on MapQuest listing for Summit Physical Therapy, Summit NJ, about goals after hip resurfacing"
    retrieved: 2026-11-20
    source_tag: competitor
    bucket: desired_outcomes
  - quote: "Very relaxed atmosphere, but all business."
    source_url: "https://startpage.mapquest.com/us/new-jersey/summit-physical-therapy-914486"
    context: "Don L., Yelp review shown on MapQuest listing for Summit Physical Therapy, Summit NJ, about the clinic feel"
    retrieved: 2026-11-20
    source_tag: competitor
    bucket: desired_outcomes
  - quote: "I learned techniques in physical therapy that made my issues disappear."
    source_url: "https://www.atly.com/location/SummitPhysicalTherapyInc"
    context: "Community member review on Atly listing for Summit Physical Therapy, Summit NJ"
    retrieved: 2026-11-20
    source_tag: competitor
    bucket: desired_outcomes
  - quote: "Paul explained everything and improved my understanding and form."
    source_url: "https://www.atly.com/location/SummitPhysicalTherapyInc"
    context: "Community member review on Atly listing for Summit Physical Therapy, Summit NJ, about the therapist explaining care"
    retrieved: 2026-11-20
    source_tag: competitor
    bucket: desired_outcomes
  - quote: "Konrad's personal attention made physical therapy so pleasant."
    source_url: "https://www.atly.com/location/JAGPhysicalTherapy88"
    context: "Review on Atly listing for JAG Physical Therapy, 89 Summit Ave, Summit NJ, about one therapist's attention"
    retrieved: 2026-11-20
    source_tag: competitor
    bucket: desired_outcomes
  - quote: "I am literally in tears every afternoon and have to take so many breaks during the day."
    source_url: "https://community.patient.info/t/so-frustrated-after-rotator-cuff-repair/727927"
    context: "nh_user_1290284, patient.info forum, 12 February 2020, ten weeks after rotator cuff repair"
    retrieved: 2026-11-20
    source_tag: market
    bucket: pains
  - quote: "Also, my shoulder looks deformed and it scares me."
    source_url: "https://community.patient.info/t/so-frustrated-after-rotator-cuff-repair/727927"
    context: "nh_user_1290284, patient.info forum, 12 February 2020, ten weeks after rotator cuff repair"
    retrieved: 2026-11-20
    source_tag: market
    bucket: pains
  - quote: "I want to be able to go to the grocery store, cook, do normal activities that require BOTH hands!"
    source_url: "https://community.patient.info/t/so-frustrated-after-rotator-cuff-repair/727927"
    context: "nh_user_1290284, patient.info forum, 12 February 2020, ten weeks after rotator cuff repair"
    retrieved: 2026-11-20
    source_tag: market
    bucket: desired_outcomes
  - quote: "It was probably the scariest thing that ever happened to me."
    source_url: "https://boards.straightdope.com/t/tell-me-about-your-or-someone-you-knows-bppv-benign-paroxysmal-positional-vertigo/697924"
    context: "JWT_Kottekoe, Straight Dope forum BPPV thread, September 9, 2014, about a vertigo episode"
    retrieved: 2026-11-20
    source_tag: market
    bucket: pains
  - quote: "I tried the Epley maneuver, which I couldn’t complete because I had to get up and barf."
    source_url: "https://boards.straightdope.com/t/tell-me-about-your-or-someone-you-knows-bppv-benign-paroxysmal-positional-vertigo/697924"
    context: "Karen_Lingel, Straight Dope forum BPPV thread, September 9, 2014, about trying the Epley maneuver"
    retrieved: 2026-11-20
    source_tag: market
    bucket: tried_before
  - quote: "It makes going downstairs (or up!) very scarey … not to mention trying to look at the stars at night."
    source_url: "https://boards.straightdope.com/t/tell-me-about-your-or-someone-you-knows-bppv-benign-paroxysmal-positional-vertigo/697924"
    context: "Atomic_Mama, Straight Dope forum BPPV thread, September 9, 2014, about living with BPPV"
    retrieved: 2026-11-20
    source_tag: market
    bucket: pains
  - quote: "It was mortifying and I was convinced everyone could tell even though I wore dark leggings."
    source_url: "https://www.mumsnet.com/talk/postnatal_health/5262990-still-incontinent-when-running-8-months-pp"
    context: "decorativecushions, Mumsnet postnatal health thread, 2025-01-28, about leaking while running postpartum"
    retrieved: 2026-11-20
    source_tag: market
    bucket: pains
  - quote: "I tried running again a couple of weeks ago and still leaking, so the GP had referred me to the hospital."
    source_url: "https://www.mumsnet.com/talk/postnatal_health/5262990-still-incontinent-when-running-8-months-pp"
    context: "Mountainview8, Mumsnet postnatal health thread, 2025-02-14, about seeking help for postpartum leaking"
    retrieved: 2026-11-20
    source_tag: market
    bucket: triggers
  - quote: "I'm having to live in pads and period pants day to day."
    source_url: "https://www.mumsnet.com/talk/postnatal_health/5262990-still-incontinent-when-running-8-months-pp"
    context: "Mmr224, Mumsnet postnatal health thread, 2025-04-15, about daily postpartum incontinence"
    retrieved: 2026-11-20
    source_tag: market
    bucket: pains
  - quote: "I’m still really struggling with making progress running."
    source_url: "https://forum.slowtwitch.com/t/itbs-knee-pain/813368"
    context: "Th4ddy, Slowtwitch forum ITBS and knee pain thread, February 19, 2022"
    retrieved: 2026-11-20
    source_tag: market
    bucket: pains
  - quote: "I wish I wouldn’t have wasted ~8 weeks trying to run through this pain."
    source_url: "https://forum.slowtwitch.com/t/itbs-knee-pain/813368"
    context: "Th4ddy, Slowtwitch forum ITBS and knee pain thread, March 8, 2022, looking back on running through IT band pain"
    retrieved: 2026-11-20
    source_tag: market
    bucket: tried_before
  - quote: "I can neither swim, bike nor run. Dont know what I can do."
    source_url: "https://forum.slowtwitch.com/t/itbs-knee-pain/813368"
    context: "bentus, Slowtwitch forum ITBS and knee pain thread, February 20, 2022"
    retrieved: 2026-11-20
    source_tag: market
    bucket: pains
---

# Customer words for Hollow Brook Physical Therapy

No client reviews exist publicly. Competitor quotes come from Summit-area listings for Summit Physical Therapy and JAG Physical Therapy. Market quotes come from patient forums for the four service lines. None of these quotes describe the client's own outcomes.

## Pains
- Post-surgical: tears every afternoon, a shoulder that "looks deformed and it scares me".
- Vestibular: "the scariest thing that ever happened to me", stairs feel "very scarey".
- Pelvic floor: leaking while running felt "mortifying", living "in pads and period pants".
- Sports: "still really struggling with making progress running", "can neither swim, bike nor run".
- Not knowing "what my path to recovery was going to be".

## Desired outcomes
- Return to daily activities and "regain the active lifestyle".
- Normal two-handed tasks: grocery store, cooking.
- A therapist who explains everything and gives personal attention.

## Tried before
- The Epley maneuver at home, not completed.
- Running through IT band pain for about 8 weeks.

## Triggers
- Researching where to go for PT before surgery.
- Still leaking after trying to run again, then a GP referral.

## Objections
- None found in the sources read.
