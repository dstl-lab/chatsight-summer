# Synthetic recap-to-practice flow

The November student-study prototype already groups observed work by question.
This increment connects that evidence to a bounded practice session in the same
React surface, using authored examples only. It does not change the simulator,
research snapshots, private-data pipeline, or production tutor.

## Student experience

An assignment recap describes recorded edits, runs, checks and tutor replies.
A clearly fictional assessment supplies an explicit question-to-concept map and
eligible topics. A deterministic recommendation explains its supporting evidence;
missing or conflicting question attribution does not establish a learning gap.
Students may choose another topic.

Practice has two distinct authored questions per topic: a first attempt with an
optional hint and feedback, followed by a fresh question with no in-app hint before
submission. Answers lock after submission. Results describe these individual
attempts, including hint use and previous exposure, rather than claiming mastery
or improved learning. Switching students clears visible work; results and exposure
tracking are kept only for the current mounted demo, with no student data sent.

## Boundaries and verification

The student surface remains synthetic-only. No university authentication, enrollment
authorization, GitHub access, notebook injection, real assessment dates, model calls,
or durable learning record is introduced. Frontend answer keys make this practice,
not secure assessment; lack of an in-app hint cannot establish absence of outside
help. Course and concept identifiers leave room for later reviewed course mappings.

Verify evidence selection and missing-data fallbacks, wrong/correct/hinted answers,
the fresh-question transition, repeat exposure, student isolation, and the existing
frontend suite and production build. An authored browser walkthrough checks the
working interaction and responsive layout. These checks establish software behavior,
not learning effectiveness.

## Implementation checks

The frontend suite passes 64 tests in 10 files, including recommendation boundaries,
answer locking, hint and repeat-exposure records, student isolation, and keyboard
focus on entering and leaving practice. The TypeScript/Vite production build passes;
Vite reports a non-blocking 503 kB main-chunk warning.

A headless Edge walkthrough of the production build passes at 1440px and 390px:
recap entry, hinted incorrect first answer, locked submission, correct fresh follow-up,
student switching, repeated-question disclosure, and no horizontal page overflow or
uncaught browser errors. The unrelated upload panel is hidden only in student view.
The preview is usable without the analysis backend. There are no production data
connections or model calls in this increment.
