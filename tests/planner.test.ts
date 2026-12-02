import { describe, it, expect } from "vitest";
import { generatePlan, redistribute, topicPriority, type PlanTopic } from "../src/lib/planner";

const T = (o: Partial<PlanTopic>): PlanTopic => ({ id: Math.random().toString(), name: "K", subjectId: "s1", subjectName: "Mat", status: "NOT_STARTED", total: 0, correct: 0, weakSubject: false, strongSubject: false, ...o });
const start = new Date("2027-01-04T10:00:00");

describe("çalışma programı", () => {
  it("zayıf ve tekrar gereken konular önceliklidir", () => {
    expect(topicPriority(T({ status: "REVIEW" }))).toBeGreaterThan(topicPriority(T({ status: "DONE" })));
    expect(topicPriority(T({ weakSubject: true }))).toBeGreaterThan(topicPriority(T({ strongSubject: true })));
    expect(topicPriority(T({ total: 10, correct: 2 }))).toBeGreaterThan(topicPriority(T({ total: 10, correct: 9 })));
  });
  it("günlük süreyi aşmaz ve dersleri dönüşümlü dağıtır", () => {
    const topics = [T({ subjectId: "a", subjectName: "A" }), T({ subjectId: "a", subjectName: "A" }), T({ subjectId: "b", subjectName: "B" })];
    const plan = generatePlan({ start, days: 7, dailyMinutes: 120, topics, dueReviews: 3 });
    const byDay = new Map<number, number>();
    for (const t of plan) byDay.set(t.date.getTime(), (byDay.get(t.date.getTime()) ?? 0) + t.minutes);
    expect(Math.max(...byDay.values())).toBeLessThanOrEqual(120);
    expect(byDay.size).toBe(7);
    const first = plan.filter((t) => t.kind === "TOPIC" && t.date.getTime() === plan[0].date.getTime());
    expect(new Set(first.map((t) => t.title.split(":")[0])).size).toBe(2);
    expect(plan.some((t) => t.kind === "MOCK")).toBe(true);
  });
  it("sınav tarihinden sonrasına görev koymaz", () => {
    const plan = generatePlan({ start, days: 30, dailyMinutes: 60, topics: [T({})], dueReviews: 0, examDate: new Date("2027-01-07") });
    expect(plan.every((t) => t.date < new Date("2027-01-07"))).toBe(true);
  });
  it("geciken görevler en az yüklü günlere dengeli aktarılır", () => {
    const today = new Date("2027-01-10T00:00:00");
    const upcoming = [{ date: today, minutes: 120 }, { date: new Date("2027-01-11"), minutes: 30 }];
    const moved = redistribute([{ id: "x", date: new Date("2027-01-08"), minutes: 40 }, { id: "y", date: new Date("2027-01-08"), minutes: 40 }], upcoming, today, 3);
    expect(moved.map((m) => m.date.getDate())).toEqual([12, 11]);
  });
});
