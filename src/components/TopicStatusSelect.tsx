"use client";
import { useTransition } from "react";
import { setTopicStatus } from "@/app/actions/study";
import type { TopicStatus } from "@prisma/client";

export const STATUS_LABEL: Record<TopicStatus, string> = { NOT_STARTED: "Başlamadım", STUDYING: "Çalışıyorum", DONE: "Tamamladım", REVIEW: "Tekrar etmeliyim" };

export function TopicStatusSelect({ topicId, value }: { topicId: string; value: TopicStatus }) {
  const [pending, start] = useTransition();
  return (
    <select aria-label="Konu durumu" disabled={pending} defaultValue={value} className="input !w-auto !py-1.5 !text-xs"
      onChange={(e) => start(() => setTopicStatus(topicId, e.target.value as TopicStatus))}>
      {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
    </select>
  );
}
