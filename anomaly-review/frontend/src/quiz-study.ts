import { courseEvents } from "./course-schedule";
import { courseLectures } from "./course-curriculum";
import { practiceTopics } from "./study-practice";
import { conceptProgress, type PracticeEvidence } from "./study-progress";

const summaries: Record<string, string> = {
  "quiz-2026-10-09": "Build a foundation for working with data: distinguish observation from causation, trace Python expressions, reason about arrays, and select, filter and summarize table rows.",
  "quiz-2026-10-16": "Explore and transform data: choose suitable plots, interpret histogram areas, trace functions and return values, and reason about grouping and how merging changes the number of rows.",
  "quiz-2026-11-06": "Move from samples to populations: recognize sampling bias, construct bootstrap intervals, interpret confidence, and reason about spread, standard units and distributional assumptions.",
  "quiz-2026-11-20": "Reason about uncertainty and evidence: use the square-root law for sample means, plan sample sizes, define null models, calculate total variation distance, and interpret p-values and test decisions.",
};

const lectureSummaries: Record<number, string> = {
  1: "Use data to answer questions, and distinguish an observed association from a causal claim.",
  2: "Trace expressions, variable assignments, function calls and numerical data types.",
  3: "Work with strings and arrays, and reason about arithmetic, means and medians.",
  4: "Select and sort table data; distinguish row labels from positions when indexing.",
  5: "Combine filter conditions, group rows and calculate appropriate aggregate summaries.",
  6: "Choose plots for categorical or numerical variables, and compare groups fairly.",
  7: "Read distributions using histogram bin widths, heights and areas.",
  8: "Trace function inputs and outputs, distinguish print from return, and apply functions to data.",
  9: "Group using multiple columns and predict how matching keys affect a merge.",
  13: "Distinguish populations from samples and parameters from statistics; recognize sampling bias.",
  14: "Resample with replacement, calculate bootstrap statistics and form percentile confidence intervals.",
  15: "Interpret confidence intervals and distinguish changes in a distribution's center from changes in spread.",
  16: "Convert values to standard units and distinguish general spread guarantees from normal-model assumptions.",
  17: "Use the central limit theorem and square-root law to describe variability in sample means.",
  18: "Relate sample size to interval width and define a statistical model for observed data.",
  19: "Specify null and alternative hypotheses and choose a statistic that captures the suspected departure.",
  20: "Calculate total variation distance and compare an observed statistic with null simulations.",
  21: "Interpret p-values and decision thresholds, and connect null models to permutation testing.",
};

export function getQuizStudy(id?: string) {
  const quiz = courseEvents.find(item=>item.id===id && item.kind==="quiz" && item.lectureRange);
  if (!quiz?.lectureRange) return undefined;
  const [start,end] = quiz.lectureRange;
  return {quiz, start, end, summary:summaries[quiz.id],
    lectures:courseLectures.filter(item=>item.number>=start && item.number<=end).map(item=>({...item, studySummary:lectureSummaries[item.number]})),
    topics:practiceTopics.filter(item=>item.lecture>=start && item.lecture<=end).sort((a,b)=>a.lecture-b.lecture)};
}

export function recommendQuizTopic(study: NonNullable<ReturnType<typeof getQuizStudy>>, evidence: PracticeEvidence[]) {
  const priority: Record<string,number> = {review:0, developing:1, unknown:2, reviewed:3, demonstrated:4};
  return [...study.topics].sort((a,b)=>priority[conceptProgress(evidence,a.id).tone]-priority[conceptProgress(evidence,b.id).tone])[0];
}
