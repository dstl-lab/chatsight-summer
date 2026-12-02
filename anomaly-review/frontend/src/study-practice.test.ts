import { describe, expect, it } from "vitest";
import { assignmentDemo, studentStudyDemo } from "./assignment-demo";
import { studyQuestions } from "./student-evidence";
import { buildStudyRecap, demoAssessment, practiceTopics } from "./study-practice";

describe("recap recommendations", () => {
  it("summarizes deduplicated linked activity and acknowledges both failed and passed checks", () => {
    const first = studentStudyDemo().sessions[0];
    const recap = buildStudyRecap(studyQuestions([first, first]));
    expect(recap).toMatchObject({ questionCount: 3, edits: 2, runs: 1, failed: 1, passed: 1, unknown: 0, tutorReplies: 1, unassignedEvents: 0 });
    expect(recap.recommendation).toMatchObject({ conceptId: "filtering", questionIds: ["Q1"] });
    expect(recap.recommendation.reason).toContain("1 recorded failed check and 1 passed check");
  });

  it("uses explicit question mapping for tutor-only evidence, not message keywords", () => {
    const session = assignmentDemo().sessions[2];
    session.scope = "question_episode";
    session.timeline[0].body = "filter filtering filtering";
    const recap = buildStudyRecap(studyQuestions([session]));
    expect(recap.recommendation).toMatchObject({ conceptId: "indexing", questionIds: ["Q2"] });
    expect(recap.recommendation.reason).toContain("1 recorded tutor reply");
  });

  it("prefers failed-check evidence over more tutor replies on another topic", () => {
    const sessions = studentStudyDemo().sessions;
    const second = sessions[2];
    second.scope = "question_episode";
    const reply = second.timeline[1];
    second.timeline.push({ ...reply, id: "extra-tutor", source_event_id: "extra-tutor" });
    expect(buildStudyRecap(studyQuestions([sessions[0], second])).recommendation.conceptId).toBe("filtering");
  });

  it("does not use conflicting or unknown question links to recommend a topic", () => {
    const session = studentStudyDemo().sessions[0];
    const failed = session.timeline.find(event => event.title === "Check fail")!;
    session.timeline = [
      { ...failed, metadata: [{ label: "Question", value: "Q2" }] },
      { ...failed, id: "overlapping-capture", metadata: [{ label: "Question", value: "Q3" }] },
      { ...failed, id: "unknown", source_event_id: "unknown", metadata: [{ label: "Question", value: "Unknown" }] },
    ];
    const recap = buildStudyRecap(studyQuestions([session]));
    expect(recap).toMatchObject({ questionCount: 0, failed: 0, unassignedEvents: 2 });
    expect(recap.recommendation.questionIds).toEqual([]);
    expect(recap.recommendation.reason).toContain("missing activity does not mean you need help");
  });

  it("excludes other assignments and leaves an unknown assignment unassigned", () => {
    const original = studentStudyDemo().sessions[0];
    const failed = original.timeline.find(event => event.title === "Check fail")!;
    const other = { ...original, assignment_id: "Other assignment", timeline: [failed] };
    const unknown = { ...original, assignment_id: null, timeline: [{ ...failed, source_event_id: "unknown-assignment" }] };
    const recap = buildStudyRecap(studyQuestions([other, unknown]));
    expect(recap).toMatchObject({ questionCount: 0, failed: 0, unassignedEvents: 1 });
    expect(recap.recommendation.questionIds).toEqual([]);
  });

  it("keeps known but unmapped questions in the recap without using them as topic evidence", () => {
    const session = studentStudyDemo().sessions[0];
    session.timeline = session.timeline.map(event => ({ ...event, metadata: [{ label: "Question", value: "Q99" }] }));
    const recap = buildStudyRecap(studyQuestions([session]));
    expect(recap).toMatchObject({ questionCount: 1, failed: 1, unassignedEvents: 0 });
    expect(recap.recommendation.questionIds).toEqual([]);
    expect(recap.recommendation.reason).toContain("No edits, runs, or checks are linked to this topic");
  });

  it("uses assessment order on equal evidence and provides a cold-start fallback", () => {
    const sessions = assignmentDemo().sessions.map(session => ({ ...session, scope: "question_episode" as const }));
    expect(buildStudyRecap(studyQuestions([sessions[2], sessions[0]])).recommendation.conceptId).toBe("filtering");
    const empty = buildStudyRecap([]);
    expect(empty.recommendation.conceptId).toBe(demoAssessment.conceptIds[0]);
    expect(empty).toMatchObject({ questionCount: 0, edits: 0, runs: 0, failed: 0, passed: 0, unknown: 0, tutorReplies: 0 });
  });

  it("does not mistake an unknown check outcome for failure or a pass", () => {
    const session = studentStudyDemo().sessions[0];
    const event = session.timeline.find(item => item.kind === "check_result")!;
    session.timeline = [{ ...event, title: "Check result unavailable" }];
    expect(buildStudyRecap(studyQuestions([session]))).toMatchObject({ failed: 0, passed: 0, unknown: 1 });
  });
});

describe("authored practice pairs", () => {
  it("covers each assessment topic with distinct questions and valid answers", () => {
    expect(practiceTopics.map(topic => topic.id)).toEqual(expect.arrayContaining(demoAssessment.conceptIds));
    expect([...new Set(practiceTopics.map(topic => topic.lecture))].sort((a,b) => a-b)).toEqual(Array.from({length:25}, (_,i) => i+1));
    expect(practiceTopics).toHaveLength(26);
    const questions = practiceTopics.flatMap(topic => [topic.diagnostic, topic.transfer]);
    expect(new Set(questions.map(question => question.id)).size).toBe(questions.length);
    for (const topic of practiceTopics) {
      expect(topic.diagnostic.prompt).not.toBe(topic.transfer.prompt);
      for (const question of [topic.diagnostic, topic.transfer]) {
        expect(Number.isInteger(question.answer)).toBe(true);
        expect(question.answer).toBeGreaterThanOrEqual(0);
        expect(question.answer).toBeLessThan(question.choices.length);
        expect(question.explanation.length).toBeGreaterThan(0);
      }
    }
  });
});
