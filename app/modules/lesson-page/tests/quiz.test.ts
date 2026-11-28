import { describe, it, expect, beforeEach, vi } from "vitest";
import { createTestDb, seedBaseData, type TestDb } from "~/test/setup";
import * as schema from "~/db/schema";

// The module reads the app database through `~/db`; point it at a fresh
// in-memory database for each test.
const testDb = vi.hoisted(() => ({ current: undefined as unknown }));
vi.mock("~/db", () => ({
  get db() {
    return testDb.current;
  },
}));

const { getQuizById } = await import("../quiz.server");

let db: TestDb;

beforeEach(() => {
  db = createTestDb();
  testDb.current = db;
});

// lesson-page only reads quizzes; the instructor screens write them, so the
// fixture inserts rows directly.
function addQuiz(title: string) {
  const { course } = seedBaseData(db);
  const module = db
    .insert(schema.modules)
    .values({ courseId: course.id, title: "Module", position: 1 })
    .returning()
    .get();
  const lesson = db
    .insert(schema.lessons)
    .values({ moduleId: module.id, title: "Lesson", position: 1 })
    .returning()
    .get();
  return db
    .insert(schema.quizzes)
    .values({ lessonId: lesson.id, title, passingScore: 0.7 })
    .returning()
    .get();
}

describe("getQuizById", () => {
  it("returns the quiz with that id, including its lesson", () => {
    const quiz = addQuiz("Pagination quiz");

    expect(getQuizById(quiz.id)).toEqual(quiz);
  });

  it("returns undefined when no quiz has that id", () => {
    const quiz = addQuiz("Pagination quiz");

    expect(getQuizById(quiz.id + 1)).toBeUndefined();
  });
});
