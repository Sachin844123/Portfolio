"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import { Group, MathUtils, PMREMGenerator } from "three";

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

function Sculpture({ light }: { light: boolean }) {
  const group = useRef<Group>(null);
  const getSceneState = useThree((state) => state.get);
  const ready = useRef(false);
  useEffect(() => {
    const { gl, scene } = getSceneState();
    const room = new RoomEnvironment();
    const generator = new PMREMGenerator(gl);
    const environment = generator.fromScene(room, 0.07);
    scene.environment = environment.texture;
    return () => {
      scene.environment = null;
      environment.dispose();
      generator.dispose();
      room.dispose();
    };
  }, [getSceneState]);

  useFrame(({ gl, pointer, clock }, delta) => {
    if (!group.current) return;
    if (!ready.current) {
      ready.current = true;
      gl.domElement.setAttribute("data-sculpture-ready", "");
    }
    group.current.rotation.x = MathUtils.damp(
      group.current.rotation.x,
      0.43 - pointer.y * 0.38,
      4,
      delta,
    );
    group.current.rotation.y = MathUtils.damp(
      group.current.rotation.y,
      0.42 + pointer.x * 0.54 + Math.sin(clock.elapsedTime * 0.45) * 0.12,
      4,
      delta,
    );
  });

  return (
    <group ref={group} rotation={[0.43, 0.42, -0.38]}>
      <mesh>
        <torusKnotGeometry args={[1.32, 0.27, 220, 8, 2, 3]} />
        <meshStandardMaterial
          color={light ? "#9c754b" : "#c6ab80"}
          metalness={0.9}
          roughness={0.26}
          flatShading
        />
      </mesh>
      <mesh rotation={[0.35, 0.48, 0.61]}>
        <torusGeometry args={[2.0, 0.018, 6, 112, Math.PI * 1.7]} />
        <meshStandardMaterial
          color="#c6ab80"
          metalness={0.75}
          roughness={0.31}
        />
      </mesh>
      <mesh rotation={[1.34, 0.16, -0.55]}>
        <torusGeometry args={[1.93, 0.014, 6, 112, Math.PI * 1.45]} />
        <meshStandardMaterial
          color="#a48c68"
          metalness={0.72}
          roughness={0.35}
        />
      </mesh>
      <mesh rotation={[0.33, 0.6, 0.12]}>
        <icosahedronGeometry args={[0.53, 0]} />
        <meshStandardMaterial
          color="#454040"
          metalness={0.8}
          roughness={0.27}
          flatShading
        />
      </mesh>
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
        camera={{ position: [0, 0, 7.15], fov: 43 }}
      >
        <directionalLight
          position={[-3, 4, 6]}
          intensity={3.2}
          color="#fff1d6"
        />
        <directionalLight
          position={[4, -1, -3]}
          intensity={2.4}
          color="#c6ab80"
        />
        <Sculpture light={light} />
      </Canvas>
    </GraphicFallback>
  );
}
