"use client";
import { dday, petAge } from "@/lib/demo";
import { useToday } from "@/lib/care-client";

// 오늘 날짜에 따라 바뀌는 값(D-day, 나이)은 브라우저에서 계산합니다(미리 그릴 때는 빈 값).
export function DDay({ date }: { date: string }) {
  const today = useToday();
  return <>{today ? dday(date) : ""}</>;
}

export function Age({ birth }: { birth: string }) {
  const today = useToday();
  return <>{today ? petAge(birth) : "–"}</>;
}
