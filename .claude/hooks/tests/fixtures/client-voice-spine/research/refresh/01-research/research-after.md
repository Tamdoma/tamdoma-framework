---
scope:
  offer: "Pelvic floor therapy only, at one clinic patients visit in person (the other services ended 2026-10-01): postpartum recovery, incontinence, pelvic pain and post-prostatectomy recovery, one-on-one with a licensed physical therapist for the full hour"
  audience: "Adults 35-75 in Summit and nearby towns: people recovering from surgery, recreational runners and athletes, new mothers, older adults with balance worries, mostly referred by a surgeon or primary care doctor and comparing two or three clinics online"
  market: "Summit, NJ and nearby towns (New Providence, Chatham, Berkeley Heights, Madison)"
  sources: [client reviews, competitor reviews, forums and communities, Reddit, Q&A and People-Also-Ask, local business listings, neighborhood and city communities]
built: "2026-10-09"
route: default
sources_tried:
  - { source: "client reviews (Hollow Brook Physical Therapy, Summit NJ)", url: "https://www.google.com/search?q=%22Hollow+Brook+Physical+Therapy%22+Summit+NJ+reviews", result: none, reason: "No public listing or review page exists for the clinic. The business folder marks it as a test fixture." }
  - { source: "Google Maps reviews, Haven Pelvic Physical Therapy Summit", url: "https://www.google.com/maps/place/?q=place_id:ChIJ2fVqYQCvw4kRxr7bFT9-8zw", result: found, reason: "Local pelvic-floor-only competitor. Review summary and three recent reviews visible in the limited view. Truncated sentences were not used." }
  - { source: "Google Maps reviews, Summit Physical Therapy Inc", url: "https://www.google.com/maps/place/?q=place_id:ChIJJ1q8z7Kvw4kRbgfzOzdGQ7I", result: found, reason: "One visible review is about pelvic floor rehab after prostate surgery. Other visible reviews are about non-pelvic rehab and are out of scope." }
  - { source: "Google Maps reviews, Ivy Rehab Physical Therapy Summit", url: "https://www.google.com/maps/place/?q=place_id:ChIJycBUTwuvw4kRHykOvY9L2tg", result: found, reason: "One visible review is about postpartum pelvic floor recovery. A second pelvic floor review was truncated mid-sentence and not used." }
  - { source: "Mayo Clinic Connect, Pelvic Floor muscle training post-prostatectomy thread", url: "https://connect.mayoclinic.org/discussion/pelvic-floor-muscle-training-post-prostratectomy/", result: found, reason: "Plain HTTP returned 403, read through the browser connector. Patient posts about incontinence after prostatectomy and pelvic floor PT." }
  - { source: "Mayo Clinic Connect, reply thread on finding a pelvic floor PT after prostatectomy", url: "https://connect.mayoclinic.org/comment/1578433/replies/", result: found, reason: "Read through the browser connector. Patient asking for a pelvic floor PT and one patient reply." }
  - { source: "Reddit r/PelvicFloor, postpartum PT for 5 months thread", url: "https://www.reddit.com/r/PelvicFloor/comments/1gn1aee/postpartum_pelvic_floor_issues_pt_for_5_months_and/", result: found, reason: "Postpartum patient and replies about slow progress in pelvic floor PT." }
  - { source: "Reddit r/PelvicFloor, how long does pelvic floor PT take thread", url: "https://www.reddit.com/r/PelvicFloor/comments/17j6j8n/how_long_does_it_take_for_pelvic_floor_pt_to/", result: found, reason: "Patient post and replies about pain and time to results." }
  - { source: "Reddit r/PelvicFloor, emotional response to pelvic floor PT thread", url: "https://www.reddit.com/r/PelvicFloor/comments/1e536b4/emotional_response_to_pelvic_floor_pt/", result: found, reason: "Patient post and replies about trauma and emotions during pelvic floor PT." }
  - { source: "Motherly, first-person postpartum pelvic floor PT article", url: "https://mother.ly/pregnancy/i-tried-pelvic-floor-physical-therapy/", result: found, reason: "First-person account of postpartum pelvic floor therapy. Quotes checked against the fetched page text." }
  - { source: "Q&A and People-Also-Ask (web search for postpartum pelvic floor PT worth it)", url: "https://www.google.com/search?q=pelvic+floor+physical+therapy+postpartum+worth+it+experience", result: none, reason: "The search tool returns only summaries, not source text. The patient sources it pointed to were read directly above." }
  - { source: "Yelp search, physical therapy Summit NJ", url: "https://www.yelp.com/search?find_desc=Physical+Therapy&find_loc=Summit%2C+NJ", result: blocked, reason: "HTTP 403 Forbidden on plain fetch in an earlier run on the same day. Not retried." }
  - { source: "neighborhood and city communities (web search for PT recommendations in Summit, Chatham, New Providence, Madison)", url: "https://www.google.com/search?q=reddit+physical+therapist+recommendation+Summit+OR+Chatham+OR+%22New+Providence%22+OR+Madison+NJ", result: none, reason: "Earlier run on the same day returned only directories and job postings, no community threads." }
entries:
  - quote: "Her guidance gave us confidence going into labor and delivery."
    source_url: "https://www.google.com/maps/place/?q=place_id:ChIJ2fVqYQCvw4kRxr7bFT9-8zw"
    context: "Google review summary snippet for Haven Pelvic Physical Therapy, Summit NJ, pregnancy care"
    retrieved: "2026-10-09"
    source_tag: competitor
    bucket: desired_outcomes
  - quote: "You feel heard, cared for, and truly guided toward real results."
    source_url: "https://www.google.com/maps/place/?q=place_id:ChIJ2fVqYQCvw4kRxr7bFT9-8zw"
    context: "Google review summary snippet for Haven Pelvic Physical Therapy, Summit NJ"
    retrieved: "2026-10-09"
    source_tag: competitor
    bucket: desired_outcomes
  - quote: "She has been so patient helping me understand what’s causing my pelvic floor issues and healing the diastases recti I have from pregnancy."
    source_url: "https://www.google.com/maps/place/?q=place_id:ChIJ2fVqYQCvw4kRxr7bFT9-8zw"
    context: "Google review by Reed B of Haven Pelvic Physical Therapy, Summit NJ, postpartum patient"
    retrieved: "2026-10-09"
    source_tag: competitor
    bucket: desired_outcomes
  - quote: "I had a very traumatic birth which deeply impacted my pelvic floor."
    source_url: "https://www.google.com/maps/place/?q=place_id:ChIJ2fVqYQCvw4kRxr7bFT9-8zw"
    context: "Google review by megan chinn of Haven Pelvic Physical Therapy, Summit NJ"
    retrieved: "2026-10-09"
    source_tag: competitor
    bucket: pains
  - quote: "She listened with compassion and kindness."
    source_url: "https://www.google.com/maps/place/?q=place_id:ChIJ2fVqYQCvw4kRxr7bFT9-8zw"
    context: "Google review by megan chinn of Haven Pelvic Physical Therapy, Summit NJ, after a traumatic birth"
    retrieved: "2026-10-09"
    source_tag: competitor
    bucket: desired_outcomes
  - quote: "Dr Katherine Pace is very knowledgeable about pelvic floor concerns which can be deeply personal and even difficult to talk about."
    source_url: "https://www.google.com/maps/place/?q=place_id:ChIJ2fVqYQCvw4kRxr7bFT9-8zw"
    context: "Google review by kristine asturias of Haven Pelvic Physical Therapy, Summit NJ"
    retrieved: "2026-10-09"
    source_tag: competitor
    bucket: objections
  - quote: "She and her team created a safe, supportive environment that put me completely at ease."
    source_url: "https://www.google.com/maps/place/?q=place_id:ChIJ2fVqYQCvw4kRxr7bFT9-8zw"
    context: "Google review by kristine asturias of Haven Pelvic Physical Therapy, Summit NJ"
    retrieved: "2026-10-09"
    source_tag: competitor
    bucket: desired_outcomes
  - quote: "Following surgery for prostate cancer, I went to Summit Physical Therapy to strengthen my pelvic floor."
    source_url: "https://www.google.com/maps/place/?q=place_id:ChIJJ1q8z7Kvw4kRbgfzOzdGQ7I"
    context: "Google review by Joseph Calabrese of Summit Physical Therapy Inc, post-prostatectomy pelvic floor rehab"
    retrieved: "2026-10-09"
    source_tag: competitor
    bucket: triggers
  - quote: "During the first session, Paul gave a detailed explanation of how the pelvic floor functions and what areas needed focus for recovery."
    source_url: "https://www.google.com/maps/place/?q=place_id:ChIJJ1q8z7Kvw4kRbgfzOzdGQ7I"
    context: "Google review by Joseph Calabrese of Summit Physical Therapy Inc, about the first pelvic floor visit"
    retrieved: "2026-10-09"
    source_tag: competitor
    bucket: desired_outcomes
  - quote: "I fully credit Dr. Nisha Rele for my speedy postpartum recovery."
    source_url: "https://www.google.com/maps/place/?q=place_id:ChIJycBUTwuvw4kRHykOvY9L2tg"
    context: "Google review by Sherry Sun of Ivy Rehab Physical Therapy, Summit NJ, postpartum recovery"
    retrieved: "2026-10-09"
    source_tag: competitor
    bucket: desired_outcomes
  - quote: "She’s so compassionate and caters each session to address my issues."
    source_url: "https://www.google.com/maps/place/?q=place_id:ChIJycBUTwuvw4kRHykOvY9L2tg"
    context: "Google review by Sherry Sun of Ivy Rehab Physical Therapy, Summit NJ, postpartum recovery"
    retrieved: "2026-10-09"
    source_tag: competitor
    bucket: desired_outcomes
  - quote: "I hate incontinence and have been spending some time researching treatment"
    source_url: "https://connect.mayoclinic.org/discussion/pelvic-floor-muscle-training-post-prostratectomy/"
    context: "Mayo Clinic Connect member edinmaryland, opening post after prostatectomy"
    retrieved: "2026-10-09"
    source_tag: market
    bucket: triggers
  - quote: "My PT who specializes in Pelvic Floor muscle therapy told me to slow down, get my technique right, besides learning to activate and strengthen it is equally important to learn to relax and de-activate."
    source_url: "https://connect.mayoclinic.org/discussion/pelvic-floor-muscle-training-post-prostratectomy/"
    context: "Mayo Clinic Connect member edinmaryland, on advice from a pelvic floor PT"
    retrieved: "2026-10-09"
    source_tag: market
    bucket: desired_outcomes
  - quote: "I also have stress incontinence so getting up sometimes just walking causes leakage."
    source_url: "https://connect.mayoclinic.org/discussion/pelvic-floor-muscle-training-post-prostratectomy/"
    context: "Mayo Clinic Connect member edinmaryland, over 70, weeks after robotic prostatectomy"
    retrieved: "2026-10-09"
    source_tag: market
    bucket: pains
  - quote: "Prior to surgery, I was climbing on roofs, going for two hour walks, riding an exercise bike every day,playing with lots of grandchildren, working fie days a week now I am just trying to get back to something like my old normal"
    source_url: "https://connect.mayoclinic.org/discussion/pelvic-floor-muscle-training-post-prostratectomy/"
    context: "Mayo Clinic Connect member edinmaryland, on life after prostatectomy"
    retrieved: "2026-10-09"
    source_tag: market
    bucket: desired_outcomes
  - quote: "in terms of Kegels I love going to a specialist and getting very good expert care ."
    source_url: "https://connect.mayoclinic.org/discussion/pelvic-floor-muscle-training-post-prostratectomy/"
    context: "Mayo Clinic Connect member edinmaryland, 71, replying to a man two weeks after prostatectomy"
    retrieved: "2026-10-09"
    source_tag: market
    bucket: desired_outcomes
  - quote: "I am paying out of pocket for this but I hate incontinence so much."
    source_url: "https://connect.mayoclinic.org/discussion/pelvic-floor-muscle-training-post-prostratectomy/"
    context: "Mayo Clinic Connect member edinmaryland, on paying for a pelvic floor specialist"
    retrieved: "2026-10-09"
    source_tag: market
    bucket: objections
  - quote: "I am disturbed with the incontinence."
    source_url: "https://connect.mayoclinic.org/discussion/pelvic-floor-muscle-training-post-prostratectomy/"
    context: "Mayo Clinic Connect member frankjohnson1, two weeks after prostate removal"
    retrieved: "2026-10-09"
    source_tag: market
    bucket: pains
  - quote: "Im not sure how I could be doing the exercises wrong."
    source_url: "https://connect.mayoclinic.org/discussion/pelvic-floor-muscle-training-post-prostratectomy/"
    context: "Mayo Clinic Connect member frankjohnson1, doing Kegels on his own after prostatectomy"
    retrieved: "2026-10-09"
    source_tag: market
    bucket: tried_before
  - quote: "I’ve been to 2 therapists who basically prescribed kegels."
    source_url: "https://connect.mayoclinic.org/comment/1578433/replies/"
    context: "Mayo Clinic Connect member geno2853, incontinence after prostatectomy and radiation"
    retrieved: "2026-10-09"
    source_tag: market
    bucket: tried_before
  - quote: "My incontinence is getting worse."
    source_url: "https://connect.mayoclinic.org/comment/1578433/replies/"
    context: "Mayo Clinic Connect member geno2853, looking for an experienced pelvic floor PT"
    retrieved: "2026-10-09"
    source_tag: market
    bucket: triggers
  - quote: "Several of the therapists do pelvic floor training, most do not treat men, but some do."
    source_url: "https://connect.mayoclinic.org/comment/1578433/replies/"
    context: "Mayo Clinic Connect member jeff1963, on finding a pelvic floor PT who treats men"
    retrieved: "2026-10-09"
    source_tag: market
    bucket: objections
  - quote: "I'm almost 9 months PP and even though some things seem to be improving, intercourse is not."
    source_url: "https://www.reddit.com/r/PelvicFloor/comments/1gn1aee/postpartum_pelvic_floor_issues_pt_for_5_months_and/"
    context: "Reddit r/PelvicFloor poster IMadeItNiceMF, five months into postpartum pelvic floor PT"
    retrieved: "2026-10-09"
    source_tag: market
    bucket: pains
  - quote: "It was a long long long journey that I didn’t think would ever get better!!"
    source_url: "https://www.reddit.com/r/PelvicFloor/comments/1gn1aee/postpartum_pelvic_floor_issues_pt_for_5_months_and/"
    context: "Reddit r/PelvicFloor commenter beebop902, 17 months postpartum, after a year of PT"
    retrieved: "2026-10-09"
    source_tag: market
    bucket: pains
  - quote: "I've had some relief but I'm getting frustrated..."
    source_url: "https://www.reddit.com/r/PelvicFloor/comments/17j6j8n/how_long_does_it_take_for_pelvic_floor_pt_to/"
    context: "Reddit r/PelvicFloor poster mimsyyy21, after 3 pelvic floor PT sessions"
    retrieved: "2026-10-09"
    source_tag: market
    bucket: objections
  - quote: "I still can't have sex without being in pain the next day."
    source_url: "https://www.reddit.com/r/PelvicFloor/comments/17j6j8n/how_long_does_it_take_for_pelvic_floor_pt_to/"
    context: "Reddit r/PelvicFloor poster mimsyyy21, pelvic pain"
    retrieved: "2026-10-09"
    source_tag: market
    bucket: pains
  - quote: "It's not an immediate fix, but we didn't get these problems overnight."
    source_url: "https://www.reddit.com/r/PelvicFloor/comments/17j6j8n/how_long_does_it_take_for_pelvic_floor_pt_to/"
    context: "Reddit r/PelvicFloor commenter GeodeLX, M60, on how long pelvic floor PT took for him"
    retrieved: "2026-10-09"
    source_tag: market
    bucket: objections
  - quote: "a lot of the breathing exercises and such are still bringing up a lot of painful emotion for me."
    source_url: "https://www.reddit.com/r/PelvicFloor/comments/1e536b4/emotional_response_to_pelvic_floor_pt/"
    context: "Reddit r/PelvicFloor poster Ope_85311, new to pelvic floor PT for a hypertonic pelvic floor"
    retrieved: "2026-10-09"
    source_tag: market
    bucket: pains
  - quote: "I don't want to trauma dump on them but I also feel like this might be important information for them to have?"
    source_url: "https://www.reddit.com/r/PelvicFloor/comments/1e536b4/emotional_response_to_pelvic_floor_pt/"
    context: "Reddit r/PelvicFloor poster Ope_85311, on whether to tell the PT"
    retrieved: "2026-10-09"
    source_tag: market
    bucket: objections
  - quote: "I told my PT and she is very trauma informed and will check in with me on how I am feeling emotionally."
    source_url: "https://www.reddit.com/r/PelvicFloor/comments/1e536b4/emotional_response_to_pelvic_floor_pt/"
    context: "Reddit r/PelvicFloor commenter Plus-Philosopher713, a fellow patient"
    retrieved: "2026-10-09"
    source_tag: market
    bucket: desired_outcomes
  - quote: "I tried to remember doing my Kegels, but after two years, my lady parts still didn’t feel fully recovered."
    source_url: "https://mother.ly/pregnancy/i-tried-pelvic-floor-physical-therapy/"
    context: "Biba Milioto, first-person Motherly article, after her second child"
    retrieved: "2026-10-09"
    source_tag: market
    bucket: tried_before
  - quote: "I was winning at caring for them, but utterly losing at taking care of myself."
    source_url: "https://mother.ly/pregnancy/i-tried-pelvic-floor-physical-therapy/"
    context: "Biba Milioto, first-person Motherly article, on delaying postpartum care"
    retrieved: "2026-10-09"
    source_tag: market
    bucket: pains
  - quote: "As I entered the office of the therapist I ended up choosing, I realized that I had absolutely no idea what to expect."
    source_url: "https://mother.ly/pregnancy/i-tried-pelvic-floor-physical-therapy/"
    context: "Biba Milioto, first-person Motherly article, first pelvic floor visit"
    retrieved: "2026-10-09"
    source_tag: market
    bucket: objections
  - quote: "Was this an out-in-the-open, public kind of therapy where I’d lay fully clothed on a table and do Kegels while Bon Jovi played in the background and a geriatric woman used a foam roller nearby?"
    source_url: "https://mother.ly/pregnancy/i-tried-pelvic-floor-physical-therapy/"
    context: "Biba Milioto, first-person Motherly article, worry before the first pelvic floor visit"
    retrieved: "2026-10-09"
    source_tag: market
    bucket: objections
  - quote: "I have less back pain, I feel stronger, and I can exercise with a much deeper body awareness than I’ve ever felt before."
    source_url: "https://mother.ly/pregnancy/i-tried-pelvic-floor-physical-therapy/"
    context: "Biba Milioto, first-person Motherly article, result after about 6 weekly sessions"
    retrieved: "2026-10-09"
    source_tag: market
    bucket: desired_outcomes
---

Customer quotes for Hollow Brook Physical Therapy, refreshed for the pelvic-floor-only offer. No client reviews exist, so every quote is tagged `competitor` (local Summit clinics) or `market` (patient forums and first-person accounts). None of them describes Hollow Brook's own outcomes.
