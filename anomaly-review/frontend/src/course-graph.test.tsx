import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CourseGraph } from "./components/CourseGraph";
import timeline from "./course-timeline.json";
import { practiceTopics } from "./study-practice";
import { conceptProgress, nextPractice, type PracticeEvidence } from "./study-progress";

describe("course graph", () => {
  it("keeps the extracted lecture order and source gaps", () => {
    expect(timeline.lectures.map(item => item.number)).toEqual(Array.from({length: 27}, (_, index) => index + 1));
    expect(timeline.lectures.filter(item => !item.sourceId).map(item => item.number)).toEqual([22, 26]);
    expect(timeline.lectures[4].topics.map(item => item.label)).toEqual(expect.arrayContaining(["Querying", "Grouping"]));
  });
  it("opens lecture practice and lets students explore the whole course without changing their position", () => {
    const onPractice = vi.fn(); const onCurrentLectureChange = vi.fn();
    render(<CourseGraph onPractice={onPractice} evidence={[]} currentLecture={5} onCurrentLectureChange={onCurrentLectureChange} />);
    fireEvent.click(screen.getByRole("button", {name: "Practice grouping & averages →"}));
    expect(onPractice).toHaveBeenCalledWith("aggregation");
    fireEvent.click(screen.getByRole("button", {name: /19–22.*Testing/}));
    fireEvent.click(screen.getByRole("button", {name: /Lecture 22/}));
    expect(screen.getByText(/Nov 18 · Official Fall 2026 schedule/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", {name: "Practice permutation tests →"}));
    expect(onPractice).toHaveBeenCalledWith("permutation");
    expect(onCurrentLectureChange).not.toHaveBeenCalled();
    expect(screen.getByRole("link", {name: /View extracted source/}).getAttribute("href")).toContain(timeline.revision);
    expect(screen.queryByText(/DSC 80/)).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Current lecture (demo)"), {target: {value: "12"}});
    expect(onCurrentLectureChange).toHaveBeenCalledWith(12);
  });
  it("distinguishes first attempts, hints and repeated questions and prioritizes review", () => {
    const answer: PracticeEvidence = {conceptId: "filtering", stage: "diagnostic", questionId: "q1", correct: true, hintUsed: false, previouslySeen: false};
    expect(conceptProgress([], "filtering").label).toBe("Not practiced");
    expect(conceptProgress([answer], "filtering").label).toBe("First question correct");
    expect(conceptProgress([{...answer, hintUsed: true}], "filtering").label).toBe("Correct with a hint");
    const followup = {...answer, stage: "transfer" as const, questionId: "q2"};
    expect(conceptProgress([answer, followup], "filtering").label).toBe("Fresh follow-up correct");
    expect(conceptProgress([answer, followup, {...followup, previouslySeen: true}], "filtering").label).toBe("Review correct");
    const wrong = {...answer, correct: false};
    expect(conceptProgress([followup, wrong], "filtering").label).toBe("Needs review");
    expect(nextPractice([wrong], 5).id).toBe("filtering");
    expect(nextPractice([], 4).id).toBe("indexing");
  });
});

it("challenge answer keys match independent calculations", () => {
  const [filtering, indexing, aggregation] = practiceTopics;
  const rows = [{id:'A',score:80,attempts:1},{id:'B',score:65,attempts:3},{id:'C',score:90,attempts:4},{id:'D',score:70,attempts:2}];
  expect(filtering.diagnostic.choices[filtering.diagnostic.answer]).toBe(rows.filter(r=>r.score>=70&&r.attempts<=2).sort((a,b)=>b.score-a.score).map(r=>r.id).join(', '));
  expect(indexing.diagnostic.choices[indexing.diagnostic.answer]).toBe(String([40,90,70].sort((a,b)=>b-a)[1]));
  expect(aggregation.diagnostic.choices[aggregation.diagnostic.answer]).toContain(String((2*90+8*60)/10));
  expect(aggregation.transfer.choices[aggregation.transfer.answer]).toBe(`${(3*20+7*40+2*10)/12} minutes`);
});
