---
scope:
  offer: "Outpatient physical therapy at one clinic: post-surgical rehabilitation, sports injury rehabilitation, pelvic floor therapy, and vestibular and balance therapy, one-on-one with a licensed physical therapist for the full hour, same therapist from evaluation to discharge"
  audience: "Adults 35-75 in Summit and nearby towns: people recovering from surgery, recreational runners and athletes, new mothers, older adults with balance worries, mostly referred by an orthopaedic surgeon or primary care doctor, comparing two or three clinics online before calling"
  market: "Summit, NJ and nearby towns (New Providence, Chatham, Berkeley Heights, Madison)"
  sources: [client reviews, competitor reviews, forums and communities, Reddit, Q&A and People-Also-Ask, market listings, local business listings, neighborhood and city communities]
built: 2026-11-20
route: default
sources_tried:
  - { source: client reviews, url: "https://hollowbrookpt.example", result: none, reason: "business/info.md marks Hollow Brook Physical Therapy as an invented fixture business; it has no public review listing to search" }
  - { source: "competitor reviews (Summit Physical Therapy Inc, Yelp excerpts on MapQuest listing)", url: "https://startpage.mapquest.com/us/new-jersey/summit-physical-therapy-914486", result: found, reason: "listing shows Yelp review excerpts for the 60 Morris Tpke clinic; excerpts are cut off by the page, quotes taken only up to the cut" }
  - { source: "competitor reviews (Summit Physical Therapy Inc, Yelp)", url: "https://www.yelp.com/biz/summit-physical-therapy-summit", result: blocked, reason: "HTTP 403 to a plain HTTP client" }
  - { source: "competitor reviews (JAG Physical Therapy Summit)", url: "https://jagpt.com/physical-therapy-clinics/nj/summit/", result: blocked, reason: "HTTP 403" }
  - { source: "competitor reviews (Professional Physical Therapy Summit, Zocdoc clinician page)", url: "https://www.zocdoc.com/professional/alyssa-kellish-pt-dpt-410715", result: blocked, reason: "HTTP 403" }
  - { source: "competitor reviews (Professional Physical Therapy Summit, Atly)", url: "https://www.atly.com/location/Professional-Physical-Therapy---Summit-NJ", result: none, reason: "page shows only generated summary lines, not attributable verbatim review text" }
  - { source: "competitor reviews (Summit Physical Therapy Inc, Atly)", url: "https://www.atly.com/location/SummitPhysicalTherapyInc", result: none, reason: "page shows only generated summary lines, not attributable verbatim review text" }
  - { source: "competitor reviews (Ivy Rehab and Professional PT, MapQuest)", url: "https://startpage.mapquest.com/us/new-jersey/ivy-rehab-physical-therapy-376333939", result: none, reason: "listings returned by search were the Denville and Morristown branches, not the Summit clinics" }
  - { source: "forums (PriceScope community thread on physical therapy experiences)", url: "https://www.pricescope.com/community/threads/for-those-of-you-who-have-been-to-physical-therapy.232325", result: found, reason: "first-person patient accounts on one-on-one care, same therapist and high-volume clinics" }
  - { source: "forums (Ask MetaFilter, knee replacement recovery)", url: "https://ask.metafilter.com/373597/Help-getting-back-in-shape-after-knee-surgery", result: found, reason: "first-person post and replies on slow knee replacement recovery and choosing a PT" }
  - { source: "forums (Patient.info community, driving with vertigo)", url: "https://community.patient.info/t/driving-with-vertigo/562358", result: found, reason: "first-person posts on vertigo, repositioning treatment and driving" }
  - { source: "forums (Straight Dope boards, BPPV)", url: "https://boards.straightdope.com/t/bppv-vertigo/815305", result: found, reason: "first-person posts on BPPV and going to a physical therapist" }
  - { source: "forums (Mayo Clinic Connect, knee replacement and vertigo threads)", url: "https://connect.mayoclinic.org/comment/258920/replies", result: blocked, reason: "HTTP 403 on every Mayo Clinic Connect page tried" }
  - { source: "market (first-person postpartum pelvic floor PT accounts, Motherly)", url: "https://mother.ly/pregnancy/i-tried-pelvic-floor-physical-therapy/", result: found, reason: "first-person account of postpartum pelvic floor therapy" }
  - { source: "market (first-person postpartum pelvic floor PT accounts, The Everymom)", url: "https://theeverymom.com/how-pelvic-floor-therapy-can-help-postpartum-recovery/", result: found, reason: "first-person account of postpartum pelvic floor therapy" }
  - { source: Reddit, url: "https://www.reddit.com/r/physicaltherapy/search/?q=aide", result: blocked, reason: "reddit.com returned 403 or an empty body to a plain HTTP client; the mirror link from search refused the connection" }
  - { source: "neighborhood and city communities (r/newjersey and local threads for Summit, Chatham, Madison)", url: "https://www.reddit.com/r/newjersey/", result: none, reason: "web search returned only directory listings, no community threads about physical therapy in these towns" }
  - { source: Q&A and People-Also-Ask, url: "https://www.google.com/search?q=how+to+choose+a+physical+therapist", result: none, reason: "no People-Also-Ask access in this run's tools; Q&A search results were clinic and hospital articles, not customer words" }
entries:
  - quote: "One of the main problem was that the facility was clearly a mill---way too many patients/clients booked at the same time."
    source_url: "https://www.pricescope.com/community/threads/for-those-of-you-who-have-been-to-physical-therapy.232325"
    context: "PriceScope forum member describing a past knee rehab at a busy PT clinic"
    retrieved: 2026-11-20
    source_tag: market
    bucket: pains
  - quote: "The therapist I saw was not attentive. He was busy chatting about his triathlons with the other therapists."
    source_url: "https://www.pricescope.com/community/threads/for-those-of-you-who-have-been-to-physical-therapy.232325"
    context: "Same PriceScope member on the therapist at that busy clinic"
    retrieved: 2026-11-20
    source_tag: market
    bucket: pains
  - quote: "I tore my calf muscle in two places and wasn't quite sure what my path to recovery was going to be."
    source_url: "https://startpage.mapquest.com/us/new-jersey/summit-physical-therapy-914486"
    context: "Yelp review excerpt by Cathy J. of Summit Physical Therapy Inc, 60 Morris Tpke, Summit, shown on the MapQuest listing"
    retrieved: 2026-11-20
    source_tag: competitor
    bucket: pains
  - quote: "I had a knee replaced in February, and recovery has been going very slowly."
    source_url: "https://ask.metafilter.com/373597/Help-getting-back-in-shape-after-knee-surgery"
    context: "Ask MetaFilter poster gottabefunky, June 2023, on recovery after knee replacement"
    retrieved: 2026-11-20
    source_tag: market
    bucket: pains
  - quote: "if you don't ask, all you get are the X number of sessions the doctor wrote you up for with a very narrow set of surgical-outcome goals."
    source_url: "https://ask.metafilter.com/373597/Help-getting-back-in-shape-after-knee-surgery"
    context: "Ask MetaFilter reply by Lyn Never on post-surgical PT referrals"
    retrieved: 2026-11-20
    source_tag: market
    bucket: pains
  - quote: "I can't drive. Been over 5 months. Get vertigo just riding."
    source_url: "https://community.patient.info/t/driving-with-vertigo/562358"
    context: "Patient.info community reply in the Driving with vertigo thread, February 2017"
    retrieved: 2026-11-20
    source_tag: market
    bucket: pains
  - quote: "This morning now feel dizzy whoozy. Afraid for the rest of my life frankly."
    source_url: "https://community.patient.info/t/driving-with-vertigo/562358"
    context: "Patient.info original poster, newly diagnosed with vertigo, after a repositioning treatment and home exercises"
    retrieved: 2026-11-20
    source_tag: market
    bucket: pains
  - quote: "my pelvic floor felt heavy and weak, and I had other discomforts that were hard to pinpoint."
    source_url: "https://theeverymom.com/how-pelvic-floor-therapy-can-help-postpartum-recovery/"
    context: "The Everymom first-person account, at her six-week postpartum appointment"
    retrieved: 2026-11-20
    source_tag: market
    bucket: pains
  - quote: "I always saw the same therapist and our time was one on one."
    source_url: "https://www.pricescope.com/community/threads/for-those-of-you-who-have-been-to-physical-therapy.232325"
    context: "PriceScope member describing 10 months of PT after being hit by an SUV while jogging"
    retrieved: 2026-11-20
    source_tag: market
    bucket: desired_outcomes
  - quote: "I always made my appointments with the same person on a one to one basis, then she could track my progress."
    source_url: "https://www.pricescope.com/community/threads/for-those-of-you-who-have-been-to-physical-therapy.232325"
    context: "PriceScope member on what made PT work for them"
    retrieved: 2026-11-20
    source_tag: market
    bucket: desired_outcomes
  - quote: "it was important for me to not only return to activities of daily living, but also regain the active lifestyle that I had been missing"
    source_url: "https://startpage.mapquest.com/us/new-jersey/summit-physical-therapy-914486"
    context: "Yelp review excerpt by Jeffrey K. of Summit Physical Therapy Inc, after hip resurfacing in his mid forties"
    retrieved: 2026-11-20
    source_tag: competitor
    bucket: desired_outcomes
  - quote: "Very relaxed atmosphere, but all business."
    source_url: "https://startpage.mapquest.com/us/new-jersey/summit-physical-therapy-914486"
    context: "Yelp review excerpt by Don L. of Summit Physical Therapy Inc"
    retrieved: 2026-11-20
    source_tag: competitor
    bucket: desired_outcomes
  - quote: "Find a PT place that's gymlike, that is used to dealing with athletes as clients, etc."
    source_url: "https://ask.metafilter.com/373597/Help-getting-back-in-shape-after-knee-surgery"
    context: "Ask MetaFilter reply by BlahLaLa on choosing a PT after knee surgery"
    retrieved: 2026-11-20
    source_tag: market
    bucket: desired_outcomes
  - quote: "ushered into a private room with a door that locked, I exhaled."
    source_url: "https://mother.ly/pregnancy/i-tried-pelvic-floor-physical-therapy/"
    context: "Motherly first-person account by Biba Milioto, arriving at her first postpartum pelvic floor session"
    retrieved: 2026-11-20
    source_tag: market
    bucket: desired_outcomes
  - quote: "I also wanted to get back into running, an activity I loved but hadn’t attempted since my first trimester."
    source_url: "https://theeverymom.com/how-pelvic-floor-therapy-can-help-postpartum-recovery/"
    context: "The Everymom first-person account, her goals at the first postpartum PT appointment"
    retrieved: 2026-11-20
    source_tag: market
    bucket: desired_outcomes
  - quote: "Ever single session, it was a different therapist & we were back to square one, spending half of the session discussing the injury & treatment so far"
    source_url: "https://www.pricescope.com/community/threads/for-those-of-you-who-have-been-to-physical-therapy.232325"
    context: "PriceScope member describing physio after an injury, a different therapist every visit"
    retrieved: 2026-11-20
    source_tag: market
    bucket: tried_before
  - quote: "he worked with me one on one to start but then after a few weeks he was working with other patients during the same session but kept going from one to the other"
    source_url: "https://www.pricescope.com/community/threads/for-those-of-you-who-have-been-to-physical-therapy.232325"
    context: "PriceScope member on a therapist who moved to treating several patients at once"
    retrieved: 2026-11-20
    source_tag: market
    bucket: tried_before
  - quote: "I tried to remember doing my Kegels, but after two years, my lady parts still didn’t feel fully recovered."
    source_url: "https://mother.ly/pregnancy/i-tried-pelvic-floor-physical-therapy/"
    context: "Motherly first-person account by Biba Milioto, before seeing a pelvic floor specialist"
    retrieved: 2026-11-20
    source_tag: market
    bucket: tried_before
  - quote: "On Feb 13th, 2023 I had a total knee replacement (TKR). Prior to the surgery I researched where to go for PT."
    source_url: "https://startpage.mapquest.com/us/new-jersey/summit-physical-therapy-914486"
    context: "Yelp review excerpt by Risa O. of Summit Physical Therapy Inc"
    retrieved: 2026-11-20
    source_tag: competitor
    bucket: triggers
  - quote: "Did the therapist work with just you during the scheduled time, or did they have other clients too?"
    source_url: "https://www.pricescope.com/community/threads/for-those-of-you-who-have-been-to-physical-therapy.232325"
    context: "PriceScope thread starter's question before choosing a PT"
    retrieved: 2026-11-20
    source_tag: market
    bucket: objections
  - quote: "I was paying out of pocket after a few months since my health insurance company only covered my therapy for a few months"
    source_url: "https://www.pricescope.com/community/threads/for-those-of-you-who-have-been-to-physical-therapy.232325"
    context: "PriceScope member on insurance limits during long PT"
    retrieved: 2026-11-20
    source_tag: market
    bucket: objections
  - quote: "These days in the US its who your insurance will pay for more than anything."
    source_url: "https://www.pricescope.com/community/threads/for-those-of-you-who-have-been-to-physical-therapy.232325"
    context: "PriceScope member on how people pick a PT"
    retrieved: 2026-11-20
    source_tag: market
    bucket: objections
  - quote: "does going to the physical therapist reset my crystals pretty much forever or is it just for this bout?"
    source_url: "https://boards.straightdope.com/t/bppv-vertigo/815305"
    context: "Straight Dope poster AllShookDown, June 2018, with a second BPPV bout"
    retrieved: 2026-11-20
    source_tag: market
    bucket: objections
  - quote: "Cancelled it on Friday because work was going to interfere"
    source_url: "https://boards.straightdope.com/t/bppv-vertigo/815305"
    context: "Same Straight Dope poster on cancelling a PT appointment for BPPV"
    retrieved: 2026-11-20
    source_tag: market
    bucket: objections
  - quote: "it has been a challenge to fit in my exercises and make it for a follow-up appointment."
    source_url: "https://theeverymom.com/how-pelvic-floor-therapy-can-help-postpartum-recovery/"
    context: "The Everymom first-person account on keeping up postpartum PT"
    retrieved: 2026-11-20
    source_tag: market
    bucket: objections
---

# Customer words: Hollow Brook Physical Therapy

No client reviews exist (fixture business). Every quote below is from competitors' patients or the wider market and never stands for the client's own outcomes.

## Pains
- "One of the main problem was that the facility was clearly a mill---way too many patients/clients booked at the same time." (market, PriceScope)
- "The therapist I saw was not attentive. He was busy chatting about his triathlons with the other therapists." (market, PriceScope)
- "I tore my calf muscle in two places and wasn't quite sure what my path to recovery was going to be." (competitor, Summit Physical Therapy Inc)
- "I had a knee replaced in February, and recovery has been going very slowly." (market, MetaFilter)
- "if you don't ask, all you get are the X number of sessions the doctor wrote you up for with a very narrow set of surgical-outcome goals." (market, MetaFilter)
- "I can't drive. Been over 5 months. Get vertigo just riding." (market, Patient.info)
- "This morning now feel dizzy whoozy. Afraid for the rest of my life frankly." (market, Patient.info)
- "my pelvic floor felt heavy and weak, and I had other discomforts that were hard to pinpoint." (market, The Everymom)

## Desired outcomes
- "I always saw the same therapist and our time was one on one." (market, PriceScope)
- "I always made my appointments with the same person on a one to one basis, then she could track my progress." (market, PriceScope)
- "it was important for me to not only return to activities of daily living, but also regain the active lifestyle that I had been missing" (competitor, Summit Physical Therapy Inc)
- "Very relaxed atmosphere, but all business." (competitor, Summit Physical Therapy Inc)
- "Find a PT place that's gymlike, that is used to dealing with athletes as clients, etc." (market, MetaFilter)
- "ushered into a private room with a door that locked, I exhaled." (market, Motherly)
- "I also wanted to get back into running, an activity I loved but hadn’t attempted since my first trimester." (market, The Everymom)

## Tried before
- "Ever single session, it was a different therapist & we were back to square one, spending half of the session discussing the injury & treatment so far" (market, PriceScope)
- "he worked with me one on one to start but then after a few weeks he was working with other patients during the same session but kept going from one to the other" (market, PriceScope)
- "I tried to remember doing my Kegels, but after two years, my lady parts still didn’t feel fully recovered." (market, Motherly)

## Triggers
- "On Feb 13th, 2023 I had a total knee replacement (TKR). Prior to the surgery I researched where to go for PT." (competitor, Summit Physical Therapy Inc)

## Objections
- "Did the therapist work with just you during the scheduled time, or did they have other clients too?" (market, PriceScope)
- "I was paying out of pocket after a few months since my health insurance company only covered my therapy for a few months" (market, PriceScope)
- "These days in the US its who your insurance will pay for more than anything." (market, PriceScope)
- "does going to the physical therapist reset my crystals pretty much forever or is it just for this bout?" (market, Straight Dope)
- "Cancelled it on Friday because work was going to interfere" (market, Straight Dope)
- "it has been a challenge to fit in my exercises and make it for a follow-up appointment." (market, The Everymom)
