# Student study prototype

Open **Examples & files > Student study demo** to explore invented examples.
This view is restricted to the synthetic demo in the existing instructor app;
the student selector is a development control, not access control.

The personalized DSC 10 roadmap shows the 25 numbered lectures in the official
Fall 2026 schedule, grouped into six authored navigation phases, with topics
from the pinned CourseGraph Pilot extraction. The live course homepage and
syllabus were checked on 2026-11-29; the app includes a dated snapshot rather
than an automatic LMS sync. Labs, homework, projects, quizzes, exams and review
sessions appear between lectures with distinct colors and text labels. The
course has no separately named PA category; its original labels are preserved.
It replaces the cross-course bridge presentation. The current lecture is an
adjustable, per-student demo setting. In the dedicated student demo, Maya
(STU-102) starts at Lecture 8, Leo (STU-104) at Lecture 18, and Nora (STU-105)
at Lecture 25. STU-101 and STU-103 remain blank-practice comparisons at Lectures
5 and 4. Other identities have no assumed position.
Earlier lectures are not marked completed. Official course descriptions fill
the graph's topic gaps for Lectures 11 and 22, with that origin shown. The final
two sessions are labeled review, not invented Lectures 26 and 27. Assignment
times follow the syllabus's 11:59 PM deadline rule, in Pacific Time.

Click a quiz in the timeline to open its in-app study guide. The guide summarizes
each covered lecture, shows topic-level practice evidence, and recommends a
starting topic within that quiz's coverage. Starting quiz practice limits the
topic selector to the covered lectures; **Exit quiz practice** restores all
course topics. Results update the existing roadmap and tutor memory. The guide
uses the published ranges (1–5, 6–9, 13–16 and 17–21); authored practice is not the
official quiz or a predicted grade. The official website remains a secondary
source link. Closing the guide returns keyboard focus to its quiz marker.

Each submitted practice answer immediately updates that student's roadmap.
The view distinguishes incorrect answers, correct first answers, hint use,
fresh correct follow-ups and repeated questions. It recommends review before
untried topics, preferring the current lecture when priorities tie, and shows
how many of the 26 supported topics have a submitted follow-up, regardless of
correctness. Practice spans all 25 lectures with 52 original questions. The
topic cards follow the selected course phase. Course position never
creates practice evidence. All roadmap state clears alongside the student view.
See the [course-wide practice and tutor memo](../docs/2026-11-29-coursewide-practice-tutor.md).

Use **Explore a learning story** to compare three seeded histories immediately:

| Student | Seeded answers | Initial review target | Teaching preference |
| --- | --- | --- | --- |
| Maya / STU-102 | 16 across 8 topics | Histogram areas | Hint first |
| Leo / STU-104 | 30 across 14 topics | Central limit theorem | Worked example |
| Nora / STU-105 | 52 across 25 topics | Residuals and model checking | Ask me a question |

These authored records initialize roadmap evidence, tutor memory, practice
history and prior question exposure from the same source. Every seed answer
is marked as synthetic, and the tutor welcome is marked as seeded. The latest
four practiced topics appear first in the memory preview's chronological order;
the full memory is available under teaching preferences. New answers append
without mutating the seed. Switching students retains current work, goals and
drafts. Reloading or leaving restores the seed baseline and discards new work.
No seeds are applied to other datasets even if their student IDs match.
See the [seeded histories memo](../docs/2026-11-29-seeded-student-histories.md).

The growing tutor is a local UI simulation, explicitly requested by the user;
there is no API connection or model training. It offers lecture explanations,
review of the latest submitted response, and a recommended next practice step.
Its visible memory derives from submitted answers, hints, tutor assistance and
explicit teaching preferences. Preferences, goals, drafts and up to 20 exchanges
stay separate for each student. Free-form messages receive an explicitly scripted
response, not a claim of natural-language understanding. Opening practice changes
the tutor's lecture context without changing the student's course position.

Tutor help during an attempt, or prior topic guidance in this visit, marks
subsequent answers as supported practice rather than fresh independent evidence.
Guidance conservatively marks both authored questions on that topic as review;
the small question bank cannot provide a new independent check after exposure.

The chart assigns each message to the first matching course concept in the
existing deterministic keyword list, with unmatched messages shown separately.
It describes topic mentions, not knowledge, mastery, grades, or learning gains.
Concepts can overlap and the first-match order affects the chart. The count and
the messages are shown together to make this limitation inspectable.

The recap-to-practice flow connects the available assignment activity to
**Demo Quiz 1**, a fictional assessment with explicit mappings for filtering,
indexing and grouping. Its recommendation prefers topics with recorded failed
checks, then tutor replies, then topics without recorded work. It explains the
supporting counts and includes passed checks even when failures are present.
Unknown attribution is excluded from recommendations. No inference is drawn
from how often a topic appears in conversation.

Select **Start practice** to begin, or choose another lecture's topic. Each of the
26 topics has two locally authored questions. The first offers an optional
hint and explanation after submission; the follow-up uses different data and
reveals feedback only after submission, without an in-app hint. Submitted
answers are locked. Results distinguish first exposure, repeated questions,
and hint use; they describe correctness on these questions only. They do not
measure mastery, lasting learning, or whether outside help was used.

Completed results and question exposure are tracked separately for each example
student while the student view is mounted. Switching students clears the visible
attempt; returning to a student retains their completed results and marks any
previously opened question as review. Reloading, changing datasets, or leaving
the student view clears this temporary state. No model is called, no rating is
calculated, and no student data is transmitted. Real datasets and real sessions
are rejected by the student component as well as by the demo navigation.

The unrelated upload/service controls are hidden while the student demo is open.
Use **Examples & files** to return to another view. The original topic chart and
question evidence remain available below the practice flow.

Implementation and verification scope: [recap-to-practice memo](../docs/2026-11-28-recap-to-practice.md).

The question activity section groups events by explicit event-level question
metadata, or by a session explicitly marked as question-scoped when event-level
metadata is absent. Unknown and conflicting links remain unassigned. Overlapping
source events are deduplicated. Recorded edit observations, source captures,
executions, check results, messages, and tutor replies remain distinct. Error
types are literal Python error names found in execution or check text. Passing a
single check is not proof of completion, and failure counts do not measure how
wrong an answer is. Real exports may lack precise question attribution or source
details, so the workflow must be validated against the original export.

Before connecting real data, build and verify student authentication and
server-side authorization scoped to each student's records. Validate identity
mapping, data coverage, student consent and permitted uses. Any future mastery
estimate requires a validated assessment and uncertainty model, transparent
evidence and an evaluation against independent assessments. Any future AI
question generation needs an approved data flow, curriculum grounding, quality
checks and clear disclosure of model-generated content.
