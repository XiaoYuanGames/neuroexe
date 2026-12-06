"use client";

import { useEffect, useState } from "react";

function formatClock(date: Date): string {
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const seconds = String(date.getSeconds()).padStart(2, "0");
  return `${hours}:${minutes}:${seconds}`;
}

export function SystemClock() {
  const [clockText, setClockText] = useState("00:00:00");

  useEffect(() => {
    const update = () => setClockText(formatClock(new Date()));
    update();
    const intervalId = window.setInterval(update, 1000);
    return () => window.clearInterval(intervalId);
  }, []);

  return (
    <span className="sys-clock" data-sys-clock="">
      {clockText}
    </span>
  );
}
