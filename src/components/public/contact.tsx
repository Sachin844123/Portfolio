"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, CircleCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { contactSchema, inquiryCategories } from "@/lib/schema";
import { sendMetric } from "./metric";
import { Magnetic } from "./magnetic";

export function ContactForm({
  enabled,
  analytics,
}: {
  enabled: boolean;
  analytics?: boolean;
}) {
  const request = useRef<{ id: string; key: string } | null>(null);
  const [state, setState] = useState({
    pending: false,
    message: "",
    success: false,
  });
  const [issues, setIssues] = useState<Record<string, string[] | undefined>>(
    {},
  );
  return (
    <form
      className="contact-form"
      onSubmit={async (event) => {
        event.preventDefault();
        if (state.pending) return;
        const form = event.currentTarget;
        const entries = new FormData(form);
        const values = Object.fromEntries(entries) as Record<string, string>;
        const key = JSON.stringify(values);
        if (request.current?.key !== key)
          request.current = { id: crypto.randomUUID(), key };
        const parsed = contactSchema.safeParse({
          ...values,
          privacy: entries.has("privacy"),
          requestId: request.current.id,
        });
        if (!parsed.success) {
          setIssues(parsed.error.flatten().fieldErrors);
          setState({
            pending: false,
            message: "Review the highlighted fields.",
            success: false,
          });
          return;
        }
        setIssues({});
        setState({ pending: true, message: "", success: false });
        try {
          const response = await fetch("/api/contact", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(parsed.data),
          });
          const body = await response.json();
          if (!response.ok) throw new Error(body.error);
          setState({
            pending: false,
            message: "Message sent. Thank you for reaching out.",
            success: true,
          });
          form.reset();
          request.current = null;
          if (analytics) sendMetric("contact");
        } catch (error) {
          setState({
            pending: false,
            message:
              error instanceof Error
                ? error.message
                : "The message could not be sent.",
            success: false,
          });
        }
      }}
    >
      <div className="form-grid">
        {(
          [
            ["name", "Full name", "text", true, "name", 100],
            ["email", "Email", "email", true, "email", 254],
            [
              "organization",
              "Organization",
              "text",
              false,
              "organization",
              140,
            ],
          ] as const
        ).map(([name, label, type, required, autoComplete, max]) => (
          <label className="field" key={name}>
            <span className="contact-label">{label}</span>
            <input
              suppressHydrationWarning
              placeholder=" "
              name={name}
              type={type}
              required={required}
              autoComplete={autoComplete}
              maxLength={max}
              aria-invalid={!!issues[name]}
              aria-describedby={
                issues[name] ? `contact-error-${name}` : undefined
              }
            />
            {issues[name] && (
              <span className="error-text" id={`contact-error-${name}`}>
                {issues[name][0]}
              </span>
            )}
          </label>
        ))}
        <label className="field">
          <span className="contact-label">Inquiry category</span>
          <select
            name="category"
            defaultValue="General inquiry"
            suppressHydrationWarning
          >
            {inquiryCategories.map((category) => (
              <option key={category}>{category}</option>
            ))}
          </select>
        </label>
        <label className="field wide">
          <span className="contact-label">Subject</span>
          <input
            suppressHydrationWarning
            placeholder=" "
            name="subject"
            required
            minLength={3}
            maxLength={150}
          />
        </label>
        <label className="field wide">
          <span className="contact-label">Message</span>
          <textarea
            suppressHydrationWarning
            placeholder=" "
            name="message"
            required
            minLength={15}
            maxLength={3500}
            rows={5}
          />
        </label>
      </div>
      <div className="honeypot" aria-hidden="true">
        <label>
          Website
          <input
            name="website"
            tabIndex={-1}
            autoComplete="off"
            suppressHydrationWarning
          />
        </label>
      </div>
      <label className="check">
        <input
          name="privacy"
          type="checkbox"
          required
          suppressHydrationWarning
        />{" "}
        <span>
          I agree to the use of these details to respond to my inquiry. Read the{" "}
          <Link href="/privacy">privacy policy</Link>.
        </span>
      </label>
      <Magnetic>
        <Button
          variant="primary"
          type="submit"
          disabled={state.pending || !enabled}
        >
          {state.pending ? "Sending…" : "Send message"}{" "}
          <ArrowUpRight size={16} />
        </Button>
      </Magnetic>
      <p
        role="status"
        className={
          state.success ? "success-text contact-success" : "error-text"
        }
      >
        {state.success && <CircleCheck size={17} aria-hidden />}
        {state.message ||
          (!enabled
            ? "The form is offline. You can still reach me by email."
            : "")}
      </p>
    </form>
  );
}
