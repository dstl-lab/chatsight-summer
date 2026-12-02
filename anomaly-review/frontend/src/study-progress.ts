import { practiceTopics, type PracticeConceptId } from "./study-practice";

export interface PracticeEvidence {
  conceptId: PracticeConceptId;
  stage: "diagnostic" | "transfer";
  questionId: string;
  correct: boolean;
  hintUsed: boolean;
  previouslySeen: boolean;
  tutorUsed?: boolean;
  selectedChoice?: number;
  origin?: "seed";
}

// Authored alignment to the extracted lecture topics, not official prerequisites.
export const roadmapPractice = practiceTopics.map(({id, label, lecture}) => ({id, label: id === "indexing" ? "Table indexing" : id === "aggregation" ? "Grouping & averages" : label, lecture})).sort((a,b) => a.lecture - b.lecture);

export function conceptProgress(evidence: PracticeEvidence[], concept: PracticeConceptId) {
  const attempts = evidence.filter(item => item.conceptId === concept);
  const latest = attempts.at(-1);
  if (!latest) return { label: "Not practiced", tone: "unknown", detail: "Try a question to locate your next study step.", attempts: 0 };
  if (!latest.correct) return { label: "Needs review", tone: "review", detail: "Your latest answer was incorrect. Revisit the idea and try again.", attempts: attempts.length };
  if (latest.tutorUsed) return { label: "Correct with tutor support", tone: "developing", detail: "You used the tutor around this topic. This answer is supported practice, not an independent check.", attempts: attempts.length };
  if (latest.previouslySeen) return { label: "Review correct", tone: "reviewed", detail: "Correct on a question you have seen. A new question is still needed to check transfer.", attempts: attempts.length };
  if (latest.hintUsed) return { label: "Correct with a hint", tone: "developing", detail: "Try the follow-up without a hint to check the idea independently.", attempts: attempts.length };
  if (latest.stage === "diagnostic") return { label: "First question correct", tone: "developing", detail: "Continue to the follow-up to try the idea with different data.", attempts: attempts.length };
  return { label: "Fresh follow-up correct", tone: "demonstrated", detail: "Correct on a different question without an in-app hint. One response is not lasting mastery.", attempts: attempts.length };
}

export function nextPractice(evidence: PracticeEvidence[], currentLecture: number | null) {
  const available = roadmapPractice.filter(topic => currentLecture === null || topic.lecture <= currentLecture);
  const topics = available.length ? available : roadmapPractice;
  const priority: Record<string, number> = { review: 0, developing: 1, unknown: 2, reviewed: 3, demonstrated: 4 };
  return [...topics].sort((a, b) => priority[conceptProgress(evidence, a.id).tone] - priority[conceptProgress(evidence, b.id).tone] || Math.abs(a.lecture - (currentLecture ?? 1)) - Math.abs(b.lecture - (currentLecture ?? 1)))[0];
}
