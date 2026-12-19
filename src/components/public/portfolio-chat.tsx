"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowUp,
  ArrowUpRight,
  BriefcaseBusiness,
  FileText,
  FolderCode,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { EveGreeting, useEveVoice } from "./eve-voice";
import "./portfolio-chat.css";

type Source = { title: string; href: string };
type Turn = { question: string; answer: string; sources: Source[] };
const suggestions = [
  { label: "What has Sachin built?", icon: FolderCode },
  { label: "What did he do at Unified Mentor?", icon: BriefcaseBusiness },
  { label: "What coursework is on his résumé?", icon: FileText },
];

export function PortfolioChat() {
  const { caption, stop, unavailable } = useEveVoice();
  const dialog = useRef<HTMLDialogElement>(null);
  const history = useRef<HTMLDivElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const inFlight = useRef<AbortController | null>(null);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState("");
  const [error, setError] = useState("");

  useEffect(() => () => inFlight.current?.abort(), []);
  useEffect(() => {
    if (history.current)
      history.current.scrollTop = history.current.scrollHeight;
  }, [turns, pending, error]);

  async function ask(question: string) {
    question = question.trim();
    if (!question || inFlight.current) return;
    stop();
    const controller = new AbortController();
    inFlight.current = controller;
    setError("");
    setDraft("");
    setPending(question);
    try {
      const messages = turns.slice(-3).flatMap((turn) => [
        { role: "user", content: turn.question },
        { role: "assistant", content: turn.answer },
      ]);
      const result = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          messages: [...messages, { role: "user", content: question }],
        }),
      });
      const body = await result.json();
      if (!result.ok)
        throw new Error(body.error || "Unable to send your question.");
      setTurns((previous) => [
        ...previous,
        { question, answer: body.answer, sources: body.sources },
      ]);
    } catch (err) {
      if (controller.signal.aborted) return;
      setDraft(question);
      setError(
        err instanceof TypeError
          ? "Couldn’t connect. Try sending your question again."
          : err instanceof Error
            ? err.message
            : "Please try again.",
      );
    } finally {
      inFlight.current = null;
      if (!controller.signal.aborted) setPending("");
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void ask(draft);
  }

  return (
    <>
      <Button
        className="chat-launcher"
        ref={launcher}
        aria-haspopup="dialog"
        aria-label="Ask about Sachin"
        onClick={() => dialog.current?.showModal()}
      >
        <span className="eve-avatar" aria-hidden="true">
          <i />
          <i />
        </span>
        <span>Ask about Sachin</span>
        <ArrowUpRight className="chat-arrow" size={15} aria-hidden />
      </Button>
      <dialog
        ref={dialog}
        className="portfolio-chat"
        data-state={
          pending
            ? "pending"
            : error
              ? "error"
              : turns.length
                ? "answered"
                : "open"
        }
        aria-label="Portfolio chat"
        onClose={() => {
          stop();
          launcher.current?.focus();
        }}
      >
        <header className="chat-header">
          <div className="eve-intro">
            <h2>Ask Eve</h2>
            <span className="metadata" role="status">
              {caption ||
                (unavailable ? "Audio unavailable" : "Sachin’s AI companion")}
            </span>
          </div>
          <EveGreeting compact />
          <Button
            variant="ghost"
            size="icon"
            aria-label="Close portfolio chat"
            onClick={() => dialog.current?.close()}
          >
            <X size={19} />
          </Button>
        </header>
        <div className="chat-history" ref={history}>
          {!turns.length && !pending && (
            <div className="chat-intro">
              <p>Hi, I’m Eve. What would you like to know about Sachin?</p>
              {suggestions.map(({ label: question, icon: Icon }) => (
                <Button
                  type="button"
                  key={question}
                  onClick={() => void ask(question)}
                >
                  <Icon size={17} aria-hidden />
                  <span>{question}</span>
                  <ArrowUpRight size={14} aria-hidden />
                </Button>
              ))}
            </div>
          )}
          <div role="log" aria-label="Chat messages" aria-live="polite">
            {turns.map((turn, i) => (
              <div className="chat-turn" key={i}>
                <p className="chat-question">{turn.question}</p>
                <p className="chat-answer">{turn.answer}</p>
                {turn.sources.length > 0 && (
                  <div className="chat-sources" aria-label="Answer sources">
                    {turn.sources.map((source) => (
                      <a
                        key={source.href + source.title}
                        href={source.href}
                        onClick={() => dialog.current?.close()}
                      >
                        {source.title}
                        <ArrowUpRight size={12} aria-hidden />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {pending && (
              <div className="chat-turn">
                <p className="chat-question">{pending}</p>
                <p className="chat-pending">Checking the portfolio…</p>
              </div>
            )}
          </div>
        </div>
        <footer className="chat-footer">
          {error && (
            <p role="alert" className="error-text">
              {error}
            </p>
          )}
          <form onSubmit={submit}>
            <input
              aria-label="Your portfolio question"
              placeholder="Ask a question…"
              maxLength={900}
              value={draft}
              readOnly={!!pending}
              onChange={(event) => setDraft(event.target.value)}
              suppressHydrationWarning
            />
            <Button
              type="submit"
              variant="primary"
              size="icon"
              aria-label="Send question"
              disabled={!draft.trim() || !!pending}
            >
              <ArrowUp size={17} />
            </Button>
          </form>
          <small>Groq processes your questions and recent replies.</small>
        </footer>
      </dialog>
    </>
  );
}
