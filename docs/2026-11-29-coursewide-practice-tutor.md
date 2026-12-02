# Course-wide practice, Fall 2026 schedule, and growing tutor

The student demo now needs practice across DSC 10 and a tutor beside the lecture
roadmap. Use CourseGraph's pinned topics to author diagnostic/follow-up pairs,
with explicit lecture alignment and answer explanations. Keep the existing
question evidence rules: hints, repeat exposure and errors are observations,
not mastery estimates. Do not use private student transcripts or research runs.

Use the live Fall 2026 schedule at https://dsc10.com/ and its syllabus, verified
2026-11-29. Import dated lectures and assignment/quiz/project events with source
URLs. Preserve the course's own labels; do not invent PA dates or rename labs as
PAs. Expose snapshot freshness and source links. CourseGraph source gaps can be
supplemented by official lecture descriptions, with that origin explicit.

The user explicitly requested a fake tutor for UI design and deferred API keys.
Build a local simulated tutor with visible labeling, evidence-based memory,
per-student dialogue and preferences. Responses illustrate how context can guide
teaching; do not imply live AI or model training. No backend or provider requests.
The visible learning memory is derived from submitted evidence and never writes
grades or mastery. Carry the selected lecture into the tutor and link its next
practice action to the existing practice flow.

## Honest limits

Question pairs are authored examples, not official assessments or validated
measures. Schedule is a dated snapshot of the live term, not an LMS integration.
The tutor has no live AI connection; simulated responses must never be presented
as live AI. Course position is still a per-student demo
setting. Existing closed studies and their evidence remain unchanged.

## Implemented and verified

52 authored questions cover 26 topics across all 25 numbered Fall lectures.
24 dated events cover eight labs, six homework assignments, two projects,
four quizzes, two exams and two review sessions. Calendar source gaps are
supplemented explicitly; course attendance and assessment completion are never
inferred from dates. Dates are a snapshot checked 2026-11-29, with source links.

The local tutor uses the selected lecture, latest practice response and explicit
teaching preferences. Per-student chats, drafts, goals and memory survive student
switches in the open demo. Tutor exposure is tracked conservatively for both
questions in a topic, and supported answers cannot become independent evidence.

76 frontend tests passed, including independent numeric answer checks, calendar
ordering and coverage, later-lecture practice, memory isolation and tutor-assisted
results. Production build passed. A headless Edge walkthrough verified real
controls and screenshots on desktop and mobile, with no page errors or horizontal
overflow. No provider calls, credentials, private learner data or remote writes.
