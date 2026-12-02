# Seeded student learning histories

Add three authored synthetic profiles to the existing student demo roster:
an early-course learner, an inference-stage learner, and a final-review learner.
Keep the first and third existing students as blank comparisons. Seed only the
dedicated student-study-synthetic dataset, never arbitrary imported datasets
that happen to contain the same student IDs.

Use one ordered practice-evidence seed per profile to initialize roadmap memory,
practice exposure and completed history. Derive correctness from the current
answer keys, and preserve hints, tutor support and repeated exposure. Seeded
questions cannot become first-exposure questions when opened again. Seeded
records and tutor welcomes are visibly labeled; all data remains in memory.

Use distinct explicit teaching preferences and goals. The welcome can demonstrate
a recommendation from the seeded evidence without claiming a real conversation
or live AI. Student switches preserve new answers, preferences and drafts, without
reapplying seeds. Existing closed studies and original activity records are untouched.

Implemented: Maya/STU-102 at Lecture 8 with 16 answers, Leo/STU-104 at Lecture 18
with 30, and Nora/STU-105 at Lecture 25 with 52. STU-101 and STU-103 retain empty
practice baselines. Clickable profile cards supplement the labeled selector.
Tutor memory follows recency, with distinct goals and teaching preferences.

Validation: all 80 frontend tests and production build pass. Seed invariants
check question IDs, answer keys, ordered exposure, supported hints, and ledger
consistency. Integration checks cover all profiles, unseeded dataset isolation,
repeat questions and new work surviving switches without duplicating seeds.
Headless Edge verified all three profiles, a full histogram retry, switching
back to updated memory, desktop screenshots and mobile layout without overflow.
