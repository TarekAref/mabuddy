import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { makeCourseId, findCourseByName, namespaceId, slugify } from "./ids.ts";
import { saveCourseItems, removeCourse } from "./merge.ts";
import { migrate, FIRST_COURSE_ID } from "./migrate.ts";
import { courseSummaries } from "./summary.ts";
import { SCHEMA_VERSION, type Course, type CourseState } from "./types.ts";
import type { CheckedDeadline } from "../syllabus/types.ts";
import type { Quest } from "../quests/types.ts";

function course(id: string, name = id.toUpperCase()): Course {
  return { id, name, startDate: "2027-01-07", endDate: "2027-05-10", dueWeekday: 0, dueTime: "23:59", createdAt: "2026-12-17T12:00:00.000Z" };
}

function deadline(id: string, title: string, due: string | null, type: CheckedDeadline["type"] = "assignment"): CheckedDeadline {
  return { id, title, type, due_date: due, week: null, weight_percent: null, note: null, needs_review: false, source: "syllabus" };
}

const EMPTY: CourseState = { courses: [], deadlines: [], quests: [] };

describe("course ids", () => {
  it("makes a readable slug", () => {
    assert.equal(slugify("NET-125"), "net-125");
    assert.equal(slugify("  PSYC 101: Intro! "), "psyc-101-intro");
    assert.equal(slugify("!!!"), "course");
  });
  it("NET-125 twice → net-125, then net-125-2", () => {
    const first = makeCourseId("NET-125", []);
    const second = makeCourseId("NET-125", [first]);
    assert.equal(first, "net-125");
    assert.equal(second, "net-125-2");
    assert.equal(makeCourseId("NET-125", [first, second]), "net-125-3");
  });
  it("finds a course by name, ignoring case and extra spaces", () => {
    const c = course("net-125", "NET-125 Intro to Networks");
    assert.equal(findCourseByName("net-125  intro to networks", [c])?.id, "net-125");
    assert.equal(findCourseByName("PSYC 101", [c]), undefined);
  });
  it("namespaces an id once", () => {
    assert.equal(namespaceId("net-125", "item-0"), "net-125:item-0");
    assert.equal(namespaceId("net-125", "net-125:item-0"), "net-125:item-0");
  });
});

describe("saveCourseItems", () => {
  const net = course("net-125");
  const psyc = course("psyc-101");

  it("two courses that both have item-0 get different ids", () => {
    let s = saveCourseItems(EMPTY, net, [deadline("item-0", "Lab 1", "2027-01-17", "lab")]);
    s = saveCourseItems(s, psyc, [deadline("item-0", "Quiz 1", "2027-01-20", "quiz")]);
    const ids = s.deadlines.map((d) => d.id);
    assert.deepEqual(ids.sort(), ["net-125:item-0", "psyc-101:item-0"]);
    assert.equal(new Set(s.quests.map((q) => q.id)).size, 2);
    assert.equal(s.courses.length, 2);
  });

  it("saving course B leaves course A exactly as it was", () => {
    const a = saveCourseItems(EMPTY, net, [deadline("item-0", "Lab 1", "2027-01-17", "lab"), deadline("item-1", "Lab 2", "2027-01-24", "lab")]);
    const before = JSON.stringify({ d: a.deadlines, q: a.quests });
    const b = saveCourseItems(a, psyc, [deadline("item-0", "Quiz 1", "2027-01-20", "quiz")]);
    const aAfter = { d: b.deadlines.filter((d) => d.courseId === "net-125"), q: b.quests.filter((q) => q.courseId === "net-125") };
    assert.equal(JSON.stringify(aAfter), before);
  });

  it("every saved deadline and quest carries its course id", () => {
    const s = saveCourseItems(EMPTY, net, [deadline("item-0", "Final", "2027-05-05", "exam")]);
    assert.ok(s.deadlines.every((d) => d.courseId === "net-125"));
    assert.ok(s.quests.every((q) => q.courseId === "net-125"));
  });

  it("re-saving a course keeps done steps of matching quests and drops removed items", () => {
    let s = saveCourseItems(EMPTY, net, [deadline("item-0", "Lab 1", "2027-01-17", "lab"), deadline("item-1", "Lab 2", "2027-01-24", "lab")]);
    const q0 = s.quests.find((q) => q.deadlineId === "net-125:item-0")!;
    s = { ...s, quests: s.quests.map((q) => (q.id === q0.id ? { ...q, done: true, steps: q.steps.map((st) => ({ ...st, done: true })) } : q)) };

    const again = saveCourseItems(s, net, [deadline("item-0", "Lab 1", "2027-01-17", "lab")]);
    const kept = again.quests.find((q) => q.id === q0.id)!;
    assert.equal(kept.done, true);
    assert.ok(kept.steps.every((st) => st.done));
    assert.equal(again.quests.filter((q) => q.courseId === "net-125").length, 1);
    assert.equal(again.courses.length, 1);
  });

  it("re-saving updates the course details in place", () => {
    const s = saveCourseItems(EMPTY, net, []);
    const renamed = { ...net, name: "NET-125 Networks" };
    const t = saveCourseItems(s, renamed, []);
    assert.equal(t.courses.length, 1);
    assert.equal(t.courses[0].name, "NET-125 Networks");
  });
});

describe("removeCourse", () => {
  it("removes only that course; other courses stay", () => {
    let s = saveCourseItems(EMPTY, course("net-125"), [deadline("item-0", "Lab 1", "2027-01-17", "lab")]);
    s = saveCourseItems(s, course("psyc-101"), [deadline("item-0", "Quiz 1", "2027-01-20", "quiz")]);
    const r = removeCourse(s, "net-125");
    assert.deepEqual(r.courses.map((c) => c.id), ["psyc-101"]);
    assert.ok(r.deadlines.every((d) => d.courseId === "psyc-101"));
    assert.ok(r.quests.every((q) => q.courseId === "psyc-101"));
    assert.equal(r.deadlines.length, 1);
  });
  it("does not touch blocks or history (they are not part of course state)", () => {
    const s = saveCourseItems(EMPTY, course("net-125"), [deadline("item-0", "Lab 1", "2027-01-17", "lab")]);
    const r = removeCourse(s, "net-125");
    assert.deepEqual(Object.keys(r).sort(), ["courses", "deadlines", "quests"]);
  });
});

describe("migrate", () => {
  const NOW = "2026-12-17T12:00:00.000Z";
  const oldDeadlines = [deadline("item-0", "Lab 1", "2026-09-06", "lab")];
  const oldQuests: Quest[] = [{ id: "quest-item-0", deadlineId: "item-0", title: "Lab 1", type: "lab", due_date: "2026-09-06", is_boss: false, done: true, steps: [{ id: "quest-item-0-step-0", title: "Do: Lab 1", minutes: 30, done: true, skipped_until: null }] }];

  it("old data becomes one course and every item is stamped; ids and progress unchanged", () => {
    const { state, changed } = migrate({ schema: null, courses: null, deadlines: oldDeadlines, quests: oldQuests }, NOW);
    assert.equal(changed, true);
    assert.equal(state.courses.length, 1);
    assert.equal(state.courses[0].id, FIRST_COURSE_ID);
    assert.equal(state.courses[0].name, "My first course");
    assert.ok(state.deadlines.every((d) => d.courseId === FIRST_COURSE_ID));
    assert.ok(state.quests.every((q) => q.courseId === FIRST_COURSE_ID));
    assert.equal(state.quests[0].id, "quest-item-0");
    assert.equal(state.quests[0].done, true);
  });

  it("running it on current data changes nothing", () => {
    const first = migrate({ schema: null, courses: null, deadlines: oldDeadlines, quests: oldQuests }, NOW).state;
    const second = migrate({ schema: SCHEMA_VERSION, ...first }, NOW);
    assert.equal(second.changed, false);
    assert.deepEqual(second.state, first);
  });

  it("no data at all gives an empty state", () => {
    const { state } = migrate({ schema: null, courses: null, deadlines: null, quests: null }, NOW);
    assert.deepEqual(state, { courses: [], deadlines: [], quests: [] });
  });
});

describe("courseSummaries", () => {
  it("counts deadlines and finds the next upcoming one per course", () => {
    let s = saveCourseItems(EMPTY, course("net-125"), [
      deadline("item-0", "Old lab", "2027-01-10", "lab"),
      deadline("item-1", "Lab 3", "2027-02-01", "lab"),
      deadline("item-2", "Lab 2", "2027-01-24", "lab"),
      deadline("item-3", "Reading", null),
    ]);
    s = saveCourseItems(s, course("psyc-101"), []);
    const [net, psyc] = courseSummaries(s, "2027-01-15");
    assert.equal(net.deadlineCount, 4);
    assert.deepEqual(net.next, { title: "Lab 2", date: "2027-01-24" });
    assert.equal(net.undated, 1);
    assert.equal(psyc.deadlineCount, 0);
    assert.equal(psyc.next, null);
  });
});
