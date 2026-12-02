import { ArrowRight, BookOpen, CheckCircle2, CircleHelp } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { buildStudyRecap, demoAssessment, practiceTopics, type PracticeConceptId } from "../study-practice";
import type { StudyQuestion } from "../student-evidence";
import type { PracticeEvidence } from "../study-progress";
import { seededPracticeHistory } from "../student-profiles";
import { getQuizStudy } from "../quiz-study";
import "../study-practice.css";

interface AnswerRecord {
  questionId: string;
  correct: boolean;
  hintUsed: boolean;
  previouslySeen: boolean;
  tutorUsed?: boolean;
  origin?: "seed";
}
interface PracticeResult {
  seeded?: boolean;
  conceptId: PracticeConceptId;
  diagnostic: AnswerRecord;
  transfer: AnswerRecord;
}
interface PracticeHistory {
  seen: string[];
  results: PracticeResult[];
}
const emptyHistory: PracticeHistory = { seen: [], results: [] };

// In-memory, synthetic practice only. Each identity keeps its own exposure ledger.
export function StudyPractice({ questions, studentKey, request, onAttempt, onTopicSelect, seedEvidence = [], tutorHelpSequence = 0, tutorExposedTopics = [] }: { questions: StudyQuestion[]; studentKey: string; request?: {concept: PracticeConceptId; sequence: number; quizId?: string}; onAttempt?: (evidence: PracticeEvidence) => void; onTopicSelect?: (concept: PracticeConceptId) => void; seedEvidence?: PracticeEvidence[]; tutorHelpSequence?: number; tutorExposedTopics?: string[] }) {
  const [histories, setHistories] = useState<Record<string, PracticeHistory>>({});
  const seededHistory = seedEvidence.length ? seededPracticeHistory(seedEvidence) : emptyHistory;
  const history = histories[studentKey] ?? seededHistory;
  return <PracticeSession key={`${studentKey}:${request?.sequence ?? 0}`} requestedTopic={request?.concept} quizId={request?.quizId} questions={questions} history={history} onAttempt={onAttempt} onTopicSelect={onTopicSelect} tutorHelpSequence={tutorHelpSequence} tutorExposedTopics={tutorExposedTopics}
    onSeen={questionId => setHistories(current => {
      const previous = current[studentKey] ?? seededHistory;
      return { ...current, [studentKey]: { ...previous, seen: [...new Set([...previous.seen, questionId])] } };
    })}
    onResult={result => setHistories(current => {
      const previous = current[studentKey] ?? seededHistory;
      return { ...current, [studentKey]: { ...previous, results: [...previous.results, result] } };
    })} />;
}

function answerDescription(answer: AnswerRecord) {
  return `${answer.correct ? "Correct" : "Needs another try"} · ${answer.hintUsed ? "hint opened" : "no in-app hint"} · ${answer.previouslySeen ? "repeat question" : answer.origin === "seed" ? "first exposure in seeded history" : "first exposure this visit"}${answer.tutorUsed ? " · tutor support used" : ""}${answer.origin === "seed" ? " · synthetic seed" : ""}`;
}

function PracticeSession({ quizId, questions, history, onSeen, onResult, requestedTopic, onAttempt, onTopicSelect, tutorHelpSequence, tutorExposedTopics }: {
  onTopicSelect?: (concept: PracticeConceptId) => void;
  tutorHelpSequence: number;
  tutorExposedTopics: string[];
  onAttempt?: (evidence: PracticeEvidence) => void;
  requestedTopic?: PracticeConceptId;
  quizId?: string;
  questions: StudyQuestion[];
  history: PracticeHistory;
  onSeen: (questionId: string) => void;
  onResult: (result: PracticeResult) => void;
}) {
  const recap = buildStudyRecap(questions);
  const [activeQuizId, setActiveQuizId] = useState(quizId);
  const quizStudy = getQuizStudy(activeQuizId);
  const availableTopics = quizStudy?.topics ?? practiceTopics;
  const [topicId, setTopicId] = useState<PracticeConceptId>(requestedTopic ?? quizStudy?.topics[0].id ?? recap.recommendation.conceptId);
  const [stage, setStage] = useState<"ready" | "diagnostic" | "transfer" | "done">("ready");
  const [choice, setChoice] = useState<number | null>(null);
  const [hintUsed, setHintUsed] = useState(false);
  const [previouslySeen, setPreviouslySeen] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [diagnostic, setDiagnostic] = useState<AnswerRecord | null>(null);
  const [result, setResult] = useState<PracticeResult | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const previousStage = useRef(stage);
  const helpAtStart = useRef(tutorHelpSequence);
  const topic = practiceTopics.find(item => item.id === topicId)!;
  const recommended = practiceTopics.find(item => item.id === recap.recommendation.conceptId)!;
  const question = stage === "transfer" ? topic.transfer : topic.diagnostic;

  useEffect(() => {
    if (previousStage.current !== stage) heading.current?.focus();
    previousStage.current = stage;
  }, [stage]);

  function openQuestion(nextStage: "diagnostic" | "transfer") {
    onTopicSelect?.(topicId);
    helpAtStart.current = tutorHelpSequence;
    const nextQuestion = nextStage === "diagnostic" ? topic.diagnostic : topic.transfer;
    setPreviouslySeen(history.seen.includes(nextQuestion.id) || tutorExposedTopics.includes(topicId));
    onSeen(nextQuestion.id);
    setChoice(null); setHintUsed(false); setSubmitted(false); setResult(null);
    if (nextStage === "diagnostic") setDiagnostic(null);
    setStage(nextStage);
  }

  function submit() {
    if (choice === null || submitted || (stage !== "diagnostic" && stage !== "transfer")) return;
    const answer = { questionId: question.id, correct: choice === question.answer, hintUsed, previouslySeen, selectedChoice: choice, tutorUsed: tutorHelpSequence > helpAtStart.current || tutorExposedTopics.includes(topicId) };
    setSubmitted(true);
    onAttempt?.({ ...answer, conceptId: topicId, stage });
    if (stage === "diagnostic") setDiagnostic(answer);
    else if (diagnostic) {
      const completed = { conceptId: topicId, diagnostic, transfer: answer };
      setResult(completed); onResult(completed); setStage("done");
    }
  }

  return <section className="study-session" aria-label="Recap and practice">
    <div className="study-recap">
      <span className="study-eyebrow">YOUR NEXT STUDY STEP</span>
      <h2>From your work to your next question</h2>
      <p className="study-assignment">{recap.assignmentId}</p>
      <p>Available activity covers {recap.questionCount} linked {recap.questionCount === 1 ? "question" : "questions"}: {recap.edits} edit {recap.edits === 1 ? "observation" : "observations"}, {recap.runs} {recap.runs === 1 ? "run" : "runs"}, and {recap.tutorReplies} tutor {recap.tutorReplies === 1 ? "reply" : "replies"}.</p>
      <div className="study-recap-checks" aria-label="Recorded checks">
        <span><strong>{recap.passed}</strong> passed checks</span>
        <span><strong>{recap.failed}</strong> failed checks</span>
        <span><strong>{recap.unknown}</strong> unknown results</span>
      </div>
      <p className="study-session-note">These are recorded events, not a completion or mastery score.</p>
      {recap.unassignedEvents > 0 && <p className="study-session-note">{recap.unassignedEvents} events have no reliable assignment or question link and are excluded from topic recommendations.</p>}
      <div className="study-recommendation">
        <span>Worth a double-check</span><h3>{recommended.label}</h3>
        <p>{recap.recommendation.reason}</p>
        {recap.recommendation.questionIds.length > 0 && <a href="#study-activity-title">Review the evidence for {recap.recommendation.questionIds.join(", ")} <ArrowRight size={13} aria-hidden="true" /></a>}
      </div>
      <p className="study-session-note">{demoAssessment.label} is an invented assessment covering filtering, indexing, and grouping. It has no real course deadline.</p>
    </div>

    <div className="study-practice study-guided-practice">
      <div className="study-section-title"><BookOpen size={18} aria-hidden="true" /><h2 ref={heading} tabIndex={-1}>
        {stage === "ready" ? quizStudy ? `${quizStudy.quiz.label} practice` : "Practice a course concept" : stage === "done" ? "Your practice results" : stage === "diagnostic" ? "1. Try a question" : "2. Try a different question"}
      </h2></div>
      {quizStudy && <div className="quiz-practice-context"><strong>{quizStudy.quiz.label} preparation · Lectures {quizStudy.start}–{quizStudy.end}</strong><p>Choose from the topics covered by this quiz. These are authored practice problems, not the official quiz.</p><button className="roadmap-link" onClick={() => setActiveQuizId(undefined)}>Exit quiz practice</button></div>}
      {stage === "ready" ? <>
        <p>Start with one question, review the feedback, then try a different question on the same concept.</p>
        <label className="study-select">Practice topic<select value={topicId} onChange={event => {setTopicId(event.target.value as PracticeConceptId); onTopicSelect?.(event.target.value as PracticeConceptId);}}>
          {[...availableTopics].sort((a,b) => a.lecture - b.lecture).map(item => <option key={item.id} value={item.id}>Lecture {item.lecture} · {item.label}{item.id === recap.recommendation.conceptId ? " · recommended from your earlier work" : ""}</option>)}
        </select></label>
        <button className="study-submit" onClick={() => openQuestion("diagnostic")}>Start practice <ArrowRight size={16} aria-hidden="true" /></button>
        <p className="study-session-note">{availableTopics.length * 2} authored questions across {availableTopics.length} topics. {quizStudy ? "Only this quiz’s covered topics are shown." : "Choose any lecture to practice."}</p>
      </> : stage === "done" && result ? <>
        <p>{topic.label}</p>
        <ol className="study-results">
          <li><strong>First question</strong><span>{answerDescription(result.diagnostic)}</span></li>
          <li><strong>Follow-up question</strong><span>{answerDescription(result.transfer)}</span></li>
        </ol>
        <div className={`study-feedback ${result.transfer.correct ? "" : "study-feedback--retry"}`} role="status">
          <strong>{result.transfer.correct ? <CheckCircle2 size={16} /> : <CircleHelp size={16} />}{result.transfer.correct ? "Correct on the follow-up" : "The follow-up needs another try"}</strong>
          <p>{topic.transfer.explanation}</p>
          <p>{result.transfer.tutorUsed ? "Tutor support was used around this topic. Treat this as supported practice, not an independent check." : result.transfer.previouslySeen ? "You have already seen this follow-up during this visit. Treat it as review, not fresh evidence." : "You answered a different question without an in-app hint. This records one response, not topic mastery or lasting learning."}</p>
        </div>
        <button className="study-submit" onClick={() => { setStage("ready"); setResult(null); }}>Choose another topic</button>
      </> : <>
        <p className="study-step-label">{topic.label} · question {stage === "diagnostic" ? "1" : "2"} of 2</p>
        <p className="study-session-note">{previouslySeen ? history.results.some(item=>item.seeded) ? "This question is already in your seeded or current practice history; this attempt is review." : "You have seen this question during this visit; this attempt is review." : stage === "transfer" ? "Try this one without help. Feedback appears after you submit." : "Give it a try. A hint is available if you need one."}</p>
        <fieldset key={question.id} disabled={submitted}>
          <legend>{question.prompt}</legend>
          {question.choices.map((item, index) => <label className={`study-choice ${choice === index ? "is-selected" : ""}`} key={item}>
            <input type="radio" name="practice-choice" checked={choice === index} onChange={() => setChoice(index)} /><span>{item}</span>
          </label>)}
        </fieldset>
        <div className="study-practice-actions">
          <button className="study-submit" disabled={choice === null || submitted} onClick={submit}>Check answer</button>
          {stage === "diagnostic" && !submitted && <button className="study-secondary" disabled={hintUsed} onClick={() => setHintUsed(true)}>{hintUsed ? "Hint opened" : "Show a hint"}</button>}
        </div>
        {hintUsed && <p className="study-hint" role="note"><strong>Hint:</strong> {question.hint}</p>}
        {submitted && stage === "diagnostic" && <>
          <div className={`study-feedback ${diagnostic?.correct ? "" : "study-feedback--retry"}`} role="status">
            <strong>{diagnostic?.correct ? <CheckCircle2 size={16} /> : <CircleHelp size={16} />}{diagnostic?.correct ? "Correct" : "Not quite"}</strong>
            <p>{question.explanation}</p><small>Your first submitted answer is recorded. Now check the idea with different data.</small>
          </div>
          <button className="study-submit" onClick={() => openQuestion("transfer")}>Try the follow-up question <ArrowRight size={16} aria-hidden="true" /></button>
        </>}
        <button className="study-quiet" onClick={() => { setStage("ready"); setChoice(null); setSubmitted(false); }}>Back to topics</button>
      </>}
      {history.results.length > 0 && <details className="study-recent-results"><summary>{history.results.some(item=>item.seeded) ? `Practice history (${history.results.filter(item=>item.seeded).length} seeded, ${history.results.filter(item=>!item.seeded).length} this visit)` : `Completed practice this visit (${history.results.length})`}</summary>
        <ul>{history.results.map((item, index) => <li key={index}><strong>{practiceTopics.find(entry => entry.id === item.conceptId)!.label}</strong><span>Follow-up: {answerDescription(item.transfer)}</span></li>)}</ul>
      </details>}
      <p className="study-session-note">Original practice questions aligned with CourseGraph concepts and the official DSC 10 lecture sequence. These are authored examples, not official assessment questions or live AI generation.</p>
      <p className="study-session-note study-memory-note">Practice results stay in this demo while it is open. Reloading or leaving the student view clears them.</p>
    </div>
  </section>;
}
