import { cookies } from "next/headers";
import { z } from "zod";
import { identity, issueSession, sessionName } from "@/lib/auth";
import {
  failure,
  HttpError,
  jsonBody,
  requestKey,
  response,
  sameOrigin,
  throttle,
} from "@/lib/security";

const input = z.strictObject({
  email: z.email().max(254),
  password: z.string().min(1).max(256).optional(),
  reset: z.boolean().optional(),
});

export async function POST(request: Request) {
  let stage = "request validation";
  try {
    sameOrigin(request);
    const parsed = input.safeParse(await jsonBody(request, 2000));
    if (!parsed.success)
      throw new HttpError(400, "Enter a valid email and password.");
    const { email, password, reset } = parsed.data;
    stage = "rate limiting";
    await throttle("login-network", requestKey(request), 30, 600_000);
    await throttle("login-email", email.toLowerCase(), 8, 600_000);
    stage = "Firebase Authentication";
    if (reset) {
      const result = await identity("sendOobCode", {
        requestType: "PASSWORD_RESET",
        email,
      });
      if (result.status >= 500)
        throw new HttpError(503, "Password reset is unavailable.");
      return response({ ok: true });
    }
    if (!password)
      throw new HttpError(400, "Enter a valid email and password.");
    const result = await identity("signInWithPassword", {
      email,
      password,
      returnSecureToken: true,
    });
    if (!result.ok)
      throw new HttpError(401, "Sign-in failed. Check your credentials.");
    const token = z.object({ idToken: z.string() }).parse(await result.json());
    stage = "session creation";
    await issueSession(token.idToken);
    return response({ ok: true });
  } catch (error) {
    if (!(error instanceof HttpError)) {
      const code =
        error instanceof Error && "code" in error ? error.code : undefined;
      console.error("Administrator sign-in failed.", {
        stage,
        code:
          typeof code === "string" && /^[a-z0-9_/-]{1,80}$/i.test(code)
            ? code
            : undefined,
      });
    }
    return failure(error);
  }
}

export async function DELETE(request: Request) {
  try {
    sameOrigin(request);
    (await cookies()).set(sessionName, "", {
      maxAge: 0,
      path: "/",
      httpOnly: true,
      sameSite: "strict",
      secure:
        Boolean(process.env.VERCEL) ||
        process.env.NEXT_PUBLIC_SITE_URL?.startsWith("https://") === true,
    });
    return response({ ok: true });
  } catch (error) {
    return failure(error);
  }
}
