"use client";
import { useEffect } from "react";
export function sendMetric(key: string) {
  void fetch("/api/analytics", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ key }),
    keepalive: true,
  }).catch(() => {});
}
export function Metric({
  enabled,
  metric = "page",
}: {
  enabled?: boolean;
  metric?: string;
}) {
  useEffect(() => {
    if (enabled) {
      sendMetric("page");
      if (metric !== "page") sendMetric(metric);
    }
  }, [enabled, metric]);
  return null;
}
