import type { BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { count, countDistinct, desc, eq, inArray } from "drizzle-orm";
import * as schema from "~/db/schema";
import { CourseStatus } from "~/db/schema";

export type Db = BetterSQLite3Database<typeof schema>;

const { categories, courses, lessons, modules, users } = schema;

const FEATURED_COUNT = 3;

export type LandingCourse = {
  id: number;
  title: string;
  slug: string;
  description: string;
  coverImageUrl: string | null;
  instructorName: string;
  categoryName: string;
  lessonCount: number;
};

export type LandingStats = {
  courses: number;
  lessons: number;
  categories: number;
};

export type LandingPage = {
  spotlight: LandingCourse | null;
  featuredCourses: LandingCourse[];
  stats: LandingStats;
};

export function getLandingPage(db: Db): LandingPage {
  const newest = getNewestPublishedCourses(db, FEATURED_COUNT + 1);
  const lessonCounts = getLessonCounts(
    db,
    newest.map((course) => course.id)
  );
  const withCounts = newest.map((course) => ({
    ...course,
    lessonCount: lessonCounts.get(course.id) ?? 0,
  }));
  const [spotlight = null, ...featuredCourses] = withCounts;

  return { spotlight, featuredCourses, stats: getStats(db) };
}

function getNewestPublishedCourses(db: Db, limit: number) {
  return db
    .select({
      id: courses.id,
      title: courses.title,
      slug: courses.slug,
      description: courses.description,
      coverImageUrl: courses.coverImageUrl,
      instructorName: users.name,
      categoryName: categories.name,
    })
    .from(courses)
    .innerJoin(users, eq(courses.instructorId, users.id))
    .innerJoin(categories, eq(courses.categoryId, categories.id))
    .where(eq(courses.status, CourseStatus.Published))
    .orderBy(desc(courses.createdAt), desc(courses.id))
    .limit(limit)
    .all();
}

function getLessonCounts(db: Db, courseIds: number[]) {
  const rows = db
    .select({ courseId: modules.courseId, lessonCount: count(lessons.id) })
    .from(lessons)
    .innerJoin(modules, eq(lessons.moduleId, modules.id))
    .where(inArray(modules.courseId, courseIds))
    .groupBy(modules.courseId)
    .all();
  return new Map(rows.map((row) => [row.courseId, row.lessonCount]));
}

function getStats(db: Db): LandingStats {
  const [stats] = db
    .select({
      courses: countDistinct(courses.id),
      lessons: count(lessons.id),
      categories: countDistinct(courses.categoryId),
    })
    .from(courses)
    .leftJoin(modules, eq(modules.courseId, courses.id))
    .leftJoin(lessons, eq(lessons.moduleId, modules.id))
    .where(eq(courses.status, CourseStatus.Published))
    .all();
  return stats;
}
