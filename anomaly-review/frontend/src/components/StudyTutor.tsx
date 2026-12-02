import { useEffect, useRef, useState } from "react";
import { courseLectures } from "../course-curriculum";
import type { PracticeConceptId } from "../study-practice";
import type { PracticeEvidence } from "../study-progress";
import { simulateTutor, teachingStyles, tutorMemory, type TeachingStyle, type TutorIntent, type TutorMessage, type TutorPreferences } from "../study-tutor";
import "../study-tutor.css";

interface TutorThread { messages: TutorMessage[]; preferences: TutorPreferences; draft: string; }
const emptyThread: TutorThread = {messages:[], preferences:{style:"hint", goal:""}, draft:""};

export function StudyTutor({studentKey, lecture, evidence, onPractice, onHelp, initialPreferences, initialMessages = []}: {
  initialPreferences?: TutorPreferences; initialMessages?: TutorMessage[];
  studentKey: string; lecture: number; evidence: PracticeEvidence[];
  onPractice: (concept: PracticeConceptId) => void;
  onHelp: (questionIds: string[]) => void;
}) {
  const [threads, setThreads] = useState<Record<string, TutorThread>>({});
  const initialThread: TutorThread = {...emptyThread, preferences: initialPreferences ?? emptyThread.preferences, messages: initialMessages};
  const thread = threads[studentKey] ?? initialThread;
  const memory = tutorMemory(evidence);
  const conversation = useRef<HTMLDivElement>(null);
  useEffect(() => { if (conversation.current) conversation.current.scrollTop = conversation.current.scrollHeight; }, [thread.messages.length, studentKey]);
  const courseLecture = courseLectures.find(item => item.number === lecture) ?? courseLectures[0];
  function update(change: Partial<TutorThread>) { setThreads(previous => ({...previous, [studentKey]: {...(previous[studentKey] ?? initialThread), ...change}})); }
  function send(intent: TutorIntent, text: string) {
    if (!text.trim()) return;
    const reply = simulateTutor(intent, courseLecture.number, evidence, thread.preferences);
    // Viewing a worked example/quick check exposes authored questions; record it
    // so later practice is not mislabeled a fresh independent attempt.
    onHelp(reply.practice && (intent === "explain" || intent === "message" || intent === "mistake") ? [reply.practice] : []);
    update({draft:"", messages:[...thread.messages, {role:"student", text:text.trim(), lecture:courseLecture.number} as TutorMessage, reply].slice(-40)});
  }
  return <aside id="growing-tutor" className="study-tutor" aria-labelledby="tutor-title">
    <header><span className="study-eyebrow">YOUR LEARNING COMPANION</span><h2 id="tutor-title">Your growing tutor</h2><span className="tutor-demo-badge">UI preview · simulated replies</span><p>Lecture {courseLecture.number} · {courseLecture.title}</p><p className="tutor-preference-summary">{teachingStyles[thread.preferences.style]}{thread.preferences.goal ? ` · ${thread.preferences.goal}` : ""}</p></header>
    <div className="tutor-memory" aria-label="Tutor learning memory"><div><strong>What I’m keeping track of</strong><span>{evidence.length} answers · {memory.length} topics</span></div>
      {!memory.length ? <p>Your memory starts empty. Practice a topic and this panel will grow with your results.</p> : <ul>{memory.slice(-4).map(item => <li key={item.id}><strong>{item.label}</strong><span>{item.label && item.attempts ? `${item.attempts} answers · ${item.hints} hints · ${item.tutorHelp} tutor-assisted` : ""}</span><span>{item.tone === "review" ? "Latest answer needs review" : item.tone === "demonstrated" ? "Fresh follow-up correct" : item.detail}</span></li>)}</ul>}
      <details><summary>Teaching preferences & full memory</summary><label>How should I help?<select value={thread.preferences.style} onChange={event => update({preferences:{...thread.preferences, style:event.target.value as TeachingStyle}})}>{Object.entries(teachingStyles).map(([value,label]) => <option value={value} key={value}>{label}</option>)}</select></label><label>Your learning goal<input maxLength={120} value={thread.preferences.goal} onChange={event => update({preferences:{...thread.preferences, goal:event.target.value}})} placeholder="e.g. Explain my reasoning before coding" /></label>
        <p>Preference: {teachingStyles[thread.preferences.style]}. {thread.messages.filter(item => item.role === "student").length} messages in this conversation.</p>
        {memory.map(item => <p key={item.id}>Lecture {item.lecture} · {item.label}: {item.detail}</p>)}
        <small>Memory reflects observed answers and your preferences, not a diagnosis or model training.</small>
      </details>
    </div>
    <div className="tutor-conversation" ref={conversation} role="log" aria-label="Tutor conversation" aria-live="polite">
      {!thread.messages.length && <div className="tutor-welcome"><strong>Let’s connect today’s lesson to your next step.</strong><p>Choose a lecture, ask for an explanation, or review a practice attempt. I’ll use this example student’s record.</p></div>}
      {thread.messages.map((message,index) => <article key={index} className={`tutor-message tutor-message--${message.role}`}><small>{message.role === "student" ? "You" : message.seeded ? "Seeded simulated tutor" : "Simulated tutor"} · Lecture {message.lecture}</small><p>{message.text}</p>{message.practice && <button className="roadmap-link" onClick={() => onPractice(message.practice!)}>Open suggested practice →</button>}</article>)}
    </div>
    <div className="tutor-prompts"><button onClick={() => send("explain", "Explain this lecture")}>Explain this lecture</button><button onClick={() => send("mistake", "Review my latest answer")}>Review my latest answer</button><button onClick={() => send("plan", "Plan my next study step")}>Plan my next step</button></div>
    <form onSubmit={event => {event.preventDefault(); send("message", thread.draft);}}><label htmlFor="tutor-message">Ask your tutor</label><textarea id="tutor-message" rows={3} maxLength={1000} value={thread.draft} onChange={event => update({draft:event.target.value})} placeholder="What are you working through?" /><button className="study-submit" disabled={!thread.draft.trim()}>Send message</button></form>
    <small className="tutor-footnote">Local scripted demo · no AI or API connection. Memory and chats stay separate for each example student and reset when you leave or reload.</small>
  </aside>;
}
