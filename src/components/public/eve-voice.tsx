"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Volume2, Square } from "lucide-react";
import { Button } from "@/components/ui/button";

const greetings = [
  { file: "hello", text: "Hello! I’m Eve." },
  { file: "hi", text: "Hi there!" },
  { file: "welcome", text: "Hey! Welcome." },
];
const Voice = createContext<{
  caption: string;
  greet: () => void;
  stop: () => void;
  unavailable: boolean;
} | null>(null);

export function useEveVoice() {
  const voice = useContext(Voice);
  if (!voice) throw new Error("EveVoice provider missing");
  return voice;
}

export function EveVoice({ children }: { children: ReactNode }) {
  const player = useRef<HTMLAudioElement | null>(null);
  const next = useRef(0);
  const [caption, setCaption] = useState("");
  const [unavailable, setUnavailable] = useState(false);

  function stop() {
    player.current?.pause();
    player.current = null;
    setCaption("");
  }

  function greet() {
    if (player.current) return;
    const clip = greetings[next.current];
    const audio = new Audio("/audio/eve/" + clip.file + ".wav");
    player.current = audio;
    setUnavailable(false);
    const failed = () => {
      if (player.current !== audio) return;
      stop();
      setUnavailable(true);
    };
    audio.onplaying = () => {
      if (player.current !== audio) return;
      next.current = (greetings.indexOf(clip) + 1) % greetings.length;
      setCaption(clip.text);
    };
    audio.onended = () => {
      if (player.current === audio) stop();
    };
    audio.onerror = failed;
    void audio.play().catch(failed);
  }

  useEffect(() => {
    const hide = () => {
      if (document.hidden) stop();
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      player.current?.pause();
      player.current = null;
    };
  }, []);

  return (
    <Voice.Provider value={{ caption, greet, stop, unavailable }}>
      {children}
    </Voice.Provider>
  );
}

export function EveGreeting({ compact = false }: { compact?: boolean }) {
  const { caption, greet, stop, unavailable } = useEveVoice();
  const label = caption ? "Stop Eve’s greeting" : "Play Eve’s greeting";
  return (
    <Button
      type="button"
      className="eve-greeting"
      size={compact ? "icon" : "default"}
      variant="ghost"
      title={unavailable ? "Audio unavailable. Try again." : label}
      aria-label={label}
      onClick={caption ? stop : greet}
    >
      {caption ? (
        <Square size={13} fill="currentColor" aria-hidden />
      ) : (
        <Volume2 size={16} aria-hidden />
      )}
      {!compact && (
        <span role="status">
          {caption || (unavailable ? "Try audio again" : "Say hi to Eve")}
        </span>
      )}
    </Button>
  );
}
