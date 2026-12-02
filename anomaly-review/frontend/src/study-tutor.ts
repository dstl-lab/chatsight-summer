import { courseLectures } from "./course-curriculum";
import { practiceTopics, type PracticeConceptId } from "./study-practice";
import { conceptProgress, nextPractice, type PracticeEvidence } from "./study-progress";

export type TeachingStyle = "hint" | "example" | "check";
export type TutorIntent = "explain" | "mistake" | "plan" | "message";
export interface TutorMessage { role: "student" | "tutor"; text: string; lecture: number; practice?: PracticeConceptId; seeded?: boolean; }
export interface TutorPreferences { style: TeachingStyle; goal: string; }
export const teachingStyles: Record<TeachingStyle, string> = {hint: "Hint first", example: "Worked example", check: "Ask me a question"};

export function tutorMemory(evidence: PracticeEvidence[]) {
  const recentConcepts = [...new Set([...evidence].reverse().map(item => item.conceptId))].reverse();
  return recentConcepts.map(id => practiceTopics.find(topic => topic.id === id)!).map(topic => ({
    id: topic.id, ...conceptProgress(evidence, topic.id), label: topic.label, lecture: topic.lecture,
    hints: evidence.filter(item => item.conceptId === topic.id && item.hintUsed).length,
    tutorHelp: evidence.filter(item => item.conceptId === topic.id && item.tutorUsed).length,
  }));
}

// UI demonstration only. Local templates use observed evidence and explicit
// preferences; they do not interpret arbitrary text, call a model or train one.
export function simulateTutor(intent: TutorIntent, lectureNumber: number, evidence: PracticeEvidence[], preferences: TutorPreferences): TutorMessage {
  const lecture = courseLectures.find(item => item.number === lectureNumber) ?? courseLectures[0];
  const recent = evidence.at(-1);
  const recentTopic = practiceTopics.find(item => item.id === recent?.conceptId);
  const recommendation = nextPractice(evidence, lecture.number);
  const topic = intent === "plan" ? practiceTopics.find(item => item.id === recommendation.id)!
    : intent === "mistake" && recentTopic ? recentTopic
      : practiceTopics.find(item => item.lecture === lecture.number)!;
  const state = conceptProgress(evidence, topic.id);
  const recentQuestion = recent?.stage === "transfer" ? topic.transfer : topic.diagnostic;
  let text: string;
  if (intent === "plan") {
    text = `Your next step: ${topic.label} (Lecture ${topic.lecture}). ${state.label}. ${state.detail} Try the first question, explain your reasoning, then use the follow-up to check the idea with different data.`;
  } else if (intent === "mistake" && recent && recentTopic) {
    const attempted = recentTopic[recent.stage === "transfer" ? "transfer" : "diagnostic"];
    const selected = recent.selectedChoice === undefined ? "" : ` You selected “${attempted.choices[recent.selectedChoice]}”.`;
    text = `Your latest submitted answer on ${recentTopic.label} was ${recent.correct ? "correct" : "incorrect"}.${selected} ${preferences.style === "example" ? attempted.explanation : attempted.hint} ${recent.correct ? "Can you explain why a tempting alternative would fail?" : "Which step would you change in your reasoning?"}`;
  } else if (intent === "mistake") {
    text = "There are no submitted practice answers for you yet. Try a question first; then we can look at your actual response together.";
  } else {
    const lead = intent === "message" ? "This scripted UI preview cannot interpret a free-form question yet. Here is a guided starting point for the selected lecture.\n\n" : "";
    const guidance = preferences.style === "example" ? `${recentQuestion.prompt}\n\nWorked example: ${recentQuestion.explanation}`
      : preferences.style === "check" ? `${topic.diagnostic.prompt}\n\nExplain your approach first, then open practice to submit an answer.`
        : `${topic.diagnostic.hint}\n\nWhat would your first step be?`;
    text = `${lead}Let's work on ${topic.label} from Lecture ${topic.lecture}. ${state.attempts ? `Your practice record: ${state.label.toLowerCase()}. ` : "We haven't checked this topic yet. "}${guidance}`;
  }
  if (preferences.goal.trim()) text += `\n\nYour stated goal: ${preferences.goal.trim()}.`;
  return {role:"tutor", text, lecture: topic.lecture, practice: topic.id};
}
