import { MathUtils, Vector2, Vector4 } from "three";

// Width, height, asymmetric lift and curvature of the two light apertures.
const faces = {
  neutral: [1, 1, 0, 0.04],
  happy: [1.04, 0.61, 0, 1.15],
  curious: [0.95, 1, 4, 0.12],
  surprised: [1.11, 1.24, 0, 0],
  thinking: [0.88, 0.79, -2, 0.14],
  sleepy: [1, 0.32, 0, -0.44],
  excited: [1.05, 0.77, 0, 1.33],
  confused: [0.92, 0.76, -5, -0.23],
} as const;
const gestures = [
  "happy",
  "wave",
  "surprised",
  "spin",
  "tilt",
  "bounce",
] as const;
export type ChatMode = "idle" | "open" | "thinking" | "reply" | "error";
export type Controls = {
  speaking?: boolean;
  chat: ChatMode;
  clicks: number;
  x: number;
  y: number;
  scroll: number;
};
const smooth = (n: number) => MathUtils.smoothstep(n, 0, 1);
const duration = 2.1;
export function createMotion() {
  let time = 0,
    started = 0,
    clicks = 0,
    lastChat: ChatMode = "idle",
    changed = 0;
  let action: (typeof gestures)[number] = "wave";
  let speaking = false;
  let nextBlink = 2.55,
    curiosity = 6,
    angle = 0;
  const target = new Vector4();
  const eye = new Vector4(...faces.neutral);
  const gaze = new Vector2();
  const state = {
    x: 0,
    y: 0,
    wave: 0,
    bounce: 0,
    spin: 0,
    tilt: 0,
    bob: 0,
    sway: 0,
    scroll: 0,
    blink: 1,
    light: 0,
    eye,
    gaze,
    time: 0,
  };
  return (input: Controls, delta: number) => {
    const dt = Math.min(delta, 0.065);
    time += dt;
    const chat = input.chat !== "idle";
    if (input.chat !== lastChat) {
      lastChat = input.chat;
      changed = time;
      if (chat && action !== "spin") started = -duration;
    }
    const greeting = input.speaking && !speaking;
    speaking = Boolean(input.speaking);
    if (clicks !== input.clicks || greeting) {
      clicks = input.clicks;
      if (!chat && time - started >= duration) {
        action = greeting
          ? "wave"
          : gestures[Math.floor(Math.random() * gestures.length)];
        started = time;
      }
    }
    const phase = MathUtils.clamp((time - started) / duration, 0, 1);
    const weight = Math.sin(phase * Math.PI) ** 2;
    const wave = action === "wave" ? Math.sin(phase * Math.PI * 5) * weight : 0;
    const blinkAge = time - nextBlink;
    if (blinkAge > 0.19) nextBlink = time + 2.3 + Math.random() * 4.1;
    const curiousAge = time - curiosity;
    if (curiousAge > 2.6) curiosity = time + 5 + Math.random() * 7;
    const curious =
      curiousAge > 0 && curiousAge < 2.6
        ? Math.sin((curiousAge * Math.PI) / 2.6) ** 2
        : 0;
    const drift =
      chat && input.chat === "thinking" ? Math.sin(time * 3) * 0.19 : 0;
    const damp = (a: number, b: number, k = 5) => MathUtils.damp(a, b, k, dt);
    const x = chat ? -0.94 + drift : input.x;
    const y = chat ? (input.chat === "thinking" ? 0.28 : -0.32) : input.y;
    state.x = damp(state.x, x);
    state.y = damp(state.y, y);
    state.scroll = damp(state.scroll, input.scroll, 8);
    state.gaze.x = damp(state.gaze.x, 11 * x, 8);
    state.gaze.y = damp(state.gaze.y, 8 * y, 8);
    state.blink =
      blinkAge >= 0 && blinkAge < 0.19
        ? 1 - 0.957 * Math.sin((blinkAge * Math.PI) / 0.19) ** 2
        : 1;
    state.light = smooth((time - 0.08) / 0.59);
    state.bob = 5 * Math.sin(time * 1.73) - 15 * (1 - smooth(time / 0.9));
    state.sway = 0.027 * Math.sin(time * 1.1);
    state.wave = damp(state.wave, wave, 16);
    state.bounce =
      action === "bounce"
        ? weight * (8 + 10 * Math.sin(phase * 5 * Math.PI))
        : 0;
    state.spin = action === "spin" ? smooth(phase) * Math.PI * 2 : 0;
    angle = chat
      ? input.chat === "error"
        ? 0.34
        : 0.09
      : 0.15 * curious + (action === "tilt" ? 0.38 * weight : 0);
    state.tilt = damp(state.tilt, angle);
    const face: keyof typeof faces =
      speaking && input.chat !== "thinking" && input.chat !== "error"
        ? "happy"
        : chat
          ? input.chat === "thinking"
            ? "thinking"
            : input.chat === "error"
              ? "confused"
              : input.chat === "reply" && time - changed < 2
                ? "happy"
                : "curious"
          : phase > 0.13 && phase < 0.86
            ? action === "bounce"
              ? "excited"
              : action === "surprised"
                ? "surprised"
                : action === "tilt"
                  ? "curious"
                  : "happy"
            : curious > 0.53
              ? "curious"
              : time % 24 > 22.8
                ? "sleepy"
                : "neutral";
    eye.lerp(target.fromArray(faces[face]), 1 - Math.exp(-dt * 7));
    state.time = time;
    return state;
  };
}
