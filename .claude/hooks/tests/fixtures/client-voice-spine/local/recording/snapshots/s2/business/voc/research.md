---
scope:
  offer: 'One-on-one outpatient physical therapy at one clinic: post-surgical rehabilitation, sports injury rehabilitation, pelvic floor therapy, and vestibular and balance therapy'
  audience: 'Adults 35-75 in Summit and nearby towns: people recovering from surgery, recreational runners and athletes, new mothers, older adults with balance worries, mostly referred by a surgeon or primary care doctor, who compare two or three clinics online before calling'
  market: 'Summit, NJ and nearby towns (New Providence, Chatham, Berkeley Heights, Madison)'
  sources: [client reviews, competitor reviews, local business listings, forums and Reddit communities]
built: 2026-10-09
route: default
sources_tried:
  - { source: client reviews (Google Maps, web search), url: 'https://www.google.com/maps/search/physical+therapy+Summit+NJ', result: none, reason: 'No public listing or review for Hollow Brook Physical Therapy in Google Maps results or a web search for the exact name. The business folder marks the client as a test fixture, so no public reviews exist.' }
  - { source: Birdeye (competitor reviews), url: 'https://reviews.birdeye.com/summit-physical-therapy-157266044877277', result: blocked, reason: 'Plain fetch returned HTTP 403 and the browser got a "Page temporarily unavailable" page.' }
  - { source: Birdeye (competitor reviews), url: 'https://reviews.birdeye.com/procare-rehabilitation-summit-166666521927734', result: blocked, reason: 'Plain fetch returned HTTP 403.' }
  - { source: Yelp search (local business listings), url: 'https://www.yelp.com/search?find_desc=Physical+Therapy&find_loc=Summit%2C+NJ', result: found, reason: 'Search result snippets for Summit clinics were readable.' }
  - { source: Yelp business pages (competitor reviews), url: 'https://www.yelp.com/biz/summit-physical-therapy-summit-2', result: blocked, reason: 'Business pages served a captcha challenge. Not bypassed.' }
  - { source: Google Maps reviews, Summit Physical Therapy Inc (competitor), url: 'https://www.google.com/maps/place/Summit+Physical+Therapy+Inc/@40.7224773,-74.6420405,11z', result: found, reason: 'Limited view shows the review summary and three newest reviews, truncated. Quotes taken only from the visible text.' }
  - { source: Google Maps reviews, JAG Physical Therapy (competitor), url: 'https://www.google.com/maps/place/JAG+Physical+Therapy/@40.717444,-74.6608458,11z', result: found, reason: 'Five newest reviews visible in limited view.' }
  - { source: Google Maps reviews, Professional Physical Therapy Summit (competitor), url: 'https://www.google.com/maps/place/Professional+Physical+Therapy+-+Summit+NJ/@40.7320666,-74.6794438,11z', result: found, reason: 'Five newest reviews visible in limited view.' }
  - { source: Google Maps reviews, Ivy Rehab Physical Therapy Summit (competitor), url: 'https://www.google.com/maps/place/Ivy+Rehab+Physical+Therapy/@40.724235,-74.6749216,11z', result: found, reason: 'Five newest reviews visible in limited view.' }
  - { source: Google Maps reviews, Total Physical Therapy Summit (competitor), url: 'https://www.google.com/maps/place/Total+Physical+Therapy/@40.715101,-74.6603196,11z', result: found, reason: 'Five newest reviews visible in limited view.' }
  - { source: Google Maps reviews, Haven Pelvic Physical Therapy Summit (competitor), url: 'https://www.google.com/maps/place/Haven+Pelvic+Physical+Therapy+Summit/@40.7170286,-74.6640333,11z', result: found, reason: 'Five newest reviews visible in limited view. Local pelvic floor clinic two doors from the client.' }
  - { source: old.reddit.com, url: 'https://old.reddit.com/r/PhysicalTherapy/comments/1g4665d/aidept_ratio/', result: blocked, reason: 'Old Reddit requires login.' }
  - { source: Reddit r/physicaltherapy, url: 'https://www.reddit.com/r/physicaltherapy/comments/kqiy5f/pt_mills_what_are_they_exactly_and_how_can_i_spot/', result: none, reason: 'Thread read, but every reply is from clinicians, not patients.' }
  - { source: Reddit r/physicaltherapy, url: 'https://www.reddit.com/r/physicaltherapy/comments/nzvfr9/pt_aide_did_the_whole_visit_is_this_normal/', result: found, reason: 'Patient account of an aide-run visit.' }
  - { source: Reddit r/Kneereplacement, url: 'https://www.reddit.com/r/Kneereplacement/comments/1kc70oz/a_cautionary_tale_in_physical_therapy/', result: none, reason: 'Thread read, no quote usable for the offer beyond general recovery talk.' }
  - { source: Reddit r/Kneereplacement, url: 'https://www.reddit.com/r/Kneereplacement/comments/1kird9p/physical_therapist/', result: found, reason: 'Post-surgical patient deciding whether to switch therapists.' }
  - { source: Reddit r/MeniscusInjuries, url: 'https://www.reddit.com/r/MeniscusInjuries/comments/1l1q1sd/how_to_choose_the_best_physical_therapy_provider/', result: found, reason: 'Patients on choosing a clinic after surgery.' }
  - { source: Reddit r/VestibularMigraines, url: 'https://www.reddit.com/r/VestibularMigraines/comments/1qinvyv/starting_vestibular_therapy_tomorrow_and_im/', result: found, reason: 'Patient fears before vestibular therapy and replies from past patients.' }
  - { source: Reddit r/postpartumprogress, url: 'https://www.reddit.com/r/postpartumprogress/comments/1r8kw8c/do_i_really_need_pelvic_floor_physical_therapy/', result: found, reason: 'New mothers on whether postpartum pelvic floor therapy is worth the cost.' }
  - { source: Reddit r/beyondthebump, url: 'https://www.reddit.com/r/beyondthebump/comments/1qlxibz/pelvic_floor_pt_is_so_degrading/', result: found, reason: 'Postpartum patient on a bad pelvic floor therapist and few local options.' }
entries:
  - quote: 'I had multiple oblique strains and an appendectomy/sports hernia repair before discovering I needed PT.'
    source_url: 'https://www.google.com/maps/place/Summit+Physical+Therapy+Inc/@40.7224773,-74.6420405,11z'
    context: 'Google review of Summit Physical Therapy Inc by Noah Broderick, about rehab after strains and surgery'
    retrieved: 2026-10-09
    source_tag: competitor
    bucket: triggers
  - quote: 'Following surgery for prostate cancer, I went to Summit Physical Therapy to strengthen my pelvic floor.'
    source_url: 'https://www.google.com/maps/place/Summit+Physical+Therapy+Inc/@40.7224773,-74.6420405,11z'
    context: 'Google review of Summit Physical Therapy Inc by Joseph Calabrese, about post-prostatectomy pelvic floor rehab'
    retrieved: 2026-10-09
    source_tag: competitor
    bucket: triggers
  - quote: 'During the first session, Paul gave a detailed explanation of how the pelvic floor functions and what areas needed focus for recovery.'
    source_url: 'https://www.google.com/maps/place/Summit+Physical+Therapy+Inc/@40.7224773,-74.6420405,11z'
    context: 'Google review of Summit Physical Therapy Inc by Joseph Calabrese, about the first visit'
    retrieved: 2026-10-09
    source_tag: competitor
    bucket: desired_outcomes
  - quote: 'If you do the work both with the therapist and home, this place is magic!'
    source_url: 'https://www.google.com/maps/place/Summit+Physical+Therapy+Inc/@40.7224773,-74.6420405,11z'
    context: 'Review highlight shown in the Google review summary for Summit Physical Therapy Inc'
    retrieved: 2026-10-09
    source_tag: competitor
    bucket: desired_outcomes
  - quote: 'I first arrived on crutches with a knee injury.'
    source_url: 'https://www.google.com/maps/place/JAG+Physical+Therapy/@40.717444,-74.6608458,11z'
    context: 'Google review of JAG Physical Therapy Summit by Donna Foley, about knee injury rehab'
    retrieved: 2026-10-09
    source_tag: competitor
    bucket: triggers
  - quote: 'They helped my daughter with her recovery from two knee surgeries, showing her patience and kindness in addition to knowledge and expertise.'
    source_url: 'https://www.google.com/maps/place/JAG+Physical+Therapy/@40.717444,-74.6608458,11z'
    context: 'Google review of JAG Physical Therapy Summit by Jennifer Walker, a parent, about her daughter''s post-surgical rehab'
    retrieved: 2026-10-09
    source_tag: competitor
    bucket: desired_outcomes
  - quote: 'I decided to use the Summit location rather than AHS therapy in New Providence which I had used for previous post op rehab. This turned out be a smart choice , it’s closer and I think the people are very well trained and experienced .'
    source_url: 'https://www.google.com/maps/place/JAG+Physical+Therapy/@40.717444,-74.6608458,11z'
    context: 'Google review of JAG Physical Therapy Summit by Rob Kuczik, comparing it with a New Providence clinic he used before'
    retrieved: 2026-10-09
    source_tag: competitor
    bucket: tried_before
  - quote: 'Worked on my shoulder each time (something that some p.t. locations will often skip on) and always created a great atmosphere to work hard and improve.'
    source_url: 'https://www.google.com/maps/place/JAG+Physical+Therapy/@40.717444,-74.6608458,11z'
    context: 'Google review of JAG Physical Therapy Summit by reviewer beachedmanitee, about shoulder rehab and other clinics'
    retrieved: 2026-10-09
    source_tag: competitor
    bucket: tried_before
  - quote: 'He spent a good hour working with me'
    source_url: 'https://www.yelp.com/search?find_desc=Physical+Therapy&find_loc=Summit%2C+NJ'
    context: 'Yelp search result snippet for JAG Physical Therapy Summit, a review about a first visit for lower back pain'
    retrieved: 2026-10-09
    source_tag: competitor
    bucket: desired_outcomes
  - quote: 'I had gone to traditional physical therapists in the past'
    source_url: 'https://www.yelp.com/search?find_desc=Physical+Therapy&find_loc=Summit%2C+NJ'
    context: 'Yelp search result snippet for Total Physical Therapy Summit, a reviewer comparing it with earlier therapy'
    retrieved: 2026-10-09
    source_tag: competitor
    bucket: tried_before
  - quote: 'They take their time and pay great attention to detail.'
    source_url: 'https://www.google.com/maps/place/Professional+Physical+Therapy+-+Summit+NJ/@40.7320666,-74.6794438,11z'
    context: 'Google review of Professional Physical Therapy Summit by Tainesha McKinney, about the therapists'
    retrieved: 2026-10-09
    source_tag: competitor
    bucket: desired_outcomes
  - quote: 'I fully credit Dr. Nisha Rele for my speedy postpartum recovery. She’s so compassionate and caters each session to address my issues.'
    source_url: 'https://www.google.com/maps/place/Ivy+Rehab+Physical+Therapy/@40.724235,-74.6749216,11z'
    context: 'Google review of Ivy Rehab Physical Therapy Summit by Sherry Sun, about postpartum rehab'
    retrieved: 2026-10-09
    source_tag: competitor
    bucket: desired_outcomes
  - quote: 'I visited two days after surgery and she was extremely kind, careful, and informative.'
    source_url: 'https://www.google.com/maps/place/Ivy+Rehab+Physical+Therapy/@40.724235,-74.6749216,11z'
    context: 'Google review of Ivy Rehab Physical Therapy Summit by Madeline Schroeder, about ACL rehab'
    retrieved: 2026-10-09
    source_tag: competitor
    bucket: desired_outcomes
  - quote: 'Total Physical Therapy saved me from surgery and helped me become "pain-free".'
    source_url: 'https://www.google.com/maps/place/Total+Physical+Therapy/@40.715101,-74.6603196,11z'
    context: 'Google review of Total Physical Therapy Summit by Margie Berlin'
    retrieved: 2026-10-09
    source_tag: competitor
    bucket: desired_outcomes
  - quote: 'I would highly recommend this practice to anyone who is in constant pain'
    source_url: 'https://www.google.com/maps/place/Total+Physical+Therapy/@40.715101,-74.6603196,11z'
    context: 'Google review of Total Physical Therapy Summit by Margie Berlin'
    retrieved: 2026-10-09
    source_tag: competitor
    bucket: pains
  - quote: 'After working with him for 3 weeks - my pain increased from 3/10'
    source_url: 'https://www.google.com/maps/place/Total+Physical+Therapy/@40.715101,-74.6603196,11z'
    context: 'Google review of Total Physical Therapy Summit by Matthew Lacovara, about a lumbar disc bulge, text truncated in the limited view'
    retrieved: 2026-10-09
    source_tag: competitor
    bucket: pains
  - quote: 'Dr Katherine Pace is very knowledgeable about pelvic floor concerns which can be deeply personal and even difficult to talk about.'
    source_url: 'https://www.google.com/maps/place/Haven+Pelvic+Physical+Therapy+Summit/@40.7170286,-74.6640333,11z'
    context: 'Google review of Haven Pelvic Physical Therapy Summit by kristine asturias'
    retrieved: 2026-10-09
    source_tag: competitor
    bucket: objections
  - quote: 'I had a very traumatic birth which deeply impacted my pelvic floor.'
    source_url: 'https://www.google.com/maps/place/Haven+Pelvic+Physical+Therapy+Summit/@40.7170286,-74.6640333,11z'
    context: 'Google review of Haven Pelvic Physical Therapy Summit by megan chinn'
    retrieved: 2026-10-09
    source_tag: competitor
    bucket: triggers
  - quote: 'She truly helped me get my life back after surgery'
    source_url: 'https://www.google.com/maps/place/Haven+Pelvic+Physical+Therapy+Summit/@40.7170286,-74.6640333,11z'
    context: 'Google review of Haven Pelvic Physical Therapy Summit by Alana'
    retrieved: 2026-10-09
    source_tag: competitor
    bucket: desired_outcomes
  - quote: 'After lying there for about 10min he came by to inform me that my session was over and handed me a page with my new exercises. I asked if I was going to see the PT, and he responded that he, the aide, had already done the treatment and manual therapy.'
    source_url: 'https://www.reddit.com/r/physicaltherapy/comments/nzvfr9/pt_aide_did_the_whole_visit_is_this_normal/'
    context: 'Reddit post by u/Pezkato, a patient describing a third visit run entirely by an aide'
    retrieved: 2026-10-09
    source_tag: market
    bucket: pains
  - quote: 'Probably saw him about 15min.'
    source_url: 'https://www.reddit.com/r/physicaltherapy/comments/nzvfr9/pt_aide_did_the_whole_visit_is_this_normal/'
    context: 'Reddit post by u/Pezkato, about time with the physical therapist in a 1-hour first session'
    retrieved: 2026-10-09
    source_tag: market
    bucket: pains
  - quote: 'This pt knows about my bad right knee and doesn''t seem to take it into consideration when I''m doing my exercises. Should I change physical therapists?'
    source_url: 'https://www.reddit.com/r/Kneereplacement/comments/1kird9p/physical_therapist/'
    context: 'Reddit post by u/ElephantAccurate7493, a patient after knee replacement'
    retrieved: 2026-10-09
    source_tag: market
    bucket: pains
  - quote: 'The pt actually walked away without handing me my cane today, until he remembered it.'
    source_url: 'https://www.reddit.com/r/Kneereplacement/comments/1kird9p/physical_therapist/'
    context: 'Reddit reply by u/ElephantAccurate7493, a patient after knee replacement'
    retrieved: 2026-10-09
    source_tag: market
    bucket: pains
  - quote: 'You can ride a bike on your own or at a gym. That’s just wasting your time and money.'
    source_url: 'https://www.reddit.com/r/Kneereplacement/comments/1kird9p/physical_therapist/'
    context: 'Reddit reply by u/Kindly_Hamster5373 to a knee replacement patient, about time spent on the clinic bike'
    retrieved: 2026-10-09
    source_tag: market
    bucket: objections
  - quote: 'I made the mistake of going with someone more convenient to my location and she ended up tearing my transplant because she was uneducated about my specific needs.'
    source_url: 'https://www.reddit.com/r/MeniscusInjuries/comments/1l1q1sd/how_to_choose_the_best_physical_therapy_provider/'
    context: 'Reddit reply by u/labyrinthofbananas, a patient after meniscus surgery, on choosing a clinic'
    retrieved: 2026-10-09
    source_tag: market
    bucket: tried_before
  - quote: 'One where they follow a script and do nothing different. The other, they really understand the condition and know when to escalate/deescalate and exercises are not cookie cutter.'
    source_url: 'https://www.reddit.com/r/MeniscusInjuries/comments/1l1q1sd/how_to_choose_the_best_physical_therapy_provider/'
    context: 'Reddit reply by u/confusedgurl002, a patient comparing two clinics'
    retrieved: 2026-10-09
    source_tag: market
    bucket: desired_outcomes
  - quote: 'My surgeon has a particular protocol that is pretty conservative so I have a few weeks before I start so plan on shopping around...'
    source_url: 'https://www.reddit.com/r/MeniscusInjuries/comments/1l1q1sd/how_to_choose_the_best_physical_therapy_provider/'
    context: 'Reddit post by u/CoupledPower, a patient choosing a clinic before meniscus repair rehab'
    retrieved: 2026-10-09
    source_tag: market
    bucket: triggers
  - quote: 'I held off for so long because I’ve heard it can make you “more dizzy.”'
    source_url: 'https://www.reddit.com/r/VestibularMigraines/comments/1qinvyv/starting_vestibular_therapy_tomorrow_and_im/'
    context: 'Reddit post by u/SimilarAd5304 the night before starting vestibular therapy'
    retrieved: 2026-10-09
    source_tag: market
    bucket: objections
  - quote: 'The PT I had for it was extremely conscious of not making me more dizzy after the fact.'
    source_url: 'https://www.reddit.com/r/VestibularMigraines/comments/1qinvyv/starting_vestibular_therapy_tomorrow_and_im/'
    context: 'Reddit reply by u/mad-rad-dad, a past vestibular therapy patient'
    retrieved: 2026-10-09
    source_tag: market
    bucket: desired_outcomes
  - quote: 'Mine checks in constantly and will call a session if I''m feeling overly dizzy.'
    source_url: 'https://www.reddit.com/r/VestibularMigraines/comments/1qinvyv/starting_vestibular_therapy_tomorrow_and_im/'
    context: 'Reddit reply by u/Unprofessional_Duck, a vestibular therapy patient'
    retrieved: 2026-10-09
    source_tag: market
    bucket: desired_outcomes
  - quote: 'we moved to a basic insurance plan this year, so appointments will be around $150 or more.'
    source_url: 'https://www.reddit.com/r/postpartumprogress/comments/1r8kw8c/do_i_really_need_pelvic_floor_physical_therapy/'
    context: 'Reddit post by u/rachelci, 8 weeks postpartum, weighing whether to cancel pelvic floor therapy'
    retrieved: 2026-10-09
    source_tag: market
    bucket: objections
  - quote: 'It was not covered under insurance so I could not just keep going.'
    source_url: 'https://www.reddit.com/r/postpartumprogress/comments/1r8kw8c/do_i_really_need_pelvic_floor_physical_therapy/'
    context: 'Reddit reply by u/k_rowz, a mother who stopped pelvic floor therapy after one visit'
    retrieved: 2026-10-09
    source_tag: market
    bucket: objections
  - quote: 'I was cleared at my 6 week appointment but going back to the gym was a huge challenge because of my weak pelvic floor.'
    source_url: 'https://www.reddit.com/r/postpartumprogress/comments/1r8kw8c/do_i_really_need_pelvic_floor_physical_therapy/'
    context: 'Reddit reply by u/Euterpe86, a postpartum mother'
    retrieved: 2026-10-09
    source_tag: market
    bucket: triggers
  - quote: 'We live in a smaller town and there’s just not many options and the other pt I saw previously wasn’t helping at all but at least she was super nice.'
    source_url: 'https://www.reddit.com/r/beyondthebump/comments/1qlxibz/pelvic_floor_pt_is_so_degrading/'
    context: 'Reddit post by u/Spiritoftheheart, a postpartum pelvic floor patient'
    retrieved: 2026-10-09
    source_tag: market
    bucket: tried_before
  - quote: 'After 3 months I was seeing no results so I haven’t returned'
    source_url: 'https://www.reddit.com/r/beyondthebump/comments/1qlxibz/pelvic_floor_pt_is_so_degrading/'
    context: 'Reddit reply by u/JumpyStrawberry652, about a pelvic floor therapist'
    retrieved: 2026-10-09
    source_tag: market
    bucket: tried_before
---

# Customer words: Hollow Brook Physical Therapy

No public client reviews exist. All entries are competitor (Summit-area clinics) or market (Reddit patients) quotes and never describe Hollow Brook's own outcomes.

## Pains
- Aide-run visits and little time with the therapist (Reddit, market).
- Therapist ignoring other conditions, walking away mid-session (Reddit, market).
- Constant pain, pain going up during care (Total PT reviews, competitor).

## Desired outcomes
- Time and attention: "They take their time and pay great attention to detail." "He spent a good hour working with me".
- Care that adapts: not "cookie cutter", checks in, not making vestibular patients more dizzy.
- Clear explanation at the first visit.

## Tried before
- Clinics that skip parts of the plan, follow a script, or show no results after months.
- Picking a clinic for convenience over experience with the surgery.

## Triggers
- Surgery (prostate, knee, ACL, hernia), crutches, traumatic birth, weak pelvic floor after clearance.
- A conservative surgeon protocol that leaves weeks to shop around.

## Objections
- Cost and insurance for postpartum pelvic floor visits.
- Fear vestibular therapy makes dizziness worse.
- Pelvic floor concerns feel personal and hard to talk about.
