import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { assignmentDemo, studentStudyDemo } from "./assignment-demo";
import { StudentStudy } from "./components/StudentStudy";
import { studentProfiles, seededPracticeHistory } from "./student-profiles";
import { practiceTopics } from "./study-practice";
import { nextPractice } from "./study-progress";

const switchTo = (id:string) => fireEvent.change(screen.getByLabelText("Example student"), {target:{value:id}});
const tutor = () => within(screen.getByRole("complementary", {name:"Your growing tutor"}));

describe("seeded practice profiles", () => {
  it("uses coherent answer keys, sequential exposure and distinct course-wide histories", () => {
    expect(Object.values(studentProfiles).map(profile=>profile.evidence.length)).toEqual([16,30,52]);
    expect(Object.values(studentProfiles).map(profile=>nextPractice(profile.evidence,profile.lecture).id)).toEqual(["histograms","clt","residuals"]);
    for (const profile of Object.values(studentProfiles)) {
      const seen = new Set<string>();
      for (const attempt of profile.evidence) {
        const topic = practiceTopics.find(item=>item.id===attempt.conceptId)!;
        const question = topic[attempt.stage];
        expect(attempt.questionId).toBe(question.id);
        expect(attempt.correct).toBe(attempt.selectedChoice===question.answer);
        expect(attempt.previouslySeen).toBe(seen.has(question.id));
        expect(attempt.origin).toBe("seed");
        expect(topic.lecture).toBeLessThanOrEqual(profile.lecture);
        if (attempt.stage==="transfer") expect(attempt.hintUsed).toBe(false);
        seen.add(question.id);
      }
      const ledger = seededPracticeHistory(profile.evidence);
      expect(ledger.seen).toHaveLength(seen.size);
      expect(ledger.results).toHaveLength(profile.evidence.length/2);
      expect(ledger.results.every(result=>result.seeded)).toBe(true);
      expect(profile.welcome[0].seeded).toBe(true);
    }
  });

  it("switches roadmap, preferences, recommendation and tutor memory immediately", () => {
    render(<StudentStudy dataset={studentStudyDemo()} />);
    expect(screen.getByText(/This student starts without seeded practice/)).toBeInTheDocument();
    const cases = [
      {id:"STU-102", name:"Maya", lecture:"8", count:16, checked:8, style:"hint", recommendation:"Revisit density histograms →"},
      {id:"STU-104", name:"Leo", lecture:"18", count:30, checked:14, style:"example", recommendation:"Revisit the central limit theorem →"},
      {id:"STU-105", name:"Nora", lecture:"25", count:52, checked:25, style:"check", recommendation:"Revisit residuals and model checking →"},
    ];
    for (const example of cases) {
      fireEvent.click(screen.getByRole("button", {name:new RegExp(`${example.name} · Lecture`)}));
      expect(screen.getByLabelText("Example student")).toHaveValue(example.id);
      expect(screen.getByLabelText("Current lecture (demo)")).toHaveValue(example.lecture);
      expect(screen.getByText(`${example.checked} of 26 practice topics checked with a follow-up`)).toBeInTheDocument();
      expect(screen.getByRole("button", {name:example.recommendation})).toBeInTheDocument();
      expect(tutor().getByLabelText("Tutor learning memory")).toHaveTextContent(`${example.count} answers`);
      expect(tutor().getByLabelText("How should I help?")).toHaveValue(example.style);
      expect(tutor().getByRole("log")).toHaveTextContent("Seeded simulated tutor");
      expect(tutor().getByRole("log")).toHaveTextContent(studentProfiles[example.id].preferences.goal);
    }
    switchTo("STU-101");
    expect(tutor().getByLabelText("Tutor learning memory")).toHaveTextContent("0 answers");
    expect(tutor().getByRole("log")).not.toHaveTextContent("Seeded simulated tutor");
  });

  it("treats seeded questions as review and preserves new work without reapplying seeds", () => {
    render(<StudentStudy dataset={studentStudyDemo()} />);
    switchTo("STU-102");
    fireEvent.change(tutor().getByLabelText("Your learning goal"), {target:{value:"My edited goal"}});
    fireEvent.click(tutor().getByRole("button", {name:"Open suggested practice →"}));
    expect(screen.getByLabelText("Practice topic")).toHaveValue("histograms");
    fireEvent.click(screen.getByRole("button", {name:"Start practice"}));
    expect(screen.getByText(/already in your seeded or current practice history/)).toBeInTheDocument();
    const topic = practiceTopics.find(item=>item.id==="histograms")!;
    fireEvent.click(screen.getByRole("radio", {name:topic.diagnostic.choices[topic.diagnostic.answer]}));
    fireEvent.click(screen.getByRole("button", {name:"Check answer"}));
    fireEvent.click(screen.getByRole("button", {name:"Try the follow-up question"}));
    fireEvent.click(screen.getByRole("radio", {name:topic.transfer.choices[topic.transfer.answer]}));
    fireEvent.click(screen.getByRole("button", {name:"Check answer"}));
    expect(screen.getByRole("button", {name:/Density histograms: Review correct/})).toHaveTextContent("4 submitted answers");
    expect(screen.getByText("Practice history (8 seeded, 1 this visit)")).toBeInTheDocument();
    expect(screen.getByText("16 seeded answers · 2 added this visit.")).toBeInTheDocument();
    switchTo("STU-104");
    expect(tutor().getByLabelText("Tutor learning memory")).toHaveTextContent("30 answers");
    expect(tutor().getByLabelText("Your learning goal")).not.toHaveValue("My edited goal");
    switchTo("STU-102");
    expect(tutor().getByLabelText("Tutor learning memory")).toHaveTextContent("18 answers");
    expect(tutor().getByLabelText("Your learning goal")).toHaveValue("My edited goal");
    expect(screen.getByText("Practice history (8 seeded, 1 this visit)")).toBeInTheDocument();
    expect(studentProfiles["STU-102"].evidence).toHaveLength(16);
  });

  it("does not seed other datasets that reuse the same student IDs", () => {
    render(<StudentStudy dataset={assignmentDemo()} />);
    switchTo("STU-102");
    expect(screen.queryByRole("region", {name:"Synthetic learning profiles"})).not.toBeInTheDocument();
    expect(tutor().getByLabelText("Tutor learning memory")).toHaveTextContent("0 answers");
    expect(screen.queryByText(/Practice history \(/)).not.toBeInTheDocument();
  });
});
