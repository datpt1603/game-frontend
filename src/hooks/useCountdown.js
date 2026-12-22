"use client";

import { useEffect, useState } from "react";
import { formatCountdown } from "@/utils/format";

export function useCountdown(readyAt, shiftMinutes) {
  const [nowMs, setNowMs] = useState(null);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setNowMs(Date.now()));
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearInterval(timer);
    };
  }, [readyAt, shiftMinutes]);

  const readyAtMs = readyAt ? new Date(readyAt).getTime() : Number.NaN;
  const totalSeconds =
    Number.isFinite(Number(shiftMinutes)) && Number(shiftMinutes) > 0
      ? Number(shiftMinutes) * 60
      : null;
  const remainingSeconds =
    nowMs !== null && Number.isFinite(readyAtMs)
      ? Math.max(0, Math.ceil((readyAtMs - nowMs) / 1000))
      : null;
  const progressPercent =
    totalSeconds !== null && remainingSeconds !== null
      ? Math.min(100, Math.max(0, ((totalSeconds - remainingSeconds) / totalSeconds) * 100))
      : null;

  return {
    remainingSeconds,
    totalSeconds,
    progressPercent,
    canHarvest: remainingSeconds === 0,
    formattedCountdown:
      remainingSeconds === null ? "--:--:--" : formatCountdown(remainingSeconds * 1000),
  };
}
