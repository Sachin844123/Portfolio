"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import {
  ShaderMaterial,
  Group,
  CubicBezierCurve,
  Vector2,
  Vector4,
  DoubleSide,
} from "three";
import { createMotion, type Controls } from "./companion-motion";
import { vertex, porcelain } from "./companion-shader";

// Cubic profiles (radius, height) swept around the vertical axis.
function profile(start: number, segments: number[][]) {
  let previous = new Vector2(0, start);
  const points = [previous];
  for (const [a, b, c, d, x, y] of segments) {
    const next = new Vector2(x, y);
    const curve = new CubicBezierCurve(
      previous,
      new Vector2(a, b),
      new Vector2(c, d),
      next,
    );
    points.push(...curve.getPoints(16).slice(1));
    previous = next;
  }
  return points;
}
const headShape = profile(-105, [
  [94, -105, 144, -80, 144, -23],
  [144, 48, 79, 111, 0, 111],
]);
const bodyShape = profile(-148, [
  [57, -148, 104, 3, 104, 73],
  [104, 119, 87, 150, 72, 150],
  [71, 150, 69, 148, 69, 145],
  [69, 116, 43, 103, 0, 103],
]);
const finShape = profile(-88, [
  [18, -88, 26, -17, 26, 21],
  [26, 63, 19, 88, 0, 88],
]);
const headFlag = { HEAD: 1 },
  torsoFlag = { TORSO: 1 };
type Props = {
  active: boolean;
  controls: RefObject<Controls>;
  light: boolean;
  onLoss: () => void;
};
function Robot({ controls, light }: Pick<Props, "controls" | "light">) {
  const root = useRef<Group>(null),
    head = useRef<Group>(null),
    left = useRef<Group>(null),
    right = useRef<Group>(null);
  const move = useMemo(() => createMotion(), []);
  const visor = useRef<ShaderMaterial>(null);
  const uniforms = useMemo(
    () => ({
      daylight: { value: light ? 1 : 0 },
      expression: { value: new Vector4(1, 1, 0, 0) },
      look: { value: new Vector2() },
      blink: { value: 1 },
      illumination: { value: 0 },
    }),
    [light],
  );
  const material = {
    uniforms,
    vertexShader: vertex,
    fragmentShader: porcelain,
  };
  const budget = useRef({ time: 0, frames: 0 });
  const setDpr = useThree((s) => s.setDpr);
  const initial = useThree((s) => s.viewport.initialDpr);
  const dpr = useRef(initial);
  const ready = useRef(false);
  useFrame(({ size, gl }, dt) => {
    if (!root.current || !head.current || !left.current || !right.current)
      return;
    const m = move(controls.current, dt);
    const scale = Math.min(size.height / 678, size.width / 590);
    const body = root.current;
    body.scale.setScalar(scale);
    body.position.set(
      26 * scale,
      (m.bob + m.bounce - 14 * m.scroll) * scale,
      0,
    );
    body.rotation.set(
      -m.y * 0.053 + m.scroll * 0.14,
      m.spin + m.x * 0.113 + m.scroll * 0.24,
      m.sway - 0.044 * m.x,
    );
    head.current.position.set(
      37 + m.sway * 100,
      175 + Math.sin(m.time * 1.6) * 2,
      0,
    );
    head.current.rotation.set(
      -m.y * 0.16,
      -0.045 + m.x * 0.22,
      -0.224 + m.tilt + m.sway - 0.045 * m.x,
      "YXZ",
    );
    left.current.rotation.z =
      0.566 + m.wave * 0.32 + 0.054 * Math.sin(m.time * 1.62);
    left.current.rotation.y = 0.18 + 0.08 * Math.sin(m.time);
    right.current.rotation.z = 0.405 + 0.071 * Math.sin(m.time * 1.37 + 2);
    right.current.rotation.x = 0.09 * Math.cos(m.time * 1.5);
    if (visor.current) {
      const face = visor.current.uniforms;
      face.look.value.copy(m.gaze);
      face.expression.value.copy(m.eye);
      face.blink.value = m.blink;
      face.illumination.value = m.light;
    }
    if (!ready.current) {
      gl.domElement.dataset.companionReady = "";
      ready.current = true;
    }
    // Wait for a sustained drop before resizing the drawing buffer.
    const b = budget.current;
    if (dt < 0.3) {
      b.time += dt;
      b.frames++;
    }
    if (b.time >= 2.5) {
      const fps = b.frames / b.time;
      const next =
        fps < 34
          ? Math.max(1, dpr.current - 0.25)
          : fps > 55
            ? Math.min(initial, dpr.current + 0.125)
            : dpr.current;
      if (next !== dpr.current) {
        dpr.current = next;
        setDpr(next);
      }
      b.time = 0;
      b.frames = 0;
    }
  });
  return (
    <group ref={root}>
      <group ref={head}>
        <mesh scale={[1, 1, 0.84]}>
          <latheGeometry args={[headShape, 80]} />
          <shaderMaterial {...material} ref={visor} defines={headFlag} />
        </mesh>
      </group>
      <mesh
        position={[0, -98, 0]}
        rotation={[0.151, 0, -0.128]}
        scale={[1, 1, 0.85]}
      >
        <latheGeometry args={[bodyShape, 72]} />
        <shaderMaterial {...material} defines={torsoFlag} side={DoubleSide} />
      </mesh>
      <group ref={left} position={[-110, 6, 0]}>
        <mesh
          position={[0, 79, 0]}
          rotation={[0, 0, Math.PI]}
          scale={[1, 0.88, 0.91]}
        >
          <latheGeometry args={[finShape, 40]} />
          <shaderMaterial {...material} />
        </mesh>
      </group>
      <group ref={right} position={[121, -4, 0]}>
        <mesh position={[0, -81, 0]}>
          <latheGeometry args={[finShape, 40]} />
          <shaderMaterial {...material} />
        </mesh>
      </group>
    </group>
  );
}
export default function Model({ active, controls, light, onLoss }: Props) {
  const compact = useMemo(
    () =>
      matchMedia("(pointer: coarse)").matches ||
      navigator.hardwareConcurrency <= 4,
    [],
  );
  return (
    <Canvas
      className="webgl"
      orthographic
      camera={{ zoom: 1, position: [0, 0, 600], near: 1, far: 1200 }}
      frameloop={active ? "always" : "never"}
      dpr={[1, compact ? 1.25 : 1.75]}
      gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener("webglcontextlost", onLoss, {
          once: true,
        });
      }}
    >
      <Robot controls={controls} light={light} />
    </Canvas>
  );
}
