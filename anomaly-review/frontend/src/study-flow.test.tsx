import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { studentStudyDemo } from "./assignment-demo";
import { StudentStudy } from "./components/StudentStudy";
import { practiceTopics, type PracticeQuestion } from "./study-practice";

const filtering = practiceTopics.find(topic => topic.id === "filtering")!;
const indexing = practiceTopics.find(topic => topic.id === "indexing")!;

function start() {
  fireEvent.click(screen.getByRole("button", { name: "Start practice" }));
}

function answer(question: PracticeQuestion, choice = question.answer) {
  fireEvent.click(screen.getByRole("radio", { name: question.choices[choice] }));
  fireEvent.click(screen.getByRole("button", { name: "Check answer" }));
}

function nextQuestion() {
  fireEvent.click(screen.getByRole("button", { name: "Try the follow-up question" }));
}

function changeStudent(studentId: string) {
  fireEvent.change(screen.getByLabelText("Example student"), { target: { value: studentId } });
}

function resultRow(label: string) {
  return within(screen.getByText(label, { exact: true }).closest("li")!);
}

describe("recap-to-practice flow", () => {
  it("updates the lecture roadmap from answers and isolates evidence and position per student", () => {
    render(<StudentStudy dataset={studentStudyDemo()} />);
    const roadmap = within(screen.getByRole("region", {name: "Your course roadmap"}));
    expect(screen.getByLabelText("Current lecture (demo)")).toHaveValue("5");
    start();
    answer(filtering.diagnostic, (filtering.diagnostic.answer + 1) % filtering.diagnostic.choices.length);
    expect(roadmap.getByRole("button", {name: /Filtering rows: Needs review/})).toHaveTextContent("1 submitted answer");
    expect(roadmap.getByRole("button", {name: "Revisit filtering rows →"})).toBeInTheDocument();
    nextQuestion();
    answer(filtering.transfer);
    expect(roadmap.getByRole("button", {name: /Filtering rows: Fresh follow-up correct/})).toHaveTextContent("2 submitted answers");
    expect(roadmap.getByText("1 of 26 practice topics checked with a follow-up")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Current lecture (demo)"), {target: {value: "14"}});
    expect(roadmap.getByText("1 of 26 practice topics checked with a follow-up")).toBeInTheDocument();
    changeStudent("STU-103");
    expect(screen.getByLabelText("Current lecture (demo)")).toHaveValue("4");
    expect(screen.getByRole("button", {name: /Filtering rows: Not practiced/})).toBeInTheDocument();
    expect(screen.getByText("0 of 26 practice topics checked with a follow-up")).toBeInTheDocument();
    changeStudent("STU-101");
    expect(screen.getByLabelText("Current lecture (demo)")).toHaveValue("14");
    fireEvent.click(screen.getByRole("button", {name: /1–5.*Foundations/}));
    expect(screen.getByRole("button", {name: /Filtering rows: Fresh follow-up correct/})).toBeInTheDocument();
    start(); answer(filtering.diagnostic); nextQuestion(); answer(filtering.transfer);
    expect(screen.getByRole("button", {name: /Filtering rows: Review correct/})).toHaveTextContent("4 submitted answers");
    expect(screen.getByText("1 of 26 practice topics checked with a follow-up")).toBeInTheDocument();
  });

  it("starts the evidence-backed recommendation and moves focus to the first question", () => {
    render(<StudentStudy dataset={studentStudyDemo()} />);
    expect(screen.getByLabelText("Practice topic")).toHaveValue("filtering");
    expect(screen.getByText(/Q1 has 1 recorded failed check and 1 passed check/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Review the evidence for Q1/ })).toHaveAttribute("href", "#study-activity-title");
    expect(screen.queryByText(filtering.diagnostic.prompt)).not.toBeInTheDocument();
    expect(document.body).toHaveFocus();
    start();
    expect(screen.getByRole("group", { name: filtering.diagnostic.prompt })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "1. Try a question" })).toHaveFocus();
    expect(screen.getByRole("button", { name: "Check answer" })).toBeDisabled();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("records a hinted first attempt, locks it, and checks a distinct follow-up without a hint", () => {
    render(<StudentStudy dataset={studentStudyDemo()} />);
    start();
    fireEvent.click(screen.getByRole("button", { name: "Show a hint" }));
    expect(screen.getByRole("note")).toHaveTextContent(filtering.diagnostic.hint);
    answer(filtering.diagnostic);
    expect(screen.getByRole("status")).toHaveTextContent("Correct");
    screen.getAllByRole("radio").forEach(input => expect(input).toBeDisabled());
    expect(screen.getByRole("button", { name: "Check answer" })).toBeDisabled();
    nextQuestion();
    expect(screen.queryByText(filtering.diagnostic.prompt)).not.toBeInTheDocument();
    expect(screen.getByRole("group", { name: filtering.transfer.prompt })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "2. Try a different question" })).toHaveFocus();
    expect(within(screen.getByRole("region", { name: "Recap and practice" })).queryByRole("button", { name: /hint/i })).not.toBeInTheDocument();
    expect(screen.queryByText(filtering.transfer.explanation)).not.toBeInTheDocument();
    expect(screen.queryByText(filtering.transfer.hint)).not.toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Check answer" })).toBeDisabled();
    answer(filtering.transfer);
    expect(resultRow("First question").getByText(/Correct · hint opened · first exposure this visit/)).toBeInTheDocument();
    expect(resultRow("Follow-up question").getByText(/Correct · no in-app hint · first exposure this visit/)).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Correct on the follow-up");
    expect(screen.getByRole("status")).toHaveTextContent("not topic mastery or lasting learning");
    expect(screen.getByText("Completed practice this visit (1)")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Check answer" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Choose another topic" }));
    expect(screen.getByRole("heading", { name: "Practice a course concept" })).toHaveFocus();
  });

  it("preserves incorrect first and follow-up responses without reporting success", () => {
    render(<StudentStudy dataset={studentStudyDemo()} />);
    start();
    answer(filtering.diagnostic, (filtering.diagnostic.answer + 1) % filtering.diagnostic.choices.length);
    expect(screen.getByRole("status")).toHaveTextContent("Not quite");
    nextQuestion();
    answer(filtering.transfer, (filtering.transfer.answer + 1) % filtering.transfer.choices.length);
    expect(resultRow("First question").getByText(/Needs another try · no in-app hint/)).toBeInTheDocument();
    expect(resultRow("Follow-up question").getByText(/Needs another try · no in-app hint/)).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("The follow-up needs another try");
    expect(screen.getByRole("status")).not.toHaveTextContent("Correct on the follow-up");
    expect(screen.getByRole("status")).toHaveTextContent(filtering.transfer.explanation);
  });

  it("allows another topic while preserving the evidence-backed recommendation", () => {
    render(<StudentStudy dataset={studentStudyDemo()} />);
    fireEvent.change(screen.getByLabelText("Practice topic"), { target: { value: "indexing" } });
    expect(screen.getByText(/Q1 has 1 recorded failed check/)).toBeInTheDocument();
    start();
    expect(screen.getByRole("group", { name: indexing.diagnostic.prompt })).toBeInTheDocument();
    expect(screen.queryByText(filtering.diagnostic.prompt)).not.toBeInTheDocument();
  });

  it("counts an abandoned question as prior exposure without creating a completed result", () => {
    render(<StudentStudy dataset={studentStudyDemo()} />);
    start();
    fireEvent.click(screen.getByRole("button", { name: "Back to topics" }));
    expect(screen.getByRole("heading", { name: "Practice a course concept" })).toHaveFocus();
    start();
    expect(screen.getByText(/You have seen this question during this visit/)).toBeInTheDocument();
    expect(screen.queryByText(/Completed practice this visit/)).not.toBeInTheDocument();
    answer(filtering.diagnostic);
    nextQuestion();
    expect(screen.queryByText(/You have seen this question during this visit/)).not.toBeInTheDocument();
    answer(filtering.transfer);
    expect(resultRow("First question").getByText(/repeat question/)).toBeInTheDocument();
    expect(resultRow("Follow-up question").getByText(/first exposure this visit/)).toBeInTheDocument();
  });

  it("does not mislabel a restarted follow-up as fresh evidence", () => {
    render(<StudentStudy dataset={studentStudyDemo()} />);
    start(); answer(filtering.diagnostic); nextQuestion();
    fireEvent.click(screen.getByRole("button", { name: "Back to topics" }));
    start(); answer(filtering.diagnostic); nextQuestion();
    expect(screen.getByText(/You have seen this question during this visit/)).toBeInTheDocument();
    answer(filtering.transfer);
    expect(resultRow("Follow-up question").getByText(/repeat question/)).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Treat it as review, not fresh evidence");
  });

  it("keeps exposure and completed results private to each synthetic student across switches", () => {
    render(<StudentStudy dataset={studentStudyDemo()} />);
    start(); answer(filtering.diagnostic); nextQuestion(); answer(filtering.transfer);
    screen.getByLabelText("Example student").focus();
    changeStudent("STU-103");
    expect(screen.getByLabelText("Example student")).toHaveFocus();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.queryByText(/Completed practice this visit/)).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Practice topic"), { target: { value: "filtering" } });
    start();
    expect(screen.queryByText(/You have seen this question during this visit/)).not.toBeInTheDocument();
    changeStudent("STU-101");
    expect(screen.getByText("Completed practice this visit (1)")).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    start();
    expect(screen.getByText(/You have seen this question during this visit/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Check answer" })).toBeDisabled();
  });

  it("clears results and exposure when a different dataset replaces the current demo", () => {
    const view = render(<StudentStudy dataset={studentStudyDemo()} />);
    start(); answer(filtering.diagnostic); nextQuestion(); answer(filtering.transfer);
    const replacement = studentStudyDemo();
    replacement.dataset.id = "different-authored-study-demo";
    view.rerender(<StudentStudy dataset={replacement} />);
    expect(screen.queryByText(/Completed practice this visit/)).not.toBeInTheDocument();
    start();
    expect(screen.queryByText(/You have seen this question during this visit/)).not.toBeInTheDocument();
  });

  it.each(["dataset", "session"] as const)("rejects a non-synthetic %s even when rendered directly", boundary => {
    const dataset = studentStudyDemo();
    if (boundary === "dataset") dataset.dataset.synthetic = false;
    else dataset.sessions[0].synthetic = false;
    render(<StudentStudy dataset={dataset} />);
    expect(screen.getByText("Student practice is available only for synthetic examples.")).toBeInTheDocument();
    expect(screen.queryByText(/DataFrame filter return an empty table/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Study for/ })).not.toBeInTheDocument();
  });

  it("handles an empty roster without fabricating an identity or practice session", () => {
    const dataset = studentStudyDemo();
    dataset.sessions = [];
    render(<StudentStudy dataset={dataset} />);
    expect(screen.getByText("No example students are available.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Study for/ })).not.toBeInTheDocument();
    expect(screen.queryByText(/Completed practice this visit/)).not.toBeInTheDocument();
  });
});
