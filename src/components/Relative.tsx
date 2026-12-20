"use client";
import { useEffect, useState } from "react";
import { dday, petAge } from "@/lib/demo";

// 오늘 날짜에 따라 바뀌는 값(D-day, 나이)은 브라우저에서 계산합니다.
export function DDay({ date }: { date: string }) {
  const [v, setV] = useState("");
  useEffect(() => setV(dday(date)), [date]);
  return <>{v}</>;
}

export function Age({ birth }: { birth: string }) {
  const [v, setV] = useState("");
  useEffect(() => setV(petAge(birth)), [birth]);
  return <>{v || "–"}</>;
}
