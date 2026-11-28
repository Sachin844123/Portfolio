"use client";
import { useEffect, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

const modes = ["system", "light", "dark"] as const;
type Mode = (typeof modes)[number];
const icons = { system: Monitor, light: Sun, dark: Moon };
export function ThemeSwitch({
  suppressHydrationWarning,
}: { suppressHydrationWarning?: boolean } = {}) {
  const [mode, setMode] = useState<Mode>("system");
  useEffect(() => {
    const preference = () => {
      try {
        return (
          modes.find((item) => localStorage.getItem("ss-theme") === item) ??
          "system"
        );
      } catch {
        return "system";
      }
    };
    const media = matchMedia("(prefers-color-scheme: light)");
    const apply = () => {
      const saved = preference();
      document.documentElement.dataset.theme =
        saved === "system" ? (media.matches ? "light" : "dark") : saved;
      setMode(saved);
    };
    const start = requestAnimationFrame(apply);
    media.addEventListener("change", apply);
    window.addEventListener("storage", apply);
    return () => {
      cancelAnimationFrame(start);
      media.removeEventListener("change", apply);
      window.removeEventListener("storage", apply);
    };
  }, []);
  const Icon = icons[mode];
  const next = modes[(modes.indexOf(mode) + 1) % modes.length];
  return (
    <Button
      size="icon"
      variant="ghost"
      suppressHydrationWarning={suppressHydrationWarning}
      aria-label={`Theme ${mode}. Switch to ${next}`}
      title={`Theme ${mode}. Switch to ${next}`}
      onClick={() => {
        try {
          localStorage.setItem("ss-theme", next);
        } catch {
          /* Theme remains available for the page. */
        }
        document.documentElement.dataset.theme =
          next === "system"
            ? matchMedia("(prefers-color-scheme: light)").matches
              ? "light"
              : "dark"
            : next;
        setMode(next);
      }}
    >
      <Icon size={17} aria-hidden />
    </Button>
  );
}
