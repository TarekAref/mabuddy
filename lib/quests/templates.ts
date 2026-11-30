import type { DeadlineType } from "./types.ts";

export interface StepTemplate {
  title: string;
  minutes: number;
}

/** Fallback step templates per deadline type. Plans and practice only — never "write it for me". */
const TEMPLATES: Record<DeadlineType, StepTemplate[]> = {
  exam: [
    { title: "List topics to review", minutes: 15 },
    { title: "Review notes", minutes: 40 },
    { title: "Practice questions", minutes: 30 },
    { title: "Quick self-quiz", minutes: 15 },
  ],
  paper: [
    { title: "Find 3 sources", minutes: 30 },
    { title: "Outline", minutes: 25 },
    { title: "Draft section 1", minutes: 40 },
    { title: "Finish draft", minutes: 60 },
    { title: "Review and submit", minutes: 20 },
  ],
  project: [
    { title: "List requirements", minutes: 20 },
    { title: "Break into milestones", minutes: 20 },
    { title: "Work on first milestone", minutes: 45 },
    { title: "Review progress", minutes: 20 },
    { title: "Final check and submit", minutes: 30 },
  ],
  presentation: [
    { title: "Outline key points", minutes: 20 },
    { title: "Build slides", minutes: 40 },
    { title: "Rehearse once", minutes: 30 },
    { title: "Rehearse again and time yourself", minutes: 20 },
  ],
  quiz: [
    { title: "Review relevant material", minutes: 20 },
    { title: "Quick self-quiz", minutes: 15 },
  ],
  assignment: [
    { title: "Read the instructions", minutes: 10 },
    { title: "Work through the assignment", minutes: 30 },
    { title: "Review and submit", minutes: 10 },
  ],
  lab: [
    { title: "Read the lab instructions", minutes: 15 },
    { title: "Complete the lab", minutes: 45 },
    { title: "Write up your findings", minutes: 20 },
  ],
  other: [
    { title: "Review what is needed", minutes: 15 },
    { title: "Complete the work", minutes: 30 },
  ],
};

export function getTemplateSteps(type: DeadlineType): StepTemplate[] {
  return TEMPLATES[type] ?? TEMPLATES.other;
}
