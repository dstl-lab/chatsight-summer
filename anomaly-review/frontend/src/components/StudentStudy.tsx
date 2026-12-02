import { CircleHelp, MessageSquareText } from "lucide-react";
import { useMemo, useState } from "react";
import { collectQuestions, concepts, type QuestionMessage } from "../assignment-insights";
import { studyQuestions, summarizeStudyQuestion } from "../student-evidence";
import type { DemoDataset } from "../types";
import { StudyPractice } from "./StudyPractice";
import { CourseGraph } from "./CourseGraph";
import type { PracticeConceptId } from "../study-practice";
import { nextPractice, type PracticeEvidence } from "../study-progress";
import { StudyTutor } from "./StudyTutor";
import { practiceTopics } from "../study-practice";
import { studentProfiles } from "../student-profiles";

const demoLecturePositions: Record<string, number> = { "STU-101": 5, "STU-102": 5, "STU-103": 4, "STU-104": 4, "STU-105": 5 };

const colors = ["#287b70", "#da9651", "#6079a5", "#b77175", "#8c7caa", "#667e52", "#ba846b", "#698b90", "#a3adb2"];

export function topicDistribution(messages: QuestionMessage[]) {
  const counts = new Map<string, number>();
  for (const message of messages) {
    const label = concepts.find(concept => concept.pattern.test(message.event.body))?.label ?? "Other / not identified";
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  return [...counts.entries()].map(([label, count], index) => ({ label, count, color: colors[index % colors.length] }));
}

export function StudentStudy({ dataset }: { dataset: DemoDataset }) {
  if (!dataset.dataset.synthetic || dataset.sessions.some(session => !session.synthetic)) {
    return <main className="study-page"><p>Student practice is available only for synthetic examples.</p></main>;
  }
  return <StudentStudyDemo key={dataset.dataset.id} dataset={dataset} />;
}

function StudentStudyDemo({ dataset }: { dataset: DemoDataset }) {
  const students = useMemo(() => [...new Set(dataset.sessions.map(session => session.student_id))].sort(), [dataset]);
  const profiles = useMemo(() => dataset.dataset.id === "student-study-synthetic" ? Object.fromEntries(Object.entries(studentProfiles).filter(([id]) => students.includes(id))) : {}, [dataset.dataset.id, students]);
  const [selectedStudent, setStudent] = useState(students[0] ?? "");
  const [practiceRequest, setPracticeRequest] = useState<{ concept: PracticeConceptId; sequence: number; student: string; quizId?: string } | undefined>();
  const [evidenceByStudent, setEvidenceByStudent] = useState<Record<string, PracticeEvidence[]>>(() => Object.fromEntries(Object.entries(profiles).map(([id, profile]) => [id, profile.evidence.map(attempt=>({...attempt}))])));
  const [lectureByStudent, setLectureByStudent] = useState<Record<string, number | null>>({});
  const [tutorLectureByStudent, setTutorLectureByStudent] = useState<Record<string, number>>({});
  const [tutorHelpByStudent, setTutorHelpByStudent] = useState<Record<string, {sequence: number; topics: string[]}>>(() => Object.fromEntries(Object.entries(profiles).map(([id, profile]) => [id, {sequence:0, topics:[...new Set(profile.evidence.filter(item=>item.tutorUsed).map(item=>item.conceptId))]}])));
  const student = students.includes(selectedStudent) ? selectedStudent : students[0] ?? "";
  const profile = profiles[student];
  const currentLecture = Object.hasOwn(lectureByStudent, student) ? lectureByStudent[student] : profile?.lecture ?? demoLecturePositions[student] ?? null;
  function openPractice(concept: PracticeConceptId, quizId?: string) {
    setPracticeRequest(previous => ({concept, sequence:(previous?.sequence ?? 0) + 1, student, quizId}));
    setTutorLectureByStudent(previous => ({...previous, [student]:practiceTopics.find(topic => topic.id === concept)!.lecture}));
    window.setTimeout(() => document.getElementById("guided-practice")?.scrollIntoView({behavior:"smooth", block:"start"}), 0);
  }
  const messages = useMemo(() => collectQuestions(dataset.sessions.filter(session => session.student_id === student)), [dataset, student]);
  const questions = useMemo(() => studyQuestions(dataset.sessions.filter(session => session.student_id === student)), [dataset, student]);
  const distribution = topicDistribution(messages);
  let runningPercent = 0;
  const stops = distribution.map(item => { const start = runningPercent; runningPercent += item.count / messages.length * 100; return `${item.color} ${start}% ${runningPercent}%`; });

  return <main className="study-page">
    <div className="study-header"><div><span className="study-eyebrow">STUDY SPACE · SYNTHETIC DEMO</span><h1>Your study overview</h1><p>Review your work, practice a concept, and check it with a different question.</p></div>
      <label>Example student<select aria-label="Example student" value={student} onChange={event => setStudent(event.target.value)}>
        {students.map(id => <option key={id} value={id}>{id}{profiles[id] ? ` · ${profiles[id].name} — ${profiles[id].label}` : " · Fresh start"}</option>)}
      </select></label>
    </div>
    <div className="study-banner"><CircleHelp size={17} /><span>Topic scores are not available. Questions you ask do not measure mastery; this demo uses invented records.</span></div>
    {Object.keys(profiles).length > 0 && <section className="study-profile-picker" aria-label="Synthetic learning profiles"><header><strong>Explore a learning story</strong><span>Invented practice histories · choose a student to compare</span></header><div className="study-profile-options">{Object.values(profiles).map(item=><button key={item.id} aria-pressed={student===item.id} onClick={()=>setStudent(item.id)}><strong>{item.name} · Lecture {item.lecture}</strong><span>{item.label}</span><small>{item.evidence.length} seeded answers</small></button>)}</div><p aria-live="polite">{profile ? <><strong>{profile.name}’s starting story:</strong> {profile.story} <span>{profile.evidence.length} seeded answers · {(evidenceByStudent[student]?.length ?? 0)-profile.evidence.length} added this visit.</span></> : "This student starts without seeded practice. Use the stories above to see populated roadmaps and tutor memories."}</p></section>}
    <div className="study-learning-layout"><div className="study-learning-main">
    <CourseGraph key={student} evidence={evidenceByStudent[student] ?? []} currentLecture={currentLecture} onCurrentLectureChange={lecture => { setLectureByStudent(previous => ({ ...previous, [student]: lecture })); if (lecture) setTutorLectureByStudent(previous => ({...previous, [student]:lecture})); }} onPractice={openPractice} onTutor={lecture => {setTutorLectureByStudent(previous => ({...previous, [student]:lecture})); window.setTimeout(() => { document.getElementById("growing-tutor")?.scrollIntoView({behavior:"smooth", block:"start"}); document.getElementById("tutor-message")?.focus({preventScroll:true}); },0);}} />
    <div id="guided-practice">{students.length > 0 ? <StudyPractice seedEvidence={profile?.evidence} questions={questions} studentKey={JSON.stringify([dataset.dataset.id, student])} request={practiceRequest?.student === student ? practiceRequest : profile ? {concept:nextPractice(profile.evidence, profile.lecture).id, sequence:0} : undefined} onAttempt={attempt => setEvidenceByStudent(previous => ({ ...previous, [student]: [...(previous[student] ?? []), attempt] }))} onTopicSelect={concept => setTutorLectureByStudent(previous => ({...previous, [student]:practiceTopics.find(topic => topic.id === concept)!.lecture}))} tutorHelpSequence={tutorHelpByStudent[student]?.sequence ?? 0} tutorExposedTopics={tutorHelpByStudent[student]?.topics ?? []} /> : <p>No example students are available.</p>}</div>
    </div>{students.length > 0 && <StudyTutor initialPreferences={profile?.preferences} initialMessages={profile?.welcome} studentKey={student} lecture={tutorLectureByStudent[student] ?? currentLecture ?? 1} evidence={evidenceByStudent[student] ?? []} onPractice={openPractice} onHelp={topics => setTutorHelpByStudent(previous => ({...previous, [student]: {sequence:(previous[student]?.sequence ?? 0) + 1, topics:[...new Set([...(previous[student]?.topics ?? []), ...topics])]}}))} />}</div>
    <div className="study-grid">
      <section className="study-overview" aria-labelledby="study-overview-title"><div className="study-section-title"><MessageSquareText size={18} /><h2 id="study-overview-title">Your question topics</h2></div>
        <p>One keyword group per message, based on the available conversation. This chart describes mentions, not understanding.</p>
        <div className="study-chart-row"><div className="study-pie" role="img" aria-label={`Question topic distribution: ${distribution.map(item => `${item.label}, ${item.count} messages`).join("; ") || "no messages"}`} style={{ background: stops.length ? `conic-gradient(${stops.join(", ")})` : "#e7ebeb" }}><span><strong>{messages.length}</strong><small>messages</small></span></div>
          <ul className="study-legend">{distribution.map(item => <li key={item.label}><i style={{ background: item.color }} /><span>{item.label}</span><strong>{item.count}</strong></li>)}</ul></div>
        <h3>From your conversations</h3>{messages.map(message => { const group = questions.find(question => question.events.some(item => item.event.id === message.event.id)); return <article className="study-message" key={message.key}><span>{group?.assignmentId ?? "Assignment unknown"} · {group?.questionId ?? "Question unknown"}</span><p>{message.event.body}</p></article>; })}
        {!messages.length && <p>No messages are available for this example.</p>}
      </section>
    <section className="study-activity" aria-labelledby="study-activity-title"><div className="study-section-title"><MessageSquareText size={18} /><h2 id="study-activity-title">Your work by question</h2></div>
      <p>Observed edits, runs, checks, and tutor messages appear together when the question link is available. A passed check does not confirm the whole question is complete.</p>
      {questions.map(group => { const summary = summarizeStudyQuestion(group); const mentioned = concepts.filter(concept => group.events.some(item => item.event.kind === "student_message" && concept.pattern.test(item.event.body))); return <article className="study-question" key={JSON.stringify([group.assignmentId, group.questionId])}>
        <header><div><span>{group.assignmentId ?? "Assignment unknown"}</span><h3>{group.questionId ?? "Question unknown"}</h3></div>
          <div className="study-checks">{summary.failed + summary.passed + summary.unknown ? <>{summary.failed} failed · {summary.passed} passed{summary.unknown > 0 ? ` · ${summary.unknown} unknown` : ""} checks</> : "No checks observed"}</div></header>
        {!group.questionId && <p className="study-attribution">This activity could not be reliably linked to a question.</p>}
        <p className="study-activity-summary">Topics mentioned: {mentioned.length ? mentioned.map(concept => concept.label).join(", ") : "Not identified"}</p>
        <p className="study-activity-summary">{summary.edits} edit observation{summary.edits === 1 ? "" : "s"} · {summary.runs} run{summary.runs === 1 ? "" : "s"} · {summary.tutorReplies} tutor {summary.tutorReplies === 1 ? "reply" : "replies"}{summary.captures ? ` · ${summary.captures} code capture${summary.captures === 1 ? "" : "s"}` : ""}</p>
        {summary.errors.length > 0 && <p className="study-errors">Error names in output: {summary.errors.join(", ")}</p>}
        <details className="study-event-list"><summary>View {group.events.length} source events</summary>
          {group.events.map(({ event }) => <details key={event.id} className="study-event"><summary><strong>{event.title}</strong><time dateTime={event.occurred_at}>{new Date(event.occurred_at).toLocaleString()}</time>{event.order_uncertain && <span>Order uncertain</span>}</summary>
            <p>{event.body}</p>{event.code_diff?.before != null && <><span>Before</span><pre>{event.code_diff.before}</pre></>}{event.code_diff?.after != null && <><span>{event.kind === "code_capture" ? "Captured source" : "After"}</span><pre>{event.code_diff.after}</pre></>}
            <small>Source event: {event.source_event_id ?? "Unavailable"} · Timeline reference: {event.id}</small>
          </details>)}
        </details>
      </article>; })}
      {!questions.length && <p>No activity is available for this student.</p>}
      <p className="study-activity-limit">A failed check or error does not show how wrong an answer is. Missing activity and missing outcomes remain unknown.</p>
    </section>
    </div>
  </main>;
}
