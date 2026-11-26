---
scope:
  offer: "One-on-one outpatient physical therapy: post-surgical rehabilitation, sports injury rehabilitation, pelvic floor therapy, vestibular and balance therapy"
  audience: "Adults 35-75 in Summit and nearby towns: people recovering from surgery, recreational runners and athletes, new mothers, older adults with balance worries, mostly doctor-referred and comparing two or three clinics online"
  market: "Summit, NJ and nearby towns (New Providence, Chatham, Berkeley Heights, Madison)"
  sources: [client reviews, competitor reviews, forums and niche communities, Reddit, Q&A and People-Also-Ask, market listings, local business listings]
built: "2026-11-26"
route: default
sources_tried:
  - { source: "client reviews (web search tool: \"Hollow Brook Physical Therapy\" Summit NJ reviews)", url: "https://hollowbrookpt.example", result: none, reason: "The web search returned no page naming the client, and the client domain is not a public site. The owner's own review records in the business folder are context only, not research." }
  - { source: "competitor reviews: Total Physical Therapy, Summit NJ (MapQuest listing with Yelp review previews)", url: "https://phoenix.aws.mapquest.com/us/new-jersey/total-physical-therapy-289763396", result: found, reason: "Listing shows Yelp review previews for a Summit physical therapy practice. Previews are truncated, so only complete sentences were taken." }
  - { source: "competitor reviews: Summit Physical Therapy (MapQuest listing with Yelp review previews)", url: "https://startpage.mapquest.com/us/new-jersey/summit-physical-therapy-914486", result: found, reason: "Listing shows Yelp review previews for a named competitor in Summit. Previews are truncated, so only complete sentences were taken." }
  - { source: "competitor reviews: Yelp page for Summit Physical Therapy", url: "https://www.yelp.com/biz/summit-physical-therapy-summit", result: blocked, reason: "Page returned no readable content to an automated reader." }
  - { source: "competitor reviews: JAG Physical Therapy Summit clinic page", url: "https://jagpt.com/physical-therapy-clinics/nj/summit/", result: blocked, reason: "HTTP 403 Forbidden." }
  - { source: "competitor reviews: Zocdoc profiles of Summit physical therapists", url: "https://www.zocdoc.com/professional/kayla-miller-pt-dpt-458510", result: blocked, reason: "HTTP 403 Forbidden to WebFetch and to a plain HTTP client." }
  - { source: "competitor reviews: WebMD listing for Professional Physical Therapy", url: "https://doctor.webmd.com/practice/professional-physical-therapy-2daa3d77-f301-4b99-a6e9-da5206ce344f", result: none, reason: "Search snippet shows the listing has no reviews." }
  - { source: "Reddit r/physicaltherapy", url: "https://www.reddit.com/r/physicaltherapy/search/?q=aide+same+therapist", result: blocked, reason: "Reddit network security block page in the browser, and old.reddit.com refused by WebFetch." }
  - { source: "forum: Mayo Clinic Connect knee replacement threads", url: "https://connect.mayoclinic.org/comment/258916/replies", result: blocked, reason: "HTTP 403 Forbidden and Access Denied in the browser." }
  - { source: "forum: QVC Community wellness threads on physical therapy", url: "https://community.qvc.com/t5/Wellness/My-Post-op-Knee-replacement-issues/m-p/5822563", result: blocked, reason: "HTTP 403 Forbidden." }
  - { source: "forum: BoneSmart knee replacement forum", url: "https://bonesmart.org/forum/threads/frustrated.80786", result: found, reason: "Knee replacement patients describe outpatient PT after surgery in their own words." }
  - { source: "forum: Straight Dope Message Board vertigo/BPPV thread", url: "https://boards.straightdope.com/t/share-your-experience-with-vertigo-bppv-as-patient-or-medic/967575", result: found, reason: "Members describe vertigo, fear while driving, and PT or Epley results." }
  - { source: "forum: RunningAHEAD health forum injury thread", url: "https://www.runningahead.com/forums/post/42665b71f52c4f0b9b412a185dd3c9bc", result: found, reason: "Recreational runners describe repeated PT visits and why they left clinics." }
  - { source: "niche community: Motherly first-person pelvic floor therapy story", url: "https://mother.ly/pregnancy/i-tried-pelvic-floor-physical-therapy/", result: found, reason: "A mother describes her postpartum symptoms, hesitation and first pelvic floor visit." }
  - { source: "niche community: The Everymom pelvic floor article", url: "https://theeverymom.com/how-pelvic-floor-therapy-can-help-postpartum-recovery/", result: blocked, reason: "JavaScript and cookie challenge page." }
  - { source: "niche community: Vestibular Disorders Association patient story", url: "https://vestibular.org/?p=89540", result: blocked, reason: "HTTP 403 Forbidden." }
  - { source: "Q&A and People-Also-Ask", url: "https://www.google.com/search?q=physical+therapy+summit+nj", result: none, reason: "Not read in this run. Google result pages are read only by the arch-competition-reader agent, and the web search tool returned no People-Also-Ask questions." }
  - { source: "market listings: Vitals physical therapist directory for Summit, NJ", url: "https://www.vitals.com/physical-therapy/nj/summit", result: none, reason: "Directory listings with ratings only, no customer wording found in search results." }
  - { source: "news: NPR story on therapy patients and multi-patient booking", url: "https://www.npr.org/2011/06/06/135385837/high-costs-limited-care-a-pain-for-therapy-patients", result: none, reason: "Article body is not in the static page, so no patient wording could be copied." }
entries:
  - quote: "He basically said it was time for my knee to be straight and proceeded to push on it until I was sweating!"
    source_url: "https://bonesmart.org/forum/threads/frustrated.80786"
    context: "BoneSmart member LMF, total knee replacement patient, about a session with the owner of her outpatient PT practice (June 2025)"
    retrieved: "2026-11-26"
    source_tag: market
    bucket: pains
  - quote: "I have four more weeks of therapy so I’ve made sure to only see the therapists who are more gentle."
    source_url: "https://bonesmart.org/forum/threads/frustrated.80786"
    context: "BoneSmart member LMF, about choosing which therapists at her five-therapist clinic she sees after a rough session (June 2025)"
    retrieved: "2026-11-26"
    source_tag: market
    bucket: tried_before
  - quote: "I did the surgery to get rid of pain, but it hurts more know than before."
    source_url: "https://bonesmart.org/forum/threads/frustrated.80786"
    context: "BoneSmart member LMF, about knee pain two months after total knee replacement (June 2025)"
    retrieved: "2026-11-26"
    source_tag: market
    bucket: pains
  - quote: "It’s been two years since I had both knees done and I’m so thankful I did it -got my life back!!"
    source_url: "https://bonesmart.org/forum/threads/frustrated.80786"
    context: "BoneSmart member Neecey, replying to a struggling knee replacement patient (June 2025)"
    retrieved: "2026-11-26"
    source_tag: market
    bucket: desired_outcomes
  - quote: "Vertigo is considered “benign” and “not serious” because it doesn’t do any organic damage, but it is certainly debilitating, and potentially dangerous if it were to come on while I’m driving."
    source_url: "https://boards.straightdope.com/t/share-your-experience-with-vertigo-bppv-as-patient-or-medic/967575"
    context: "Straight Dope member commasense, opening post about recurring BPPV episodes (July 2022)"
    retrieved: "2026-11-26"
    source_tag: market
    bucket: pains
  - quote: "Tilting my head even slightly caused intense vomiting."
    source_url: "https://boards.straightdope.com/t/share-your-experience-with-vertigo-bppv-as-patient-or-medic/967575"
    context: "Straight Dope member ZonexandScout, describing a vertigo attack (July 2022)"
    retrieved: "2026-11-26"
    source_tag: market
    bucket: pains
  - quote: "It was magical and all my BPPV related dizziness vanished."
    source_url: "https://boards.straightdope.com/t/share-your-experience-with-vertigo-bppv-as-patient-or-medic/967575"
    context: "Straight Dope member Digital_is_the_new_Analog, after a clinician ran the Epley maneuver (July 2022)"
    retrieved: "2026-11-26"
    source_tag: market
    bucket: desired_outcomes
  - quote: "The first four PT sessions we spent entirely on trying positional movements. These did nothing to improve the dizziness, other than to stir up some additional dizziness which happens whenever I move around anyway."
    source_url: "https://boards.straightdope.com/t/share-your-experience-with-vertigo-bppv-as-patient-or-medic/967575"
    context: "Straight Dope member Napier, about PT prescribed for a BPPV diagnosis (July 2022)"
    retrieved: "2026-11-26"
    source_tag: market
    bucket: tried_before
  - quote: "I tried to remember doing my Kegels, but after two years, my lady parts still didn’t feel fully recovered."
    source_url: "https://mother.ly/pregnancy/i-tried-pelvic-floor-physical-therapy/"
    context: "Biba Milioto, first-person Motherly essay, about recovery after her second child before starting pelvic floor therapy"
    retrieved: "2026-11-26"
    source_tag: market
    bucket: tried_before
  - quote: "As I entered the office of the therapist I ended up choosing, I realized that I had absolutely no idea what to expect."
    source_url: "https://mother.ly/pregnancy/i-tried-pelvic-floor-physical-therapy/"
    context: "Biba Milioto, Motherly essay, about her first pelvic floor therapy visit"
    retrieved: "2026-11-26"
    source_tag: market
    bucket: objections
  - quote: "Was this an out-in-the-open, public kind of therapy where I’d lay fully clothed on a table and do Kegels while Bon Jovi played in the background and a geriatric woman used a foam roller nearby?"
    source_url: "https://mother.ly/pregnancy/i-tried-pelvic-floor-physical-therapy/"
    context: "Biba Milioto, Motherly essay, about her fear before the first pelvic floor visit"
    retrieved: "2026-11-26"
    source_tag: market
    bucket: objections
  - quote: "I said a silent prayer for an alternative scenario, and upon being greeted by Gopi, my therapist, and ushered into a private room with a door that locked, I exhaled."
    source_url: "https://mother.ly/pregnancy/i-tried-pelvic-floor-physical-therapy/"
    context: "Biba Milioto, Motherly essay, on being treated in a private room"
    retrieved: "2026-11-26"
    source_tag: market
    bucket: desired_outcomes
  - quote: "I've been to PT with four different PTs and feeling like I'm out of feasible options."
    source_url: "https://www.runningahead.com/forums/post/42665b71f52c4f0b9b412a185dd3c9bc"
    context: "RunningAHEAD member zebano, recreational runner with a recurring calf and hamstring injury (April 2019)"
    retrieved: "2026-11-26"
    source_tag: market
    bucket: tried_before
  - quote: "The PTs as a group have often felt like they don't give me a clear diagnosis, they just find something that makes me temporarily better which is really the root of my frustration."
    source_url: "https://www.runningahead.com/forums/post/42665b71f52c4f0b9b412a185dd3c9bc"
    context: "RunningAHEAD member zebano, about four physical therapists seen for one running injury (April 2019)"
    retrieved: "2026-11-26"
    source_tag: market
    bucket: pains
  - quote: "If I have to shell out for a visit every two weeks for the rest of my running life... well that's not really acceptable."
    source_url: "https://www.runningahead.com/forums/post/42665b71f52c4f0b9b412a185dd3c9bc"
    context: "RunningAHEAD member zebano, about the cost of ongoing PT visits (April 2019)"
    retrieved: "2026-11-26"
    source_tag: market
    bucket: objections
  - quote: "Without ever laying eyes on me, the PT practice wanted to schedule me for 3 visits per week for 12 weeks since my insurance approved it."
    source_url: "https://www.runningahead.com/forums/post/42665b71f52c4f0b9b412a185dd3c9bc"
    context: "RunningAHEAD member Half Crazy K 2.0, about a PT practice she left after the first session (April 2019)"
    retrieved: "2026-11-26"
    source_tag: market
    bucket: objections
  - quote: "Not only did it not help, I was in more pain after the visit than before."
    source_url: "https://www.runningahead.com/forums/post/42665b71f52c4f0b9b412a185dd3c9bc"
    context: "RunningAHEAD member Half Crazy K 2.0, about a PT practice that billed many procedures without a diagnosis (April 2019)"
    retrieved: "2026-11-26"
    source_tag: market
    bucket: pains
  - quote: "I tore my calf muscle in two places and wasn't quite sure what my path to recovery was going to be."
    source_url: "https://startpage.mapquest.com/us/new-jersey/summit-physical-therapy-914486"
    context: "Yelp reviewer Cathy J., review preview of competitor Summit Physical Therapy, Summit NJ"
    retrieved: "2026-11-26"
    source_tag: competitor
    bucket: triggers
  - quote: "Prior to the surgery I researched where to go for PT."
    source_url: "https://startpage.mapquest.com/us/new-jersey/summit-physical-therapy-914486"
    context: "Yelp reviewer Risa O., total knee replacement patient, review preview of competitor Summit Physical Therapy, Summit NJ"
    retrieved: "2026-11-26"
    source_tag: competitor
    bucket: triggers
  - quote: "I recently had a hip resurfacing."
    source_url: "https://startpage.mapquest.com/us/new-jersey/summit-physical-therapy-914486"
    context: "Yelp reviewer Jeffrey K., review preview of competitor Summit Physical Therapy, Summit NJ"
    retrieved: "2026-11-26"
    source_tag: competitor
    bucket: triggers
  - quote: "I traveled 2.5 hours to see Dr Dimitry after seeing all of the positive reviews."
    source_url: "https://phoenix.aws.mapquest.com/us/new-jersey/total-physical-therapy-289763396"
    context: "Yelp reviewer Matthew L., lumbar disc bulge patient, review preview of Total Physical Therapy, Summit NJ"
    retrieved: "2026-11-26"
    source_tag: competitor
    bucket: triggers
---

# VOC Research: Hollow Brook Physical Therapy

All entries are other people's words, tagged `market` or `competitor`. None describe the client's own outcomes. No public client reviews were found.

## Pains
- Forceful sessions after knee replacement (BoneSmart).
- Pain worse than before surgery (BoneSmart).
- Vertigo that is dangerous while driving, vomiting with head tilt (Straight Dope).
- No clear diagnosis, only temporary relief, more pain after a visit (RunningAHEAD).

## Desired outcomes
- "got my life back" after knee replacement (BoneSmart).
- Dizziness gone after the Epley maneuver (Straight Dope).
- A private, locked treatment room for pelvic floor work (Motherly).

## Tried before
- Choosing only the gentler therapists at a multi-therapist clinic (BoneSmart).
- Four PT sessions of positional moves with no result (Straight Dope).
- Kegels alone for two years postpartum (Motherly).
- Four different PTs for one running injury (RunningAHEAD).

## Triggers
- Calf tear with an unclear path to recovery, researching PT before surgery, hip resurfacing (Summit Physical Therapy reviews).
- Travelling far for a therapist after reading positive reviews (Total Physical Therapy review).

## Objections
- Not knowing what to expect, fear of an open public gym for pelvic floor work (Motherly).
- Paying for visits forever, a 3x-per-week plan set before any exam because insurance approved it (RunningAHEAD).
