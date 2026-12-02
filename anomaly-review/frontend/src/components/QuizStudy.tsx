import { useEffect, useRef } from "react";
import { courseDate } from "../course-schedule";
import type { PracticeConceptId } from "../study-practice";
import { conceptProgress, type PracticeEvidence } from "../study-progress";
import { getQuizStudy, recommendQuizTopic } from "../quiz-study";

export function QuizStudy({quizId,evidence,onPractice,onClose}: {
  quizId:string; evidence:PracticeEvidence[];
  onPractice:(concept:PracticeConceptId, quizId?:string)=>void; onClose:()=>void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(()=>{heading.current?.focus({preventScroll:true}); heading.current?.scrollIntoView({behavior:"smooth",block:"nearest"});},[quizId]);
  const study = getQuizStudy(quizId);
  if (!study) return null;
  const recommended = recommendQuizTopic(study,evidence);
  const checked = study.topics.filter(topic=>evidence.some(attempt=>attempt.conceptId===topic.id && attempt.stage==="transfer")).length;
  return <aside className="roadmap-detail quiz-study" aria-labelledby="quiz-study-title" onKeyDown={event=>{if(event.key==="Escape"){event.stopPropagation();onClose();}}}>
    <div className="quiz-study-heading"><span className="study-eyebrow">QUIZ PREPARATION · {courseDate(study.quiz.date)}</span><button className="roadmap-link" onClick={onClose}>Close quiz summary</button></div>
    <h3 ref={heading} tabIndex={-1} id="quiz-study-title">{study.quiz.label} study guide</h3>
    <p className="quiz-coverage">Lectures {study.start}–{study.end} · {study.topics.length} practice topics · {study.topics.length*2} questions</p>
    <p>{study.summary}</p>
    <div className="quiz-recommendation"><strong>Suggested starting point: {recommended.label}</strong><p>{conceptProgress(evidence,recommended.id).detail}</p><button className="study-submit" onClick={()=>onPractice(recommended.id,quizId)}>Start {study.quiz.label.toLowerCase()} practice →</button></div>
    <p className="course-map-note">{checked} of {study.topics.length} covered topics checked with a follow-up. This is practice coverage, not a quiz score.</p>
    <h4>Lectures and topics covered</h4>
    <ol className="quiz-covered-lectures">{study.lectures.map(lecture=><li key={lecture.number}>
      <h4>Lecture {lecture.number} · {lecture.title}</h4><p>{lecture.studySummary}</p>
      {study.topics.filter(topic=>topic.lecture===lecture.number).map(topic=>{const progress=conceptProgress(evidence,topic.id);return <div key={topic.id} className={`quiz-topic ${progress.tone}`}><div><strong>{topic.label}</strong><span className="roadmap-badge">{progress.label}</span></div><button className="roadmap-link" onClick={()=>onPractice(topic.id,quizId)}>Practice {topic.label.toLowerCase()} →</button></div>;})}
    </li>)}</ol>
    <p className="course-map-note">Summary and questions are authored study aids based on course topics, not official quiz questions. Practice updates your roadmap and tutor memory.</p>
    <a className="roadmap-link" href={study.quiz.source} target="_blank" rel="noreferrer">Check official quiz coverage ↗</a>
  </aside>;
}
