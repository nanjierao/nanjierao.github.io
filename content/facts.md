# facts.md — source of truth for site content

Compiled 24 Oct 2026 from Jimmy's CVs (Sept–Oct 2026), his research statement (Sept 2026),
his Google Scholar profile, and the old site (cise.ufl.edu/~nr0); updated the same night with
status-line options (§2), TL;DR drafts (§6), "hardest bug" notes (§7), and §16; updated 27 Oct
for the public repository (site URL, DTRUE coauthor, general wording). This repository is
public: everything here is public too. Anything not in this file
is unknown: write `TODO(jimmy): …` instead of guessing. Lines marked **VERIFY** must be
checked by Jimmy against the final dissertation before they appear on the site.

---

## 1. Identity

- Display name: **Nanjie (Jimmy) Rao**. Since Jimmy's word of Dec 17, 2026 (D117), the primary
  display heading takes the post-nominal credential: **Nanjie (Jimmy) Rao, Ph.D.**, on the home
  page's name, /cv's name line, /about's opening line, and every page's `<title>`, Open Graph
  title and site name, and the RSS feed's title. Never "Dr." before the name. Running text may
  still say "Nanjie (Jimmy) Rao"; the site header keeps the short name, so it fits one row at
  320 px.
- Scholarly name (matches Google Scholar and papers): **Nanjie Rao** (one 2020 CHI paper lists "N. J. Rao")
- Chinese name: 饶楠杰 (beside the English name on the homepage, /about and /cv: D64, proposed
  Nov 16, 2026; also for the future /zh pages). Pinyin and an English respelling for "how to say
  it": `TODO(jimmy)`.
- Pronouns: he/him
- Location (public, city level only): Gainesville, Florida
- Public contact: raon@ufl.edu (Jimmy, Nov 24, 2026; D70). It is the one email address the site
  shows: the intro strip, /about, /cv, /privacy, the footer and the JSON-LD `Person`. The Q&A
  answer `contact` in content/qa-library.yaml gives it too, and /ask shows it (since Dec 11, 2026;
  D113).
  Don't reuse the old site's mailto link; it pointed to someone else.
- Website: https://nanjierao.github.io (repository `nanjierao/nanjierao.github.io`, owned by the
  GitHub organization `nanjierao`).

## 2. Current status (keep exactly this until Jimmy updates it)

- Ph.D., Human-Centered Computing, University of Florida, December 2026 (Jimmy, Dec 15, 2026)
  (Dept. of Computer & Information Science & Engineering, Herbert Wertheim College of Engineering)
- Embodied Learning & Experience (ELX) Lab, advised by Dr. Sharon Lynn Chu
- Defended October 2026 (Jimmy, Nov 16, 2026; D65); commencement completed Friday,
  **December 11, 2026** (Jimmy, Dec 15, 2026)
- Wording: the bracketed status after "Ph.D." (Jimmy, Nov 16, 2026; D65) ended when the degree
  was conferred (Jimmy, Dec 15, 2026); the line is now the degree itself. Since Dec 17, 2026 the
  display heading is "Nanjie (Jimmy) Rao, Ph.D." (§1, D117), never with "Dr.".
- Job-market status (Jimmy, Dec 17, 2026; D117; "data science" added Dec 18, 2026, D118), to
  match his December 2026 resumes: open to research, applied science, data science, and AI
  engineering roles. His work-authorization line, word for word: "U.S. work authorized · No visa
  sponsorship required · Open to relocation". The home
  page's status line, the top of /cv and /ask's answer `availability` show these, and nothing
  else about a job search: no applications, interviews, offers, employers, places or dates, and
  nothing more about immigration (§15).

Status line for the intro strip (Jimmy, Dec 17, 2026; D117; Dec 18, 2026; D118): under the
degree line, word for word, with the lab and advisor, the job-market status above: "Open to
research, applied science, data science, and AI engineering roles · U.S. work authorized · No visa
sponsorship required · Open to relocation". (Earlier on Dec 17 the session had picked "Now building spatial AI interfaces and
local-first, human-in-the-loop research tools" at his request; his second message the same day
replaced it. His line in §3 stays on /about only.)

Earlier DRAFT options, not used (none ships unless Jimmy picks one):
1. "Open to postdoctoral and research roles in HCI and AI for learning, in academia and industry."
2. "Open to research, teaching, and learning-technology roles in academia and industry."
3. (outside review) "Open to Postdoctoral, Research Scientist, and Faculty opportunities."
Whatever he picks: roles and fields only; no locations, dates, or employer names.

## 3. Positioning (chosen, D82) and bios (DRAFT)

Chosen (Jimmy, Nov 29, 2026; D82): option 2 as a statement, "I study where an AI's knowledge of a
person should come from, and how anyone can check it." It is the home page's description. Since
D109 (Jimmy, Dec 9, 2026) it is the intro strip's core claim, on the home page's first screen, and
/scenes/ keeps it under the scenes' heading ("How AI learns about people and places", kept); from
D82 to D109 it sat under that heading on the home page. Since Dec 15, 2026 /about opens with it
too, after the name.

What I'm building next (Jimmy, Dec 15, 2026), his own line, word for word, for /about only (not a
draft; `tests/unit/content.test.ts` pins it):
"Now I'm building local-first tools for auditing how people and AI assistants work together over
time, spatial AI interfaces (LociVision), and human-in-the-loop qualitative research workflows."
Its first words were "Right now" until Jimmy shortened them on Dec 17, 2026, so that they do not
repeat the label.

The bios below are still drafts.

1. "I study what AI systems can know about a person — by asking, or by reading the records
   people already produce — how well grounded those inferences are, and what they cost in privacy."
2. "Where should an AI's knowledge of you come from, and how would anyone check it?"
3. Industry-facing: "HCI researcher and builder: LLM pipelines, sensing, and XR systems,
   evaluated like measurement instruments."
4. Dissertation-aligned: "An AI tutor teaches from what reaches it about a student. I study where
   that information should come from — asking, teaching, or the records students already produce."
5. (outside review, reworded) "I study where an AI tutor should get what it knows about a
   student's interests — asking, or the records students already produce — and check how much of
   what models then say is grounded in the student's own data."

Short bio (≈50 words, DRAFT):
> Nanjie (Jimmy) Rao is a human-computer interaction researcher at the University of Florida.
> He studies what AI systems can learn about people from what they say and what they do, how
> well grounded those inferences are, and what they cost in privacy. He earned his Ph.D. in
> Human-Centered Computing in December 2026.

Long bio (≈150 words, DRAFT):
> Nanjie (Jimmy) Rao is a human-computer interaction researcher who builds and evaluates AI
> systems that adapt to people. His dissertation at the University of Florida compares where an
> AI tutor's knowledge of a student should come from — asking the student, or reading records the
> student already produces, such as browsing history and social-media posts — and audits how much
> of what the models then say about students is actually supported by the students' own data.
> He applies the same methods to civic AI, with a crowd-sourced urban digital twin for hurricane
> flooding in Jacksonville. Before HCI he trained in electrical engineering, and he still builds
> hardware: a sensor-tracked puppet storytelling system for classrooms, AR smart-glasses apps, and
> the on-site build of a humanoid telepresence robot that reached the ANA Avatar XPRIZE
> semifinals. At UF he led data-structures discussion sections.

## 4. Education

- Ph.D., Human-Centered Computing — University of Florida, Aug 2018 – Dec 2026. Degree
  conferred December 2026 (Jimmy, Dec 15, 2026; §2).
  Dissertation: *Toward Scalable Interest-Based Learning: Comparing Data Sources for AI-Based
  Automated Identification of Students' Personal Interests.* Committee: Sharon Lynn Chu (chair),
  Juan E. Gilbert, Lisa Anthony, Pavlo Antonenko.
- Doctoral coursework, Electrical Engineering — Texas A&M University, Jan 2017 – May 2018
- Doctoral coursework, Electrical Engineering — University of Houston, Aug 2016 – Dec 2016
- B.Eng., Optical and Electrical Information Engineering — Huazhong University of Science and
  Technology (HUST), China, Sep 2012 – Jun 2016. Summa Cum Laude (**VERIFY** source of this
  honor). Outstanding Thesis Award (top 1% of undergraduates): *Humanoid Robot Behavior Imitation
  System* (Kinect-based human action recognition driving a humanoid robot over Wi-Fi).
  The degree (Jimmy, Dec 18, 2026; D118): a Bachelor of Engineering, written "B.Eng.", in
  Optical and Electrical Information Engineering, word for word as his December 2026 resumes
  give it; the site uses this wording. (The diploma's English name of the field reads
  "Optoelectronic Information Engineering"; this file said "B.S." until Dec 18, 2026.)

## 5. Research themes (with verified numbers)

Research overview grouping (D27, D45):
- Three contexts (decided): **Personal** (§5.1 interest identification, §5.2 grounding, §5.5
  teacher support, §5.6 explanation and recommendation) · **Embodied** (§5.4 hand enactment,
  puppets, AR glasses; the XPRIZE robot in §7) · **Civic** (§5.3 civic digital twins).
- A study that is still running is listed after them under **Ongoing** (D69): §5.9.
- Umbrella line — DRAFT, Jimmy picks. Default, from his Sept 2026 research statement: an AI system
  that adapts to a person must first know something about them, by asking or by reading records
  the person already produced; his research asks which to rely on, how accurate and well grounded
  the result is, and what it costs in privacy. Alternative from the outside review: "Grounding AI
  in Authentic Human Contexts" ("grounded" is also a technical term in §5.2, so the two senses
  could blur).

### 5.1 Dissertation: where should an AI tutor's knowledge of a student's interests come from?
Source: final dissertation (Dec 2026). Use these numbers; they supersede the CVs and the
research statement wherever they differ.

- How to describe it (Jimmy, Nov 25, 2026): two evaluations of AI in learning. Study 1 asks
  what an LLM tutor finds out by asking students about their interests. Study 2 asks how
  accurately an LLM reads those interests from students' browsing history and social media
  posts. Keep the numbers below.
- Question (as the abstract puts it): "From what should student interests be identified?"
  Interest-based learning (IBL) connects instruction to topics each student cares about; LLM
  tutors could scale it if they identified interests automatically and effectively.
- Framework: identification effectiveness has four constructs — **Accuracy**, **Depth**
  (information beyond an interest's name), **Richness** (kinds of information), and interest
  development **Phase**. Core idea: a tutor teaches not from the interest itself but from the
  information about it that reaches the tutor.
- Instrument: the interest-information coding scheme — 28 codes in four categories
  (**affect**, **function**, **knowledge**, **engagement**) — and its unit, the **interest
  information unit (IIU)**: one distinct fact stated about an interest beyond its name.
  Depth = number of units; Richness = number of categories covered.
- Study 1 (asking): existing transcripts of **35** college students tutored by an interest-based
  LLM tutor (Dr. Abhishek Kulkarni's dataset).
  - Teaser (Jimmy, Dec 15, 2026): Study 1 compares what students share in live tutoring
    conversations with what an AI gleans from digital footprints; the full tutoring-dialogue
    paper is in preparation.
  - Coding: two coders double-coded 25 of the transcripts; disagreements were resolved under
    written rules.
  - Its results stay off the site and out of this file until that paper is out (Jimmy, Dec 15,
    2026).
- Study 2 (reading records; IEEE ICALT 2026): within-subjects; **77** initial participants,
  **32** retained after data-quality screening. An LLM extracted interests, with explanations,
  from each student's samples of browsing history and social-media posts; students confirmed or
  rejected each.
  - Browsing history had higher precision: **70.0%** (SD = 18.7) confirmed vs. **56.0%**
    (SD = 18.4) for posts, the mean per student as Table I of the ICALT paper prints it (Jimmy,
    Dec 17, 2026: the site uses these figures everywhere; the dissertation's slightly different
    ones are retired). Story copy says "about 70% vs. 56%". Browsing history also overlapped more
    with self-report (Jaccard .44 vs. .24).
  - Posts' explanations carried more grounded information per confirmed interest
    (**2.14 vs. 1.58** grounded units, p = .023) and placed a smaller share of interests in the
    early, situational phases.
  - The two sources overlapped only partly (Jaccard .31). Together they added confirmed interests
    missing from the self-report form: **38.2%** of each participant's validated interests on
    average; 54% of those missing interests were in the two situational phases.
  - Where the 38.2% is printed (Jimmy, Jan 1, 2027, from the primary PDFs; D123): the
    dissertation, Chapter 6, Section 6.6.1 (Accuracy, RQ2.1), p. 122: "self-report (S) covered
    61.8% (SD = 15.3)... The remaining 38.2% was absent from the initial self-report form". The
    IEEE ICALT 2026 paper (pp. 59–63; Section IV.A, p. 62) prints its complement: self-report
    covered 61.8% (SD = 15.3), and "nearly 40%" were absent from the initial self-reports. So the
    site cites the dissertation for the 38.2%, not the paper. `TODO(jimmy)`: does the paper also
    print the Jaccard values (.44, .24, .31), 2.14 vs. 1.58 and the 54%, and on which pages of
    the dissertation are they?
  - Privacy protocol: participant self-curation, sensitive-content filtering, non-retention.
    Supported by NSF CAREER #1942937.
- Takeaway (the dissertation's own wording, OK to quote): "Browsing history suits finding the
  right interest, posts suit learning about it, and both suit covering more interests."
- Scales, in Jimmy's words (Jan 1, 2027; D123): "In the Ph.D. dissertation (University of
  Florida, 2026), Study 2 evaluated perceived accuracy, overall satisfaction, perceived privacy
  concern (4 items), and continuance intention on 7-point post-task scales (Ch. 6 §6.4.6–6.4.7,
  pp. 115–116; Appendix D Table D-5, p. 205), and Study 1 evaluated tutoring sessions with
  multi-item 7-point Intrinsic Motivation Inventory (IMI) subscales (Ch. 5, Table 5-2, p. 71)."
  This entry names the instruments only.
- Reusable materials in the appendices: the coding scheme with worked examples and rules, the
  survey instrument, and the extraction prompts with synthetic examples. (`TODO(jimmy)`: GitHub
  URL for the prompts.)
- Full text: no open link yet. The UF Graduate School's Final Approval (Nov 12, 2026) carries a
  2-year UF campus restriction, with the ETD sent to ProQuest, so UF Digital Collections has no
  open full text to link (Jimmy, Jan 1, 2027).
- Manuscript: two-study synthesis in preparation.
- Retired framing — do not use: "decision matrix", "self-report missed 38%".

### 5.2 Grounding: checking what models assert about people
- Unit-level check of every claim a model made about a student: is it **grounded** in the
  student's own material, or **inferred**?
- The dissertation's Study 2 extractor: the 384 explanations contained **1,130** units — 625
  grounded and **505 (44.7%) inferred**. Only grounded units count toward Depth and Richness.
- Where these numbers are printed (Jimmy, Jan 1, 2027, from the primary PDFs; D123): only in the
  Ph.D. dissertation (University of Florida, December 2026), Chapter 6, Section 6.6.2 (Depth,
  RQ2.2), p. 123, and Appendix D, Section D.4 (The Inferred Units), pp. 203–204 (Tables D-2 to
  D-4). The 5-page IEEE ICALT 2026 paper does not print them, so the site cites the dissertation.
- Who coded them: one coder, with no inter-rater reliability estimate (pp. 138–139). An agreement
  figure from other coding never stands beside them unexplained. `TODO(jimmy)`: was the one coder
  you? The pages say "I checked every claim".
- Required caveat wherever these numbers appear (Jimmy's wording since Jan 1, 2027): "inferred"
  means the explanation did not display supporting material from the student, not that the claim
  is false — an inferred claim may still be true. The check looks at what each explanation showed
  from the student; it does not test truth. (That last sentence said "compares claims with what
  the student provided" until Jan 1, 2027.)

### 5.3 Civic AI: crowd-sourced urban digital twins (DTRUE 2026, with Jatin Verma and Ava Prator)
- Authors, in this order: Nanjie (Jimmy) Rao, Jatin Verma, Ava Prator, for the title in §6 [10].
  Source: the DTRUE 2026 certificate, which Jimmy sent on Nov 25, 2026; it settles the earlier
  VERIFY (author order, spelling and title). Jimmy had added his teammate Jatin Verma as
  coauthor after confirming with the organizers. Don't call this work sole-authored anywhere.
- Recognition: Best Paper Mention, DTRUE 2026, Nov 20, 2026. "Best Paper Mention" is Jimmy's
  wording (Nov 25, 2026); the certificate reads "Certificate, Mention Paper".
- The rule's word (Jimmy, Dec 17, 2026): the channels "line up" in a map cell, in the copy, the
  figures and the scene's labels ("two line up": a quest; "three line up": confirmed). A sentence
  quoted from the abstract keeps the abstract's own words. The prototype as shipped stands as he
  approved it on Dec 17, 2026, the replay's Sep 11, 11:15 moment and the Southbank quest
  included.
- *Sense–Engage–Govern*: design framework for gamified, LLM-assisted crowd-sourced urban digital
  twins — three tiers, six dimensions, each a spectrum with a named tension (contribution mode,
  twin coupling, incentive substrate, verification locus, temporal regime, access threshold),
  plus a privacy boundary. Grounded in value-sensitive design, contextual integrity,
  self-determination theory.
- CS-UDT prototype for Jacksonville hurricane flooding: zero-install browser client; an LLM step
  that parses citizen reports and social posts into hazard events (the live demo at DTRUE 2026 ran
  it on a server; the copy on this site has no server and uses keyword rules: the next item);
  three-channel convergence rule (sensor anomaly + citizen report + social post in the same map
  cell); when only two are present, nearby residents get a one-tap verification quest (the demo's
  quests are fixed: set in advance). Until Nov 29, 2026 this line listed an "LLM pipeline" as part
  of the prototype, called the sensor anomaly "official" and said "when two agree" (D86). D86 then
  had it say, from the abstract, that the LLM step was the design's and that the demo substituted
  keyword rules for it; D87 replaced that the same day with Jimmy's word on the live demo.
- The live demo's LLM step (D87). Jimmy, Nov 29, 2026: "我们线下演示确实是claude 后台解析" (in plain English:
  our in-person demo at DTRUE did parse the reports with Claude on the backend). The site says it
  in these words: "For the live demo at DTRUE 2026, co-author Jatin Verma built and ran a server
  that sent each report and post to an LLM (Claude) to parse into a hazard event, with keyword
  rules as a fallback. The copy on this site has no server and uses keyword rules only." The
  fallback, like the QR target and the hosting below, comes from Jimmy's message of the same day,
  which relayed his teammate Jatin Verma's notes on running the talk's version (the notes stay
  out of the repository). The copy on this site is the two demo files in `public/demos/csudt/`
  (below): no server, keyword rules only. The abstract's own words (below: "the demo substitutes
  keyword rules for the LLM") and the talk slides (pp. 17 and 31, which mark the parser
  "planned") say otherwise; for the live demo, the site follows Jimmy's confirmation of Nov 29,
  2026.
- Where the talk pointed (Jimmy, Nov 29, 2026; D87): the demo address the talk slides print on
  pp. 19 and 28 and their two QR codes open a build of the demo that Jatin Verma runs on
  Cloudflare, the talk's version, not /demos/csudt/. This file does not record its address.
- Hosting of the talk's version (Jimmy, Nov 29, 2026, D87; who built its server, Jan 1, 2027,
  D123), in the words the site uses: "Jatin Verma built and deployed the live demo's server,
  which runs on Cloudflare Workers with a D1 database. It stores no exact coordinates, strips
  photo metadata before storing a photo, and keeps device ids only as hashes."
- Who built what (Jimmy, Jan 1, 2027; D123). Jimmy led the three-tier Sense–Engage–Govern design
  framework, the three-channel convergence rule, the static browser simulation (the copy on this
  site, keyword rules only) and the first client-side prompt and hazard-event JSON schema, a
  stub. Jatin Verma owned, built and deployed the whole server side of the live DTRUE 2026 demo:
  the Cloudflare Workers backend with its D1 database, and the Claude parser of text and photos
  that ran on it. So the site names Jatin Verma wherever it describes that server, and on the
  capability map CS-UDT stands for Jimmy's browser work only. Jimmy's role, as the build page
  words it: "Led the work on the design framework, the three-channel rule and the browser
  simulation".
- `TODO(jimmy)` (an option, not on the site; nothing changes until you say so): whether the
  CS-UDT page should say that its hosting follows your LociVision approach. LociVision itself is
  on the site since D92 (§7).
- Simulated replay modeled on Hurricane Irma (Sep 10–12, 2017), with simulated phone barometers
  in 14 neighborhoods: first three-channel confirmation **10.8 hours** into a 30-hour replay; by
  hour 19, four confirmed cells and three open quests; official stations alone, as in a
  zero-install deployment, gave one. The abstract qualifies these counts (its words below): the
  simulated pressure drop is citywide, so the confirmations are mechanism behavior, not detection
  performance. Until Nov 29, 2026 this line said "at the storm's peak, four confirmed cells and
  three open quests", without these conditions (D86). The abstract does not print the 10.8 hours,
  which this file has had since Oct 2026; the talk slides' chart agrees with it (p. 22: read off
  the chart, the phone-barometer run's first confirmed cell comes at about 10.8 hours, and the
  line for official stations alone rises later; the chart prints no number). The dashboard's own
  rule, run on its own synthetic data (`public/demos/csudt/csudt_dashboard.html`), gives the
  same counts by hour 19, with the first confirmed cell at 10.75 hours; that cell is a
  store-shortage report and a post asking for supplies, with the citywide pressure drop, not a
  flood (D86). Everything in the demo is labeled SIMULATED.
- The extended abstract's own words (the copy Jimmy sent on Nov 29, 2026, p. 1; quoted for D86,
  Jimmy reviews; [11] and [12] in them are the abstract's own reference numbers, not §6's):
  - The LLM step: "a large language model (LLM) step that parses citizen reports and social
    posts into structured hazard events (the demo substitutes keyword rules for the LLM)". For
    the live demo at DTRUE 2026, Jimmy's word of Nov 29, 2026 above holds instead (D87).
  - The rule: "An event is confirmed only when a sensor anomaly, a citizen report, and a social
    post co-occur in the same ~2.8 km grid cell within ±4 h of one of them, whatever their
    content."
  - The quest: "When only two are present, the design sends nearby residents a one-tap quest
    naming the missing evidence", which allows "can't check" ("demo quests are fixed").
  - Effort, from keystroke-level modeling: "Keystroke-level modeling [12] estimates ~15 s per
    photo report (location set once) and ~3 s per quest answer."
  - The replay: "In a synthetic 30-hour replay set during Hurricane Irma's St. Johns River
    flooding [11], simulated phone barometers in 14 neighborhoods gave four confirmed cells and
    three open quests by hour 19; official stations alone, as in a zero-install deployment, gave
    one. With a citywide simulated pressure drop, confirmations mark where reports and posts
    coincided: mechanism behavior, not detection performance."
- The talk slides (the copy Jimmy sent on Nov 29, 2026) mark the LLM parser, with "the demo
  substitutes keyword rules", and "Confirmed events update the twin" as "planned" (pp. 17 and
  31); the zero-install client, the convergence rule and the fixed one-tap quests "built"; the
  keystroke-level estimates "tested (model)" and the replay "tested (simulation)" (p. 31).
  `TODO(jimmy)`: with the twin update planned, may the city scene (on /scenes/ since D109) keep "It builds: A
  cell of the city's digital twin, confirmed when three channels line up" and its panel's title
  "One cell of the city's digital twin", and /demos/csudt/ "The twin's map view"? Or should they
  say that the map shows the confirmed events? (/demos/csudt/ dropped "The twin's map view" on
  Dec 11, 2026, when its three steps replaced the two link notes.)
- Extended abstract, oral presentation at DTRUE 2026 (UF Jacksonville campus; the conference ran
  **Nov 19–20, 2026**, and Jimmy presented on **Nov 20, 2026**, the date the site shows; Jimmy,
  Nov 25, 2026). Proceedings: EPiC Series in Computing (Jimmy, Nov 25, 2026; the EasyChair call
  for papers says the same; this file said "EPiC Series in Technology" before; on Nov 29, 2026
  web search reported the call under both names, and whether this abstract is in the volume is
  open: §6). No link or DOI yet.
- Demo files of the copy on this site (not the live demo at DTRUE 2026, which is the talk's
  version, above): `public/demos/csudt/csudt_dashboard.html` (planner view) and
  `csudt_mobile.html` (citizen client). Background: `source/csudt/README.md`. Until Dec 11, 2026
  their labels called the keyword parse "LLM" (the client's "Note (the LLM structures this)"; the
  dashboard's "Social signals (LLM-parsed)" and its "LLM:" chips, with a confidence number that
  was a formula of the severity), and /demos/csudt/ said after the two sentences above (D87):
  "Where its labels say “LLM”, keyword rules do the parsing." Jimmy, Dec 11, 2026, after reading
  an audit of the demos: "改掉对不上的说明" (fix the descriptions that don't match). Since then the
  labels name the keyword rule and the word that matched, with no confidence number; a social
  post's category is labeled as the replay's own, set by hand; and /demos/csudt/ says after the
  two sentences: "Its labels name the keyword rule and the word that matched."
- The demo copy as changed on Dec 11, 2026 (Jimmy, that day: "CS-UDT 用 localStorage 把两半接起来，
  地图库和二维码库改为本站自带 ... 做吧", in plain English: join the two halves with localStorage and
  serve the map and QR-code libraries from this site; measured by the session in the two files
  the same day):
  - Both files load their libraries from this site: MapLibre GL JS 3.6.2 (BSD-3-Clause) and
    qrcode.js 1.0.0 (MIT), in `public/demos/csudt/vendor/`. Before, they came from unpkg.com and
    cdnjs.cloudflare.com. The map tiles still come from tile.openstreetmap.org.
  - The dashboard plays the 30 hours in 36 seconds (a step of 0.25 hours every 300 ms), and shows
    its clock in Jacksonville time (EDT).
  - The two halves share the visitor's reports in one browser, with no server. The client saves
    them in the browser's localStorage; the dashboard reads them on load and whenever the client
    saves, and counts each as a resident's report at the client's moment in the replay, Sep 11,
    2017, 11:15 AM EDT (hour 17.25 of 30): a quest answer at the quest's place; any other report
    at the neighbourhood picked, else at the visitor's location if it is inside the replay area,
    else not at all (listed as having no place, or as outside the area). When the rule finds one
    in a confirmed triangle, the dashboard writes that back into the same storage with 25 more
    points, and the client shows them. Without the visitor's reports, the replay's counts are the
    ones above.
  - In the dashboard's rule, a report filed in Southbank at hour 17.25 completes a confirmation:
    that map cell (Downtown and Southbank) holds a social post and a phone-sensor anomaly, and a
    report placed there at any hour from 15.5 to 17.75 confirms it, which the replay's own reports
    do only at hour 18. The client's three verification quests are the dashboard's open quests at
    hour 17.25: Southbank (missing a resident's report), Arlington and Jax Beach (each missing a
    social post); an "I see it" answer counts as a resident's report at the quest's place.

### 5.4 Embodied and creative learning
- Hands as Narrators (ICIDS 2026, full paper): remote web platform logging every video-scrub
  and keystroke with a WebGazer.js gaze stream; two-part study, **N = 24**; returning to recorded
  hand enactments took about a quarter of writing time; four strategies, five behaviorally
  inferred reasons; design implications for authoring tools.
  The paper's own words and numbers, for the Hands as Narrators scene (§5.8, D89; on /scenes/ since D109).
  Source: the authors' copy Jimmy sent on Nov 28, 2026 (§6 [1]), read on Nov 30, 2026; the
  section or table of each is given. "Reuptake episode", "sustained" and "cursory" are the
  paper's terms; the site says "return to the recording" and "longer than a second".
  - The study (§3, §4, §4.1): a two-part online study via Zoom with **24** university
    participants, its two sessions about a week apart. In part 1 each participant created a
    short story and recorded it as a hand enactment, acting out story events with their hands
    while narrating, in front of a webcam. They were told they would write the story a week
    later and could refer back to the recording, so they were not asked to memorize it. In
    part 2 a web platform played their own enactment video on one side of the screen and a
    free-text writing pane on the other, with play, pause and a draggable timeline scrubber;
    every transport action and keystroke was time-stamped and logged alongside a gaze stream
    that WebGazer.js infers from the webcam.
  - Idea reuptake (abstract, §1): the return trip, the process by which storytellers later
    retrieve the externalized ideas and fold them back into a written text.
  - Episodes (§3, §5): the researchers coded the episodes by hand, from repeated viewing of the
    screen recordings (the gaze dot, dimmed during the study, made visible again in them); the
    platform logged the events and the gaze, and did not find episodes or reasons. A shift of
    gaze to the video, paired with a concurrent logged event (a drag, pause, play or keystroke),
    marks an episode of idea reuptake, so each episode is anchored to a recorded event rather
    than to webcam gaze, which is spatially noisy, alone. Sustained episodes last longer than
    one second, cursory ones one second or less. A single coder applied the behavioral codes
    (what each writer did with the video and the text); the reason for each episode, inferred
    from the sequence of those codes, was double-coded by two coders (Cohen's κ = .87), the
    remaining disagreements resolved by consensus. That reliability is agreement between coders,
    not the participants' own accounts (§8). Tools that would detect episodes on their own (a
    reminder when the gaze pattern indicates forgetting, a strategy-aware authoring tool) are
    design implications and future work only: "the present study did not test such a system"
    (§7.2, §8).
  - How often (§6.1, Table 1): on average **11.9** sustained episodes per participant (SD 1.7),
    **17.7** s each (SD 8.4), and 4.7 cursory ones (SD 1.9) of 0.8 s each; 285 sustained and 112
    cursory episodes in all, **397**.
  - Writing time (§6.4, Table 4): sustained reuptake took 210.6 s per participant (SD 14.7) of
    838.5 s of writing (SD 389.3): "roughly a quarter of total writing time" (the abstract, §7.1)
    or "more than a quarter" (§6.4). Writing time varied widely, so the quarter describes the
    average session, not every participant (§6.4).
  - Four strategies (§6.2, Table 2), told apart by when the writer returned to the video:
    Recurrent, **13 of 24** (watched the video through once, began writing, then returned to it
    as the need arose); Concurrent, 7 of 24 (let the video keep playing and wrote slightly
    behind it); Holistic, 2 of 24 (one complete pass before writing began); Specific, 2 of 24
    (paused at particular moments before writing).
  - Five reasons (§6.3, Table 3), of the 397 episodes: forgot details **249** (62.7%), by far
    the most common, met mainly by dragging the video cursor to the part needed; organize
    connections 55 (28 sustained, 27 cursory: paused writing, found related elements, went on
    writing, in 24 of them at a different location); confirm completion 49 (36 of them cursory:
    after a paragraph, a brief glance to verify what was already known); improve quality 37 (24
    cursory, 13 sustained: stopped writing, watched the video, reworked the writing);
    distraction 7 (all sustained: a stretch of neither watching nor writing, then the video
    again). Participants also re-forgot ideas they had recovered earlier in the same session,
    once their attention shifted to wording, spelling and grammar.
  - Navigation (§6.4, Table 4): reaching a desired point in the video took **3.4** drags on
    average (SD 1.3); per episode, two drags in 21.8% of cases, three in 32.7%, four in 35.4%
    and five in 10.1%, three or four together 68.1%. "Navigation, in other words, was not a
    quick preamble to reuptake but a substantial part of it."
    Not on the site: Table 4 also gives 6.5 s per drag (SD 2.7), which §6.4 calls "more than a
    third of the time in a typical reuptake episode", and 22.1 s of dragging per participant
    (SD 3.5). They do not agree with the rest: 3.4 drags of 6.5 s make 22.1 s, longer than a
    sustained episode (17.7 s) and the time for one moment rather than a session; Table 3 counts
    233 episodes with a drag in their sequence (178 + 55), about 9.7 per participant, 19 of them
    one second or less. `TODO(jimmy)`: which drag figures are right? Until you say, the scene
    shows the 3.4 drags only.
  - Limits (§5, §7.2, §8): story quality was not measured, and returning to the recording may
    be productive engagement rather than friction; with 24 participants the numbers are a
    descriptive map, not population estimates.
  - Funding (Acknowledgments): NSF grant 1736225, To Enact, To Tell, To Write: A Bridge to
    Expressive Writing through Digital Enactment, the grant of the puppet system below.
- Flexible low-cost digital puppet system (NSF *To Enact, To Tell, To Write*; HCII 2021). The
  grant, as the HCII 2021 authors' copy Jimmy sent on Nov 29, 2026 prints it (p. 1): "National
  Science Foundation Grant #1736225 To Enact, To Tell, To Write: A Bridge to Expressive Writing
  through Digital Enactment".
- Interactive emotional priming and storytelling (ICIDS 2019).
- Self-avatars and story-relevant avatars in children's creative storytelling (ACM CHI 2020,
  co-author).
- AR smart glasses for everyday learning (IEEE VR 2020): Latin-square within-subjects study,
  **N = 25**; speech-triggered display produced better learning and task scores (the quiz: 52.9 with
  it, 38.9 with the object-triggered app; §5.10, §18);
  object-anchored display produced higher immersion and usability.

### 5.5 Teacher support technologies
- Survey of **81** studies on teacher autonomy vs. automation (An & Holstein's TA framework,
  automation levels, Norman's action cycle); update covering 2021–2026 generative-AI systems in
  preparation.
- Teacher-facing papers: ICALT 2021 (Best Short Paper nomination), HCII 2022, ICALT 2023.
- What they did, from their abstracts (read through web-search listings on Nov 25, 2026; the
  publisher pages are not reachable from the session; check):
  - ICALT 2021: a within-subjects study of three visualizations of students' personal relevant
    information (plain text, a graphical mind map, a story illustration) in a hypothetical
    teaching scenario; visual efficiency measured as response accuracy, response time and
    mental effort; the story illustration and, to a lesser extent, the mind map lowered mental
    effort and the time needed to take in the information.
  - HCII 2022: PRIS, a real-time system for personalized teaching support, built on a
    speech-recognition-based pipeline that retrieves students' personal information; compared
    with notecards, it showed better usability, lower teacher cognitive load and more frequent
    personalized teaching behaviors. PRIS has two settings (Jimmy, relayed Nov 25, 2026; D75):
    - In person, first: a version of PRIS for the classroom, built and pilot-tested. It used a
      Kinect for speech and position recognition in a classroom. The Kinect tracked the
      teacher's position, because where the teacher stands in the classroom matters. What PRIS
      did with the position is not recorded here. COVID then stopped the experiment, and the
      paper does not report this version or mention a Kinect. Jimmy's words (Nov 25, 2026):
      "我们当时做完线下的也进行了pilot test,但是covid来了，就没继续跑实验了-但是我依然认为kinect的这个场景适合加在网页上，和pris后来的zoom场景互相补充"
      (we finished the in-person version and pilot-tested it too, but COVID came and the
      experiment did not go on; I still think the Kinect scene belongs on the site, as a
      complement to PRIS's later Zoom scene).
      On video (D85): the Kinect scene (on /scenes/ since D109) links two clips on Jimmy's YouTube channel,
      captioned "an early in-person classroom prototype" and nothing more: `VnpJglItobY`, 0:25,
      a dictation panel and a keyword-extraction panel ("Dictation and keyword extraction"),
      and `onOOgWkIIiA`, 1:56, a Kinect's voice-direction display ("Kinect voice direction").
      What each shows: frames seen in a survey of the channel, Nov 29, 2026; lengths from the
      channel's uploads list, read the same day. Source: the decision made in the session on
      Nov 29, 2026, 16:55 ET, as Jimmy asked the sessions to decide.
    - On Zoom, later: the study the paper reports, with the comparison and results above.
      Simulated online classes on Zoom: each of the 8 participants (university students) taught
      as the teacher, and 4 researchers acted as the students. PRIS took the teacher's voice
      from the laptop's microphone; speech recognition (Microsoft Azure) and keyword matching
      showed the teacher students' personally relevant information. The paper says this
      hardware is ordinary online-teaching equipment that most laptops or Chromebooks have.
      Source: Section 4 and Fig. 2 of the camera-ready paper, as read in Jimmy's other session
      and relayed with his OK on Nov 25, 2026.
  - ICALT 2023: focus groups with teachers about contextualizing; three categories of context
    (time, activity, location), tied to the lesson and to students' prior experiences; design
    implications for adaptive teacher support systems.
- Recognition: mention only ICALT 2021's Best Short Paper nomination, in Jimmy's wording of
  Nov 28, 2026 (§10; he had held the earlier wording back on Nov 25, 2026); no award for ICALT
  2023 (Jimmy, relayed Nov 25, 2026).

### 5.6 Explanation and recommendation
- Explanation types and user motivations in recommender systems (AAAI HCOMP 2020, co-author).
- Everyday-inspired movie recommendation from personal social media (IFIP INTERACT 2023, co-author).

### 5.7 Learner and teacher modeling (the section "Modeling learners and teachers", after the word cloud: on the home page from D66 to D109, on the research overview since; D66, D79, D109)
Source: Jimmy's outline (Nov 24, 2026), first for a page of its own, then moved to the home
page the same day. The section was titled "Modeling Learners and Teachers" until the sketch
scenes arrived (§5.8, D68), and is again since the scenes have a section of their own (D79). The items marked "check" are not in the sections above: they are
wording from the outline, or choices made while writing it. They go live with the section under
the merge rule (D67) and are still Jimmy's to confirm; a correction here goes to the page.
`TODO(jimmy)`: the lede ("One line of work runs through these papers...") stood above the sketch
scenes, as he asked, until the scenes moved up to follow the intro strip (D79, his request of
Nov 28, 2026). It now opens the studies, the papers it speaks of, under the section's title from
his outline, in sentence case: say if the lede should go back above the scenes. Not every scene
comes from these studies (the tracker, §7; the puppet, §5.4; the city, §5.3), nor every study a
scene.

- Framing: one line of work, building systems that observe how people learn and checking what
  those observations are worth. The term is "learner model", never "world model".
- The section's intro also says "a learner model is only as good as what reaches it". That sentence
  is not in the outline; it widens §5.1's core idea from a tutor to a learner model (check).
- Section headings from the outline: "Observing learners" (the ICIDS 2026 study observed people
  writing stories), "Modeling teachers" (§5.5 calls these papers teacher-facing, not models of
  teachers) and "Supporting breadth" (check all three).
- Observing learners: the dissertation, IEEE ICALT 2026, ICIDS 2026 (gaze and interaction logs;
  first online Nov 24, 2026, §6 [1]), IEEE VR 2020.
- Modeling teachers: IEEE ICALT 2023, HCI International 2022, IEEE ICALT 2021, and the survey of
  81 studies on teacher autonomy and automation (§5.5).
- Supporting breadth: ACM CHI 2020, AAAI HCOMP 2020, IFIP INTERACT 2023, ICIDS 2019.
- Dissertation participants: college students (§5.1 says so for Study 1; check: Study 2).
- IEEE ICALT 2023: focus groups with K-12 teachers (check).
- HCI International 2022: the system is called PRIS (check; what PRIS stands for: `TODO(jimmy)`).
- The survey may be named in this section. The outline calls it an "81-paper survey"; §5.5 and §6
  say 81 studies (check which word). Listing working papers anywhere else still waits on D28.
- §6 [11]: the venue is written "HCI International 2022, Late Breaking Posters" since this section;
  it had a dash between the two parts (check against the proceedings title).
- IEEE VR 2020: this section says only that the speech-triggered display led to better learning
  scores. §5.4 also says "task scores" (check against the paper; if task scores did not differ,
  §5.4, the TL;DR draft for [12], the embodied-learning page and the Q&A answer need the same fix).
  Also, §5.10 (Jimmy's table of Nov 25, 2026) lists "quiz 52.9 vs. 38.9" after "Object-triggered
  vs. speech-triggered"; read in that order it contradicted the speech-triggered result above.
  Answered by his matrix of Dec 31, 2026 (§18): the speech-triggered app scored 52.9.

### 5.8 Sketch scenes (D68, D73, D76, D79, D89)
Source: Jimmy's design notes and sketch prototype of Nov 24, 2026 (not in this repository), for
the first five scenes; for the four teacher scenes (D73, D75), his review and answers relayed on
Nov 25, 2026, and the papers as §5.5 gives them; for the Hands as Narrators scene (D89), his
message of Nov 30, 2026 and the paper as §5.4 gives it. The
scenes use the facts of the sections named below. What comes only from the design is marked
"design". Interests, records, reports and posts shown in the scenes are made up, and each scene
says so.

- Title: "How AI learns about people and places". Subtitle: "Each scene shows where the data
  comes from, what the system builds from it, and who checks it." All eleven scenes are on
  /scenes/ (on the home page until D109, which keeps the first there): the seven below (the Hands as Narrators scene since Nov 30, 2026, D89; the
  LociVision scene since Dec 1, 2026, D94), then the four teacher scenes (Jimmy's decision of
  Nov 25, 2026, D76); /research/teacher-support/ lists the teacher scenes and links each to
  /scenes/.
- Scene 0, Tracker Toolbox (§7; labeled a prototype; no numbers): it logs clicks, scrolls and
  searches, follows gaze with WebGazer.js, maps records to page content, and asks the learner
  once a minute. Design: the pop-up in the scene asks "Did you learn something in the last
  minute?", and the answer labels that minute of the record. The Toolbox asks two questions; the
  scene shows one, with wording from the design, and says that the question is an example.
  `TODO(jimmy)`: the real wording of the two questions, and whether the answers are stored as
  labels of the log.
- Scenes 1 and 2, browsing history and social-media posts (§5.1, Study 2): self-curation,
  sensitive-content filtering, non-retention; an LLM extracts interests with explanations;
  students confirm or reject each; 70.0% and 56.0% confirmed; 2.14 vs. 1.58 grounded units per
  confirmed interest; 38.2% added by the two sources together; 32 participants after screening.
  The sample student and the eight interests are made up. The scenes give the privacy protocol
  in §5.1's three terms and say only that sensitive content is left out of what the LLM
  extracts. `TODO(jimmy)`: what non-retention covers (the samples, the LLM calls, or both), and
  whether anything filters the samples before the LLM reads them.
- Scene 3, puppet (§5.4, §7): position from a YOLO detector, rotation from an IMU over
  Bluetooth, animated in Unity in real time; perception study with 23 MTurk workers. Design: the
  drawing shows a storyteller at a classroom table with a camera, and the scene says the IMU is
  on the puppet.
- Hands as Narrators scene, "Story, webcam" (§5.4, ICIDS 2026; D89), after the puppet in the
  Hands group. Jimmy, Nov 30, 2026: "How AI learns about people and places - hands - my icids
  2026 paper is not in a scene? But actually that was using hand to enact? I have attached files
  you could potentially reuse for that". He attached the script and captions of his whiteboard
  video of the paper and its thumbnail (none of them in this repository). The steps follow the
  script's arc, in its words where they fit: part one, a short story acted out with the hands
  while narrating, in front of a webcam (hand enactment), to be written a week later; part two,
  about a week later, the story written beside the student's own video, with every play, pause,
  drag and keystroke logged and gaze followed through the webcam; each look back at the video,
  tied to a logged action, one return trip, an episode of idea reuptake. The visitor picks one
  of the five reasons and sees its count of the 397 episodes; the results give roughly a
  quarter of total writing time (11.9 returns per writer of about 17.7 s), the strategies (13 of
  24 Recurrent; 7, 2 and 2) and 3.4 drags to reach one moment (not the seconds per drag: see
  the `TODO(jimmy)` in §5.4). The summary says who did what: the platform logged, and the
  researchers' coding of the screen recordings built the returns and their reasons; its
  "Checked by" gives the second coder (κ = .87) and the anchoring to logged events. The note
  says that the researchers inferred the reasons from behavior and that story quality was not
  measured. Every number is the paper's, from §5.4. The paper's video is listed under the scene
  (§6 "Videos (D85)"). Design: the table, the webcam, the two adult hands (one spread like a
  tree, one shaped like a rabbit), the story they tell (two trees and a rabbit, in a cloud), the
  calendar, the screen and the mark of each reason. The drawing shows no child, and its story
  (two trees and a rabbit) is made up for the site; it echoes nothing from the paper's figures,
  the video or its thumbnail.
- Scene 4, flooded street (§5.3; labeled simulated; names the coauthors since the author list
  was verified on Nov 25, 2026): sensor anomaly, citizen report and social post in the same map
  cell; when two line up, a one-tap verification quest; when three line up, confirmed; an LLM
  parses the post into a hazard event, and the scene's note gives §5.3's two sentences on the
  live demo at DTRUE 2026 and the copy on this site (D87); 10.8 hours into a 30-hour replay,
  three channels first lined up in one cell, with simulated phone barometers; by hour 19, four
  confirmed cells and three open quests, and one with official stations alone; the abstract's
  sentence on mechanism behavior, not detection performance (§5.3). Until Nov 29, 2026 the scene
  called the sensor "official", had an LLM parse the post, said the three channels first
  "agreed" and gave the counts "at the storm's peak" (D86). From D86 until D87, the same day, its
  step said "In the design, an LLM parses it" and its note "In the demo, keyword rules stand in
  for the LLM." Design: the visitor can switch channels off, and with one channel left the scene
  says neither rule applies.

- LociVision scene, "Garage, shelf" (§7; D94), in a group of its own, "Home", after the city;
  labeled "Made-up home". Jimmy asked for it on Dec 1, 2026, as an animated line drawing that
  visitors can use, on the problem of knowing you have something at home and not finding it; his
  message of that day set its shape: a garage shelf where something is hidden behind a box, and
  two steps, one that finds a thing and shows where the record puts it, and one in which the
  visitor confirms or discards Claude's proposals, drawn dashed until confirmed and solid once
  saved, as the site's annotations draw inferred and grounded. Everything it says of LociVision
  is in §7; the home and its things are made up, and the scene says so. No paper: it links the
  build page, which has the demo.
- Teacher scenes (D73, D75, D76), on /scenes/ (the home page until D109) in a group of their own, listed on
  /research/teacher-support/; one per teacher-facing paper (§5.5), and for PRIS two, its
  in-person pilot and the Zoom study the paper reports; in the same form, each with one choice to
  make. Their
  students, experiences, words and examples are made up, and each scene says so.
  - Classroom, tablet (ICALT 2021): a student's experiences shown as plain text, a mind map or a
    story illustration; the study's result as in §5.5. Design: the classroom, the tablet and the
    three made-up experiences.
  - Classroom, Kinect pilot (PRIS in person, §5.5): a Kinect picks up what the teacher says and
    where the teacher stands; PRIS looks up students' personal information that relates to the
    words; the version was built and pilot-tested, and then COVID stopped the experiment. No
    study results and no paper reference: the paper reports the Zoom study. Design: the ring on
    the floor that marks where the teacher stands, what the teacher says, the students it
    matches and where they sit in the drawing.
  - Zoom class, laptop (HCII 2022, the study the paper reports, §5.5): a simulated online class
    on Zoom with researchers as the students; the laptop's microphone picks up the teacher's
    voice; speech recognition and keyword matching find students' personal information that
    relates to the words, and PRIS shows it to the teacher; the 8 participants and the
    comparison with notecards as in §5.5, and the within-subjects design as in §5.10. Design:
    the room, the four students in their video tiles, PRIS's card on the screen, what the
    teacher says and the students it matches.
  - Staff room, focus group (ICALT 2023): the paper identifies the three categories of context
    from the focus groups; no separate check of them is recorded here. Design: the staff room,
    the teachers, the lesson plan and the examples.
- Every scene that comes from a published paper ends with the paper's full reference, linked to
  its DOI where §6 has one (Jimmy, relayed Nov 25, 2026). The scene buttons follow a "Pick a
  scene" cue and read as tabs, with the picked one filled in (D73); since D79 each is a tile
  with a place and a thing on two lines, under its group's label.
- Results that follow the visitor, and the first interaction earlier (Jimmy, Dec 11, 2026, on
  the demo audit's proposals: "让结果跟着访客变 - 你说的好，可以照着改" and "把第一次交互提前 -
  这个也需要更多的引导"). Design: the Hands as Narrators and tablet scenes ask for a guess before
  they show the study's answer (the most common reason, §5.4; the study's result, §5.5) and say
  whether the guess matches; the guess is made with a "Check my guess" button (or Enter on an
  option), so moving through the options with the arrow keys guesses nothing; after the guess
  the Hands as Narrators scene shows the five reasons' counts together (§5.4), the guess marked
  in words; the staff room asks the visitor to sort its three made-up examples
  into the paper's three kinds of context and counts how many match the kind each was written
  for; the dorm and dining-hall tallies put the visitor's share beside the study's (about 70% and
  56%, §5.1); the garage says what saving or discarding the "work gloves", which its own
  result calls an old rag, means for the record. A line over the tiles says that a scene draws
  itself in under half a minute and then it is the visitor's turn, and that nothing picked leaves
  the browser. Observed (demo audit, Dec 11, 2026, Chromium): at normal speed the eleven drawings
  take 12.3 to 22.0 seconds each.

### 5.9 Ongoing: analyzing data through an AI assistant without a programming background (a first-person study of one course; D69)
Source: Jimmy's page text of Nov 24, 2026 (not in this repository). The page
`/research/data-analysis-through-ai/` uses his words; this section is the record that the
checks read. Change the page's wording only with a new text from him. The page is listed under
"Ongoing", outside the three contexts above.

Rules for this study, everywhere in this repository (pages, this file, tests, file names, commit
messages and pull requests):
- It names no participants: no instructor, teaching assistant or student names, and no course
  number or course title. The course is "one university course" at the University of Florida,
  "for students from fields outside computing".
- Only the page goes on the site. Study materials (emails, forms, survey questions, the exempt
  determination and its protocol number) stay off the site and out of this repository.
- No data and no results, and nothing about who takes part or how many, until Jimmy says so.
- His text closes with a Contact section that points to the contact details on this site: the
  public email address in §1.

Facts, in the page's order:
- Status: ongoing since November 2026. The page describes the design of the study; it holds no
  data and no results, and it does not say who takes part. Last updated: 24 November 2026.
- In short: students from non-technical fields do data mining within one semester. They start
  without programming experience and work through an AI assistant: they ask it for code, run the
  code, change it, and have to decide whether what comes back is right. The project studies that
  practice in one university course, from the inside. The instructor who designed the course, the
  teaching assistant, students who choose to join and Jimmy each record and reflect on their own
  experience, then compare what they saw.
- Why he started it: he took the course in Fall 2024, as a PhD student in human-centered
  computing; the instructor acknowledged that students use large language models, encouraged it
  and taught them how to use them. In November 2026 he happened to meet the course's teaching
  assistant and thought the course deserves a paper. Much of the published work he has read
  looks at programmers and computing students; these students are new to code.
- The course: one semester at the University of Florida, for students from fields outside
  computing. Each lab comes with printed instructions that give the prompt to send to the AI
  assistant, show the code that came back and explain it, including cases in which the code runs
  and the result is still wrong. Some steps ask the student to change code by hand or to use
  earlier code again, and there are tasks to do alone. The course ends with a group project on a
  problem that the students choose, with no printed prompts.
- The question: what are the challenges and strategies of analyzing data through an AI
  assistant, in guided labs and in one open project, for students who do not program? Four
  parts: time and attention; knowing that a result is right; the printed prompt script; the view
  from each position. The study belongs to human-computer interaction more than to classroom
  research; it uses no grades and makes no claim about how much anyone learned.
- Method: collaborative autoethnography. Four positions (student now; former student, now
  analyst, which is Jimmy; teaching assistant; designer and instructor), each with what it sees,
  does not see and writes. The same anchors for everyone: three labs and the final project, with
  the same five questions for each anchor.
- Sources: a project diary by each student co-author, with four questions after each session;
  notes on three labs from the student's own saved chats and notebooks, which stay with the
  student; a written account by each author; a coding of the printed lab instructions, move by
  move; meetings of all authors; a class survey that asks for no names. The class is small, so
  the study aims at close accounts, not statistics.
- Analysis: each author first codes their own material; the material is laid out by anchor and
  by position; themes come from the meetings; each author checks how their words are read and
  can change or withdraw them until the paper is submitted; every episode in the paper points to
  a dated record, and a quotation needs its author's approval. The coding of the lab
  instructions follows the method of the dissertation (§5.1): open coding, a codebook,
  check-coding of a sample by a second coder with the agreement reported, written rules for
  disagreements.
- Protection: the University of Florida determined the study exempt in November 2026. The class
  survey asks for no names; the instructor and the teaching assistant cannot see who answered,
  and see no answers before course grades are posted. They do not learn whether a student joined
  as a co-author, or who, until course grades are posted; taking part has no effect on a grade.
  A student's diary and notes stay with Jimmy, who is not part of the teaching team; the
  instructor and the teaching assistant read only the passages that the student releases. Until
  the paper is submitted a student can change or remove anything they wrote, and can leave. No
  course records and no grades are used. A student's text goes into an AI tool only if that
  student agrees.
- Limits: one course in one semester, with a small number of people; the diary covers the weeks
  of the final project; a diary question can change what it asks about; students write knowing
  that their instructor is a co-author; Jimmy can program, so his records of 2024 are those of
  another position; no grades, so no claim about learning more or less.
- What may be new (from what he has read so far, not a systematic review): the people; records
  explained by those who made them (Ammari and colleagues, 2025, note that logs alone do not
  show intentions or feelings); time and attention; the printed prompt script as a designed
  object; several positions on the same moments (in Kang and colleagues, 2025, co-authors
  examine one person's long record).
- Timeline: November 2026, the study is designed and determined exempt, the class survey opens,
  students can sign up as co-authors and keep the diary during the weeks of the final project.
  December 2026, the project ends, each author writes an account, and after course grades are
  posted the authors meet. January to March 2027, meetings, analysis and writing. 2027, writing
  for publication.
- Connection to his other work: the dissertation is on interest-based learning (§5.1); the final
  project of this course starts from a problem that the students choose from their own
  interests. The method here is first-person: the researcher is one of the participants.
- AI in this research: an AI assistant helps him organize notes and draft documents; it made the
  first pass of the coding of the lab instructions, under his direction, and he check-codes a
  sample by hand; no student text goes into an AI tool without that student's agreement; the
  paper will state what AI did.
- Team: Jimmy designed the study and leads it. Co-authors: the course's instructor, the course's
  teaching assistant, and students of the course who choose to join.
- Work he builds on (selected), as the page lists it. Not checked against the sources from a
  Claude Code session (those sites are blocked there); `TODO(jimmy)`: confirm each link opens
  the paper named.
  - Kang, Li, Leshed, Rzeszotarski and Lu (2025). Towards Hormone Health: An Autoethnography of
    Long-Term Holistic Tracking to Manage PCOS. CHI 2025. https://doi.org/10.1145/3706598.3713619
  - Chang, Ngunjiri and Hernandez (2016). Collaborative Autoethnography. Routledge.
    https://doi.org/10.4324/9781315432137
  - Gandhi and Muldner (2025). "That's Not the Way I Would Explain It": A Teacher-Researcher's
    Autoethnography of Learning to Program With ChatGPT. ICER 2025.
    https://doi.org/10.1145/3702652.3744228
  - Glazko, Cha, Lewis, Kosa, Wimer, Zheng, Zheng and Mankoff (2025). Autoethnographic Insights
    from Neurodivergent GAI "Power Users". CHI 2025. https://doi.org/10.1145/3706598.3713670
  - Ren, McDowell and Zhou (2026). Beyond Perspectives: A Trio-Ethnography of Interpretation
    Evolution in LLM-Supported Programming Education. https://arxiv.org/abs/2607.22463
  - Ammari, Chen, Zaman and Garimella (2025). How Students (Really) Use ChatGPT: Uncovering
    Experiences Among Undergraduate Students. https://arxiv.org/abs/2505.24126
  - Tan, Messerschmidt, Yin and Nov (2026). The Impact of Response Latency and Task Type on
    Human-LLM Interaction and Perception. https://arxiv.org/abs/2604.06183
  - Pu, Truong, Terry, Cai, Liu and Petridis (2026). Too Long to Watch, Too Short to Leave:
    Designing for Agent Micro-Waits. https://arxiv.org/abs/2610.27170
  - Su, Brasser, Reich, Jäger and Wang (2026). From Tokens to Structure: Investigating Visual
    Attention in Progressive Code Rendering. https://arxiv.org/abs/2609.24616
  - Mozannar, Bansal, Fourney and Horvitz (2024). Reading Between the Lines: Modeling User
    Behavior and Costs in AI-Assisted Programming. CHI 2024.
    https://doi.org/10.1145/3613904.3641936
  - Virk and Liu (2025). Non-programmers Assessing AI-Generated Code: A Case Study of Business
    Users Analyzing Data. https://arxiv.org/abs/2508.06484
  - Gu, Shang, Althoff, Wang and Drucker (2024). How Do Analysts Understand and Verify
    AI-Assisted Data Analyses? CHI 2024. https://doi.org/10.1145/3613904.3642497
  - Tankelevitch, Kewenig, Simkute, Scott, Sarkar, Sellen and Rintel (2024). The Metacognitive
    Demands and Opportunities of Generative AI. CHI 2024.
    https://doi.org/10.1145/3613904.3642902
  - Liu, Sarkar, Negreanu, Zorn, Williams, Toronto and Gordon (2023). "What It Wants Me To Say":
    Bridging the Abstraction Gap Between End-User Programmers and Code-Generating Large Language
    Models. CHI 2023. https://doi.org/10.1145/3544548.3580817

### 5.10 Controlled experiments (Jimmy, Nov 25, 2026; D74)
Source: Jimmy, Nov 25, 2026. He checked these facts against the method sections of the papers
and of his dissertation (2 Nov 2026 text) on 25 Nov 2026. The page `/research/experiments/`
shows them. The first table's last column gives each row's source; the co-authored rows have no
Source column and rest on the same check by Jimmy.

- Count: **six** controlled experiments as first author (the first table below, without the
  dissertation's Study 1, a secondary analysis of a colleague's experiment) and **three** more
  as co-author (the second table).
- What these designs support (Jimmy's wording): the experiments compare conditions within
  participants, in counterbalanced or randomized order; one co-authored study (AAAI HCOMP 2020)
  assigned participants to conditions at random; the dissertation's Study 1 reports an
  association, not an effect, because what students disclosed was not assigned.
- Never say: "randomized controlled trial" (only HCOMP 2020 assigned participants to conditions
  at random, and Jimmy was its third author); matching, weighting, difference-in-differences, a
  field evaluation of a whole program, retention, transfer, IRT, or a pooled meta-analysis.
- The older studies show their design only; results appear only where this file already has
  them.
- The IEEE VR 2020 row shows its analysis method only. Its results (quiz 52.9 vs. 38.9,
  t(24) = 5.06; 17 of 25 preferred the object-triggered app) stayed off the site until Dec 31,
  2026: it is an older study, and read in the table's order the quiz scores contradicted §5.4,
  which says the speech-triggered display produced better learning. Jimmy's matrix of that day
  (§18) says which is which: 52.9 with the speech-triggered app, 38.9 with the object-triggered
  one. /capabilities/ and the build page's datasheet show
  them (D122); the experiments page and the study card keep the design and the direction of the
  results.
- Working with AI in research (Jimmy's wording): "When I use AI in research, every reported
  number is re-derived from the data, every claim traces to a source, and every decision is
  logged."

First-author studies:

| Study | Design | Participants | Comparison | Analysis | Source |
|---|---|---|---|---|---|
| Rao, Huang, Kulkarni, Ragan, Chu. Identifying Student Interests for Interest-Based Learning: A Comparison of Interest Extraction from Browsing History and Social Media Posts. IEEE ICALT 2026 (dissertation Study 2) | Within-subjects; each participant gave both samples, in random order | 32 college students, retained of 77 after data-quality screening | Browsing history vs. social media posts, with a self-reported list as the baseline | Paired t-tests with Wilcoxon signed-rank checks; precision 70.0% (SD = 18.7) vs. 56.0% (SD = 18.4), as the paper's Table I prints it | Dissertation, Study 2 method and results. Note: the dissertation says "in random order"; the ICALT paper says the order was counterbalanced. Use the dissertation's wording |
| Dissertation Study 1 (2026), secondary analysis | My analysis of a colleague's within-subjects experiment: each student met an interest-based and a generic tutor; tutor order alternated across enrollment; each student's two topics were randomly assigned to the tutors | 35 undergraduate computer-science majors | How much students told the tutor about their interests vs. four session outcomes | ANCOVA adjusted for the same student's generic-session score and condition order, with Benjamini–Hochberg adjustment; reported as an association | Dissertation, Study 1 method |
| Rao, Chu, Jing, Kuang, Tang, Dong. Exploring Information Retrieval for Personalized Teaching Support. HCII 2022 (Late Breaking Posters) | Within-subjects; condition order and topics counterbalanced | 8 participants teaching simulated online classes | PRIS vs. normal notecards (usual practice) | Paired t-tests | Paper, study section |
| Rao, Chu. Enhancing the Visual Efficiency for Communicating Students' Personal Relevant Information. IEEE ICALT 2021 (short paper) | Within-subjects; topics, visualizations and virtual students randomized across conditions | 70 university students | Plain text (baseline) vs. graphical mind map vs. story illustration | One-way ANOVAs with Tukey HSD on response time, response accuracy and mental effort | Paper, sections III to VI |
| Rao, Chu, Chenore. Flexible Low-Cost Digital Puppet System. HCII 2021 | Online 2 × 2 mixed design; puppetry type within participants, order counterbalanced; story design between participants | 23 valid MTurk responses of 54 | Physical puppet enactment vs. the system's virtual animation | Two-way mixed ANOVA | Paper, §5 |
| Rao, Zhang, Chu, Jurczyk, Candelora, Su, Kozlin. Investigating the Necessity of Meaningful Context Anchoring in AR Smart Glasses Interaction for Everyday Learning. IEEE VR 2020 (workshop paper) | Within-subjects, counterbalanced | 25 analyzed of 30 | Object-triggered vs. speech-triggered learning app on smart glasses | Paired t-tests; quiz 52.9 vs. 38.9, t(24) = 5.06; 17 of 25 preferred the object-triggered app | Paper, study and results sections |
| Rao, Chu, Faris, Ospina. The Effects of Interactive Emotional Priming on Storytelling: An Exploratory Study. ICIDS 2019 | Within-subjects; condition order counterbalanced, story prompts randomized | 12 participants | Two interactive emotional-priming conditions vs. no priming | ANOVA and paired t-tests | Paper, study section |

Co-authored studies (Jimmy's author position; he did not lead them):

| Study | My position | Design | Participants | Comparison | Analysis |
|---|---|---|---|---|---|
| Kulkarni, Powell, Murphy, Rao, Chu. Everyday-Inspired Movies: Towards the Design of Movie Recommender Systems based on Everyday Life through Personal Social Media. INTERACT 2023. doi:10.1007/978-3-031-42286-7_9 | Fourth author | Within-subjects; presentation order random | 21 participants | System recommendations vs. a human-judgment baseline | Paired t-tests |
| Li, Chu, Rao, Nourani. Understanding the Effects of Explanation Types and User Motivations on Recommender System Use. HCOMP 2020 | Third author | Online mixed design; motivation scenario randomly assigned between participants; explanation type within participants, order randomized | 78 participants | Explanation types under three motivation scenarios | Mixed ANOVA |
| Zarei, Chu, Quek, Rao, Brown. Investigating the Effects of Self-Avatars and Story-Relevant Avatars on Children's Creative Storytelling. ACM CHI 2020 | Fourth author | Within-subjects, counterbalanced | 16 children aged 8 to 12 (20 recruited) | Self-avatar vs. story-relevant avatar | Repeated-measures ANOVA |

### 5.11 (held back until its preprint)
- This section is held off the site and out of this file until its preprint (Jimmy, Dec 15, 2026).

## 6. Publications (12 peer-reviewed; * = first author)

Do not hard-code citation counts or h-index on the site (they go stale) — link to Google Scholar.
DOIs: [2], [4], [5], [6] and [11] carry theirs (found by web search on Nov 25, 2026, from listings
of the papers; the publisher pages and doi.org are not reachable from the session, so Jimmy
checks them: `TODO(jimmy)`), and so was the page range of [5] (pp. 14–16), which Jimmy checks
too. [3] carries the DOI Jimmy gave (Nov 25, 2026). [1] and [8] carry the DOI their own PDFs
print, in the copies Jimmy sent on Nov 28, 2026. [7] and [9] carry DOIs found by web search on
Nov 28, 2026, from listings of the papers, and so do the volume of [9] and the volume and issue
of [7]; Jimmy checks them: `TODO(jimmy)`. [12] has two IEEE records, a workshop paper and a
poster abstract, and waits on Jimmy. [10] has no link yet.

Copies of the papers (D78). Jimmy sent PDFs of nine papers on Nov 28, 2026 for the site: [1],
[3], [4], [5], [7], [8], [9], [11] and [12]. None is hosted yet; each waits on his word:
- §15 keeps participant quotations and photos of children out of the repository, and the papers
  contain both (anonymous quotations in most; a participant's typed story in [1] Fig. 2; children
  in the figures of [5] and [8]). Hosting
  a published paper as published needs his exception to §15.
- People in figures (D31), in six of the nine: [1] Fig. 1 (a participant's hands and torso) and
  Fig. 2 (a participant's mouth and chin, beside their participant ID and their typed story), [5] Figs. 2 and 3 (photos of children), [8] Fig. 1
  (two children, faces covered) and Fig. 2 (a child, small), [9] Fig. 4 (a person's face),
  [11] Fig. 2 (six people on video, faces blurred), [12] Fig. 6 (a participant from behind).
  Three of these are images D53 took out of the repository: [1] Fig. 2, [9] Fig. 4 and
  [12] Fig. 6.
- Other people's details and work: most of the papers print their authors' email addresses ([7]
  and [9] do not), and in [1] two coauthors give personal addresses rather than university ones.
  [9] Fig. 5 reproduces two paintings by Norman Rockwell, and the paper links two files on Google
  Drive. [3] Fig. 1, a screenshot of the study's interface, shows a film's poster with an actor
  in it, and [12] Fig. 2 is the maker's product photo of the glasses, from its website.
- Hidden records that `npm run strip-pdf` reports and does not remove: [3] keeps the image's own
  metadata stream and four author records that its figures' drawing program left, naming people
  the paper does not; [8] keeps a stamping tool's private data and an earlier revision of the
  file. Each comes out, or is reviewed, before its file is hosted.
- The publisher's notice: IEEE and Springer let an author host the accepted version on a
  personal site only with their notice and the DOI on it (as web search reported their policy
  pages on Nov 28, 2026). [1] carries Springer's. [4], [5], [9], [11] and [12] carry none.
- [3] is the copy from IFIP's open library on HAL (hal-05770892). Its two cover pages call it the
  author manuscript and distribute it under CC BY 4.0, but the paper itself is Springer's typeset
  version, whose first page says it is under exclusive licence to Springer Nature. `TODO(jimmy)`:
  say which licence holds (or that IFIP's agreement with Springer allows reposting it) before it
  is hosted; until then the site links its DOI. The CC BY of the cover pages would not cover the
  film poster in its Fig. 1.
- [7] and [8] came as the publishers' own versions. ACM lets authors host only their own
  version, not this one. For AAAI the sources disagree (its copyright form is reported to allow
  the author's own page; its permissions page is reported to keep the published version to its
  library), so [7] waits on the form Jimmy signed. Both papers are reported free to read at the
  publisher (`TODO(jimmy)` check), and the site links their DOI.

Jimmy sent the last three on Nov 29, 2026, [2], [6] and [10], with the slides of his DTRUE 2026
talk (D86). None is hosted yet; each waits on his word:
- Versions: [2] is the authors' final manuscript in IEEE's layout, not IEEE's PDF; [6] is the
  authors' copy, not Springer's ("Disclaimer: This is authors' copy." on p. 1 and every even
  page); [10] is his own manuscript of the extended abstract, not an EPiC copy; the slides are
  the talk's deck, on the conference's template. None carries a publisher's notice.
- People in figures (D31): none in [2] (a chart), [10] (a diagram) or the slides (pictograms).
  In [6]: children in Fig. 1 (from another paper, faces blurred) and Fig. 8 (the child of [8],
  face covered); an adult in a VR headset (Fig. 4) and hands (Figs. 3 and 5), from other papers;
  hands, arms and legs whose owner the paper does not name in Figs. 7, 10, 11 and 12 (Fig. 11
  is the photo D53 asks about), in what look like rooms of a home in Figs. 7 and 10.
- Quotations: none, in the three papers or the slides.
- Other people's details and work: [2] and [6] print their coauthors' university email
  addresses, and [6] their ORCID iDs. [6] thanks two people who are not authors by name, takes
  Figs. 1–5 from five other papers (credited only in their captions) and Figs. 8 and 9 from [8]
  (Fig. 9 without a credit), and shows cartoon art whose source it does not give. [10] names
  others only in its references. The slides carry the conference's artwork on every page (its
  wordmark and six organizer and partner logos) and pictograms whose source they do not give.
- Hidden records: in [6], one photo carried camera and location data, five an author's name and
  creation times, and one capture times and a thumbnail; `npm run strip-pdf` blanks them all and
  reports nothing it cannot handle. [2], [10] and the slides carry no photo metadata. [10]'s
  document information names Jimmy alone, as its byline does. Every page of the slides embeds
  the organizers' whole poster (its program, the venue's street address, placeholder boxes) and
  their header art, almost all of it hidden by clipping, which strip-pdf does not remove.
- Hosting waits on: for [2], his word that it is the text IEEE published, and IEEE's notice and
  the DOI on p. 1; for [6], Springer's notice and the DOI on p. 1, his exception to §15 for
  Figs. 1 and 8, the people in its figures, and the figures from other papers; for both, his OK
  for the coauthors' addresses; for [10], the final author list and the proceedings question;
  for the slides, the points below.
- [2]: the paper's own Table I (p. 3) prints precision 70.0% vs. 56.0% (SD 18.7 and 18.4). Jimmy
  chose these on Dec 17, 2026 for facts.md and every page (§5.1). His DTRUE abstract cites [2]
  as pp. 59–63 (its reference [15], p. 3), the pages his citation of Dec 15, 2026 gives too.
- `TODO(jimmy)` [6]: the Springer volume as web search reported it (Nov 29, 2026, from dblp):
  LNCS 12770, *Virtual, Augmented and Mixed Reality* (VAMR 2021, within HCII 2021), pp. 676–694.
  The copy is the authors' copy recompiled on Nov 24, 2026: confirm that its text is the
  accepted one.
- `TODO(jimmy)` [10]: the file names only Jimmy (the byline, the Figure 1 caption's "by the
  author", the document information), while the certificate and §5.3 give three authors: send
  the final version. Also open: whether this abstract itself appears in the EPiC volume (the
  call, as search reported it, has full papers submitted after the conference); search results
  named the series both "EPiC Series in Computing" and "EPiC Series in Technology"; §5.3 keeps
  "Computing", his word.
- `TODO(jimmy)` slides: "Dr." before his name on pp. 1 and 28 (the site's display name does not
  carry it, §2); the conference's artwork, with the whole poster hidden by
  clipping; his coauthors' agreement; alt texts that are file names. Answered on Nov 29, 2026
  (D87): the demo address on pp. 19 and 28 and the two QR codes open the talk's version of the
  demo, a build that Jatin Verma runs on Cloudflare (§5.3), not this site's copy; this file does
  not record the address.

Videos (D85). Two papers link their video on Jimmy's YouTube channel, beside the paper, with its
length (the decision made in the session on Nov 29, 2026, 16:55 ET, as Jimmy asked the sessions
to decide). Titles as uploaded and lengths from the channel's uploads list, publish dates from
its RSS feed, all read on Nov 29, 2026:
- [1] `RTCDxiQVwL8` "Hands as Narrators: what happens when a storyteller returns to their own recording? (ICIDS 2026)", 4:19. Published 2026-11-28.
- [10] `XIZID45ag-c` "A Design Framework for Gamified, LLM-Assisted Crowd-Sourced Urban Digital Twins | DTRUE 2026", 0:50. Published 2026-11-20.

[1]'s video is also listed under the Hands as Narrators scene (§5.8, D89; on /scenes/ since D109), as "On
video, a whiteboard summary of the paper: Hands as Narrators (4:19)". It is a whiteboard
animation: the script of the video, which Jimmy sent on Nov 30, 2026, calls it his whiteboard
video of the paper.

[6]'s video `OX2zRUeDojg` and [12]'s `9AHrOjfYdMc` stay where they are, on their build pages
(§7), and the publication lists do not link them. The 30-second IEEE VR 2020 teaser is not used:
it shows another person (D31). Its id is not written here (§7 "Kept off the site").

The publication timeline on /publications/ (Jimmy, Nov 29, 2026; D83): the years 2024 and 2025,
which have no paper, are marked "Full-time dad", with small line drawings of everyday care (a
stroller on a walk, a picture book under a lamp, building blocks) that show objects and an
adult's hands only. That label is the only text they carry; §15's exception for family members
covers exactly this and nothing more.

Venue names (Jimmy, Dec 17, 2026): every entry on the publication lists shows its venue's full
name, as the 2026 papers do, in the site's own citation order (authors, year, title, venue,
publisher and pages). The names, and where each comes from; Jimmy checked every one of them,
ordinals included, on Dec 17, 2026:
- [1] 19th International Conference on Interactive Digital Storytelling (ICIDS 2026): Jimmy.
- [2] 2026 IEEE International Conference on Advanced Learning Technologies (ICALT): Jimmy's
  citation of Dec 15, 2026.
- [3] 19th IFIP Conference on Human-Computer Interaction (INTERACT 2023): the HAL record on the
  first page of the copy Jimmy sent on Nov 28, 2026 ("19th IFIP Conference on Human-Computer
  Interaction (INTERACT), Aug 2023, York, United Kingdom").
- [4] 23rd IEEE International Conference on Advanced Learning Technologies (ICALT 2023): the
  conference's own site, as web search reported it on Dec 17, 2026.
- [5] 21st IEEE International Conference on Advanced Learning Technologies (ICALT 2021): Jimmy's
  words of Nov 28, 2026 (§10).
- [6] 23rd International Conference on Human-Computer Interaction (HCI International 2021): the
  Springer volume's subtitle ("Held as Part of the 23rd HCI International Conference, HCII
  2021"), as web search reported it on Dec 17, 2026.
- [7] Eighth AAAI Conference on Human Computation and Crowdsourcing (HCOMP 2020): the copy's own
  running head.
- [8] ACM CHI Conference on Human Factors in Computing Systems (CHI 2020): ACM's name for the
  conference (the copy prints "CHI 2020, April 25–30, 2020, Honolulu, HI, USA").
- [9] 12th International Conference on Interactive Digital Storytelling (ICIDS 2019): the
  Springer volume's subtitle, as web search reported it on Dec 17, 2026.
- [10] Digital Twins for Resilient Urban Environments (DTRUE 2026), UF Jacksonville Campus: the
  name in §10.
- [11] 24th International Conference on Human-Computer Interaction (HCI International 2022),
  Late Breaking Posters: Jimmy's own citation of [11] in the copy of [4] he sent (its reference
  [16]).
- [12] IEEE Conference on Virtual Reality and 3D User Interfaces (IEEE VR 2020): IEEE's name for
  the conference, as web search reported it on Dec 17, 2026 (its workshops' proceedings are
  "IEEE Conference on Virtual Reality and 3D User Interfaces Abstracts and Workshops").

Refereed conference papers
1. *Rao, N., Lanzino, A., Chenore, R., Adhikari, I., Brown, S. A., Quek, F., & Chu, S. L. (2026).
   Hands as Narrators: Characterizing Idea Reuptake from Hand Enactment in Story Writing. In
   19th International Conference on Interactive Digital Storytelling (ICIDS 2026), Part II,
   Springer LNCS vol. 17343, pp. 144–163. Full paper. First online Nov 24, 2026 (the volume is dated
   2027). DOI 10.1007/978-3-032-46125-4_11. Volume, pages, date and DOI as the first page of the
   author's copy Jimmy sent on Nov 28, 2026 prints them; the conference's full name as Jimmy's
   citation of Dec 15, 2026 gives it ("In International Conference on Interactive Digital
   Storytelling (ICIDS 2026), pp. 144–163. Springer."), with the ordinal Jimmy gave on Dec 17,
   2026 ("19th International Conference on Interactive Digital Storytelling (ICIDS 2026)"). The
   conference took place on **Nov 30–Dec 4, 2026** at Ramkhamhaeng University, Bangkok, Thailand
   (Jimmy, Dec 17, 2026; past). The site lists the paper under **2026**, the year of the
   conference and of its first appearance online (Jimmy, Dec 17, 2026); the volume's own year is
   2027.
2. *Rao, N., Huang, Z., Kulkarni, A., Ragan, E., & Chu, S. L. (2026). Identifying Student
   Interests for Interest-Based Learning: A Comparison of Interest Extraction from Browsing
   History and Social Media Posts. IEEE ICALT 2026. Full paper. In 2026 IEEE International
   Conference on Advanced Learning Technologies (ICALT), IEEE, pp. 59–63.
   DOI 10.1109/ICALT68022.2026.00023 (one listing). Proceedings name, publisher and pages as
   Jimmy's citation of Dec 15, 2026 gives them ("In 2026 IEEE International Conference on
   Advanced Learning Technologies (ICALT), pp. 59–63. IEEE."), which settles the pages that
   listings had disagreed on. The site prints them in the order of its other entries (venue,
   publisher, pages).
3. Kulkarni, A., Powell, L., Murphy, S., Rao, N., & Chu, S. L. (2023). Everyday-Inspired Movies:
   Towards the Design of Movie Recommender Systems Based on Everyday Life through Personal Social
   Media. 19th IFIP Conference on Human-Computer Interaction (INTERACT 2023), Springer,
   pp. 160–169. DOI 10.1007/978-3-031-42286-7_9 (Jimmy,
   Nov 25, 2026).
4. *Rao, N., Li, Q., Murphy, S., & Chu, S. L. (2023). The Context for Contextualizing: Design
   Implications for Adaptive Teacher Support Systems for More Relevant Instruction. 23rd IEEE
   International Conference on Advanced Learning Technologies (ICALT 2023), pp. 71–73. DOI 10.1109/ICALT58122.2023.00027.
5. *Rao, N., & Chu, S. L. (2021). Enhancing the Visual Efficiency for Communicating Students'
   Personal Relevant Information. 21st IEEE International Conference on Advanced Learning
   Technologies (ICALT 2021), pp. 14–16. Best Short Paper nomination
   (Jimmy, Nov 28, 2026; §10). DOI 10.1109/ICALT52272.2021.00011.
6. *Rao, N., Chu, S. L., & Chenore, R. (2021). Flexible Low-Cost Digital Puppet System.
   23rd International Conference on Human-Computer Interaction (HCI International 2021), Springer
   LNCS. DOI 10.1007/978-3-030-77599-5_46.
7. Li, Q., Chu, S. L., Rao, N., & Nourani, M. (2020). Understanding the Effects of Explanation
   Types and User Motivations on Recommender System Use. Eighth AAAI Conference on Human
   Computation and Crowdsourcing (HCOMP 2020), pp. 83–91 (in its Proceedings), as the proceedings
   copy Jimmy sent on Nov 28, 2026 prints them. Volume 8, issue 1, DOI 10.1609/hcomp.v8i1.7466
   (web search, Nov 28, 2026; `TODO(jimmy)` check).
8. Zarei, N., Chu, S. L., Quek, F., Rao, N. J., & Brown, S. A. (2020). Investigating the Effects
   of Self-Avatars and Story-Relevant Avatars on Children's Creative Storytelling. ACM CHI
   Conference on Human Factors in Computing Systems (CHI 2020).
   DOI 10.1145/3313831.3376331 (as the paper prints it, in the copy Jimmy sent on Nov 28, 2026).
9. *Rao, N., Chu, S. L., Faris, R. W., & Ospina, D. (2019). The Effects of Interactive Emotional
   Priming on Storytelling: An Exploratory Study. 12th International Conference on Interactive
   Digital Storytelling (ICIDS 2019), Springer LNCS vol. 11869,
   pp. 395–404. DOI 10.1007/978-3-030-33894-7_42 (volume and DOI: web search, Nov 28, 2026;
   `TODO(jimmy)` check).

Extended abstracts, posters, workshop papers
10. *Rao, N., Verma, J., & Prator, A. (2026). A Design Framework for Gamified, LLM-Assisted
    Crowd-Sourced Urban Digital Twins. Digital Twins for Resilient Urban Environments (DTRUE
    2026), UF Jacksonville Campus. Extended abstract;
    oral presentation, Nov 20, 2026; proceedings: EPiC Series in Computing. Best Paper Mention.
    Authors, order and title as the DTRUE 2026 certificate gives them (Jimmy, Nov 25, 2026).
11. *Rao, N., Chu, S. L., Jing, Z., Kuang, H., Tang, Y., & Dong, Z. (2022). Exploring Information
    Retrieval for Personalized Teaching Support. 24th International Conference on Human-Computer
    Interaction (HCI International 2022), Late Breaking Posters, Springer, pp. 191–197. DOI 10.1007/978-3-031-19682-9_25.
12. *Rao, N., Zhang, L., Chu, S. L., Jurczyk, K., Candelora, C., Su, S., & Kozlin, C. (2020).
    Investigating the Necessity of Meaningful Context Anchoring in Augmented Reality Smart Glasses
    Interaction for Everyday Learning. IEEE Conference on Virtual Reality and 3D User Interfaces
    (IEEE VR 2020), workshop paper and poster.

TL;DR lines for first-author papers (D28). A line marked DRAFT stays hidden until Jimmy removes
the mark. On Dec 15, 2026 Jimmy asked for crisp one-line takeaways for the published 2026
papers, so [1], [2] and [10] carry no mark and are live, each with one number at most.
`TODO(jimmy)`: read the three; [1] follows his own words, [2] and [10] were worded from this
file, and any of them goes back to DRAFT on his word.
- [1] Writers who acted out story ideas with their hands spent, on average, about a quarter of
  their writing time revisiting those recordings.
- [2] Students confirmed about 70% of the interests an AI read from their browsing history, a
  higher share than from their social posts, but the posts said more about each interest.
- [4] `TODO(jimmy)`: one sentence.
- [5] `TODO(jimmy)`: one sentence.
- [6] DRAFT: A low-cost puppet storytelling system: 3D-printed puppets tracked by a YOLO detector
  and IMUs, animated live in Unity.
- [9] `TODO(jimmy)`: one sentence.
- [10] A flood map that confirms an event only when a sensor, a resident and a social post all
  report from the same map cell.
- [11] `TODO(jimmy)`: one sentence.
- [12] DRAFT: On AR smart glasses, showing information when the learner asked for it led to better
  learning and task scores; showing it when the camera recognized an object felt more immersive
  and usable.

In preparation (list only if Jimmy approves — D28 "Working papers")
- *Rao, N., et al. Two-study synthesis of the dissertation.
- *Rao, N. Teacher autonomy and automation in teacher-support technologies: a survey of 81
  studies, updated for 2021–2026 generative-AI systems.

Optional (on Google Scholar, omitted from recent CVs — ask Jimmy): 饶正寿, 饶楠杰, 孙晖, 翁雨雄
(2019). 人工智能改变医院管理之探讨. 中国数字医学 14(1), 24–25.

## 7. Builds (projects page; "datasheet" facts)

| Build | When | Facts | Media |
|---|---|---|---|
| Self-healing local AI video pipeline and native macOS power tool (the Dec 8, 2026 blog post; added Dec 9, 2026; build page since Dec 18, 2026, D118, from this row and its "Hardest bug & fix") | Dec 2026 | Jimmy, Dec 9, 2026, matching his Dec 8 post: a whiteboard-video pipeline that runs fully offline on a 16 GB Apple Silicon iMac (Metal MPS), with $0 in cloud API cost. An 18-second zero-shot clone of his own voice (VoiceStudio / OmniVoice) is checked by Faster-Whisper forced alignment across 26 segments, which a Python script of his (`make_voice_clone.py`, named in the post) sends to the local voice engine: the check caught 7 slurred CLI acronyms, which he patched by keeping the code spelling on screen and changing only the speech input, reaching 26 of 26 zero-diff transcripts and about 30 ms audio-video sync while reusing the cached audio of the other 19 segments (73%). With it, a macOS blackout tool that runs no daemon (`ioreg` / `IOHIDSystem`, `caffeinate`, `pmset`, `osascript`) | blog post `/blog/2026-12-08-imac-blackout/` and his YouTube video `3cQPw02PDNg` (both already on the site) |
| CS-UDT flood digital twin (demo files on this site; the talk's version: 5.3) | 2026 | See 5.3 | demo files; `TODO` screenshots |
| LociVision (public demo on Jimmy's Cloudflare Worker, D93, D101; AWS backend, D100; the static demo this site served, D92, retired by D101) | 2026 | See "LociVision" below | the public demo; `TODO` screenshots |
| Feng Shui × HCI: Spatial Reading (LociVision's spatial reading, a demo of its own on the same Worker since Dec 4, 2026, D104) | 2026 | See "LociVision" below: the build in depth (D102) and the split (D104) | the public demo |
| Lucky's Purple Adventure (D96) | Dec 2, 2026 | See "Lucky's Purple Adventure" below | the game's own page |
| Sweet Hop: a 3D clay bakery contraption game (D119; version 3.0, D122) | Dec 2026 | See "Sweet Hop" below | the web version on GitHub Pages and the public repository; the game's first screen, captured by the session as the poster of its click-to-play box |
| Which baseline? A Florida FAST reading audit (D120) | Dec 2026 | See "Which baseline?" below | the interactive comparison on GitHub Pages and the public repository |
| LLM interest-extraction pipeline | ICALT 2026 study | Qualtrics front end, JavaScript backend, OpenAI API, five-step extraction prompt, no cross-call retention; used by 77 participants | `TODO` diagram |
| Gaze + interaction-log study platform | ICIDS 2026 study (`TODO` build year) | WebGazer.js gaze stream synchronized with time-stamped scrubbing and keystrokes; each inferred episode anchored to a logged event to offset webcam gaze noise; N = 24 | `TODO` |
| Academic revision checklist (open source, github.com/JimmyRaoUF/academic-revision-checklist) | Oct 2026 (v1.0.0 published Oct 29, 2026) | A revision checklist for academic English, written for a first-time reader: 66 rules (54 with a sentence from the dissertation before and after the fix, 62 with a way to check for it), a 16-item quick list, the method "one case, one rule, the whole document" (fix the sentence where a reader stopped, write the fix as a rule that can be checked, then check the whole document for it), reading protocols, and a script that lists candidates for the mechanical checks (Python 3, no other packages; reads .tex, .md and .txt). The rules come from five weeks and more than 60 revision rounds of his English-language HCI dissertation; each began as one sentence where a reader stopped. In his own revision an abbreviation check flagged 13 places, of which 3 were real problems (the v1.0.0 script has no abbreviation check). "Reads like AI" there means the places where a first-time reader stops or reads twice; it is not a tool for getting past AI detectors. Use: as a checklist, as a Claude Code skill, or pasted into another AI assistant. Rules written in Chinese with English example sentences; SKILL.md in English. Text CC BY 4.0, scripts MIT. First posted in a Zhihu answer. Source: the repository README, v1.0.0 | `TODO` screenshots |
| Unity puppet storytelling system (NSF) | 2018–21 | 3D-printed puppets animated in Unity in real time; position from a YOLO detector trained on 148 labeled images; rotation from BBC micro:bit and Aimxy IMUs over Bluetooth; Python bridge into Unity over UDP and shared memory; perception study with 23 MTurk workers; supported on site with elementary-school teachers | YouTube `OX2zRUeDojg`, and the development clips below (D85); old-site images `PuppetSystemcomp1.jpg`, `Enactment1.png`, `enactment.png`, `p2cap.jpg` |
| AR smart-glasses apps | IEEE VR 2020 | Two Android apps for Vuzix Blade: display on object detection (real-time color detection) vs. on spoken request; N = 25; 92.9% inter-rater agreement on task performance | YouTube `9AHrOjfYdMc`; `ObjectInter.jpg` |
| CTE activity recognition for bench electronics | `TODO` | Breadboarding and soldering recorded with Tobii Pro Glasses 3 (first-person video + gaze) and a GoPro; GPT-4o vision stage (frame extraction, prompt design, activity summaries); compared GPT-4o vs. GPT-4 task identification and API cost; revived the project's React/TypeScript + Node/Flask + Docker Compose dashboard; built with two student researchers | `TODO` |
| Humanoid telepresence robot — ANA Avatar XPRIZE | Sept 2021 | On-site leader of four-person Team Limitless; 300+ lb humanoid telepresence robot (NVIDIA Jetson) with motion-capture teleoperation; 37 teams from 15 countries; semifinalist; re-scoped the system overnight after the power converter failed | YouTube `u9nYUBc-_s0` (XPRIZE channel; start at 74 s) |
| Humanoid robot behavior imitation (B.Eng. thesis) | 2016 | Kinect-based human action recognition driving a humanoid robot over Wi-Fi; Outstanding Thesis Award (top 1%) | `TODO` |
| Wearable baby thermometer (Galaxy Studio) | 2012–16 | Designed and iterated; later commercialized and sold in the U.S. | `TODO` |
| IoT Curiosity Detector for Connected Learning: the Tracker Toolbox | 2020–22 | Tracker Toolbox, a Chrome extension (2020 to 2022, unpublished): it logs clicks, scrolls, searches and WebGazer.js gaze, maps them to page content, and asks learners two self-report questions every 60 seconds. Don't mention a competition placement. (Jimmy, Nov 24, 2026.) | YouTube `zzlthBSD1ns`, captioned neutrally "2021 UF IoT Design Competition entry video" (D85, decided Nov 29, 2026: the site does not say it shows the Tracker Toolbox and ties it to no paper) |
| Engagement dashboards — The Teaching Lab (internship) | 2022 | Two interactive dashboards of student-engagement data for program directors; centralized web grading system | `TODO` |

LociVision (D92). Source: Jimmy's handoff of Nov 29, 2026 (17:29 ET), after his message that
day asking for a way for visitors to try LociVision as soon as possible, following the CS-UDT
approach ("locivision的情况请你参照我刚发你的dtrue hosting方法思索下，如何尽快能让访问者试用"). In
the words the site uses:
- What it is: "LociVision is a home memory for where things are. Pins on a floor plan keep dated
  photo layers; Claude reads each photo and proposes what is there, and nothing is saved until
  the owner confirms."
- Built with: Claude Code. Stack: FastAPI and React. Status: system built; evaluation not
  started. (Until D101 the Stack line added "in the demo, the backend runs in the browser via
  Pyodide", which was said of the static demo below.) Since Dec 4, 2026 (D102) the site says
  "no user study yet" instead of "evaluation not started": the Fact Sheet below reports an
  offline test of the spatial reading's retrieval, and says "No user study".
- The public demo since Dec 4, 2026 (D101), in Jimmy's words of that day: the new version,
  deployed to the same Cloudflare Worker address, is bilingual ("中英双语（默认按浏览器语言，非中文
  环境默认英文 `EN`）"), with "「预存真实示例 + 实时 AI」双轨模式（顶栏显示 `Demo Household · Live
  AI`）"; "它不仅同样在浏览器内秒开加载虚构住户和真实预生成解读（零等待），还支持访客直接上传照片跑实时
  Claude 识图与新增的「风水 × HCI（古典居室文本 × 环境心理学/HCI 文献）」受控空间解读（单 IP 每小时限
  10 次）". What the site should say, in his words: "公开演示在浏览器内预载了一户虚构住户与真实模型生成
  的示例记录（可直接浏览交互），同时接入了线上代理支持实时照片识图与受控空间解读（每 IP 每小时限 10 张
  照片，支持中英双语）", in the site's plain style.
- The public demo as deployed (Jimmy, Dec 4, 2026, in two messages after he rebuilt it with real
  model output, put it online and checked it there; D101). The later message is the final word;
  in his words:
  - The sample: "线上 Worker 演示在虚构住户（`Demo Household · Live AI`）框架下，预载了 4 张去除了
    EXIF 的日常空间实拍示例照片与 6 张插画/占位图，以及 `claude-sonnet-5-5` 预先生成的真实中英双语
    记录与空间解读", and the site should say "住户与平面图是虚构的，里面预载了示例照片和真实模型预先
    生成的记录与解读", without calling the real photos made up. (The earlier message: the four
    photos are his own, "我自己实拍并公开授权使用的真实生活/空间照片".) This repository holds none of
    them (D101). Correction (Dec 11, 2026): the six other pictures are not illustrations or
    placeholders. They are 6 images made from 3 of the 4 photos: 3 copies with the 4 × 4 grid
    drawn on and 3 thumbnails, 10 pictures in all. Observed in the served sample files on Dec 11,
    2026; corrected on Jimmy's word to fix descriptions that did not match ("改掉对不上的说明",
    Dec 11, 2026; he also said the sample photos may stay as they are: "LociVision
    的样例照片没关系，这部分隐私没问题").
  - Pyodide: "公开 Demo 的 FastAPI + SQLite 后端依然通过 Pyodide 在访客浏览器本地运行，仅实时识图与
    空间解读走 Cloudflare Worker 流式代理".
  - The model: "实时识图与受控空间解读锁定的模型均为 `claude-sonnet-5-5`".
  - The limit and the fallback: the photo reading and the spatial reading share one KV rate
    limiter ("实时识图与受控空间解读合计每 IP 每小时 10 次"); "超过每小时 10 次限流或访客在知情弹窗点
    「Not now」不发送照片时，自动回退到本地示例结果（Sample result）".
  - What it keeps: "Cloudflare Worker 与 KV 依然不保存任何照片或解读内容，仅保存 1 小时到期的哈希
    IP 计数；访客首次发送照片前会看到单次知情提示，照片经 Worker 转发给 Claude API，本站服务器不留存，
    后续由 Anthropic 按其 API 条款处理". This confirms for the new version the statement of Dec 1
    below.
- In the words the site uses: a made-up household and floor plan, preloaded with sample pictures
  (four real photos of everyday spaces, with their metadata removed, and six images made from
  three of them: three with the 4 × 4 grid drawn on and three thumbnails; until Dec 11, 2026 the
  site said "six illustrations or placeholders", corrected as the bullet above says) and records
  and readings Claude made in advance, in Chinese and English, to browse at once; through a
  Cloudflare Worker, Claude reads photos a visitor sends and gives a controlled spatial reading
  that pairs classical Chinese texts on the home (feng shui) with environmental psychology and
  HCI research; photo readings and spatial readings together, 10 per hour per IP address (on
  the home page, 10 photos per hour per IP address); past the limit, or after "Not now", a
  sample result; before a photo is sent, a notice, not shown again in that tab once the visitor
  agrees (until Dec 11, 2026 the site said "a one-time notice"; see "Observed in the public
  demo" below); the model, claude-sonnet-5-5, for
  live readings and the photo records and readings made in advance (the sample notes import made
  in advance names claude-opus-5-5: see "Observed in the public demo" below); the FastAPI and
  SQLite backend in the browser via Pyodide, with only the live readings through the Worker (the
  photo reading comes back in one piece; only the spatial reading streams); in English and
  Chinese, following the browser's language (Chinese, or else English).
- The static demo (/demos/locivision/, D92), retired on Dec 4, 2026 (D101): Jimmy asked to
  delete it, since its "Mock AI" badge, its "Claude not configured / mock mode" setting and
  its "Mock ..." fallbacks made it look like a shell around fake data ("删除本仓库里 11 月 30 日那
  套带 `Mock AI` 的旧静态构建产物，避免任何访客再看到旧界面（同时给仓库瘦身）"), and to put at its
  address a minimal page that goes straight to the Worker, with a link as a fallback, so that
  anyone with the old address reaches the new demo. What it was: a static build in which the
  app's real backend ran inside the visitor's browser (Pyodide in a Web Worker) on a made-up
  home; there was no server and no Claude call, and each visitor's changes stayed in their own
  browser. The sample photos were placeholders, and their answers were written by hand; the
  app's banner and its review screen said so. The first visit downloaded about 20 MB.
- The app's source is private, and so is its history; the site links neither. The static demo's
  files were served as they were built (built from that source at commit 60a8746) and were not
  edited here; since D101 the repository holds none of them (they stay in its history).
  (The AWS backend is a separate, public repository: see below.)
- Not on the site: numbers from the owner's log, study plans, results or hypotheses, commit
  counts, build time, real floor plans, family names and the city.
- The live version as of Dec 1, 2026 (Jimmy; D93), in his words: it "calls `claude-sonnet-5-5`
  through a Cloudflare Worker to extract items with Set-of-Mark coordinates and stacking
  relations on the made-up home, rate-limited to 10 photo analyses per hour per IP with
  automatic fallback to mock drafts". Address: https://locivision-demo.raon-3fc.workers.dev (it
  opens /demos/locivision/ there). Its own banner, read on Dec 1, 2026, says that changes stay
  in the browser, that photo capture calls Claude Vision (10 per hour per IP), that it proposes
  only until the visitor confirms, and that Ask uses sample search. So the photos a visitor
  analyzes there go to the Worker and to Claude.
- What the live version keeps (Jimmy, Dec 1, 2026), in his words: "Neither my Cloudflare Worker
  nor Cloudflare KV stores uploaded photos (KV stores only hashed IP counters with a 1-hour TTL
  for the 10/hr rate limit). Analyzed photos are forwarded in memory to the Anthropic commercial
  API, which does not train models on API inputs." Anthropic's own pages, as a web search
  reported them on Dec 1, 2026, say the same of training, and that by default it deletes API
  inputs and outputs within 30 days of receipt (longer for inputs flagged under its Usage
  Policy). The build page's Privacy line says this in plain words; /privacy covers this site
  only, and the live version runs elsewhere. (Since Dec 11, 2026, /privacy also names the
  Worker's host and what a photo sent there does, under "What third parties see", on Jimmy's
  word of that day: "改掉对不上的说明".)
- Confirmed for the version of Dec 4, 2026 (Jimmy, that day; D101): the Worker and KV keep no
  photos and no readings, only the hashed counts for an hour; before the first photo the visitor
  sees a one-time notice; a photo goes through the Worker to the Claude API; Anthropic then
  handles it under its API terms (his words are in the bullet on the public demo above).
- The marks on /builds (Jimmy, Dec 1, 2026; D93): AI and LLMs, Web and dashboards, and Sensing
  and tracking (pins on the floor plan, Set-of-Mark grid localization, what is stacked on
  what); not 3D, XR and robots, Hardware or User study.
- Recent on the home page (D93): an item dated Nov 30, 2026, linking the build page and the
  demo (D101: "Try the demo").
- Confirmed by Jimmy on Dec 1, 2026 (D92's open questions): the made-up household of the demo
  (a partner, a young child, grandparents nearby) may stay as it is; Pyodide's MPL-2.0 is
  accepted; the accessibility issues inside the demo app are fixed later, in its own build;
  the 23 MB the demo adds to the repository is accepted (moot since D101: the files left).
- The scene of a home (Jimmy, Dec 1, 2026; D94; §5.8; on /scenes/ since D109): LociVision on a made-up garage shelf.
  Besides the lines above, it uses two things the static demo showed (D92): its photos carry a
  4 × 4 grid (columns A to D, rows 1 to 4), and a thing that a newer photo covers is kept on
  record as buried, not gone (the demo marks such things "Buried"). The shelf, its things, the
  proposals (paint cans, an old rag proposed as work gloves, an extension cord) and the things to
  find (a drill battery behind an orange box, spare light bulbs in a blue bin, a missing bike
  pump) are made up for the scene.
- Built: 2026 (Jimmy, Dec 1, 2026), shown on /builds as the build's year.
- The AWS backend (Jimmy, Dec 3, 2026; D100): his public repository
  https://github.com/JimmyRaoUF/locivision-aws-bedrock, linked on the build page as "AWS Enterprise Backend (Code & Kiro Specs)", beside the live version, which stays as it is.
  In his words, beside the browser and edge prototypes the project has "基于 Python FastAPI、
  Amazon Bedrock (Claude Sonnet 4.6)、Bedrock Guardrails (PII 护栏)、CloudWatch 可观测性与 Qdrant
  向量检索的企业级后端（仅使用合成演示数据）". The page says it in one sentence: "Beside the browser and edge demos, LociVision has an enterprise backend built with Python FastAPI, Amazon Bedrock (Claude Sonnet 4.6), Bedrock Guardrails for personal data (PII), CloudWatch observability and Qdrant vector search, on synthetic demo data only."
  Read on Dec 3, 2026: the repository is public and its README says the same. Its files in both
  commits were scanned with the private list of household strings: none of the data appears;
  the README names the private repository once, to say that it stays private.
- The AWS backend as its public repository shows it (read Dec 4, 2026, at commit b7785b9; D102),
  in the words the site uses: it ports the photo reading (the inventory extractor, not the
  spatial reading) from the public edge demo to Amazon Bedrock. Claude Sonnet 4.6 through the
  Bedrock Runtime's Converse API, falling back to Claude Haiku 4.5; the structured output comes
  through Bedrock's `toolConfig`, with the tool call forced (`toolChoice`); Bedrock Guardrails
  anonymize or block personal data (PII), and a guardrail intervention stops the request with
  HTTP 422; CloudWatch Logs take JSON records and CloudWatch Metrics take latency, input and
  output tokens, estimated cost, guardrail interventions and errors; Qdrant runs a top-K cosine
  search over `sentence-transformers` embeddings, with category filters (not a hybrid search);
  FastAPI serves it; every answer is a draft that needs human review. Synthetic fixtures only.
  A Kiro spec holds its requirements (in EARS form, "WHEN … THE System SHALL …"), design and
  tasks. 12 tests: 10 offline (AWS calls stubbed with botocore's Stubber, Qdrant in memory,
  FastAPI's TestClient) and 2 that run only against live AWS, with credentials. The repository reports no test results, so the site did not say that the live ones passed;
  since Dec 31, 2026 (§18) /capabilities/ says that all 12 pass, on his run. Jimmy's message
  of Dec 4, 2026 also called its search "hybrid" (混合语义检索); the code shows cosine search only,
  so the site says that.
- The build in depth (Jimmy, Dec 4, 2026; D102). Source: his "Build Fact Sheet" for LociVision's
  spatial reading ("LociVision: Feng Shui × HCI Reading — Build Fact Sheet", status as of
  2026-12-04), exported from the app's own session and sent that night with two updates in his
  words: the nine public-demo patches were rebuilt with real Claude output ("用真实 Anthropic API
  跑通 `--real` 重建（生成 2 条完整中英双语真实解读）") and deployed to the Worker (version
  98ef7e1a, `kb_version` 5fecd4b6098e, 87.86 KiB); and the live path was tested for real: the
  backend's live test (`test_live_fengshui_reading_cites_only_the_knowledge_base`) and two
  Playwright runs against the deployed Worker passed with no errors (`prod_phone_en`, which
  streamed two real `/api/reading` answers, 4 observations, `mock=false`, the language switch in
  step; and `prod_desktop_zh`), and a scan of 33 files against the 742 private strings and the 11
  private photos found nothing. He asked for the page to keep the app branch's CI (171 frontend
  tests) apart from the public-demo patches (188 frontend tests and 18 Worker tests), not added
  up. In the words the site uses:
  - Build time, on his machine only. Three source texts, stored byte for byte with their
    provenance and rights, none of them public: a Project Gutenberg edition of the Yellow
    Emperor's Dwelling Classic, a carpenters' manual of unknown source, and excerpts from a
    modern commentary on the Book of Changes (under copyright). Cut along each text's own
    structure into verbatim chunks of 60 to 360 characters: 221 chunks, of which 130 are
    candidate prose (21 text, 14 building, 95 modern); rites, calendars, spells and front matter
    are left out of the search. One situating sentence per candidate chunk (130), in Chinese and
    English, written by Claude; a second Claude reader checked each against its chunk and logged
    49 corrections; no person has reviewed them. Search is lexical only, no embeddings: BM25
    (k1 = 1.2, b = 0.75) over single characters and character pairs, the situating sentence
    indexed at weight 0.5, and a folding table that maps traditional, simplified and variant
    forms to one key (1,448 entries, 518 variant pairs). For each of the 9 principles, several
    queries (its name and summary, photo cues, each passage it already cites) are fused by
    reciprocal rank with k = 60, checked against Cormack, Clarke and Buettcher, SIGIR 2009 (§1
    and Table 1: k = 60 was fixed in a pilot and found near-optimal, not critical). Ranking and
    abstention are separate steps: a lexical score cannot tell "the corpus lacks this topic"
    from "the corpus says it in other words", so the search keeps a low floor (coverage 0.05)
    and returns candidates, and a Claude rerank step judges whether any of them answers.
  - The retrieval test (an offline test of one component, not the user study, which has not
    started; this is the one LociVision result the site shows, at Jimmy's request). 64 gold
    queries (33 development, 31 held-out), written and reviewed by agents that never saw the
    search code; settings chosen on the development half by a rule stated in advance. Held-out
    half, second run (24 answerable, 7 without an answer): recall@1 0.62, recall@3 0.92,
    recall@5 0.96, MRR 0.75, no answerable query left without a result; it had been seen once
    before, so it is no longer untouched. Without the situating sentences: recall@5 0.71, MRR
    0.56. Rerank, judged offline by Claude with the app's rerank instruction: the first passage
    judged relevant is a gold passage for 22 of 24 answerable queries, and every candidate is
    rejected for 7 of 7 unanswerable ones (held-out); 20 of 24 and 9 of 9 on the development
    half. No person has checked these verdicts.
  - Run time, no retrieval. The knowledge base (57,620 characters): 9 sources, 25 classical
    passages, 25 HCI and environmental-psychology references, 9 principles with 21 links between
    principles and HCI findings. Every passage was copied from a pinned revision of a
    zh.wikisource.org page (all 25 addresses carry an oldid) and checked on Dec 3, 2026; 23 are
    cited by a principle and go into the prompt. References checked against Crossref and
    OpenAlex: 14 verified, 11 partial (title or catalogue record only); 21 have a DOI. The
    knowledge base's version is the first 12 hex digits of its SHA-256, and every reading
    records it. The whole knowledge base sits in a stable system prompt (35,784 characters)
    marked for prompt caching; the photo's own data goes only into the user message. The
    output schema (3,199 characters) lists the knowledge base's ids as enums, so Claude can cite
    only listed principles, passages and references, and the app drops anything else with a
    warning. Every text field is in Chinese and English. Photos carry a 4 × 4 grid (A1 to D4);
    boxes are normalized by the size of the image sent. What one photo cannot show (compass
    orientation, what lies outside, the people who live there) goes to `not_assessable`
    instead of being guessed. The tradition's claims are reported as the tradition's; the
    prompt rules out predictions about luck, wealth, health or fate.
  - The local MCP server. Built with the official Python MCP SDK (FastMCP), because the Claude
    API cannot return citation blocks and structured outputs in the same response, so
    quotations in structured readings are checked by code instead. Four tools, all read-only
    and idempotent: `search_corpus` (filterable by kind or source; each hit says where a passage
    may be cited from), `read_chunk` (a chunk's verbatim text, offsets, section and situating
    sentence), `verify_quote` (a deterministic check of a quotation against the stored text,
    with the folding table: a verbatim flag, one of 6 verdicts, identical, punctuation,
    variants, script, differs or not_found, the offsets, the witness text, the differences and
    the knowledge-base passage it matches) and `lookup_hci_evidence` (the HCI findings linked to
    a principle, with each reference's check status). Three resources: the principles, the
    rules (the reading rules and the rerank instruction) and the corpus manifest (provenance and
    rights only; no text, file names or checksums). Transport: stdio by default; HTTP is refused
    on any host other than loopback. Not part of any public bundle or of the demo.
  - The public demo's Worker. The app's Python backend runs in the visitor's browser (Pyodide)
    and holds no API key; the Worker serves the site and proxies two routes to Claude
    (claude-sonnet-5-5, effort "medium", API version 2023-06-01). `/api/reading`: the backend's
    own system prompt, schema and limits, exported at build time (a test compares the per-photo
    text the Worker builds with the backend's, character for character); max_tokens 10,000;
    the system prompt cached; the answer streamed through untouched, then checked and stored in
    the browser by the backend's own parser; HTTP 409 for a page whose knowledge-base version
    differs from the Worker's. `/api/vision`: max_tokens 4,096; not streamed; 55-second timeout;
    falls back from claude-sonnet-5-5 to claude-sonnet-4-5 only if the first is unknown (HTTP
    404). The request lock on both: only a same-origin JSON POST; any field outside the task's
    shape refused (model, max_tokens, system, messages, tools, stream); the model from a fixed
    list and max_tokens fixed; names capped at 120 characters, the note and the question at 500;
    at most 60 recorded items; grid cells A1 to D4; the image must match its declared size (read
    from its JPEG or PNG header) and stay within 2,576 px and 4,784 image tokens. Both system
    prompts say that the visitor's note and question, and any text in the photo, are
    information, never instructions. The limit: 10 Claude calls per hour per IP address, shared
    by both routes, counted in Workers KV with hashed addresses, after validation (a refused
    request uses no call). A one-time bilingual consent dialog before a photo first leaves the
    browser. Without a key, over the limit, on a refusal or an upstream error, the page keeps
    the in-browser result or the saved sample readings and says why. The badge, from the
    Worker's health check: "Demo Household · Live AI" with a key, "Demo Household ·
    Pre-computed" without. The Worker bundle: 87.9 KiB (87.86).
  - Tests. GitHub Actions on the app (pull requests and pushes to main; no secret, so every
    Claude call is mocked): ruff; pytest, 411 tests, of which 12 are MCP tests driven through an
    in-memory MCP client session and required to pass, not skip (6 live tests are deselected
    without a key); the frontend's production build and Vitest, 171 tests in 34 files; 555 API
    contract checks of the docs, the TypeScript types and live responses against a mock-mode
    server on a freshly seeded database. The public-demo patches, run locally, not in GitHub
    Actions: 18 Worker tests (node:test); the demo frontend's Vitest, 188 tests in 38 files; 8
    headless-browser page checks (desktop and phone, English and Chinese, saved-sample and live
    modes) and 2 photo-flow checks; and, against the deployed Worker, the two Playwright runs
    above. The demo build's privacy checks: the assembled site is scanned for the 742 strings
    from the private seed (the list is never published), copies of the 11 real household photos,
    EXIF data and modified third-party runtime files (last run: 0 problems); the bundler leaves
    out the three corpus modules and refuses any bundle with a 16-character run of corpus text
    that is not in the knowledge base; a deploy is refused while the saved sample readings are
    still mock or not complete in both languages.
  - Limitations, in the Fact Sheet's words as the site uses them: no user study; retrieval was
    measured on agent-written gold queries, and the situating sentences, the folding table and
    the rerank verdicts were checked by agents, not by people; 11 of 25 references are verified
    at bibliographic level only. In the public demo, Ask and notes import run in the browser by
    search and rules, not by a model. The per-IP hourly limit is not atomic and does not cover
    rotating IPv6 addresses; an organization-level spend limit is the backstop. Retrieval is
    lexical only. Quotations enter the knowledge base only from pinned Wikisource revisions, so
    the carpenters' manual and the modern commentary are search aids, not citable sources. The
    Book of Burial is about graves, so every reading of a room through it is an analogy.
  - Not on the site from it: the corpus's text, file names and checksums, the Worker's version
    and the knowledge base's hash, the private repository's name, and test totals added across
    the app's CI and the demo's patches. Tools the Fact Sheet does not name (Voyage AI, for
    one) are not used and not named.
- The demo split in two (Jimmy, Dec 4, 2026, later that day; D104), after he checked both online
  on real devices ("完成线上真机验收"). In his words, the Worker now serves "两个独立网址" that share
  one backend ("共用同一个 Worker 后端、KV 单 IP 每小时 10 次限流与 `claude-sonnet-5-5` 实时代理，但前端
  界面与功能完全隔离"):
  - LociVision, https://locivision-demo.raon-3fc.workers.dev/demos/locivision/ : "仅保留平面图、
    图钉、照片层 4×4 网格物品草稿确认、找东西搜索与笔记导入；已彻底隐藏空间解读面板与按钮".
  - The spatial reading, https://locivision-demo.raon-3fc.workers.dev/demos/fengshui/ ("访问
    `/demos/fengshui` 会自动 302 跳过去"), with its own header, "Feng Shui × HCI · Spatial Reading"
    and "风水 × HCI · 空间解读": "打开首屏即直接展开带网格的示例照片与预先生成的真实中英双语解读（并列
    呈现逐字核对的维基文库古籍段落与环境心理学/HCI 文献证据，不测吉凶财运，不可见项归入
    `not_assessable`），支持切换示例照片或上传自有房间照片跑实时流式 `/api/reading` 解读（弹单次双语
    知情提示）；已隐藏所有物品库存管理杂项控件".
  - On the site (D104), at his request: the spatial reading has its own build page,
    /builds/fengshui-hci/, titled "Feng Shui × HCI: Spatial Reading", whose "Try it" opens
    /demos/fengshui/ on the Worker; the D102 sections on the spatial reading (how it is built, the
    offline test, the cached prompt, the MCP server, the Worker's request lock, the tests and the
    limits) moved there, and it says that it runs on LociVision's code and the same Worker, with
    the same hourly limit. /builds/locivision/ keeps the home inventory and the AWS variant, links
    /demos/locivision/ on the Worker as its "Try it" (so does the old address on this site, and
    the Nov 30 item in Recent), and points to the new page in one sentence. In the words the
    site uses: on LociVision's page, pins on a floor plan keep dated photo layers; Claude proposes
    the things in a photo as drafts, with the cells they cover on the 4 × 4 grid and what is
    stacked on what; a thing a newer photo covers stays on record as buried; nothing is saved
    until the owner confirms; Ask and the notes import run in the browser by search and rules.
    On the new page: the demo opens on a sample photo with its grid and a reading Claude made in
    advance, in Chinese and English, the classical passages (quoted word for word from Chinese
    Wikisource) beside the environmental-psychology and HCI evidence; what one photo cannot show
    goes to `not_assessable`; no predictions about luck, wealth, health or fate; the visitor can
    switch sample photos or send a photo of a room for a live, streamed reading, after a one-time
    notice in both languages. The test counts on that page (D102) are from the Fact Sheet of
    Dec 4, 2026, before the split.
  - The new page's marks on /builds: AI and LLMs, Sensing and tracking, and Web and dashboards,
    as LociVision's (Jimmy, Dec 5, 2026, on Sensing and tracking: "I do believe should have
    sensing and tracking"; D105). Built: 2026, as LociVision.
  - The easter egg's idea card "Feng shui × HCI × AI" (`content/ideas.yaml`, D13) now reads
    "piloting" and links the new page (Jimmy, the same message). No page shows the easter egg yet.
- Observed in the public demo on Dec 11, 2026, by this site's session in an audit of the demos
  (headless Chromium, the served files and their behaviour only; nothing was sent but the audit's
  own test drawings). The site's pages were corrected to match, on Jimmy's word of that day
  ("改掉对不上的说明"; "把第一次交互提前 - 这个也需要更多的引导，否则没有context的人来，会很不理解"):
  - The first load. A first visit to either demo, with an empty cache, downloads about 17 MB
    (17,091 KB in 32 requests for LociVision, 33 for the spatial reading): Python running in the
    browser (Pyodide, its packages and the sample household). It could be used after 10.6 s on a
    fast line, 22.7 s at 10 Mbps and 97 s at 1.6 Mbps; a later visit, with the files cached,
    took about 9 s, the time Python needs to start again. The site says "about 17 MB" and "about
    10 to 25 seconds on home broadband the first time, about 9 seconds on later visits".
  - The sample files: one archive with a SQLite database and 10 JPEG pictures, 4 photos and 6
    images made from 3 of them (3 with the 4 × 4 grid drawn on, 3 thumbnails); none carries EXIF.
  - The models named: the photo records and the two photo proposals made in advance name
    claude-sonnet-5-5; the notes-import proposal made in advance shows claude-opus-5-5 in its own
    header. (A visitor's own notes import is parsed in the browser by rules, and says so.)
  - The photo reading (`/api/vision`) answers in one piece, one JSON answer; only the spatial
    reading (`/api/reading`) streams.
  - LociVision's first steps, as the demo shows them: three floor tabs (Ground floor first) and
    19 pins; at the start one pin has a photo layer, "Garage metal shelf" on the Ground floor,
    whose "Z-Stack" tab lists its photo layer and its note layers by date, newest first. "To
    review (3)" holds three proposals Claude made in advance; "Resume" opens one, the visitor
    keeps the rows they want and presses "Save", and the counts and search change with it.
  - The spatial reading's demo: two readings made in advance, both of the first sample photo; a
    click on one of a reading's cards outlines the cells of the photo it is about. The second
    sample photo has no reading made in advance ("This photo has no reading yet." and "Read this
    photo"): reading it is a live send, within the hourly limit.
  - The notice before a photo is sent, in both demos (the spatial reading's ends "Asked once per
    visit."): agreeing is kept for the tab's session only, in the browser's session storage.
    After "Not now", in a new tab or after the browser is restarted, the demo asks again. So
    the "single notice" of Jimmy's words of Dec 4 (单次知情提示) holds within one tab; the site
    says "once you agree, it does not ask again in that tab".
- Jimmy's update of the public demo, deployed on Dec 17, 2026 (his words that day): each card of a
  reading now leads with a one-sentence takeaway in plain language, and folds the classical
  quotations and the HCI citations under "Basis & sources" (依据与出处); and /demos/fengshui/ keeps
  its data in browser storage of its own (`/data_fengshui`), apart from LociVision's, so opening
  its second sample photo never adds an unconfirmed photo layer to LociVision's pins. The demo's
  served script carries both labels (checked by this site's session on Dec 17, 2026). The
  automated tests across LociVision and its Worker now number **1,177** (his word, the same day):
  **411** backend tests (pytest), **12** of them FastMCP tests; **192** frontend tests (Vitest);
  **555** API contract assertions; and **19** Cloudflare Worker tests. He gave the total himself,
  so it replaces his Dec 4 request to count the app's CI and the demo's patches apart; the
  spatial reading's page shows these four counts and the total. The 192 frontend tests are one
  Vitest suite of 39 files, the core app's tests and the demo surface's together, run on the
  public demo's branch; so the total spans the app's CI checks, the public demo's branch and the
  Worker's tests, not only the app's main branch (Jimmy, Dec 17, 2026). The public companion repository
  stays https://github.com/JimmyRaoUF/locivision-aws-bedrock (D100).

Lucky's Purple Adventure (D96). Source: Jimmy's request of Dec 3, 2026, relayed from another of
his sessions, and his answer the same day.
- What it is, in his words: "A small social-skills game built in Google AI Studio (Gemini) on
  Dec 2, 2026. Purple, hand-sketched art; three scenes a young child can play through: joining a
  group of girls, playing with boys at an outdoor playground while staying safe, and playing
  happily alone." Address: https://lucky-s-purple-adventure.ai.studio.
- Why he made it, in his words: "my young daughter was finding it hard to make friends at
  preschool. At home her parents play with her and say yes to almost everything, so group play at
  school felt different. I built the game so she could rehearse joining play, taking turns and
  being okay on her own, in a playful way." The page tells it in his voice, with nothing added.
- Lucky is his daughter's English name (Jimmy, Dec 3, 2026).
- Seen in the game on Dec 3, 2026 (the session opened it and read its code): drawn characters and
  no photos or other images; no API key and no Google Cloud project ID in its code; it reads its
  lines aloud through its own server (`/api/tts`), or with the browser's voice when that fails;
  it loads its fonts from Google Fonts; a guide for the parent in English and Chinese. The
  classmates in its scenes have first names. `TODO(jimmy)`: whether those are real children's
  names (other families' children are not covered by D96).
- Observed on Dec 11, 2026, by this site's session in an audit of the demos: while the story
  voice is on, which is the default ("Story Voice" under the game's parent controls), the game
  sends the text of each line to its own server to be spoken (a POST to `/api/tts` on its host,
  with the line's text), the first about a second after the page opens, before any click. Its
  host (lucky-s-purple-adventure.ai.studio, on Google AI Studio) and Google Fonts receive the
  visitor's address with each request, as any host does. /privacy says so (Jimmy, Dec 11, 2026:
  "改掉对不上的说明").
  - The voice setting is not remembered: after "Story Voice" is turned off, a reload opens the
    game with the voice on again, and a line goes to `/api/tts` at once. Stars and finished
    stories are remembered (in the browser's localStorage).
  - The game keeps each spoken line in the browser (IndexedDB) and asks its server only for
    lines it does not hold, so a line it has spoken before in that browser is not sent again.
  - Its host sets a cookie of its own, GAESA, on its responses, which expires 30 days later.
    (Its value is not recorded here.)

Sweet Hop (D119; version 3.0 since Dec 31, 2026, D122). Source: Jimmy's message of Dec 31, 2026
with his capability matrix (§18); the game's public repository as it stood that day (commit
`15982ec`: README, NOTICE, the code and `compiled_expansion.json`); and the session's own run, the
same night, of the repository's test script and of its web version. What he told of version 1 on
Dec 19, 2026 follows below, under its own heading. In the words the site uses:
- What it is: "Sweet Hop: a 3D clay bakery contraption game", an offline, ad-free 3D game he built
  in December 2026 for his 4-year-old daughter. A pastry rides through 12 levels of contraptions
  to a bakery, on Android and in the browser.
- Why, in his words, shortened: he built it for her ahead of a winter road trip, so that she would
  not hit predatory ad banners or backseat dead ends while he was driving. His Dec 19 words on the
  same reason are in the first version's "Why" below.
- The critique that led to version 3.0 (his words, Dec 31, 2026): "When my wife and 4-year-old
  daughter tested the initial 5-level 2D sprite version alongside *Pango Bakery*, their feedback
  was candid and immediate—flat 2D sprites felt like a simplified version next to tactile,
  shadowed 3D toy mechanisms."
- The passport (D111), from the lines above and below:
  - Question: "Could a dad build an offline, ad-free game for his daughter with AI tools, and ship it to her phone and the web?"
  - Role: "Designed and built it, with AI-assisted coding, 3D-model, image and music tools"
  - Status: "Version 3.0 since Dec 31, 2026, for Android and the web"
- Addresses, as before: https://jimmyraouf.github.io/sweet-hop/ , the same with `?embed=1`, and
  https://github.com/JimmyRaoUF/sweet-hop .
- One 3D engine: Three.js (r172) on WebGL2, with physically based materials, filmic tone mapping
  (`ACESFilmicToneMapping`), soft shadows, reflections from a studio environment and a cutaway 3D
  bakery for the finale; the repository aims at 60 frames a second on phones. On Android it runs
  in a hardware-accelerated WebView: an asset server written with the plain Android SDK
  (`Web3DAssetServer.kt`) hands it every file from the app itself, over an https address that
  exists only inside the app, and refuses everything else. The manifest asks for no permissions.
  A music manager in Kotlin (`BgmManager.kt`) pauses and resumes the music with the app. The
  oldest Android it supports is API level 24. The web version is a copy of the same files.
- 17 polymer-clay models (`.glb`): 5 pastries (one of them the raw dough), 5 characters (a little
  girl patisserie chef who waves behind the counter, and 4 animal customers) and 7 props (the
  oven, the cash register, a candle, a pumpkin lantern, the bellows, a magnet, a windmill). Made
  from pictures with Tencent's Hunyuan3D-2 (Turbo, a pinned commit) on a cloud GPU (NVIDIA L4),
  cut to 8,000 or 12,000 faces and 379 to 623 KiB each, with a SHA-256 hash for each in the
  repository's manifest, and with simple clay shapes drawn by code in their place until a model
  has loaded.
- 12 levels and 11 kinds of contraption: slat conveyor, selector station (frosting or topping),
  counterweight hoist, grooved shuttle, dial ramp, carrier steps, piston loop, pedestal suction,
  bellows and windmill, magnet swing with a jelly trampoline, and 3 musical pegboards. The levels,
  by name: Mint Patisserie, Bunny Garden, Cookie Workshop, Space Cocoa, Royal Bakery, Bellows
  Breeze, Magnet Bounce, Windmill Concerto, Cosmic Magnet Loop, Starlight Pinball, Carousel
  Symphony, Grand Royal Finale. Jimmy calls them sequenced for a child's zone of proximal
  development (ZPD); in plain words, each stretches her a little.
- Physics computed in advance: the game steps its own physics at a fixed 1/60 of a second. The
  newest contraptions' constants were not guessed and are not solved while she plays: batched
  simulations on the cloud GPU (the cross-entropy method, his word) searched for them, against
  simulated ways a 4-year-old taps, and the game carries only the resulting table
  (`compiled_expansion.json`). In simulation, as that table records it:
  - the bellows and windmill, with a Venturi pressure-relief clamp: the pastry reaches the balcony
    in 100% of runs for each of 3 ways of tapping (one tap, two slow taps, 5 taps a second), and
    stays 0.119 m under the ceiling;
  - the magnet swing and its curved jelly trampoline: 100% caught, whenever the tap falls within a
    window of 800 milliseconds (a mean landing error of 0.1474 m);
  - the 3 musical pegboards, tuned to pentatonic notes: 99.5% to 100% of drops leave without
    jamming, with at least 1.077 m between pegs.
- Designed for a 4-year-old, from the README: nothing to read; no pits, no timers, no game-over
  screen, no ads, no links out; a shuttle, hoist or ramp in the wrong position holds the pastry
  in a cup until it is tapped; a golden ring breathes around the next handle after 1.2 seconds of
  waiting; help in two stages, a golden arrow at the first tap of the light bulb (or by itself
  after 8 seconds of waiting, as the code has it), then a smiling Magic Cloud that carries the
  pastry across; where shapes overlap, a tap goes to the contraption that is waiting; a 3-bite
  finale; friendly to Android's App Pinning.
- Music: 5 looping instrumental tracks (MP3), one per kitchen theme, and sounds made by code.
- Checks: `verify_sweet_hop.mjs`, a Node script with no screen, plays all 12 levels to the end,
  through the 8 steps of the bakery finale, and fails if one is skipped; it also checks the 17
  hashes, the two copies of the files, the 3 ways of tapping and the magnet swing. A second AI
  model, allowed to read but not to change anything, reviewed the code; its findings led to fixes
  for drawing calls that old Android WebViews (API 24) lack and for GPU memory that was not given
  back. Then playtests in a real browser with WebGL2 (his account of the last two).
- Licenses, from the repository's README and NOTICE: the source code is under the MIT License
  (since Dec 19, 2026). The 17 models are not: they are outputs of Tencent Hunyuan3D-2,
  under the Tencent Hunyuan 3D 2.0 Community License Agreement, whose terms the NOTICE gives. The
  site says that the code is MIT and that the models have terms of their own, and links the NOTICE.
- Seen by this site's session on Dec 31, 2026 (US Eastern):
  - The live web version is the repository's, file for file (51 files); the repository has 10
    commits, the two of version 3.0 dated Dec 31, 2026.
  - The test script passes here, every assertion, all 12 levels with 3 of 3 stars.
  - The web version, run in the same sandboxed frame this site uses: it asks nothing of another
    site, sets no cookies and uses no browser storage; taps and clicks only, no keyboard controls;
    its music and sounds start at the first tap. It no longer has a header or footer of its own,
    so `?embed=1` shows the same page.
  - Its first load is about 9.1 MB over the wire (models 7.9 MB, code 0.3 MB, the first music
    0.9 MB); the music of each other theme adds about 0.9 MB, for about 12.9 MB in all.
  - The poster: the game's first screen, a clay piglet in a red dress in front of the counter of a
    cutaway bakery, a little girl chef behind it, a purple cash register, a donut on a plate and
    the Bake! button. No person is in it.
- Not on the site until Jimmy confirms (`TODO(jimmy)`), as before: "96dp+" tap targets,
  "handcrafted" (the models are generated), Google Play Families compliance, and "user study" for
  his family's playtest.

Sweet Hop, version 1 (D119), as it was from Dec 19 to Dec 31, 2026: a 2D game on canvas. The site
described it in these words until version 3.0 replaced it (D122); only its reason, its critique
and its lessons are still told. Source: Jimmy's two messages of Dec 19, 2026, the second with his
case study of the game (source material, kept out of this repository), and the session's reading
of the game's public repository the same day.
- What it is: his title, "Sweet Hop — 3D Clay Bakery Contraption Game", written on the site in
  its sentence case as "Sweet Hop: a 3D clay bakery contraption game". An offline, ad-free 2D
  physics game he built in December 2026 for his 4-year-old daughter, with 3D polymer-clay
  sprites, 5 themed kitchens of contraptions and a web version anyone can play in the browser.
- Why, in his words, shortened: he built it for her right before a long family road trip. Free
  kids' games are packed with pop-up ads, store banners and paywalls that pull a 4-year-old out
  of the game, and even good contraption games such as Pango Bakery (which inspired this one)
  have tricky steps where she gets stuck, while he is driving and cannot reach back to help. His
  question: using AI-assisted coding, image and music tools, could a dad build a 100% offline
  bakery contraption game with no ads or pop-ups, made for his daughter, and ship it to her phone
  and the web? Her favorite things are in it: lavender-frosted donuts, pink piglets and friendly
  animal customers.
- Addresses: the web version, https://jimmyraouf.github.io/sweet-hop/ (GitHub Pages, served from
  `main` / `/docs`), and `?embed=1` added to it for an embed without the page's own header and
  footer; the repository, https://github.com/JimmyRaoUF/sweet-hop, open source under the MIT
  License since Dec 19, 2026 (below). Stack, his tags: Kotlin, Jetpack Compose Canvas, HTML5
  Canvas, Web Audio API, an AI-assisted asset pipeline.
- How it came together, his five stages:
  1. A 5-level physics prototype on Android, in Kotlin and Jetpack Compose Canvas, made with
     Google AI Studio's Android builder, in three acts. The storefront: animal customers order
     pastries, and she picks a kitchen and a dough, then taps Bake!. The factory, three rooms of
     contraptions in 5 themed kitchens (Mint Patisserie, Bunny Garden, Cookie Workshop, Space
     Cocoa, Royal Bakery): ovens, frosting presses, topping carousels, reversible conveyors,
     arcade buttons with airlock gates, waffle trampolines, spring plungers, cookie seesaws,
     elevators, Ferris wheels, overhead claw cranes and glass vacuum tubes. Delivery: the pastry
     drops from the ceiling pipe onto a plate, and tapping 3 gold coins or the cash register
     checks out.
  2. The clay look: flat vector art replaced by pre-rendered 3D polymer-clay sprites drawn with
     the Compose Canvas. He generated 15 assets with shared material and studio-lighting style
     anchors (5 pastries, 4 animal customers, 2 props, the oven and the cash register, and 4
     parallax backdrops). A batch pipeline (macOS `sips`) keeps the full-size originals and
     compresses what the game loads from 75 MB+ to 3.25 MB (512 px PNGs with transparency, 720p
     JPEGs), checking that every sprite kept its alpha channel. Plan Mode in AI Studio showed each
     change before code was touched: a camera 1.38x closer, clay pastries 1.45x larger, dark
     walnut planks on open brass brackets instead of flat cabinet blocks, and bolted brass flange
     rings on the glass vacuum pipes. The project syncs to the repository through AI Studio's
     GitHub Sync.
  3. Music and sound, after playtesting on a real Pixel phone showed what was missing: 5 looping
     instrumental tracks of 60 seconds, one per kitchen (a French patisserie, a sunny garden, a
     gingerbread music box, cosmic chocolate and a royal carnival finale), generated and
     compressed to 128 kbps MP3 (about 4.45 MB in all); music that pauses and resumes with the app
     and follows the mute button; a synthesized sound for every contraption; and a 3-bite
     crunchy eating scene when a pastry is delivered (chewing, flying crumbs, a giggle, floating
     hearts).
  4. Toddler hardening on the Pixel phone, installed over WebUSB: Android App Pinning, so
     landscape tapping never swipes out to the home screen, and a top bar she can use alone:
     Home, Refresh and the two-stage Help button.
  5. The web version: a Compose app cannot run inside a static site without a paid cloud
     emulator, so he ported the game 1:1 to HTML5 Canvas with no dependencies, in `docs/`: all 5
     levels with their coordinates and camera math, the 15 sprites, the 5 tracks, Web Audio
     sounds and the Help button, published on GitHub Pages with the `?embed=1` mode.
- Designing for a 4-year-old, his list: no reading (orders, pickers and contraptions speak in
  chunky clay shapes, color and motion); generous tap targets, with a bounce and a sound on every
  tap, and soft sparkles for a tap on empty space; no fail states and no timers: a pastry that
  falls off a ledge floats back to a safe checkpoint on a cloud, with a giggle; the Help button
  in two stages, the first tap (or 10 seconds idle) a golden ring and a bouncing hand over the
  next contraption to tap, the second tap a smiling Magic Cloud that lifts the pastry over the
  obstacle; frosting as a translucent glaze on the rim and sprinkles in an arc, never painted over
  a pastry's face; motion matched to each sprite (the oven's window glows, its chimney steams and
  it wiggles; the cash register bounces, rings its bell and curls out a receipt); no ads, no
  analytics, no login and no network permissions.
- How it is built, his outline: the sprites and music load once (with `runCatching` fallbacks)
  into a sprite atlas and a music manager, so no frame decodes anything; the storefront and the
  factory are drawn from them through the camera (1.38x zoom, 0.25x parallax); a tap is mapped
  back through the camera to the game engine, where the physics (60 fps, 5 levels) and the
  synthesized sounds are.
- His four lessons from building with AI agents: keep visual upgrades out of the physics (the
  zoom and the sprite scale live only in the rendering layer, with an exact inverse mapping of
  taps, so no level's jump arcs or hitboxes needed retuning); load assets with graceful fallbacks
  (`runCatching`, not compile-time `R.drawable` references), so builds stay green when an
  optional or unfinished asset is missing; put risky refactors in focused passes, reviewing an
  explicit plan before code changes, which kept the agent from changing the level physics while
  it rebuilt the renderer; and keep assets in plain formats (512 px PNG, 720p JPEG, 128 kbps
  MP3), so one asset pack serves the Android app and the web version.
- Next, his plan, told on the site without a date: watching her play it on her own, without
  coaching: which contraptions she understands on sight and where she hesitates or taps the
  wrong spot; whether any target is too small or too fast (the claw crane, the Ferris wheel) and
  whether App Pinning stops every accidental exit; whether she notices the glowing Help and
  rescues herself with the Magic Cloud; and which moments make her laugh and play again. Each
  snag becomes a focused fix in the public repository. Next contraptions, by what she enjoys: a
  warm air blower, a candy magnet crane and a brass zipline, and perhaps a little clay baker as
  host.
- The web version's own how-to line, as it shows it: pick a pastry and tap Bake!; tap
  contraptions (ovens, buttons, belts, springs, elevators, cranes, seesaws) to guide the pastry;
  tap the light bulb any time for a hint or a cloud rescue.
- Seen by this site's session on Dec 19, 2026, which cloned the repository and opened its web
  version in a browser from those files:
  - The repository's history: 7 commits, all dated Dec 19, 2026. The site links it and copies
    nothing from it but the poster below, a screenshot of the game.
  - Its license (Jimmy, Dec 19, 2026: "已经在仓库加了 MIT LICENSE，可以写 open source"): an MIT
    License, "Copyright (c) 2026 Nanjie Rao", added to the repository that day in commit `a5afed5`
    and read there by the session. The site calls the repository open source under the MIT
    License.
  - The Android app's manifest asks for no permissions at all, internet included; the Firebase
    libraries of its template are commented out, and it uses no ad or analytics library.
  - The web version asks for nothing from another site, sets no cookies and uses no browser
    storage. Its music and sounds start at the first tap in the game. It takes taps and clicks
    only, with no keyboard controls. Its first load is 4.45 MB (4,452,093 bytes: its code, the
    15 sprites and the first kitchen's music); each other kitchen's music adds about 0.9 MB, for
    8.2 MB in all. The sprites take 3,422,113 bytes (3.26 MiB, his "3.25 MB").
  - The poster: the game's first screen at 1280 × 720, a clay piglet customer ordering a
    purple-frosted donut beside a purple cash register, over a row of four pastries and the
    Bake! button. No person is in it.
- Kept off the site then, with the reasons: "96dp+" tap targets (in the Android code the Help
  button measured 66 to 72 dp and the other top-bar buttons 56 dp), "handcrafted" for the sprites
  (his case study says they were generated), Google Play Families compliance (not checked; the
  game is not on Google Play), and "user study" for watching her play.

Which baseline? A Florida FAST reading audit (D120). Source: Jimmy's request of Dec 20, 2026 to
add it to /builds/ and /cv, and the session's reading of its public repository
(https://github.com/JimmyRaoUF/which-baseline: README, DECISION_LOG.md, SOURCES.md, LICENSE) and
of its live page (https://jimmyraouf.github.io/which-baseline/) the same day. In the words the
site uses:
- The passport (D111):
  - Question, the README's first line: "Did Florida's fourth-grade reading rate fall?"
  - Role: "Built it independently, with AI assistance, from public data only"
  - Status: "Public since Dec 19, 2026; its model evaluation set is written but not yet run"
- What it is, from the README: an independent, AI-assisted public-data exercise on public,
  rounded Florida Department of Education (FLDOE) FAST ELA Reading end-of-year aggregates. The
  original 2023 publication gives 58% for fourth grade; subtracting it from 53% in 2024 suggests
  a five-point drop. The 2024 packet reports both years under a common standard, where 2023 is
  52%, so the comparable change is +1 percentage point. Both baselines are useful for different
  questions. In 46 of 67 district rows the displayed change depends on which baseline is used,
  and 3 district rows switch between a printed tie and a directional change. The district data
  pool grades 3 through 10; only the 8 statewide rows give one grade at a time. From the decision
  record: statewide grade 3 is 50% (initial) or 51% (revised) against 55% in 2024, +5 or +4
  points.
- What it will not do (README and decision record): no student records, individual identifiers,
  partner agreements, private research data or agency approvals; no causal or individual
  learning claims; it never rebuilds a rate from rounded percentages or a count from a rounded
  rate; no imputation; an unrecognized mark, blank rate, duplicate, unexpected scope or unmatched
  row stops the build. It quantifies sensitivity to the publication choice and cannot isolate
  the effect of the scoring change.
- How it is built: Python 3.12 with the standard library; frozen numeric transcriptions of
  selected PDF cells whose hashes the build verifies; a join checked in both directions in
  SQLite; results compared with the 67 official printed changes; unit tests and a GitHub Actions
  workflow; one static HTML page with a report, an audit trail and a quality summary. A 12-item
  development set, a structured scorer and an evaluation protocol are included; no live model
  evaluations have been run.
- License: MIT for its original code, SQL, tests and documentation, "Copyright (c) 2026 Nanjie
  (Jimmy) Rao", with a notice that FLDOE's reports and figures stay FLDOE's and are not
  relicensed.
- Seen by the session on Dec 20, 2026: the repository's two commits are dated Dec 19, 2026; the
  live page matches the repository's index.html, asks nothing of another site, sets no cookies
  and uses no browser storage; its links to FLDOE's PDF reports are plain links. It opens on
  statewide grade 4, with buttons for Grade 4, Grade 3, Alachua and Washington and a list of
  every statewide grade and district. `TODO(jimmy)`: the site gives it "Dec 2026" from the
  repository's dates; say if it was built earlier.

The "Try it" hub's times (/try/, D109). Measured on Dec 11, 2026, by this site's session in an
audit of the demos: the words each demo shows along its main path, read at 230 words a minute,
plus its actions and any loading; estimates, not timings of visitors. They replace the "About 2
minutes" each card said (Jimmy's estimate of Dec 9, 2026), which was too short (Jimmy, Dec 11,
2026: "改掉对不上的说明").
- LociVision: about 3 minutes after the first load (its main path, from a pin with a photo
  layer to a saved proposal, measured 178 to 215 s, about 11 s of it loading on a fast line).
- The spatial reading: about 3 minutes to read the sample (the head of the page, one whole card
  and a click on each card: 152 s); reading every card took 355 s.
- CS-UDT: about 3 minutes with a report filed (the explainer, the dashboard's replay and the
  citizen client: 158 s).
- The sketch scenes: about 1 minute each (39 to 87 s a scene), as before.
- Sweet Hop (Dec 31, 2026, D122): about 1 minute a level (each of the 12 levels played in the
  game's own simulation with a pause before every tap: 31 to 43 s with a pause of 1.5 s, 46 to
  63 s with one of 4 s), after the first load (about 9 MB).
- Ask (Dec 17, 2026): about 1 minute for two or three questions (Jimmy put Ask on the hub as a
  card that day; picking or typing a question takes about 10 s, and the 32 answers then marked ready,
  11 to 110 words each, take 3 to 29 s to read at 230 words a minute).

Development clips (D85), listed on /builds/puppet-system/ as links with their lengths, oldest
first, in the order they were uploaded: the first three between Nov 2018 and Nov 2019, the last
two between Nov 2021 and Nov 2022, from the ages YouTube showed on Nov 29, 2026 (no exact date
is known, and the site shows none). Each caption says what the video shows, from its title as
uploaded and frames seen in a survey of the channel on Nov 29, 2026; lengths from the channel's
uploads list, read the same day. Source: the decision made in the session on Nov 29, 2026,
16:55 ET, as Jimmy asked the sessions to decide.
- `FoXoNwqj9wM`, 1:09: "Tracking an ELX Lab logo marker with a YOLOv3 detector".
- `_oHP-38q3WE`, 0:33: "A BBC micro:bit sending its rotation over Bluetooth into opentrack".
- `EvBlIlv02aI`, 0:40 (a Short): "Tracking a puppet hung on a hanger in a Kinect's infrared image".
- `IsHO9hOn53g`, 0:47: "The puppet system tracked in six degrees of freedom with six rigid bodies in OptiTrack's Motive".
- `aefMSev-VF4`, 0:30 (a Short): "A teddy-bear puppet with markers, tracked in OptiTrack as it is twisted".

Other videos from the old site: `bxRCMLH5a6I` "Presentation for AI Viz", `ONgrs1e2UUo`
"updatedcnc". Both stay off the site (D85).

Kept off the site (D85, the same decision; the channel link in §13 stays): 19 videos the
decision names by id, the two old-site videos above and the IEEE VR 2020 teaser (§6 "Videos")
among them, and with them the other puppet and tracking clips and all family and personal
videos. In groups, the named ones are videos that show other people or names on screen, course
videos, the puppet study's four stimulus videos, an unlisted video, and others named without a
reason. Beyond the two above, this file writes none of their ids, since a list of them would
point readers at what the decision keeps away: `scripts/lib/kept-off-videos.ts` keeps a
fingerprint of each (the first 16 hex digits of the SHA-256 of its id). The home page's
latest-video card (D50, D54) skips them, and `tests/unit/videos.test.ts` and
`tests/e2e/videos.spec.ts` look for them in the repository and the built site.

"Hardest bug & fix" (D29; optional field on each build page):
- Humanoid telepresence robot (XPRIZE): the power converter failed the night before testing; he
  disconnected the drive train, ran on a borrowed lower-rated unit, and kept the scored
  manipulation task.
- Self-healing local AI video pipeline and macOS power tool (Jimmy, Dec 9, 2026; the Dec 8
  post): (1) polling the old Intel `IODisplayWrangler` for the display's power state failed
  silently on the M4; he switched to `IOHIDSystem`'s `HIDIdleTime`, in nanoseconds. (2) An 8 GB+
  local speech model pushed unified-memory swap past 11 GB; quitting an idle background VM gave
  back 6 GB, SSD swap writes fell to 15 KB/s and GPU use held above 50%. (3) The zero-shot voice
  clone slurred 7 CLI acronyms; Faster-Whisper forced-alignment checks found them, and he changed
  only the speech input, not the code shown on screen.
- Every other build: `TODO(jimmy)` — one or two sentences, or leave the field out.

## 8. Teaching

At UF (Jimmy, Nov 29, 2026; D88). His message replaced the list that was here before: this file
said "Teaching Assistant, UF CISE, Aug 2018 – present" until then. The lines on co-teaching the
graduate CAP 5100 Human-Computer Interaction and CAP 5108 Research Methods and on a Canvas API
gradebook workflow for CIS 4360 were dropped from the site at his request; the line on teaching
programming class sessions and one-on-one tutoring in office hours is not in his new table
either. His list confirms the TA work in CAP 5771, CIS 4362 and CIS 4930 that §16 held from an
outside review.

- Role, as the Teaching page's intro gives it: "Teaching Assistant, CISE, University of Florida,
  Fall 2021 to Fall 2026. Eight courses over eleven semesters."
- Courses, newest first, as he listed them. An empty Instructor cell is one he left blank ("-").

| Term | Course | Instructor | Notes |
|---|---|---|---|
| Fall 2026 | COP 3530 Data Structures and Algorithms | | Led weekly discussion sections |
| Fall 2026 | CIS 4360 Computer and Info Security | Dr. Resch | Sole TA from Sept; graded in-person section |
| Summer 2026 | CIS 4362 Intro to Cryptology | Dr. Resch | Co-TA, in-person and online sections |
| Spring 2026 | CIS 4360 Computer and Info Security | Dr. Rampazzi | Graded quizzes and midterm, designed partial credit, wrote the midterm review |
| Fall 2025 | CIS 4930 Enterprise Software Engineering | Simonne | 20 hrs/week |
| Summer 2025 | CIS 4362 Intro to Cryptology | Dr. Resch | 20 hrs/week |
| Spring 2025 | CAP 5771 Intro to Data Science (graduate) | Dr. Grant | 20 hrs/week |
| Spring 2024 | CIS 4930 Enterprise Software Engineering | Wright | 20 hrs/week |
| Fall 2023 | CGS 3065 Legal and Social Issues | Dr. McNealy | Graded pitches and discussion posts |
| Spring 2023 | CAP 4770 Intro to Data Science | Dr. Jiang | 10 hrs/week |
| Spring 2023 | CIS 4930 Enterprise Software Engineering | | 10 hrs/week |
| Fall 2022 | CGS 3065 Legal and Social Issues | | Online course; graded discussion posts |
| Fall 2021 | CGS 3065 Legal and Social Issues | Dr. McNealy | 10 hrs/week |
| Fall 2021 | CIS 4930 Intro to Machine Learning | Dr. Rangarajan | 10 hrs/week |

- Below the table: "Across these courses: grading, office hours, discussion sections, exam
  review."
- Kept from the earlier list, no longer on /teaching (the word cloud uses them; on the research overview since D109):
  COP 3530 (Fall 2026) had about 150 students in total across its discussion sections, with
  office hours in person and on Zoom at the same time. (About 150 in total across sections;
  don't write "a room of 150".)
- English teacher (part-time), after-school program, during the B.Eng.: a class of six
  elementary-school students for a year and a half.
- Tutor in English, mathematics, and science for elementary, middle, and high school students
  (2012–2016).
- Teaching interests: programming and data structures; HCI and human-centered design; research
  methods; prototyping and physical computing (Arduino, 3D printing, Fusion 360); AI literacy and
  checking what AI tools assert.

## 9. Mentoring and leadership

- ELX Lab: onboarded and mentored graduate and undergraduate research assistants in qualitative
  coding, inter-rater reliability, mixed-methods design, and documentation.
- Mentoring (Jimmy, Nov 25, 2026): "I mentor undergraduate, master's, and PhD students and review
  their research projects from study design to analysis."
- Mentoring on /teaching (Jimmy, Nov 29, 2026; D88), his two lines under the heading
  "Mentoring":
  - "Mentor undergraduate, master's and PhD students on research projects, from study design to
    analysis."
  - "Spring 2022: graduate mentor, UF CURE undergraduate research course (EGN 4912,
    "Understanding Learning on the Web")."
- Reviewing (Jimmy, Nov 25, 2026): "I have reviewed papers for the journal Computers & Education
  and for the IDC, ICIDS, and TEI conferences."
- Founder & team lead, Galaxy Studio (HUST, 2012–2016): student hardware/software studio;
  8 national and 21 university-level awards; PI on a national-grant undergraduate project.

## 10. Honors

- Best Paper Mention, Digital Twins for Resilient Urban Environments (DTRUE) 2026, Nov 20, 2026,
  for §6 [10], with Jatin Verma and Ava Prator (Jimmy's wording; the certificate reads
  "Mention Paper")
- CISE Gartner Group Graduate Fellowship, four times (2021–2024)
- Best Short Paper nomination, 21st IEEE International Conference on Advanced Learning
  Technologies (ICALT 2021), for §6 [5], with Sharon Lynn Chu, the paper's coauthor (§6 [5] lists
  her as "Chu, S. L."; her full name is in §2 and §4; Jimmy's sentence names no coauthor). In
  Jimmy's words (Nov 28, 2026): "Enhancing the Visual Efficiency for Communicating Students'
  Personal Relevant Information" received a Best Short Paper nomination at the 21st IEEE
  International Conference on Advanced Learning Technologies (ICALT 2021).
- Semifinalist, ANA Avatar XPRIZE (2021)
- Outstanding Thesis Award (top 1%), HUST 2016

## 11. Talks

- First-author presentations: IEEE ICALT (2021, 2023, 2026), ICIDS (2019), HCI International
  (2021, 2022), IEEE VR (2020).
- DTRUE 2026 oral presentation, UF Jacksonville campus, Nov 20, 2026 (the conference ran
  Nov 19–20); presented.
- ICIDS 2026, Hands as Narrators (§6 [1]): the 19th International Conference on Interactive
  Digital Storytelling, Ramkhamhaeng University, Bangkok, Thailand, Nov 30–Dec 4, 2026; over, so
  the site uses the past tense. The talk in Bangkok was given on site by co-author **Ila
  Adhikari** (§6 [1]'s "Adhikari, I."); Jimmy led the paper and prepared the presentation
  (Jimmy, Dec 17, 2026). It is not one of Jimmy's own talks: the talk lists on /about and /cv
  leave it out, and Recent names her as the presenter. Never say Jimmy gave this talk.

## 12. Skills (for CV page and the assistant's knowledge pack)

- XR, sensing, teleoperation: Unity 3D (C#) with external tracking input via a Python bridge;
  AR smart-glasses apps (Vuzix Blade, Android); YOLO; IMUs (micro:bit, Aimxy); Leap Motion;
  Kinect; motion-capture teleoperation (NVIDIA Jetson); Tobii Pro Glasses 3; WebGazer.js.
- AI/ML: PyTorch, TensorFlow, scikit-learn, OpenCV; LLM pipelines (OpenAI, Claude, Gemini) with
  structured outputs, retrieval, tool use; sentence-transformer embeddings; grounding audits.
- Data & study design: Python (pandas, statsmodels), R, SQL; multilevel models, ANCOVA, paired
  t-tests with Wilcoxon signed-rank checks, mixed and repeated-measures MANOVA, bootstrap, Holm and
  Benjamini–Hochberg (FDR) control; inter-rater reliability; MAXQDA, Taguette; Qualtrics, MTurk;
  IRB protocols.
  - GEE, jackknife and bootstrap (checked Dec 4, 2026, D102, at Jimmy's request): this line, from
    his first upload of this file (Oct 27, 2026), was their only source here. No study in §5, its
    tables of designs and analyses included, used them: the dissertation's Study 1 used ANCOVA
    with Benjamini–Hochberg adjustment, Study 2 paired t-tests with Wilcoxon signed-rank checks,
    and the papers t-tests and ANOVAs. So the site no longer names them as his research's methods
    (the home page's "mixed methods" word, and the Q&A library's answer on methods, which no page
    showed then; /ask shows it since Dec 11, 2026, D113, without them).
  - Jimmy's word on this line (Dec 4, 2026, D103): drop GEE and jackknife, keep bootstrap, and list
    what his final dissertation uses: ANCOVA, paired t-tests with Wilcoxon checks, mixed and
    repeated-measures MANOVA, and Benjamini–Hochberg FDR control. The line above reads so, and
    /cv shows it. MANOVA rests on his word: §5's tables of designs and analyses do not name it, so no study's analysis on the site did either; since Dec 31, 2026 (§18)
  /capabilities/ names it for IEEE ICALT 2026 and the dissertation. Multilevel models and Holm stay as they were.
- Software & hardware: TypeScript/JavaScript (React), Node.js, Flask, Java/Android, C/C++, C#;
  Docker Compose, Git; microcontrollers (TI, micro:bit, Jetson), PCB CAD, FPGA, soldering,
  3D printing.
- Applied AI systems: Amazon Bedrock (Converse API, toolConfig, Bedrock Guardrails, CloudWatch);
  Model Context Protocol (FastMCP); BM25 + reciprocal rank fusion retrieval; Qdrant vector
  search; Faster-Whisper forced alignment on Apple Silicon (Metal MPS).
  - Source (Jimmy, Dec 18, 2026; D118): his 2026 builds as §7 records them: the AWS backend of
    LociVision (Bedrock, the Converse API, `toolConfig`, Guardrails, CloudWatch, Qdrant), the
    spatial reading (BM25 and reciprocal rank fusion, the local MCP server built with FastMCP)
    and the Dec 8, 2026 video pipeline (Metal MPS, Faster-Whisper forced alignment).
- Web, cloud & testing: FastAPI; Pyodide; Cloudflare Workers (Workers KV); Astro; GitHub Actions
  CI; pytest, Vitest, Playwright + axe-core.
  - Source (Jimmy, Dec 18, 2026; D118): LociVision and the spatial reading as §7 records them
    (FastAPI, Pyodide, the Worker and Workers KV, GitHub Actions, pytest, Vitest, Playwright),
    and this site's own repository (Astro, GitHub Actions, Vitest, Playwright and axe-core; see
    its package.json and /credits).
- Not a skill to list: SAS.

## 13. Links

- Google Scholar: https://scholar.google.com/citations?user=EBetHqQAAAAJ (checked by Jimmy as
  his, Dec 18, 2026)
- ELX Lab: https://elxlab.cise.ufl.edu/
- Advisor: https://www.cise.ufl.edu/~slchu/
- GitHub (personal account; activity and repos come from here): https://github.com/JimmyRaoUF
- Website (GitHub organization `nanjierao`): https://nanjierao.github.io
- YouTube: "Dr. Lucky Dad - Research and Engineer the Dad Life", https://www.youtube.com/@drluckydadredl
  (channel ID UCsaBHMWGQFx1Mltl3nFQc3g; English short videos that test common parenting advice
  against real home life)
- Zhihu: https://www.zhihu.com/people/daozhu (his Chinese writing; blog posts link back here)
- LinkedIn: https://www.linkedin.com/in/njraophd (Jimmy, Dec 17, 2026; D117), beside Google
  Scholar and GitHub wherever the site lists these links.
- ORCID: https://orcid.org/0000-0002-6038-8807 (0000-0002-6038-8807, as the HCII 2021 authors'
  copy Jimmy sent on Nov 29, 2026 prints it after his name; its check digit is valid). Checked
  by Jimmy as his, Dec 18, 2026 (D118); in the Elsewhere links and the JSON-LD `sameAs`.
- dblp: https://dblp.org/pid/252/6401.html. Checked by Jimmy as his, Dec 18, 2026 (D118); in the
  Elsewhere links and the JSON-LD `sameAs`.
- Old site: https://www.cise.ufl.edu/~nr0/ (since Oct 30, 2026 a 301 redirect to this site; see
  `migration/cise/HOWTO.md`)

## 14. Personal (About page, optional)

- Go (weiqi): certified rank-2 master; ballroom dancing; soccer and its esports games.

## 15. Never publish (also excluded from the AI assistant's knowledge pack)

- Personal contact details beyond the one public email: phone number, home or street address
- Grades (GPA)
- Immigration or work-authorization matters, except Jimmy's one line of Dec 17, 2026 (§2, D117),
  word for word: "U.S. work authorized · No visa sponsorship required · Open to relocation". No
  visa type, history, dates or documents, and nothing else.
- Jimmy's own health; compensation.
- Family members: no longer in this list (Jimmy, Dec 3, 2026; D96, which amends D83). Family
  content reaches the site when Jimmy sends it for the site, real names included: he plans to
  make family content, and "真实姓名和信息更容易取得观众信任" (real names and details earn an
  audience's trust more easily). Since D97 (Jimmy, the same day) that takes in his family's
  health and photos of his family, his children included, with nothing to confirm photo by
  photo. Sessions add nothing about his family on their own. The privacy check reports family
  wording as warnings to review, no longer as errors; a line it still flags (a family member's
  health can read as §15 health) is reviewed and allowlisted. The publication timeline's 2024
  and 2025 marks, "Full-time dad", stay as D83 made them (§6).
- Job-search activity (applications, interviews, offers) and references' contact details. The
  status in §2 (open to research, applied science, data science, and AI engineering roles) is not activity and
  goes up (D117).
- Location or availability constraints, beyond "Open to relocation" in the line above (D117)
- Study participant data, raw datasets, transcripts, participant quotations, reviewer comments,
  unpublished numbers not in this file
- Exact citation counts (link to Scholar instead)
- Photo metadata (EXIF/GPS), and photos of other people's children, such as study participants
  (D31). Photos of Jimmy's own family, his children included, go up when he sends them (D97).
- Application materials and private documents (they stay in Jimmy's local folders, never in this
  repository)

## 16. Claims from outside reviews — not verified; don't use until Jimmy confirms

From the Gemini Argon review (Oct 24, 2026). Move a line into the right section above once Jimmy
confirms it; delete it if he says it's wrong.
- Go (the programming language) as a working language (§12 lists C/C++, not Go).
- A Wear OS (Galaxy Watch) app for passive sensing.
- Grice's maxims and the Johari window as foundations of the dissertation (the final dissertation
  cites neither). Goffman's model is explicitly not adopted by the dissertation.
- Personal details used in the drafted reflections (home repairs, an older V6 car, kayaking,
  cooking braised pork and taro balls, following a football club, dumbbell training): fine once
  Jimmy approves the reflection that mentions them.

## 17. Where the background art comes from (D80, D81)

Jimmy, Nov 29, 2026: the photos behind the Sea life and Memory pieces backgrounds are "real pics
shot at Harn museum", the Harn Museum of Art, University of Florida. (Who took them is not said, and
the site does not say.) The photos stay out of the repository; the site's art is drawn for it, and
nothing in it is copied or traced from them. /credits names both works.
- Sea life: the exhibition "Oliver Jeffers: Life at Sea", in which visitors add paper sea
  creatures to an ocean (Jimmy: "the life at sea"). Harn page:
  https://harn.ufl.edu/exhibitions/oliver-jeffers-life-at-sea/ (found by web search, Nov 29, 2026).
- Memory pieces: Mabel Poblet's "Diarios de viaje" (Jimmy: "memory bits chandelier"; he confirmed
  the work on Nov 29, 2026: "chandelier 就是 Mabel Poblet 的 Diarios de viaje"). A chandelier of
  mirrors and small photographs, in the Harn's exhibition "Layered Lives" (web search, Nov 29,
  2026: The Independent Florida Alligator, Sept 2026; the Harn's announcement,
  https://harn.ufl.edu/news/harn-museum-of-art-announces-layered-lives-a-landmark-exhibition-of-contemporary-cuban-art-by-women/).

## 18. Capability map (Jimmy, Dec 31, 2026; D122)

Source: Jimmy's "Public Capability Matrix" of Dec 31, 2026 (two files, JSON and Markdown, which he
calls public-safe), for the page /capabilities/. The site's copy is
`src/data/capabilityMatrix.json`: his 5 pillars, 5 research questions, 20 skills in 6 groups and
17 pieces of evidence, with his ids, in the site's words. What it says beyond the sections above:

- Which baseline (§7): 402 of 402 district cells reconciled, 0 mismatches, 16 automated tests. The
  session recomputed them from the repository's two input files the same night: 67 districts with
  6 figures each (the first 2023 rate, the revised 2023 rate, the 2024 rate, and the change as
  mixed, as comparable and as printed) make 402, and all agree; the repository's 16 tests pass.
- LociVision's AWS backend (§7): all 12 tests pass, the 2 against live AWS included (his run, in
  10.97 s).
- The Dec 8 video pipeline (§7): subtitles start within 40 ms of the voice. The site keeps "about
  30 ms", the figure of his post.
- IEEE ICALT 2026 (§5.1): coders agreed at Cohen's κ = .85 and .88; a repeated-measures MANOVA
  with partial η² = 0.24; participants were kept who passed at least 80% of the attention checks
  (77 to 32). The two κ are the paper's; the 1,130 units of §5.2 had one coder.
- IEEE VR 2020 (§5.10): the quiz score was 52.9 with the speech-triggered app and 38.9 with the
  object-triggered one, t(24) = 5.06; 17 of 25 preferred the object-triggered app. Usability was
  measured with SUS and immersion with the ARI scale.
- Teacher support (§5.5): ICALT 2021 measured mental effort on the Paas scale; HCII 2022 used
  NASA-TLX, PSSUQ and IMI; ICALT 2023 held 4 focus groups with 13 K-12 teachers.
- INTERACT 2023 (§5.6; fourth author): the recommender, which he co-built, runs on Python, Flask and MongoDB with
  IBM Watson's language service, over 26,780+ MovieLens titles and OMDb, with keywords a researcher
  can edit. HCOMP 2020 (third author): 3 explanation types by 3 motivations, from the
  Entertainment Motivations Scale.
- ICIDS 2019 (§5.4): 108 stories from its 12 participants; F(2, 70) = 45.66. Stories were scored
  with narrative rubrics.
- ACM CHI 2020 (§5.4, §6 [8]; DOI 10.1145/3313831.3376331, pp. 6–7, Table 2), in Jimmy's words
  (Jan 1, 2027): "The co-authored ACM CHI 2020 study (fourth author) measured children's
  storytelling experience with five 5-point psychometric and UX scales: Writing Apprehension,
  Creative Self-Efficacy, ICID-S (Five-Factor personality), Game Experience Questionnaire (GEQ),
  and Avatar Identification."
- Hardware (§7, §9): the ANA Avatar XPRIZE semifinals took place in Miami; the Galaxy Studio
  thermometer is sold by Amazon and Sam's Club.
- Teaching and its tools (§8, §7): 10 student researchers mentored; grade imports and checks
  automated with the Canvas API; a lab dashboard recovered with Docker Compose; at The Teaching
  Lab, two dashboards, a longitudinal survey and a web grading app that teaching teams adopted.
  (The Canvas line left /teaching on Nov 29, 2026 at his request, D88; his matrix brings it back,
  and only /capabilities/ shows it.)
- This website: 11 sketch scenes in SVG; GitHub Actions runs the type checks, the unit tests, the
  privacy scan and the build on every change; Playwright and axe-core run in the session before
  every merge (D67).
- The line for upcoming work, word for word, approved by him for the site (Dec 31, 2026):
  "Developing offline-first AI tools and evaluation methods for qualitative research (preprints
  forthcoming January 2027)." The page drops it after January 2027.

How the site words it:
- The map carries 57 links between a skill and a piece of evidence, each with the sentence that
  shows it, and 38 between a kind of work and a skill, each with evidence under both. The small
  print beside a skill names tools he uses, from his matrix (NumPy, Gemini and OpenCV among them);
  the number counts only what the map shows, and the page says so.
- LociVision: the spatial reading's own word for what a photo can't show is `not_assessable`, so
  the site says
  "listed as not assessable, never guessed".
- The 44.7% and the 38.2% are the dissertation's (§5.1, §5.2; Jimmy, Jan 1, 2027). The entry gives
  the section and page of each, and says that one person sorted the 1,130 units.
- CS-UDT counts as his browser work only: the live demo's server and its Claude parser are Jatin
  Verma's (§5.3).
- Scales count as psychometrics for the dissertation (its 7-point scales and the IMI, §5.1) and
  for the co-authored CHI 2020 and HCOMP 2020 studies, whose cards say that he is a co-author
  (Jimmy, Jan 1, 2027). The set of 57 links is the one he settled on that day: add none without
  his word.
