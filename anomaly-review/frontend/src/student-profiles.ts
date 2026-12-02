import { practiceTopics, type PracticeConceptId } from "./study-practice";
import type { PracticeEvidence } from "./study-progress";
import { simulateTutor, type TutorMessage, type TutorPreferences } from "./study-tutor";

interface PairSeed { id: PracticeConceptId; first?: boolean; followup?: boolean; hint?: boolean; tutor?: boolean; }
export interface StudentProfile {
  id: string; name: string; label: string; lecture: number; story: string;
  evidence: PracticeEvidence[]; preferences: TutorPreferences; welcome: TutorMessage[];
}

function history(pairs: PairSeed[]): PracticeEvidence[] {
  const seen = new Set<string>();
  return pairs.flatMap(pair => {
    const topic = practiceTopics.find(item => item.id === pair.id)!;
    return (["diagnostic", "transfer"] as const).map(stage => {
      const question = topic[stage];
      const correct = (stage === "diagnostic" ? pair.first : pair.followup) ?? true;
      const attempt: PracticeEvidence = {
        conceptId: pair.id, stage, questionId: question.id, correct,
        selectedChoice: correct ? question.answer : (question.answer + 1) % question.choices.length,
        hintUsed: stage === "diagnostic" && !!pair.hint,
        tutorUsed: !!pair.tutor, previouslySeen: seen.has(question.id), origin: "seed",
      };
      seen.add(question.id);
      return attempt;
    });
  });
}

function profile(id: string, name: string, label: string, lecture: number, story: string, preferences: TutorPreferences, pairs: PairSeed[]): StudentProfile {
  const evidence = history(pairs);
  const welcome = {...simulateTutor("plan", lecture, evidence, preferences), seeded:true};
  return {id, name, label, lecture, story, evidence, preferences, welcome:[welcome]};
}

export const studentProfiles: Record<string, StudentProfile> = {
  "STU-102": profile("STU-102", "Maya", "Building foundations", 8,
    "Comfortable with basic Python; histogram areas still need review. Functions have been practiced with tutor support.",
    {style:"hint", goal:"Explain each step before I write code."}, [
      {id:"study-design"}, {id:"expressions"}, {id:"arrays", first:false},
      {id:"indexing", hint:true, followup:false}, {id:"filtering"}, {id:"visualization"},
      {id:"histograms", followup:false}, {id:"functions", hint:true, tutor:true},
    ]),
  "STU-104": profile("STU-104", "Leo", "Inference with gaps", 18,
    "Strong table skills, but bootstrap intervals and standard errors need another look. A repeated interval question was answered correctly.",
    {style:"example", goal:"Distinguish population spread from uncertainty in a sample mean."}, [
      {id:"expressions"}, {id:"arrays"}, {id:"indexing"}, {id:"filtering"}, {id:"aggregation"},
      {id:"histograms"}, {id:"functions"}, {id:"probability", first:false}, {id:"simulation"},
      {id:"sampling"}, {id:"bootstrap", hint:true, followup:false}, {id:"intervals", first:false, followup:false},
      {id:"standardization"}, {id:"clt", followup:false}, {id:"intervals"},
    ]),
  "STU-105": profile("STU-105", "Nora", "Preparing for the final", 25,
    "Broad practice across the course, with sampling still unchecked. Regression has been revisited; residual interpretation is the next review target.",
    {style:"check", goal:"Explain model assumptions and interpret results for the final."}, [
      ...[...practiceTopics].sort((a,b)=>a.lecture-b.lecture)
        .filter(topic=>topic.id!=="sampling" && topic.id!=="residuals")
        .map(topic=>({id:topic.id, hint:topic.id==="intervals"})),
      {id:"regression"}, {id:"residuals", first:false, followup:false},
    ]),
};

// Reuse the same ordered evidence for exposure and completed practice. No
// separate seeded mastery score or second source of answer truth.
export function seededPracticeHistory(evidence: PracticeEvidence[]) {
  const pending = new Map<PracticeConceptId, PracticeEvidence>();
  const results: {conceptId: PracticeConceptId; diagnostic: PracticeEvidence; transfer: PracticeEvidence; seeded: boolean}[] = [];
  for (const attempt of evidence) {
    if (attempt.stage === "diagnostic") pending.set(attempt.conceptId, attempt);
    else {
      const diagnostic = pending.get(attempt.conceptId);
      if (diagnostic) { results.push({conceptId:attempt.conceptId, diagnostic, transfer:attempt, seeded:true}); pending.delete(attempt.conceptId); }
    }
  }
  return {seen:[...new Set(evidence.map(item=>item.questionId))], results};
}
