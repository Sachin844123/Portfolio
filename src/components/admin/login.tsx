"use client";
import { useState } from "react";
import { ArrowRight, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Monogram } from "@/components/public/navigation";
import { ThemeSwitch } from "@/components/public/theme";

export function AdminLogin() {
  const [reset, setReset] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [ok, setOk] = useState(false);
  return (
    <main className="login-shell">
      <header className="login-header">
        <span className="wordmark">
          <Monogram /> SS / Control Room
        </span>
        <ThemeSwitch />
      </header>
      <div className="login-layout">
        <div className="login-context">
          <LockKeyhole size={34} strokeWidth={1} />
          <h1>Control Room</h1>
          <p>Manage portfolio content, credentials, and inquiries.</p>
        </div>
        <form
          className="login-form"
          onSubmit={async (event) => {
            event.preventDefault();
            const fields = new FormData(event.currentTarget);
            setPending(true);
            setMessage("");
            setOk(false);
            try {
              const response = await fetch("/api/auth/session", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  email: fields.get("email"),
                  ...(reset
                    ? { reset: true }
                    : { password: fields.get("password") }),
                }),
              });
              const result = await response.json();
              if (!response.ok) throw new Error(result.error);
              if (reset) {
                setOk(true);
                setMessage(
                  "If the account exists, Firebase will send a password reset link.",
                );
              } else window.location.replace("/user/who/admin");
            } catch (error) {
              setMessage(
                error instanceof Error
                  ? error.message
                  : "Sign-in is unavailable.",
              );
            } finally {
              setPending(false);
            }
          }}
        >
          <h2>{reset ? "Reset password" : "Administrator sign-in"}</h2>
          <label className="field">
            Email
            <input
              name="email"
              type="email"
              autoComplete="username"
              required
              maxLength={254}
            />
          </label>
          {!reset && (
            <label className="field">
              Password
              <input
                name="password"
                type="password"
                autoComplete="current-password"
                required
                maxLength={256}
              />
            </label>
          )}
          <Button variant="primary" type="submit" disabled={pending}>
            {pending ? "Working…" : reset ? "Send reset link" : "Sign in"}{" "}
            <ArrowRight size={16} />
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setReset(!reset);
              setMessage("");
            }}
          >
            {reset ? "Return to sign-in" : "Forgot password?"}
          </Button>
          <p role="status" className={ok ? "success-text" : "error-text"}>
            {message}
          </p>
        </form>
      </div>
    </main>
  );
}
