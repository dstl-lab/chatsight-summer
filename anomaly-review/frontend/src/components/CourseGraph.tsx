import { Fragment, useRef, useState } from "react";
import { QuizStudy } from "./QuizStudy";
import graph from "../course-timeline.json";
import { courseLectures } from "../course-curriculum";
import { courseDate, courseEvents, courseTerm, eventLabels, eventsAfterLecture, scheduleChecked, scheduleSource } from "../course-schedule";
import type { PracticeConceptId } from "../study-practice";
import { conceptProgress, nextPractice, roadmapPractice, type PracticeEvidence } from "../study-progress";
import "../course-graph.css";

const phases = [
  { label: "Foundations", start: 1, end: 5 },
  { label: "Exploration", start: 6, end: 10 },
  { label: "Simulation", start: 11, end: 13 },
  { label: "Inference", start: 14, end: 18 },
  { label: "Testing", start: 19, end: 22 },
  { label: "Prediction & review", start: 23, end: 25 },
];
const phaseFor = (lecture: number) => phases.findIndex(phase => lecture >= phase.start && lecture <= phase.end);
const lectureTitle = (lecture: typeof courseLectures[number]) => lecture.title;

export function CourseGraph({ onPractice, evidence, currentLecture, onCurrentLectureChange, onTutor }: {
  onTutor?: (lecture: number) => void;
  onPractice: (concept: PracticeConceptId, quizId?: string) => void;
  evidence: PracticeEvidence[];
  currentLecture: number | null;
  onCurrentLectureChange: (lecture: number | null) => void;
}) {
  const [selectedLecture, setSelectedLecture] = useState(currentLecture ?? 1);
  const [phaseIndex, setPhaseIndex] = useState(phaseFor(currentLecture ?? 1));
  const [selectedQuiz, setSelectedQuiz] = useState<string>();
  const quizTrigger = useRef<HTMLButtonElement | null>(null);
  const phase = phases[phaseIndex];
  const selected = courseLectures.find(lecture => lecture.number === selectedLecture)!;
  const recommendation = nextPractice(evidence, currentLecture);
  const nextState = conceptProgress(evidence, recommendation.id);
  const checked = roadmapPractice.filter(topic => evidence.some(item => item.conceptId === topic.id && item.stage === "transfer")).length;
  const current = courseLectures.find(lecture => lecture.number === currentLecture);
  const upcoming = currentLecture === null ? undefined : courseLectures.find(lecture => lecture.number === currentLecture + 1);
  const today = new Intl.DateTimeFormat("en-CA", {timeZone:"America/Los_Angeles", year:"numeric", month:"2-digit", day:"2-digit"}).format(new Date());
  const nextEvent = courseEvents.find(event => event.date >= today && event.kind !== "review");
  const source = `https://github.com/${graph.repository}/blob/${graph.revision}/${graph.sourcePath}`;

  function visitLecture(number: number) { setSelectedQuiz(undefined); setSelectedLecture(number); setPhaseIndex(phaseFor(number)); }
  function closeQuiz() { setSelectedQuiz(undefined); quizTrigger.current?.focus(); }

  return <section className="course-map" aria-labelledby="course-map-title">
    <header className="roadmap-header"><div><span className="study-eyebrow">DSC 10 · {courseTerm.toUpperCase()}</span><h2 id="course-map-title">Your course roadmap</h2><p>See where you are, what needs another try, and what comes next.</p></div>
      <label>Current lecture (demo)<select value={currentLecture ?? ""} onChange={event => { setSelectedQuiz(undefined); const number = event.target.value ? Number(event.target.value) : null; onCurrentLectureChange(number); if (number) visitLecture(number); }}>
        <option value="">Not set</option>{courseLectures.map(lecture => <option key={lecture.number} value={lecture.number}>Lecture {lecture.number}</option>)}
      </select></label>
    </header>
    <div className="roadmap-overview">
      <div className="roadmap-position"><span className="study-eyebrow">YOU ARE HERE</span><h3>{current ? `Lecture ${current.number}` : "Set your current lecture"}<small>{current ? " / 25" : ""}</small></h3><p>{current ? lectureTitle(current) : "Choose a lecture to place yourself on the timeline."}</p>
        {current && <progress aria-label="Lecture position, not mastery" max={25} value={current.number} />}
        <small>Demo course position · adjustable, separate from practice results.</small>
      </div>
      <div className="roadmap-next"><span className="study-eyebrow">YOUR NEXT PRACTICE STEP</span><h3>{recommendation.label}</h3><p>{nextState.tone === "unknown" ? `No practice evidence yet for this Lecture ${recommendation.lecture} topic. Start with a short check.` : nextState.detail}</p>
        <button className="study-submit" onClick={() => onPractice(recommendation.id)}>{nextState.tone === "review" ? "Revisit" : nextState.tone === "demonstrated" || nextState.tone === "reviewed" ? "Review" : "Practice"} {recommendation.label.toLowerCase()} →</button>
      </div>
      <div className="roadmap-upcoming"><span className="study-eyebrow">COMING UP</span><h3>{upcoming ? `Lecture ${upcoming.number}` : currentLecture === 25 ? "Keep building" : "Explore the timeline"}</h3><p>{upcoming ? lectureTitle(upcoming) : currentLecture === 25 ? "Review topics that need another try and apply your skills to a project." : "Browse the course phases below to see the path ahead."}</p>
        {upcoming && <button className="roadmap-link" onClick={() => visitLecture(upcoming.number)}>Preview next lecture →</button>}
        {nextEvent && <p className={`roadmap-calendar-next event-${nextEvent.kind}`}><strong>Next on the calendar · {courseDate(nextEvent.date)}</strong><br />{nextEvent.label} · {nextEvent.detail}</p>}
      </div>
    </div>
    <div className="roadmap-evidence" aria-label="Your practice progress" aria-live="polite"><div className="roadmap-evidence-heading"><h3>Your practice progress</h3><span>{checked} of {roadmapPractice.length} practice topics checked with a follow-up</span></div>
      <div className="roadmap-topic-grid">{roadmapPractice.filter(topic => topic.lecture >= phase.start && topic.lecture <= phase.end).map(topic => { const state = conceptProgress(evidence, topic.id); return <button key={topic.id} className={`roadmap-topic ${state.tone}`} onClick={() => visitLecture(topic.lecture)} aria-label={`${topic.label}: ${state.label}. View lecture ${topic.lecture}`}>
        <span>LECTURE {topic.lecture}</span><strong>{topic.label}</strong><span className="roadmap-badge">{state.label}</span><small>{state.attempts} submitted {state.attempts === 1 ? "answer" : "answers"}</small>
      </button>; })}</div>
      <p className="course-map-note">Showing practice for {phase.label.toLowerCase()}. All 25 lectures have authored practice; switch phases below to explore. Each topic has two questions, not a mastery score.</p>
    </div>
    <div className="roadmap-timeline-heading"><h3>Course timeline</h3><span>{courseTerm} · dates in Pacific Time</span></div>
    <div className="roadmap-event-legend" aria-label="Timeline event colors">{Object.entries(eventLabels).map(([kind,label]) => <span key={kind} className={`event-${kind}`}>{label}</span>)}</div><p className="course-map-note">The course calls programming assignments labs, homework, and projects; no separate PA dates are published. Same-day events appear after that day’s lecture.</p><nav className="roadmap-phases" aria-label="Course phases">{phases.map((item, index) => <button key={item.start} aria-pressed={phaseIndex === index} onClick={() => { setSelectedQuiz(undefined); setPhaseIndex(index); setSelectedLecture(currentLecture !== null && currentLecture >= item.start && currentLecture <= item.end ? currentLecture : item.start); }}>
      <small>{item.start}–{item.end}{currentLecture !== null && phaseFor(currentLecture) === index ? " · YOU ARE HERE" : ""}</small><strong>{item.label}</strong>
    </button>)}</nav>
    <div className="roadmap-layout"><ol className="roadmap-lectures" aria-label="Lectures in selected phase">{courseLectures.filter(lecture => lecture.number >= phase.start && lecture.number <= phase.end).map(lecture => <Fragment key={lecture.number}><li className={lecture.number === currentLecture ? "is-current" : ""}>
      <button aria-pressed={!selectedQuiz && selectedLecture === lecture.number} aria-current={lecture.number === currentLecture ? "step" : undefined} onClick={() => visitLecture(lecture.number)}><span className="roadmap-number">{lecture.number}</span><span><strong>Lecture {lecture.number} · {courseDate(lecture.date)}</strong><span>{lectureTitle(lecture)}</span><small>{currentLecture === null ? "Position not set" : lecture.number === currentLecture ? "Current lecture" : lecture.number < currentLecture ? "Earlier in the course" : "Ahead in the course"}</small></span></button>
    </li>{eventsAfterLecture(lecture.number).map(event => <li key={event.id} className={`roadmap-event event-${event.kind}`}>{event.kind==="quiz" ? <button className="quiz-event-button" aria-label={`Open ${event.label} study guide`} aria-expanded={selectedQuiz===event.id} aria-controls={selectedQuiz===event.id ? "quiz-study-title" : undefined} onClick={click=>{quizTrigger.current=click.currentTarget;setSelectedQuiz(event.id);}}><span className="event-kind">{eventLabels[event.kind]}</span><strong>{event.label}</strong><time dateTime={event.date}>{courseDate(event.date)}</time><small>{event.detail} · Summary & practice →</small></button> : <a href={event.source} target="_blank" rel="noreferrer"><span className="event-kind">{eventLabels[event.kind]}</span><strong>{event.label}</strong><time dateTime={event.date}>{courseDate(event.date)}</time><small>{event.detail}</small></a>}</li>)}</Fragment>)}</ol>
      {selectedQuiz ? <QuizStudy quizId={selectedQuiz} evidence={evidence} onPractice={onPractice} onClose={closeQuiz} /> : <aside className="roadmap-detail" aria-label="Selected lecture"><span className="study-eyebrow">LECTURE {selected.number}{selected.number === currentLecture ? " · CURRENT" : ""}</span><h3>{lectureTitle(selected)}</h3><p className="course-map-note">{courseDate(selected.date)} · {selected.topicOrigin}</p>{onTutor && <button className="study-submit" onClick={() => onTutor(selected.number)}>Ask tutor about this lecture →</button>}
        <h4>What you will learn</h4>{selected.topics.length ? <ul className="roadmap-concepts">{selected.topics.map(topic => <li key={topic.id}><strong>{topic.label}</strong>{topic.description && <p>{topic.description}</p>}</li>)}</ul> : <p>{selected.sourceId ? "This lecture is present in the source, but its topics have not been extracted." : "This lecture's source is missing from the course graph. Its topics are not available yet."}</p>}
        <h4>Your evidence for this lecture</h4>{roadmapPractice.some(topic => topic.lecture === selected.number) ? roadmapPractice.filter(topic => topic.lecture === selected.number).map(topic => { const state = conceptProgress(evidence, topic.id); return <div className={`roadmap-lecture-evidence ${state.tone}`} key={topic.id}><strong>{topic.label} · {state.label}</strong><p>{state.detail}</p><button className="roadmap-link" onClick={() => onPractice(topic.id)}>Practice {topic.label.toLowerCase()} →</button></div>; }) : <p>No assessment evidence. Practice for this lecture is not available in this demo.</p>}
      </aside>}
    </div>
    <details className="roadmap-sources"><summary>About this roadmap</summary><p>Dates follow the official Fall 2026 schedule, checked {scheduleChecked}. This is a snapshot, not an automatic LMS sync. There are 25 numbered lectures, followed by review sessions. Topics come from CourseGraph Pilot; the official schedule fills the graph gaps for Lectures 11 and 22. Phase names and question alignments are authored. Earlier lectures are not automatically completed.</p><p>Current lecture is an example setting, not detected attendance. Answers and lecture settings are separate for each example student and reset when you leave or reload this demo.</p><a href={scheduleSource} target="_blank" rel="noreferrer">Official Fall schedule ↗</a>{" · "}<a href="https://dsc10.com/syllabus/" target="_blank" rel="noreferrer">Deadline policy ↗</a>{" · "}<a href={source} target="_blank" rel="noreferrer">View extracted source · {graph.revision.slice(0, 7)} ↗</a></details>
  </section>;
}
