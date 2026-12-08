import { describe, it, expect, beforeEach } from "vitest";
import { createTestDb, type TestDb } from "~/test/setup";
import * as schema from "~/db/schema";
import { CourseStatus, UserRole } from "~/db/schema";
import { markdown } from "~/lib/text";
import { createLandingPage } from "../index.server";

let db: TestDb;
let instructorId: number;
let categoryId: number;

beforeEach(() => {
  db = createTestDb();
  instructorId = addInstructor("Ada Instructor");
  categoryId = addCategory("Programming");
});

// ─── Fixtures ───
// Nothing in this module writes courses, so rows go in directly. Kept in one
// place so a schema change touches only this block.

let counter = 0;

function addInstructor(name: string) {
  counter += 1;
  return db
    .insert(schema.users)
    .values({
      name,
      email: `instructor-${counter}@example.com`,
      role: UserRole.Instructor,
    })
    .returning()
    .get().id;
}

function addCategory(name: string) {
  counter += 1;
  return db
    .insert(schema.categories)
    .values({ name, slug: `category-${counter}` })
    .returning()
    .get().id;
}

function addCourse(
  title: string,
  options: {
    createdAt: string;
    status?: CourseStatus;
    lessons?: number;
    categoryId?: number;
  }
) {
  counter += 1;
  const course = db
    .insert(schema.courses)
    .values({
      title,
      slug: `course-${counter}`,
      description: `About ${title}`,
      salesCopy: markdown(title),
      instructorId,
      categoryId: options.categoryId ?? categoryId,
      status: options.status ?? CourseStatus.Published,
      createdAt: options.createdAt,
    })
    .returning()
    .get();
  addLessons(course.id, options.lessons ?? 0);
  return course;
}

function addLessons(courseId: number, total: number) {
  if (total === 0) return;
  const module = db
    .insert(schema.modules)
    .values({ courseId, title: "Module", position: 1 })
    .returning()
    .get();
  for (let position = 1; position <= total; position++) {
    db.insert(schema.lessons)
      .values({ moduleId: module.id, title: `Lesson ${position}`, position })
      .run();
  }
}

function day(n: number) {
  return `2026-11-${String(n).padStart(2, "0")}T12:00:00.000Z`;
}

function get() {
  return createLandingPage(db).get();
}

describe("landing page", () => {
  it("shows nothing to feature and zero totals for an empty catalogue", () => {
    expect(get()).toEqual({
      spotlight: null,
      featuredCourses: [],
      stats: { courses: 0, lessons: 0, categories: 0 },
    });
  });

  it("spotlights the newest published course and features the next three", () => {
    for (let n = 1; n <= 5; n++)
      addCourse(`Course ${n}`, { createdAt: day(n) });

    const page = get();

    expect(page.spotlight?.title).toBe("Course 5");
    expect(page.featuredCourses.map((c) => c.title)).toEqual([
      "Course 4",
      "Course 3",
      "Course 2",
    ]);
  });

  it("breaks a tie on creation time by showing the later course first", () => {
    addCourse("First", { createdAt: day(1) });
    addCourse("Second", { createdAt: day(1) });

    const page = get();

    expect(page.spotlight?.title).toBe("Second");
    expect(page.featuredCourses.map((c) => c.title)).toEqual(["First"]);
  });

  it("leaves drafts and archived courses out of the spotlight, features and totals", () => {
    addCourse("Live", { createdAt: day(1), lessons: 2 });
    addCourse("Draft", {
      createdAt: day(2),
      status: CourseStatus.Draft,
      lessons: 5,
      categoryId: addCategory("Design"),
    });
    addCourse("Archived", {
      createdAt: day(3),
      status: CourseStatus.Archived,
      lessons: 7,
    });

    const page = get();

    expect(page.spotlight?.title).toBe("Live");
    expect(page.featuredCourses).toEqual([]);
    expect(page.stats).toEqual({ courses: 1, lessons: 2, categories: 1 });
  });

  it("counts every lesson of each course across its modules", () => {
    const course = addCourse("Big", { createdAt: day(2), lessons: 3 });
    addLessons(course.id, 4);
    addCourse("Empty", { createdAt: day(1) });

    const page = get();

    expect(page.spotlight).toMatchObject({ title: "Big", lessonCount: 7 });
    expect(page.featuredCourses[0]).toMatchObject({
      title: "Empty",
      lessonCount: 0,
    });
    expect(page.stats.lessons).toBe(7);
  });

  it("counts only categories that have a published course", () => {
    addCategory("Unused");
    const design = addCategory("Design");
    addCourse("One", { createdAt: day(1) });
    addCourse("Two", { createdAt: day(2) });
    addCourse("Three", { createdAt: day(3), categoryId: design });

    expect(get().stats).toEqual({ courses: 3, lessons: 0, categories: 2 });
  });

  it("gives each course what its card shows", () => {
    addCourse("Shown", { createdAt: day(1), lessons: 1 });

    expect(get().spotlight).toEqual({
      id: expect.any(Number),
      title: "Shown",
      slug: expect.stringMatching(/^course-/),
      description: "About Shown",
      coverImageUrl: null,
      instructorName: "Ada Instructor",
      categoryName: "Programming",
      lessonCount: 1,
    });
  });
});
