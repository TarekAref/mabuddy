import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { updateDeadline, deleteDeadline, addDeadline, renameCourse, studentDeadlineId } from "./edit.ts";
import { saveCourseItems, keepStudentDeadlines } from "./merge.ts";
import { undatedBanners } from "./summary.ts";
import type { Course, CourseState } from "./types.ts";
import type { CheckedDeadline } from "../syllabus/types.ts";

function course(id: string, name = id.toUpperCase()): Course {
  return { id, name, startDate: "2027-01-07", endDate: "2027-05-10", dueWeekday: 0, dueTime: "23:59", createdAt: "2026-12-17T12:00:00.000Z" };
}

function deadline(id: string, title: string, due: string | null, type: CheckedDeadline["type"] = "assignment", note: string | null = null): CheckedDeadline {
  return { id, title, type, due_date: due, week: null, weight_percent: null, note, needs_review: due === null, source: "syllabus" };
}

const EMPTY: CourseState = { courses: [], deadlines: [], quests: [] };
const NOW = new Date("2026-12-22T15:00:00.000Z");

/** NET-126 (a lab, an exam, an undated quiz) and PSYC-101 (one quiz). */
function twoCourses(): CourseState {
  let s = saveCourseItems(EMPTY, course("net-126", "NET-126"), [
    deadline("item-0", "Lab 1", "2027-01-17", "lab"),
    deadline("item-1", "Midterm", "2027-03-01", "exam"),
    deadline("item-2", "Quiz 1", null, "quiz", "Chapter 1. Needs a date - please check."),
  ]);
  s = saveCourseItems(s, course("psyc-101", "PSYC 101"), [deadline("item-0", "Quiz A", "2027-01-20", "quiz")]);
  return s;
}

/** Mark every step of a quest done. */
function finish(s: CourseState, deadlineId: string): CourseState {
  return {
    ...s,
    quests: s.quests.map((q) =>
      q.deadlineId === deadlineId ? { ...q, done: true, steps: q.steps.map((st) => ({ ...st, done: true })) } : q
    ),
  };
}

function psycSnapshot(s: CourseState): string {
  return JSON.stringify({
    c: s.courses.find((c) => c.id === "psyc-101"),
    d: s.deadlines.filter((d) => d.courseId === "psyc-101"),
    q: s.quests.filter((q) => q.courseId === "psyc-101"),
  });
}

function questFor(s: CourseState, deadlineId: string) {
  return s.quests.find((q) => q.deadlineId === deadlineId);
}

describe("edits leave other courses alone and keep progress", () => {
  it("update, add, delete and rename never touch another course", () => {
    const s = finish(twoCourses(), "psyc-101:item-0");
    const before = psycSnapshot(s);
    const after = [
      updateDeadline(s, "net-126", "net-126:item-0", { title: "Lab 1A" }),
      deleteDeadline(s, "net-126", "net-126:item-1"),
      (addDeadline(s, "net-126", { title: "Extra", type: "lab", due_date: null }, NOW) as { state: CourseState }).state,
      (renameCourse(s, "net-126", "NET-126 Networks") as { state: CourseState }).state,
    ];
    for (const a of after) assert.equal(psycSnapshot(a), before);
  });

  it("editing one deadline keeps step progress on the course's other quests", () => {
    const s = finish(twoCourses(), "net-126:item-1");
    const edited = updateDeadline(s, "net-126", "net-126:item-0", { due_date: "2027-01-18" });
    assert.equal(questFor(edited, "net-126:item-1")!.done, true);
    assert.ok(questFor(edited, "net-126:item-1")!.steps.every((st) => st.done));
  });

  it("giving an undated deadline a date keeps its progress and clears review", () => {
    const s = finish(twoCourses(), "net-126:item-2");
    const edited = updateDeadline(s, "net-126", "net-126:item-2", { due_date: "2027-01-24" });
    const d = edited.deadlines.find((x) => x.id === "net-126:item-2")!;
    assert.equal(d.due_date, "2027-01-24");
    assert.equal(d.needs_review, false);
    assert.equal(d.note, "Chapter 1.");
    assert.equal(questFor(edited, "net-126:item-2")!.done, true);
    assert.equal(questFor(edited, "net-126:item-2")!.title, "Quiz 1");
  });

  it("a done normal quest stays done (step and quest) after a title edit", () => {
    const s = finish(twoCourses(), "net-126:item-0");
    const edited = updateDeadline(s, "net-126", "net-126:item-0", { title: "Lab 1: Cabling" });
    const q = questFor(edited, "net-126:item-0")!;
    assert.equal(q.title, "Lab 1: Cabling");
    assert.equal(q.steps[0].title, "Do: Lab 1: Cabling");
    assert.equal(q.steps[0].done, true);
    assert.equal(q.done, true);
  });

  it("clearing a date marks the deadline for review", () => {
    const edited = updateDeadline(twoCourses(), "net-126", "net-126:item-0", { due_date: null });
    assert.equal(edited.deadlines.find((x) => x.id === "net-126:item-0")!.needs_review, true);
  });

  it("type change: that quest gets the new type's steps, others keep progress", () => {
    let s = finish(twoCourses(), "net-126:item-0");
    s = finish(s, "net-126:item-1");
    const oldSteps = questFor(s, "net-126:item-0")!.steps.length;
    const edited = updateDeadline(s, "net-126", "net-126:item-0", { type: "project" });
    const q = questFor(edited, "net-126:item-0")!;
    assert.equal(q.type, "project");
    assert.equal(q.is_boss, true);
    assert.notEqual(q.steps.length, oldSteps);
    assert.equal(q.done, false);
    assert.equal(questFor(edited, "net-126:item-1")!.done, true);
  });

  it("delete: the deadline and its quest are gone, the rest unchanged", () => {
    const s = finish(twoCourses(), "net-126:item-0");
    const edited = deleteDeadline(s, "net-126", "net-126:item-1");
    assert.equal(edited.deadlines.some((d) => d.id === "net-126:item-1"), false);
    assert.equal(questFor(edited, "net-126:item-1"), undefined);
    assert.equal(edited.deadlines.filter((d) => d.courseId === "net-126").length, 2);
    assert.equal(questFor(edited, "net-126:item-0")!.done, true);
  });

  it("an unknown course or deadline changes nothing", () => {
    const s = twoCourses();
    assert.equal(updateDeadline(s, "nope", "nope:item-0", { title: "x" }), s);
    assert.equal(deleteDeadline(s, "net-126", "net-126:item-9"), s);
  });
});

describe("addDeadline", () => {
  it("adds a student deadline with a time-based id", () => {
    const r = addDeadline(twoCourses(), "net-126", { title: "  Study group ", type: "other", due_date: "2027-02-01" }, NOW);
    assert.ok(r.ok);
    const d = r.state.deadlines.find((x) => x.id === r.id)!;
    assert.equal(d.id, `net-126:student-${NOW.getTime().toString(36)}`);
    assert.equal(d.source, "student");
    assert.equal(d.title, "Study group");
    assert.equal(d.courseId, "net-126");
    assert.ok(questFor(r.state, d.id));
  });

  it("two adds in the same millisecond get -2", () => {
    const a = addDeadline(twoCourses(), "net-126", { title: "A", type: "lab", due_date: null }, NOW);
    assert.ok(a.ok);
    const b = addDeadline(a.state, "net-126", { title: "B", type: "lab", due_date: null }, NOW);
    assert.ok(b.ok);
    assert.equal(b.id, `${a.id}-2`);
    assert.equal(studentDeadlineId("net-126", [a.id!, b.id!], NOW), `${a.id}-3`);
  });

  it("after a delete, a new add never reuses the old id", () => {
    const a = addDeadline(twoCourses(), "net-126", { title: "A", type: "lab", due_date: null }, NOW);
    assert.ok(a.ok);
    const gone = deleteDeadline(a.state, "net-126", a.id!);
    const later = new Date(NOW.getTime() + 1);
    const b = addDeadline(gone, "net-126", { title: "B", type: "lab", due_date: null }, later);
    assert.ok(b.ok);
    assert.notEqual(b.id, a.id);
  });

  it("an undated add needs review; a blank title is rejected", () => {
    const r = addDeadline(twoCourses(), "net-126", { title: "A", type: "lab", due_date: null }, NOW);
    assert.ok(r.ok);
    assert.equal(r.state.deadlines.find((x) => x.id === r.id)!.needs_review, true);
    assert.equal(addDeadline(twoCourses(), "net-126", { title: "  ", type: "lab", due_date: null }, NOW).ok, false);
  });
});

describe("renameCourse", () => {
  it("allows a case-only change of its own name", () => {
    const s = saveCourseItems(EMPTY, course("nos-130", "nos 130"), []);
    const r = renameCourse(s, "nos-130", "NOS 130");
    assert.ok(r.ok);
    assert.equal(r.state.courses[0].name, "NOS 130");
    assert.equal(r.state.courses[0].id, "nos-130");
  });

  it("rejects another course's name (any casing) and a blank name", () => {
    const s = twoCourses();
    assert.equal(renameCourse(s, "net-126", "psyc  101").ok, false);
    assert.equal(renameCourse(s, "net-126", "   ").ok, false);
  });

  it("keeps deadlines and progress", () => {
    const s = finish(twoCourses(), "net-126:item-0");
    const r = renameCourse(s, "net-126", " NET-126  Networks ");
    assert.ok(r.ok);
    assert.equal(r.state.courses.find((c) => c.id === "net-126")!.name, "NET-126 Networks");
    assert.equal(r.state.deadlines.filter((d) => d.courseId === "net-126").length, 3);
    assert.equal(questFor(r.state, "net-126:item-0")!.done, true);
  });
});

describe("ids are never prefixed twice", () => {
  it("no edit produces net-126:net-126:item-0", () => {
    let s = twoCourses();
    s = updateDeadline(s, "net-126", "net-126:item-0", { title: "Lab 1B" });
    s = deleteDeadline(s, "net-126", "net-126:item-1");
    const r = addDeadline(s, "net-126", { title: "A", type: "lab", due_date: null }, NOW);
    assert.ok(r.ok);
    const rn = renameCourse(r.state, "net-126", "NET-126 Networks");
    assert.ok(rn.ok);
    s = updateDeadline(rn.state, "net-126", r.id!, { due_date: "2027-02-02" });
    const ids = [...s.deadlines.map((d) => d.id), ...s.quests.map((q) => q.deadlineId)];
    for (const id of ids) assert.ok(!/^([^:]+):\1:/.test(id), id);
    assert.ok(ids.includes("net-126:item-0"));
  });
});

describe("keepStudentDeadlines", () => {
  it("re-confirming a course keeps student deadlines and their progress", () => {
    const added = addDeadline(twoCourses(), "net-126", { title: "Study group", type: "other", due_date: "2027-02-01" }, NOW);
    assert.ok(added.ok);
    const s = finish(added.state, added.id!);

    const fresh = [deadline("item-0", "Lab 1", "2027-01-17", "lab")];
    const { deadlines, count } = keepStudentDeadlines(s, "net-126", fresh);
    assert.equal(count, 1);
    const saved = saveCourseItems(s, s.courses.find((c) => c.id === "net-126")!, deadlines);

    const mine = saved.deadlines.filter((d) => d.courseId === "net-126").map((d) => d.id).sort();
    assert.deepEqual(mine, ["net-126:item-0", added.id!].sort());
    assert.equal(questFor(saved, added.id!)!.done, true);
    assert.equal(saved.deadlines.some((d) => d.id === "net-126:item-1"), false);
  });

  it("count is 0 for a new course or one with no student deadlines", () => {
    assert.equal(keepStudentDeadlines(twoCourses(), "net-126", []).count, 0);
    assert.equal(keepStudentDeadlines(twoCourses(), "new-course", []).count, 0);
  });
});

describe("undatedBanners", () => {
  it("counts undated deadlines per course and skips courses with none", () => {
    let s = twoCourses();
    s = saveCourseItems(s, course("nos-130", "NOS 130"), [deadline("item-0", "A", null), deadline("item-1", "B", null)]);
    assert.deepEqual(undatedBanners(s), [
      { courseId: "net-126", name: "NET-126", count: 1 },
      { courseId: "nos-130", name: "NOS 130", count: 2 },
    ]);
    assert.deepEqual(undatedBanners(EMPTY), []);
  });
});
