"use client";

import { useEffect, useState } from "react";
import { formatCountdown } from "@/utils/format";

export function useCountdown(readyAt) {
  const [nowMs, setNowMs] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const readyAtMs = readyAt ? new Date(readyAt).getTime() : 0;
  const remainingMs = Number.isFinite(readyAtMs) ? Math.max(0, readyAtMs - nowMs) : 0;
  return {
    canHarvest: nowMs > 0 && (!readyAt || remainingMs === 0),
    formattedCountdown: formatCountdown(remainingMs),
  };
}
