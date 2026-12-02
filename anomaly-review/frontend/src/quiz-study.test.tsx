import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { getQuizStudy, recommendQuizTopic } from "./quiz-study";
import { studentProfiles } from "./student-profiles";
import { studentStudyDemo } from "./assignment-demo";
import { CourseGraph } from "./components/CourseGraph";
import { StudentStudy } from "./components/StudentStudy";
import { practiceTopics } from "./study-practice";

describe("quiz study guides", () => {
  it.each([
    ["quiz-2026-10-09",1,5,6], ["quiz-2026-10-16",6,9,4],
    ["quiz-2026-11-06",13,16,4], ["quiz-2026-11-20",17,21,5],
  ])("maps %s to exactly its published coverage", (id,start,end,count) => {
    const study=getQuizStudy(String(id))!;
    expect(study.lectures.map(item=>item.number)).toEqual(Array.from({length:Number(end)-Number(start)+1},(_,i)=>i+Number(start)));
    expect(study.topics).toHaveLength(Number(count));
    expect(study.topics.every(item=>item.lecture>=Number(start) && item.lecture<=Number(end))).toBe(true);
    expect(study.summary.length).toBeGreaterThan(30);
  });
  it("keeps recommendations inside quiz coverage even when another topic needs review", () => {
    expect(recommendQuizTopic(getQuizStudy("quiz-2026-11-06")!,studentProfiles["STU-104"].evidence).id).toBe("bootstrap");
    expect(recommendQuizTopic(getQuizStudy("quiz-2026-10-16")!,studentProfiles["STU-102"].evidence).id).toBe("histograms");
    expect(getQuizStudy("homework-2026-10-08")).toBeUndefined();
  });
  it.each([["Quiz 1",7],["Quiz 2",10],["Quiz 3",18],["Quiz 4",23]])("opens %s without navigation and returns keyboard focus", (label,current) => {
    const onPosition=vi.fn();
    render(<CourseGraph evidence={[]} currentLecture={Number(current)} onPractice={vi.fn()} onCurrentLectureChange={onPosition} />);
    const trigger=screen.getByRole("button",{name:`Open ${label} study guide`});
    expect(screen.queryByRole("link",{name:new RegExp(`^${label}`)})).not.toBeInTheDocument();
    fireEvent.click(trigger);
    const heading=screen.getByRole("heading",{name:`${label} study guide`});
    expect(heading).toHaveFocus();
    expect(trigger).toHaveAttribute("aria-expanded","true");
    expect(onPosition).not.toHaveBeenCalled();
    fireEvent.keyDown(heading,{key:"Escape"});
    expect(screen.queryByRole("heading",{name:`${label} study guide`})).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
  it("runs scoped practice and updates the guide, roadmap and tutor with the same answers", () => {
    render(<StudentStudy dataset={studentStudyDemo()} />);
    fireEvent.click(screen.getByRole("button",{name:/6–10.*Exploration/}));
    fireEvent.click(screen.getByRole("button",{name:"Open Quiz 2 study guide"}));
    const guide=within(screen.getByRole("complementary",{name:"Quiz 2 study guide"}));
    fireEvent.click(guide.getByRole("button",{name:"Start quiz 2 practice →"}));
    expect(screen.getByRole("heading",{name:"Quiz 2 practice"})).toBeInTheDocument();
    const selector=screen.getByLabelText("Practice topic");
    expect(within(selector).getAllByRole("option").map(option=>option.getAttribute("value"))).toEqual(["visualization","histograms","functions","merging"]);
    fireEvent.click(screen.getByRole("button",{name:"Start practice"}));
    const topic=practiceTopics.find(item=>item.id==="visualization")!;
    fireEvent.click(screen.getByRole("radio",{name:topic.diagnostic.choices[topic.diagnostic.answer]}));
    fireEvent.click(screen.getByRole("button",{name:"Check answer"}));
    fireEvent.click(screen.getByRole("button",{name:"Try the follow-up question"}));
    fireEvent.click(screen.getByRole("radio",{name:topic.transfer.choices[topic.transfer.answer]}));
    fireEvent.click(screen.getByRole("button",{name:"Check answer"}));
    expect(guide.getByText(/1 of 4 covered topics checked/)).toBeInTheDocument();
    expect(screen.getByRole("button",{name:/Choosing and reading plots: Fresh follow-up correct/})).toBeInTheDocument();
    expect(screen.getByLabelText("Tutor learning memory")).toHaveTextContent("2 answers · 1 topics");
    fireEvent.click(screen.getByRole("button",{name:"Choose another topic"}));
    expect(within(screen.getByLabelText("Practice topic")).getAllByRole("option")).toHaveLength(4);
    fireEvent.click(screen.getByRole("button",{name:"Exit quiz practice"}));
    expect(within(screen.getByLabelText("Practice topic")).getAllByRole("option")).toHaveLength(26);
  });
  it("resets quiz scope when switching students and keeps seeded recommendations scoped", () => {
    render(<StudentStudy dataset={studentStudyDemo()} />);
    fireEvent.change(screen.getByLabelText("Example student"),{target:{value:"STU-104"}});
    fireEvent.click(screen.getByRole("button",{name:"Open Quiz 3 study guide"}));
    fireEvent.click(screen.getByRole("button",{name:"Start quiz 3 practice →"}));
    expect(screen.getByLabelText("Practice topic")).toHaveValue("bootstrap");
    expect(within(screen.getByLabelText("Practice topic")).getAllByRole("option")).toHaveLength(4);
    fireEvent.change(screen.getByLabelText("Example student"),{target:{value:"STU-101"}});
    expect(screen.queryByRole("heading",{name:"Quiz 3 study guide"})).not.toBeInTheDocument();
    expect(within(screen.getByLabelText("Practice topic")).getAllByRole("option")).toHaveLength(26);
    expect(screen.getByLabelText("Tutor learning memory")).toHaveTextContent("0 answers");
  });
});
