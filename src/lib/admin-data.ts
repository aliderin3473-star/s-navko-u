import "server-only";
import { db } from "./db";
export const allSubjectsTree = () => db.subject.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, topics: { orderBy: { order: "asc" }, select: { id: true, name: true, subtopics: { orderBy: { order: "asc" }, select: { id: true, name: true } } } } } });
