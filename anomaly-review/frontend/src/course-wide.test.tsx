import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { studentStudyDemo } from "./assignment-demo";
import { StudentStudy } from "./components/StudentStudy";
import { CourseGraph } from "./components/CourseGraph";
import { courseLectures } from "./course-curriculum";
import { courseEvents, eventsAfterLecture, scheduledLectures } from "./course-schedule";
import { practiceTopics, type PracticeConceptId } from "./study-practice";
import { conceptProgress, type PracticeEvidence } from "./study-progress";
import { simulateTutor, tutorMemory } from "./study-tutor";

const topic = (id: PracticeConceptId) => practiceTopics.find(item => item.id === id)!;
const key = (id: PracticeConceptId, stage: "diagnostic" | "transfer" = "diagnostic") => { const q = topic(id)[stage]; return q.choices[q.answer]; };
function answer(id: PracticeConceptId, stage: "diagnostic" | "transfer", correct = true) {
  const question = topic(id)[stage];
  fireEvent.click(screen.getByRole("radio", {name:question.choices[correct ? question.answer : (question.answer+1)%question.choices.length]}));
  fireEvent.click(screen.getByRole("button", {name:"Check answer"}));
}

describe("course-wide question bank", () => {
  it("checks arithmetic and probability keys independently", () => {
    expect(key("expressions")).toBe(String(8/2 + 8+3)+".0");
    expect(key("arrays")).toContain("Mean rises by 5");
    expect(key("histograms")).toBe(String((100-40)/(5-2)));
    expect(key("histograms", "transfer")).toBe(`${(14-10)*8+(20-14)*5}%`);
    expect(key("functions", "transfer")).toBe(String([4,10,12].map(x=>x<10?5:2*x).reduce((a,b)=>a+b,0)));
    expect(key("merging")).toBe(String(2*3));
    expect(key("merging", "transfer")).toBe(String(3*2+2*4));
    expect(key("iteration")).toBe(String([1,2,3,4].filter(x=>x%2===0).reduce((a,b)=>a+b,0)));
    const balls = ["R","R","R","B","B"];
    const draws = balls.flatMap((a,i)=>balls.flatMap((b,j)=>i!==j?[[a,b]]:[]));
    expect(draws.filter(([a,b])=>a==="R"&&b==="R").length/draws.length).toBe(3/10);
    expect(key("probability")).toBe("3/10");
    expect(key("clt")).toBe(String(24/Math.sqrt(64)));
    expect(key("sample-size")).toBe(String(100*(8/2)**2));
    expect(key("sample-size", "transfer")).toBe(String((4*0.5/0.1)**2));
    const tvd = [0.3,0.4,0.3].reduce((sum,value,i)=>sum+Math.abs(value-[0.5,0.3,0.2][i]),0)/2;
    expect(Number(key("tvd"))).toBeCloseTo(tvd);
    expect(key("test-decisions")).toContain(String(64/2000));
    expect(key("permutation", "transfer")).toBe(`${[-6,-2,1,4,5].filter(x=>Math.abs(x)>=4).length}/5`);
    expect(key("correlation")).toBe(String(0.6*2));
    expect(key("regression")).toBe(String(50+0.5*(8/2)*(13-10)));
    expect(key("residuals")).toBe(`[${[4,5,10].map((y,i)=>y-(2*(i+1)+1)).join(",")}]`);
  });
  it("ties every practice topic to actual lecture content", () => {
    for (const item of practiceTopics) expect(courseLectures.find(lecture=>lecture.number===item.lecture)?.topics.length).toBeGreaterThan(0);
    expect(courseLectures[10].topicOrigin).toBe("Official Fall 2026 schedule");
    expect(courseLectures[21].topicOrigin).toBe("Official Fall 2026 schedule");
    expect(courseLectures[23].topicOrigin).toBe("CourseGraph extraction");
  });
});

describe("Fall 2026 calendar", () => {
  it("places every event once, in the interval before the next lecture", () => {
    const placed = scheduledLectures.flatMap(lecture=>eventsAfterLecture(lecture.number));
    expect(placed.map(item=>item.id)).toEqual(courseEvents.map(item=>item.id));
    expect(new Set(placed.map(item=>item.id)).size).toBe(courseEvents.length);
    expect(courseEvents.filter(item=>item.kind==="homework")).toHaveLength(6);
    expect(courseEvents.filter(item=>item.kind==="quiz").map(item=>item.date)).toEqual(["2026-10-09","2026-10-16","2026-11-06","2026-11-20"]);
    expect(eventsAfterLecture(25).map(item=>item.kind)).toEqual(["lab","review","project","review","exam"]);
    expect(scheduledLectures).toHaveLength(25);
  });
  it("renders dated and labeled events between lectures and review after lecture 25", () => {
    render(<CourseGraph currentLecture={6} evidence={[]} onPractice={vi.fn()} onCurrentLectureChange={vi.fn()} />);
    const list = screen.getByRole("list", {name:"Lectures in selected phase"});
    const text = list.textContent!;
    expect(text.indexOf("Lecture 6")).toBeLessThan(text.indexOf("HW 1"));
    expect(text.indexOf("HW 1")).toBeLessThan(text.indexOf("Lecture 7"));
    expect(within(list).getByRole("button", {name:/Quiz 1/}).closest("li")).toHaveClass("event-quiz");
    fireEvent.click(screen.getByRole("button", {name:/23–25.*Prediction/}));
    expect(screen.getByRole("link", {name:/Final project/})).toHaveTextContent("Dec 3");
    expect(screen.getByRole("link", {name:/Review & career services/})).toHaveTextContent("Dec 4");
  });
});

describe("growing tutor UI", () => {
  it("uses evidence and preferences without inventing memory", () => {
    expect(tutorMemory([])).toEqual([]);
    const evidence: PracticeEvidence[] = [{conceptId:"regression", questionId:topic("regression").diagnostic.id, stage:"diagnostic", correct:false, selectedChoice:0, hintUsed:true, previouslySeen:false}];
    expect(tutorMemory(evidence)[0]).toMatchObject({label:"Regression in original units", hints:1, tone:"review", attempts:1});
    const reply = simulateTutor("mistake", 24, evidence, {style:"example", goal:"Understand units"});
    expect(reply.text).toContain("incorrect"); expect(reply.text).toContain("53"); expect(reply.text).toContain("56"); expect(reply.text).toContain("Understand units");
    expect(conceptProgress([{...evidence[0],correct:true,tutorUsed:true}], "regression").label).toBe("Correct with tutor support");
  });
  it("supports later lectures, grows memory and isolates conversations, drafts and preferences", () => {
    render(<StudentStudy dataset={studentStudyDemo()} />);
    fireEvent.change(screen.getByLabelText("Current lecture (demo)"), {target:{value:"24"}});
    const tutor = within(screen.getByRole("complementary", {name:"Your growing tutor"}));
    expect(tutor.getByText("UI preview · simulated replies")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Practice topic"), {target:{value:"regression"}});
    fireEvent.click(screen.getByRole("button", {name:"Start practice"}));
    answer("regression", "diagnostic", false);
    expect(tutor.getByLabelText("Tutor learning memory")).toHaveTextContent("Latest answer needs review");
    fireEvent.change(tutor.getByLabelText("How should I help?"), {target:{value:"example"}});
    fireEvent.change(tutor.getByLabelText("Your learning goal"), {target:{value:"Understand units"}});
    fireEvent.click(tutor.getByRole("button", {name:"Review my latest answer"}));
    expect(tutor.getByRole("log")).toHaveTextContent("56");
    fireEvent.click(screen.getByRole("button", {name:"Try the follow-up question"}));
    answer("regression", "transfer");
    expect(screen.getByRole("button", {name:/Regression in original units: Correct with tutor support/})).toBeInTheDocument();
    fireEvent.change(tutor.getByLabelText("Ask your tutor"), {target:{value:"My unfinished question"}});
    fireEvent.change(screen.getByLabelText("Example student"), {target:{value:"STU-103"}});
    expect(tutor.getByRole("log")).not.toHaveTextContent("Understand units");
    expect(tutor.getByLabelText("Your learning goal")).toHaveValue("");
    expect(tutor.getByLabelText("Ask your tutor")).toHaveValue("");
    expect(tutor.getByLabelText("Tutor learning memory")).toHaveTextContent("0 answers");
    fireEvent.change(screen.getByLabelText("Example student"), {target:{value:"STU-101"}});
    expect(tutor.getByRole("log")).toHaveTextContent("Understand units");
    expect(tutor.getByLabelText("Ask your tutor")).toHaveValue("My unfinished question");
    expect(tutor.getByLabelText("How should I help?")).toHaveValue("example");
  });
  it("clearly labels arbitrary-message replies as scripted and routes suggested practice", () => {
    render(<StudentStudy dataset={studentStudyDemo()} />);
    fireEvent.change(screen.getByLabelText("Current lecture (demo)"), {target:{value:"22"}});
    fireEvent.change(screen.getByLabelText("Ask your tutor"), {target:{value:"Why shuffle the labels?"}});
    fireEvent.click(screen.getByRole("button", {name:"Send message"}));
    expect(screen.getByRole("log")).toHaveTextContent("scripted UI preview");
    fireEvent.click(screen.getByRole("button", {name:"Open suggested practice →"}));
    expect(screen.getByLabelText("Practice topic")).toHaveValue("permutation");
    fireEvent.click(screen.getByRole("button", {name:"Start practice"}));
    answer("permutation", "diagnostic");
    expect(screen.getByRole("button", {name:/Permutation tests: Correct with tutor support/})).toBeInTheDocument();
  });
});
