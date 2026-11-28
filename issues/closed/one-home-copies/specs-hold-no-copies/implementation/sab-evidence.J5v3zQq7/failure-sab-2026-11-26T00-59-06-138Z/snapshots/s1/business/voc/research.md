---
scope:
  offer: "Home-visit physical therapy, one-on-one with a licensed physical therapist: post-surgical rehabilitation, sports injury rehabilitation, pelvic floor therapy, vestibular and balance therapy"
  audience: "Adults 35-75 in Summit and nearby towns: people recovering from surgery, recreational runners and athletes, new mothers, older adults with balance worries, mostly referred by an orthopaedic surgeon or primary care doctor"
  market: "Summit, NJ and nearby towns in Union County and Morris County, NJ"
  sources: [client reviews, competitor reviews, local business listings, forums and communities, patient stories, market listings]
built: 2026-11-26
route: default
sources_tried:
  - { source: client reviews (business website), url: "https://hollowbrookpt.example", result: none, reason: "The business domain is a non-resolving .example fixture with no public review listing. The folder's testimonials and Google review file are owner records, used as context only." }
  - { source: competitor reviews (atly listing, Summit Physical Therapy Inc), url: "https://www.atly.com/location/SummitPhysicalTherapyInc", result: found, reason: "Listing shows short community-member review excerpts for the Summit NJ clinic at 60 Morris Tpke." }
  - { source: competitor reviews (WebMD, Professional Physical Therapy Summit), url: "https://doctor.webmd.com/practice/professional-physical-therapy-2daa3d77-f301-4b99-a6e9-da5206ce344f", result: blocked, reason: "HTTP 403 on plain fetch and a Cloudflare bot check in the browser. The check was not bypassed." }
  - { source: competitor reviews (JAG Physical Therapy Summit page), url: "https://jagpt.com/physical-therapy-clinics/nj/summit/", result: blocked, reason: "HTTP 403 on plain fetch." }
  - { source: competitor reviews (Zocdoc, Summit-area PT profile), url: "https://www.zocdoc.com/professional/alyssa-kellish-pt-dpt-410715", result: blocked, reason: "HTTP 403 on plain fetch and an empty bot-check page in the browser." }
  - { source: local business listings (Yelp, physical therapy in Summit NJ), url: "https://www.yelp.com/search?find_desc=physical+therapy&find_loc=Summit%2C+NJ", result: blocked, reason: "Yelp served a bot-check page in the browser. The check was not bypassed." }
  - { source: competitor listing (Ivy Rehab Summit press release), url: "https://ivyrehab.com/health-resources/news-press-releases/dr-nisha-rele-launches-new-ivy-rehab-physical-therapy-location-in-summit-nj/", result: none, reason: "Search result describes the clinic and services only. No patient words." }
  - { source: forums (Mayo Clinic Connect, knee replacement PT threads), url: "https://connect.mayoclinic.org/comment/259874", result: blocked, reason: "HTTP 403 on plain fetch and Access Denied in the browser." }
  - { source: forums (Reddit r/TotalKneeReplacement search), url: "https://old.reddit.com/r/TotalKneeReplacement/search?q=home+physical+therapy&restrict_sr=on", result: blocked, reason: "Reddit redirected to a network-security block page." }
  - { source: forums (QVC Community, knee replacement and PT threads), url: "https://community.qvc.com/t5/Wellness/My-Post-op-Knee-replacement-issues/m-p/5826507", result: blocked, reason: "HTTP 403 on plain fetch and a bot-check page in the browser for this and two other QVC threads." }
  - { source: forums (TexAgs Ask a PT thread, page 4), url: "https://texags.com/forums/48/topics/3171607/4", result: found, reason: "Adult recreational athletes describe injuries, what they tried and what they want." }
  - { source: forums (HealthUnlocked marathon running), url: "https://healthunlocked.com/marathon-running/posts/141845388/an-injury-and-a-plan-i-love-a-plan", result: blocked, reason: "HTTP 403 in the browser." }
  - { source: forums (Runner's World UK forum), url: "https://forums.runnersworld.co.uk/discussion/comment/10761321", result: none, reason: "Redirects to a notice that the forum is closing. No posts readable." }
  - { source: patient stories (Vestibular Disorders Association), url: "https://vestibular.org/?p=89540", result: blocked, reason: "HTTP 403 on plain fetch and in the browser." }
  - { source: patient stories (Methodist Health System vestibular rehab story), url: "https://bestcare.org/news/vestibular-rehabilitation-simple-therapy-helps-woman-vertigo-get-back-her-normal-routine", result: found, reason: "A BPPV patient quoted in her own words about symptoms, driving and recovery." }
  - { source: patient stories (Motherly first-person pelvic floor PT account), url: "https://mother.ly/pregnancy/i-tried-pelvic-floor-physical-therapy/", result: found, reason: "A mother describes postpartum symptoms, delay, referral and results in her own words." }
  - { source: market articles (Harvard Health, home knee replacement rehab), url: "https://www.health.harvard.edu/joint-replacement/no-place-like-home-for-knee-replacement-rehab", result: none, reason: "Study summary only. No patient words." }
  - { source: Q&A and People-Also-Ask, url: "https://www.google.com/search?q=in-home+physical+therapy+Summit+NJ", result: none, reason: "Google result pages are not read by this skill. Web search returned summaries, not question boxes with customer phrasing." }
entries:
  - quote: "I learned techniques in physical therapy that made my issues disappear."
    source_url: "https://www.atly.com/location/SummitPhysicalTherapyInc"
    context: "Community-member review excerpt on the atly listing for Summit Physical Therapy Inc, a Summit NJ outpatient clinic and named competitor."
    retrieved: 2026-11-26
    source_tag: competitor
    bucket: desired_outcomes
  - quote: "Paul explained everything and improved my understanding and form."
    source_url: "https://www.atly.com/location/SummitPhysicalTherapyInc"
    context: "Community-member review excerpt on the atly listing for Summit Physical Therapy Inc, praising a named therapist."
    retrieved: 2026-11-26
    source_tag: competitor
    bucket: desired_outcomes
  - quote: "I am fine, running along great and then out of nowhere it feels like I was stabbed with an icepick and I have to stop immediately."
    source_url: "https://texags.com/forums/48/topics/3171607/4"
    context: "TexAgs forum user rebag00, age 43, 3/12/21, asking a PT about a calf strain that keeps recurring on the treadmill."
    retrieved: 2026-11-26
    source_tag: market
    bucket: pains
  - quote: "RICE for 2 days, occasional anti-inflammatory in the first 48."
    source_url: "https://texags.com/forums/48/topics/3171607/4"
    context: "TexAgs forum user rebag00, 3/12/21, describing self-treatment of a recurring calf strain."
    retrieved: 2026-11-26
    source_tag: market
    bucket: tried_before
  - quote: "What can I do to get back on the horse without this happening again?"
    source_url: "https://texags.com/forums/48/topics/3171607/4"
    context: "TexAgs forum user rebag00, 3/12/21, asking how to return to running without re-injury."
    retrieved: 2026-11-26
    source_tag: market
    bucket: desired_outcomes
  - quote: "Doesn't feel like it really went all the way away, scared to start squatting again too soon."
    source_url: "https://texags.com/forums/48/topics/3171607/4"
    context: "TexAgs forum user bigtruckguy3500, 5/29/21, on an adductor strain after resting it."
    retrieved: 2026-11-26
    source_tag: market
    bucket: pains
  - quote: "The orthopedist gave me some exercises, but trying them I'm hardly doing anything more than holding something in my hand because of the lack of movement."
    source_url: "https://texags.com/forums/48/topics/3171607/4"
    context: "TexAgs forum user eric76, 4/4/21, after a hand fracture, on exercises handed out by the orthopedist."
    retrieved: 2026-11-26
    source_tag: market
    bucket: tried_before
  - quote: "If I didn’t walk with my legs kind of farther apart to steady myself, I’d walk into walls,"
    source_url: "https://bestcare.org/news/vestibular-rehabilitation-simple-therapy-helps-woman-vertigo-get-back-her-normal-routine"
    context: "Lani, 63, Clarkson, Nebraska, BPPV patient quoted in a Methodist Health System story published Aug. 10, 2023, describing her symptoms."
    retrieved: 2026-11-26
    source_tag: market
    bucket: pains
  - quote: "Bending down to pick up the dog? No. Tying my shoe? No. It impacts your life totally."
    source_url: "https://bestcare.org/news/vestibular-rehabilitation-simple-therapy-helps-woman-vertigo-get-back-her-normal-routine"
    context: "Lani, BPPV patient, on how vertigo limited daily tasks."
    retrieved: 2026-11-26
    source_tag: market
    bucket: pains
  - quote: "I could do my job without banging into walls. I could drive without having to be so careful. I could get back to my normal daily living."
    source_url: "https://bestcare.org/news/vestibular-rehabilitation-simple-therapy-helps-woman-vertigo-get-back-her-normal-routine"
    context: "Lani, BPPV patient, on the third week of vestibular rehabilitation with another provider."
    retrieved: 2026-11-26
    source_tag: market
    bucket: desired_outcomes
  - quote: "I tried to remember doing my Kegels, but after two years, my lady parts still didn’t feel fully recovered."
    source_url: "https://mother.ly/pregnancy/i-tried-pelvic-floor-physical-therapy/"
    context: "Biba Milioto, first-person Motherly article updated May 3, 2023, on postpartum recovery after her second child."
    retrieved: 2026-11-26
    source_tag: market
    bucket: tried_before
  - quote: "I was winning at caring for them, but utterly losing at taking care of myself."
    source_url: "https://mother.ly/pregnancy/i-tried-pelvic-floor-physical-therapy/"
    context: "Biba Milioto, Motherly, on why she put off pelvic floor therapy while caring for her children."
    retrieved: 2026-11-26
    source_tag: market
    bucket: objections
  - quote: "So with the vague fog of babydom behind me, I returned to the midwife I was seeing before my children were born, and she suggested I see a pelvic floor specialist."
    source_url: "https://mother.ly/pregnancy/i-tried-pelvic-floor-physical-therapy/"
    context: "Biba Milioto, Motherly, on what led her to pelvic floor therapy."
    retrieved: 2026-11-26
    source_tag: market
    bucket: triggers
  - quote: "Was this an out-in-the-open, public kind of therapy where I’d lay fully clothed on a table and do Kegels while Bon Jovi played in the background and a geriatric woman used a foam roller nearby?"
    source_url: "https://mother.ly/pregnancy/i-tried-pelvic-floor-physical-therapy/"
    context: "Biba Milioto, Motherly, on her privacy worry before the first pelvic floor session at another provider."
    retrieved: 2026-11-26
    source_tag: market
    bucket: objections
  - quote: "I have less back pain, I feel stronger, and I can exercise with a much deeper body awareness than I’ve ever felt before."
    source_url: "https://mother.ly/pregnancy/i-tried-pelvic-floor-physical-therapy/"
    context: "Biba Milioto, Motherly, on results after about six weekly pelvic floor sessions with another provider."
    retrieved: 2026-11-26
    source_tag: market
    bucket: desired_outcomes
---

# Customer words: Hollow Brook Physical Therapy

No public reviews of the client exist (fixture business). Two quotes come from a named Summit competitor. The rest are wider-market patients of other providers and never describe Hollow Brook outcomes.

## Pains
- Recurring running injury that strikes "out of nowhere" (TexAgs, market)
- Not fully healed and "scared to start squatting again too soon" (TexAgs, market)
- Vertigo: walking into walls, unable to bend down or tie a shoe (Methodist story, market)

## Desired outcomes
- Techniques that made issues disappear, a therapist who explained everything (Summit Physical Therapy listing, competitor)
- "get back on the horse without this happening again" (TexAgs, market)
- Drive and work normally again (Methodist story, market)
- Less back pain, feeling stronger after pelvic floor PT (Motherly, market)

## Tried before
- RICE and anti-inflammatories (TexAgs, market)
- Exercises from the orthopedist that could not be done (TexAgs, market)
- Kegels alone for two years (Motherly, market)

## Triggers
- Midwife referral to a pelvic floor specialist (Motherly, market)

## Objections
- Putting own care last behind the children (Motherly, market)
- Worry that therapy happens in an open, public room (Motherly, market)
