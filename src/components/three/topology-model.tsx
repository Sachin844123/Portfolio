"use client";
import { Canvas, useFrame } from "@react-three/fiber";
import { Line } from "@react-three/drei";
import {
  Component,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Group, Vector3 } from "three";

class GraphicFallback extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function Lattice({ light }: { light: boolean }) {
  const group = useRef<Group>(null);
  const [wires, nodes] = useMemo(() => {
    const rings = 72,
      bands = 8;
    const point = (step: number, band: number) => {
      const t = (step * Math.PI * 2) / rings;
      const a = (band * Math.PI * 2) / bands;
      const r = 1.28 + 0.45 * Math.cos(3 * t) + 0.2 * Math.cos(a + 3 * t);
      return new Vector3(
        r * Math.cos(2 * t),
        r * Math.sin(2 * t),
        0.57 * Math.sin(3 * t) + 0.23 * Math.sin(a + 3 * t),
      );
    };
    const lines = Array.from({ length: bands }, (_, b) =>
      Array.from({ length: rings + 1 }, (_, i) => point(i, b)),
    );
    const braces = Array.from({ length: rings / 3 }, (_, i) =>
      Array.from({ length: bands + 1 }, (_, b) => point(i * 3, b)),
    );
    return [
      [...lines, ...braces],
      Array.from({ length: 18 }, (_, i) => point(i * 4, i % bands)),
    ];
  }, []);
  useFrame((state, delta) => {
    if (!group.current) return;
    const factor = Math.min(1, delta * 2.5);
    const spin = state.clock.elapsedTime * 0.12;
    const scroll = Math.min(
      window.scrollY / Math.max(window.innerHeight, 1),
      1,
    );
    group.current.rotation.x +=
      (0.38 +
        state.pointer.y * 0.3 +
        scroll * 0.25 -
        group.current.rotation.x) *
      factor;
    group.current.rotation.y +=
      (spin + state.pointer.x * 0.28 - group.current.rotation.y) * factor;
    group.current.rotation.z = -0.27;
    state.camera.position.z +=
      (5.8 + scroll * 0.6 - state.camera.position.z) * factor;
  });
  return (
    <group ref={group}>
      {wires.map((points, index) => (
        <Line
          key={index}
          points={points}
          color={light ? "#313137" : "#edeef4"}
          opacity={index < 8 ? 0.39 : 0.26}
          transparent
          lineWidth={index < 8 ? 1 : 0.7}
        />
      ))}
      {nodes.map((point, index) => (
        <mesh key={index} position={point}>
          <sphereGeometry args={[index % 4 === 0 ? 0.036 : 0.018, 8, 6]} />
          <meshBasicMaterial color={light ? "#242429" : "#f5f5f7"} />
        </mesh>
      ))}
    </group>
  );
}
export default function TopologyModel() {
  const [light, setLight] = useState(
    () => document.documentElement.dataset.theme === "light",
  );
  const [lost, setLost] = useState(false);
  useEffect(() => {
    const observer = new MutationObserver(() =>
      setLight(document.documentElement.dataset.theme === "light"),
    );
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    const onLoss = (event: Event) => {
      if (
        event.target instanceof HTMLCanvasElement &&
        event.target.closest(".webgl")
      )
        setLost(true);
    };
    document.addEventListener("webglcontextlost", onLoss, true);
    return () => {
      observer.disconnect();
      document.removeEventListener("webglcontextlost", onLoss, true);
    };
  }, []);
  if (lost) return null;
  return (
    <GraphicFallback>
      <Canvas
        className="webgl"
        dpr={[1, 1.4]}
        gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
        camera={{ position: [0, 0, 5.8], fov: 44 }}
      >
        <Lattice light={light} />
      </Canvas>
    </GraphicFallback>
  );
}
