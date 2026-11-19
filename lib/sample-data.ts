import raw from "@/docs/sample-net125.json";

export interface Course {
  code: string;
  name: string;
  term: string;
  start_date: string;
  end_date: string;
  weekly_due_rule: string;
}

export interface Deadline {
  id: string;
  title: string;
  type: string;
  due_date: string | null;
  week: number | null;
  weight_percent: number | null;
  note: string | null;
  needs_review: boolean;
}

export interface Today {
  next_step: string;
  minutes: number;
  for: string;
  due: string;
}

export interface World {
  blocks_earned: number;
  quests_completed: number;
  boss_quest: string;
}

export const course: Course = raw.course;

export const deadlines: Deadline[] = raw.deadlines.map((d, i) => ({
  id: `deadline-${i}`,
  ...d,
}));

export const today: Today = raw.today;

export const world: World = raw.world;
