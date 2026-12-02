import graph from "./course-timeline.json";
import { scheduledLectures } from "./course-schedule";

export const courseLectures = scheduledLectures.map(lecture => {
  const extracted = graph.lectures.find(item => item.number === lecture.number)!;
  const officialTopics = lecture.number === 11
    ? [{id:"official-probability", label:"Conditional probability and independence", description:"Addition and multiplication rules; reasoning about dependent and independent events."}]
    : lecture.number === 22
      ? [{id:"official-permutation", label:"Permutation testing", description:"Shuffling labels to simulate a null model of no group association."}]
      : [];
  return {...lecture, sourceId: extracted.sourceId, topics: extracted.topics.length ? extracted.topics : officialTopics,
    topicOrigin: extracted.topics.length ? "CourseGraph extraction" : "Official Fall 2026 schedule"};
});
