# Quiz study view

Quiz timeline markers open an in-app study panel instead of navigating away.
Use the already verified Fall 2026 ranges: Quiz 1 covers 1–5, Quiz 2 covers 6–9,
Quiz 3 covers 13–16, and Quiz 4 covers 17–21. Store these as structured schedule
metadata. Show an authored summary, covered lectures, topic-level practice
evidence, and a recommended starting point restricted to that quiz's coverage.

Reuse the existing practice session, with a quiz-scoped topic selector. Answers
continue to update the same student-specific ledger, roadmap and tutor memory;
quiz preparation is not an official quiz score. Keep external source access an
explicit secondary link. Preserve keyboard focus and student isolation.

Implemented all four quiz guides with authored lecture summaries and topic
practice links. Recommendations use only the quiz's covered topics, including
when the learner's most urgent course-wide gap lies outside that range.
Students can exit scoped practice without losing their answers.

Validation: 91 frontend tests and production build passed. Browser walkthrough
verified no navigation/new tab, correct coverage, scoped topic options, a full
practice pair updating shared evidence, close/focus restoration, and mobile
layout without horizontal overflow or page errors.
